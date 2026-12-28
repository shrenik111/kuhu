// The addresses the website can call. Each one checks who is asking, then hands
// over to notices.ts, attendance.ts or people.ts. docs/CONTRACT.md describes them all.

import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express, { type ErrorRequestHandler, type Request, type Response } from 'express'
import { readRoomCode } from '../../shared/src/attendance.ts'
import { readCode } from '../../shared/src/code.ts'
import type { Me, Role } from '../../shared/src/types.ts'
import * as attendance from './attendance.ts'
import { checkLine, checkTexts } from './check-text.ts'
import type { Db } from './db.ts'
import { makeLimit } from './limit.ts'
import * as notices from './notices.ts'
import { hashToken, signIn, signOut, whoIs, type Person } from './people.ts'
import { Problem } from './problem.ts'

const COOKIE = 'kuhu_session'
/** Tells phones apart in attendance. It holds a random number and nothing about the person. */
const PHONE_COOKIE = 'kuhu_phone'
const live = process.env.NODE_ENV === 'production'
/** Longer than any notice, and short enough to compare quickly. */
const MESSAGE_MAX = 6000
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: live, path: '/' } as const

export function makeApp(db: Db) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(express.json({ limit: '50kb' }))
  app.use((_req, res, next) => {
    // Other sites may not show Kuhu inside their own page, and only Kuhu may use the microphone here.
    res.set({
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'Permissions-Policy': 'microphone=(self)',
    })
    next()
  })

  // ---------- Anyone ----------

  app.get('/api/health', async (_req, res) => {
    await db.query('select 1')
    res.json({ ok: true })
  })

  app.get('/api/notices', async (_req, res) => {
    res.json(await notices.latestNotices(db))
  })

  app.post('/api/notices/find', async (req, res) => {
    const message = String(req.body?.message ?? '').trim()
    if (message.length < 3) throw new Problem(400, 'Paste the message first.', 'message')
    if (message.length > MESSAGE_MAX) throw new Problem(400, 'That message is too long. Paste only the part about the notice.', 'message')
    // We look at the message and forget it. It is not saved, and it is not in our logs.
    res.json(await notices.findByMessage(db, message))
  })

  app.get('/api/notices/:code', async (req, res) => {
    const code = readCode(req.params.code)
    if (!code) throw new Problem(400, 'That code has a mistake in it. Please check it and type it again.')
    const notice = await notices.publicNotice(db, code)
    if (!notice) throw new Problem(404, 'No office here has posted a notice with this code.')
    res.json(notice)
  })

  // ---------- Signing in ----------

  const wrongPasswords = makeLimit(10, 15, 'Too many wrong tries. Please wait 15 minutes.')

  app.post('/api/session', async (req, res) => {
    const login = String(req.body?.login ?? '')
    // A whole campus can share one internet address, so we count per address and login together.
    const key = `${addressOf(req)} ${login.trim().toLowerCase()}`
    wrongPasswords.count(key)
    const session = await signIn(db, login, String(req.body?.password ?? ''))
    if (!session) throw new Problem(401, 'That login and password do not match.')
    wrongPasswords.forget(key)
    res.cookie(COOKIE, session.token, { ...cookieOptions, maxAge: session.hours * 3600_000 })
    res.json(toMe(session.person))
  })

  app.get('/api/session', async (req, res) => {
    const person = await currentPerson(req)
    res.json(person ? toMe(person) : null)
  })

  app.delete('/api/session', async (req, res) => {
    const token = readCookie(req, COOKIE)
    if (token) await signOut(db, token)
    res.clearCookie(COOKIE, cookieOptions).json({ ok: true })
  })

  // ---------- Offices ----------

  const tooManyWrites = makeLimit(40, 10, 'That is a lot of changes. Please wait a few minutes.')

  app.get('/api/office/notices', async (req, res) => {
    const person = await need(req, 'writer', 'approver', 'admin')
    res.json(await notices.officeNotices(db, person))
  })

  app.post('/api/office/notices', async (req, res) => {
    const person = await need(req, 'writer', 'approver')
    tooManyWrites.count(String(person.id))
    const requestId = String(req.body?.requestId ?? '')
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId)) throw new Problem(400, 'Please reload the page and try again.')
    const code = await notices.writeNotice(db, person, requestId, checkTexts(req.body?.text))
    res.status(201).json({ code })
  })

  app.post('/api/office/notices/:code/change', async (req, res) => {
    const person = await need(req, 'writer', 'approver')
    tooManyWrites.count(String(person.id))
    await notices.changeNotice(db, person, codeIn(req), checkTexts(req.body?.text))
    res.json({ ok: true })
  })

  app.post('/api/office/notices/:code/approve', async (req, res) => {
    const person = await need(req, 'approver', 'admin')
    await notices.decide(db, person, codeIn(req), versionIn(req), true, null)
    res.json({ ok: true })
  })

  app.post('/api/office/notices/:code/send-back', async (req, res) => {
    const person = await need(req, 'approver', 'admin')
    const note = checkLine(req.body?.note, 'Say what needs to change.', 'note')
    await notices.decide(db, person, codeIn(req), versionIn(req), false, note)
    res.json({ ok: true })
  })

  app.post('/api/office/notices/:code/withdraw', async (req, res) => {
    const person = await need(req, 'approver', 'admin')
    const reason = checkLine(req.body?.reason, 'Say why you are withdrawing it. Students will see this.', 'reason')
    await notices.withdraw(db, person, codeIn(req), reason)
    res.json({ ok: true })
  })

  app.post('/api/office/notices/:code/restore', async (req, res) => {
    const person = await need(req, 'admin')
    await notices.restore(db, person, codeIn(req))
    res.json({ ok: true })
  })

  app.get('/api/office/notices/:code/log', async (req, res) => {
    const person = await need(req, 'writer', 'approver', 'admin')
    res.json(await notices.noticeLog(db, person, codeIn(req)))
  })

  // ---------- Attendance: the teacher ----------

  app.get('/api/classes', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    res.json(await attendance.classesOf(db, person))
  })

  app.post('/api/classes/:id/rounds', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    res.status(201).json({ id: await attendance.startRound(db, person, idIn(req)) })
  })

  app.get('/api/rounds/:id', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    res.json(await attendance.roundOf(db, person, idIn(req)))
  })

  app.post('/api/rounds/:id/chirp', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    res.json(await attendance.nextChirp(db, person, idIn(req)))
  })

  app.post('/api/rounds/:id/stop', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    await attendance.stopRound(db, person, idIn(req))
    res.json(await attendance.roundOf(db, person, idIn(req)))
  })

  app.post('/api/rounds/:id/more', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    await attendance.playMore(db, person, idIn(req))
    res.json(await attendance.roundOf(db, person, idIn(req)))
  })

  app.post('/api/rounds/:id/heads', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    await attendance.saveHeads(db, person, idIn(req), Number(req.body?.heads ?? NaN))
    res.json(await attendance.roundOf(db, person, idIn(req)))
  })

  app.post('/api/rounds/:id/students/:student', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    if (typeof req.body?.present !== 'boolean') throw new Problem(400, 'Say if the student is here or not.')
    await attendance.fixStudent(db, person, idIn(req), idIn(req, 'student'), req.body.present)
    res.json(await attendance.roundOf(db, person, idIn(req)))
  })

  // ---------- Attendance: the student ----------

  app.get('/api/here', async (req, res) => {
    const student = await need(req, 'student')
    res.json(await attendance.roundsOfStudent(db, student))
  })

  app.post('/api/here/listening', async (req, res) => {
    const student = await need(req, 'student')
    res.json(await attendance.listening(db, student))
  })

  const tooManyChirps = makeLimit(60, 1, 'That is a lot of chirps. Please wait a minute.')

  app.post('/api/here', async (req, res) => {
    const student = await need(req, 'student')
    tooManyChirps.count(String(student.id))
    const code = readRoomCode(String(req.body?.code ?? ''))
    if (!code) throw new Problem(400, 'That is not a chirp from a class.')
    let phone = readCookie(req, PHONE_COOKIE)
    if (!phone || !/^[0-9a-f]{32}$/.test(phone)) {
      phone = randomBytes(16).toString('hex')
      res.cookie(PHONE_COOKIE, phone, { ...cookieOptions, maxAge: 365 * 24 * 3600_000 })
    }
    res.json(await attendance.heardChirp(db, student, hashToken(phone), code))
  })

  app.use('/api', () => {
    throw new Problem(404, 'There is nothing at this address.')
  })

  // ---------- The website itself (only after "npm run build") ----------

  const built = fileURLToPath(new URL('../../dist', import.meta.url))
  if (existsSync(built)) {
    app.use('/assets', express.static(`${built}/assets`, { immutable: true, maxAge: '1y' }))
    app.use(express.static(built))
    app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: built }))
  }

  app.use(showProblem)
  return app

  // ---------- Who is asking ----------

  async function currentPerson(req: Request): Promise<Person | null> {
    const token = readCookie(req, COOKIE)
    return token ? whoIs(db, token) : null
  }

  async function need(req: Request, ...roles: Role[]): Promise<Person> {
    const person = await currentPerson(req)
    if (!person) throw new Problem(401, 'Please sign in first.')
    if (!roles.includes(person.role)) throw new Problem(403, 'Your account is not allowed to do this.')
    return person
  }
}

function codeIn(req: Request): string {
  const code = readCode(String(req.params.code))
  if (!code) throw new Problem(400, 'That code has a mistake in it.')
  return code
}

/** Where a request comes from. Our live site sits behind Cloudflare, which passes the visitor's address on in this header. */
const addressOf = (req: Request) => req.get('cf-connecting-ip') ?? req.ip

/** Which version of a notice somebody decides about. The office page always sends it along. */
function versionIn(req: Request): number {
  const number = req.body?.number
  if (!Number.isInteger(number) || number < 1 || number > 9999) throw new Problem(400, 'Please reload the page and try again.')
  return number
}

/** The number at the end of an address, such as /api/rounds/12. */
function idIn(req: Request, name = 'id'): number {
  const id = String(req.params[name])
  if (!/^[1-9]\d{0,8}$/.test(id)) throw new Problem(404, 'There is nothing at this address.')
  return Number(id)
}

function readCookie(req: Request, name: string): string | undefined {
  const pair = req.headers.cookie?.split('; ').find((part) => part.startsWith(`${name}=`))
  return pair?.slice(name.length + 1)
}

const toMe = ({ id, name, role, office }: Person): Me => ({ id, name, role, office })

const showProblem: ErrorRequestHandler = (error, _req, res: Response, _next) => {
  if (error instanceof Problem) {
    res.status(error.status).json({ message: error.message, field: error.field })
  } else if (error?.type === 'entity.too.large' || error?.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'We could not read that. Please try again.' })
  } else {
    console.error(error)
    res.status(500).json({ message: 'Something went wrong on our side. Please try again.' })
  }
}
