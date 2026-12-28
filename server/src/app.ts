// The addresses the website can call. Each one checks who is asking, then hands
// over to notices.ts, questions.ts, attendance.ts, quiz.ts or people.ts. docs/CONTRACT.md describes them all.

import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express, { type ErrorRequestHandler, type Request, type Response } from 'express'
import { readRoomCode } from '../../shared/src/attendance.ts'
import { readCode } from '../../shared/src/code.ts'
import { wordsOf } from '../../shared/src/compare.ts'
import type { Me, Role } from '../../shared/src/types.ts'
import * as attendance from './attendance.ts'
import { checkHandIn, checkQuiz, checkTicket } from './check-quiz.ts'
import { checkLine, checkTexts, clean } from './check-text.ts'
import { isGone, type Db } from './db.ts'
import { makeLimit } from './limit.ts'
import * as notices from './notices.ts'
import { hashToken, knowsDevice, signIn, signOut, whoIs, type Person } from './people.ts'
import { Problem } from './problem.ts'
import * as questions from './questions.ts'
import * as quizzes from './quiz.ts'
import { startFresh } from './seed.ts'

const COOKIE = 'kuhu_session'
/** Tells phones apart, for attendance and for questions. It holds a random number and nothing about the person. */
const PHONE_COOKIE = 'kuhu_phone'
/** One stamp from everybody who has signed in on this device. */
const DEVICE_COOKIE = 'kuhu_device'
const live = process.env.NODE_ENV === 'production'
/**
 * What a browser may load on our pages: only files from our own address, so nobody can smuggle a script in.
 * The sound library needs "unsafe-eval" and "data:", and our smallest fonts travel inside the style sheet.
 */
const ALLOWED = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-eval'",
  "connect-src 'self' data:",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ')
/** Longer than any notice, and short enough to compare quickly. */
const MESSAGE_MAX = 6000
/** Comparing takes longer with every word, and somebody could send 3,000 words of one letter each. */
const WORDS_MAX = 1200
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: live, path: '/' } as const

export function makeApp(db: Db) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(express.json({ limit: '50kb' }))
  app.use((_req, res, next) => {
    // Other sites may not show Kuhu inside their own page, and only Kuhu may use the microphone here.
    res.set({
      'Content-Security-Policy': ALLOWED,
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'Permissions-Policy': 'microphone=(self)',
    })
    if (live) res.set('Strict-Transport-Security', 'max-age=31536000')
    next()
  })

  // ---------- Anyone ----------

  app.get('/api/health', async (_req, res) => {
    await db.query('select 1')
    res.json({ ok: true })
  })

  app.get('/api/notices', async (req, res) => {
    // A phone remembers which notices it has checked. It sends their codes to find out if one has changed.
    const { codes } = req.query
    if (typeof codes !== 'string') return res.json(await notices.latestNotices(db))
    const wanted = codes.split(',').slice(0, 20).flatMap((each) => readCode(each) ?? [])
    res.json(await notices.noticeCards(db, wanted))
  })

  // About half of what our server can do, so that one network cannot stop the others.
  const tooManyChecks = makeLimit(1000, 1, 'A lot of messages come from your network right now. Please try again in a minute.')

  app.post('/api/notices/find', async (req, res) => {
    tooManyChecks.count(addressOf(req) ?? '')
    // We look at the message and forget it. It is not saved, and it is not in our logs.
    res.json(await questions.checkPasted(db, messageIn(req), phoneOf(req) ?? ''))
  })

  app.get('/api/notices/:code', async (req, res) => {
    const code = readCode(req.params.code)
    if (!code) throw new Problem(400, 'That code has a mistake in it. Please check it and type it again.')
    const notice = await notices.publicNotice(db, code)
    if (!notice) throw new Problem(404, 'No office here has posted a notice with this code.')
    res.json(notice)
  })

  // ---------- Asking an office about a message ----------

  app.get('/api/offices', async (_req, res) => {
    res.json(await questions.offices(db))
  })

  app.get('/api/questions', async (req, res) => {
    const phone = phoneOf(req)
    res.json(phone ? await questions.questionsOfPhone(db, phone) : [])
  })

  // A whole campus can share one address, so many people may join a question, but only a few may start new ones.
  const tooManyQuestions = makeLimit(30, 60, 'A lot of new questions come from your network. Please try again in an hour.')
  // Without a sign-in, somebody could pretend to be a thousand phones. The office knows enough long before that.
  const tooManyPhones = makeLimit(200, 60, 'A lot of people on your network have asked already. Check this message again later to see the answer.')

  app.post('/api/questions', async (req, res) => {
    const address = addressOf(req) ?? ''
    const onAsk = (isNew: boolean) => {
      if (isNew) tooManyQuestions.count(address)
      tooManyPhones.count(address)
    }
    res.status(201).json(await questions.askOffice(db, messageIn(req), idFrom(req.body?.office) ?? 0, phoneOf(req) ?? newPhone(res), onAsk))
  })

  // ---------- Signing in ----------

  const wrongPasswords = makeLimit(10, 15, 'Too many wrong tries. Please wait 15 minutes.')

  app.post('/api/session', async (req, res) => {
    const login = clean(req.body?.login).toLowerCase().slice(0, 60)
    const stamps = (readCookie(req, DEVICE_COOKIE) ?? '').split('.').filter(Boolean).slice(0, 12)
    // A whole campus can share one internet address, so we count per address and login together. A device that
    // knows this login has its own count. Otherwise ten wrong tries by a student would lock the teacher out.
    const key = `${(await knowsDevice(db, login, stamps)) ? 'known' : addressOf(req)} ${login}`
    wrongPasswords.count(key)
    const session = await signIn(db, login, String(req.body?.password ?? ''))
    if (!session) throw new Problem(401, 'That login and password do not match.')
    wrongPasswords.forget(key)
    res.cookie(COOKIE, session.token, { ...cookieOptions, maxAge: session.hours * 3600_000 })
    const kept = [...new Set([session.stamp, ...stamps])].join('.')
    res.cookie(DEVICE_COOKIE, kept, { ...cookieOptions, maxAge: 365 * 24 * 3600_000 })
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
    const code = await notices.writeNotice(db, person, requestIn(req), checkTexts(req.body?.text))
    const question = idFrom(req.body?.question)
    if (question) await questions.linkNotice(db, person, question, code)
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

  // ---------- Questions from students ----------

  app.get('/api/office/questions', async (req, res) => {
    const person = await need(req, 'writer', 'approver', 'admin')
    res.json(await questions.officeQuestions(db, person))
  })

  app.post('/api/office/questions/:id/deny', async (req, res) => {
    const person = await need(req, 'writer', 'approver', 'admin')
    await questions.decide(db, person, idIn(req), 'denied')
    res.json({ ok: true })
  })

  app.post('/api/office/questions/:id/dismiss', async (req, res) => {
    const person = await need(req, 'writer', 'approver', 'admin')
    await questions.decide(db, person, idIn(req), 'dismissed')
    res.json({ ok: true })
  })

  app.post('/api/office/questions/:id/pass', async (req, res) => {
    const person = await need(req, 'writer', 'approver', 'admin')
    const office = idFrom(req.body?.office)
    if (!office) throw new Problem(400, 'Pick the office that should answer.', 'office')
    await questions.passToOffice(db, person, idIn(req), office)
    res.json({ ok: true })
  })

  app.post('/api/office/questions/:id/reopen', async (req, res) => {
    const person = await need(req, 'writer', 'approver', 'admin')
    await questions.reopen(db, person, idIn(req))
    res.json({ ok: true })
  })

  // ---------- Attendance: the teacher ----------

  app.get('/api/classes', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    res.json(await quizzes.withQuizzes(db, await attendance.classesOf(db, person)))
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
    res.json(await attendance.heardChirp(db, student, phoneOf(req) ?? newPhone(res), code))
  })

  // ---------- A quiz in airplane mode: the teacher ----------

  app.post('/api/classes/:id/quizzes', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    const draft = checkQuiz(req.body)
    res.status(201).json({ id: await quizzes.makeQuiz(db, person, idIn(req), requestIn(req), draft) })
  })

  app.get('/api/quizzes/:id', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    res.json(await quizzes.quizOf(db, person, idIn(req)))
  })

  app.delete('/api/quizzes/:id', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    await quizzes.deleteQuiz(db, person, idIn(req))
    res.json({})
  })

  app.post('/api/quizzes/:id/open', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    await quizzes.openQuiz(db, person, idIn(req))
    res.json(await quizzes.quizOf(db, person, idIn(req)))
  })

  app.post('/api/quizzes/:id/close', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    await quizzes.closeQuiz(db, person, idIn(req))
    res.json(await quizzes.quizOf(db, person, idIn(req)))
  })

  app.post('/api/quizzes/:id/students/:student/again', async (req, res) => {
    const person = await need(req, 'teacher', 'admin')
    await quizzes.letStartAgain(db, person, idIn(req), idIn(req, 'student'))
    res.json(await quizzes.quizOf(db, person, idIn(req)))
  })

  // ---------- A quiz in airplane mode: the student ----------

  const tooManyCalls = makeLimit(90, 1, 'That is a lot of calls. Please wait a minute.')

  app.get('/api/quiz', async (req, res) => {
    const student = await need(req, 'student')
    res.json(await quizzes.quizzesOfStudent(db, student))
  })

  app.post('/api/quiz/:id/ready', async (req, res) => {
    const student = await need(req, 'student')
    res.json(await quizzes.getReady(db, student, phoneOf(req) ?? newPhone(res), idIn(req)))
  })

  app.get('/api/quiz/:id/result', async (req, res) => {
    const student = await need(req, 'student')
    res.json(await quizzes.resultOf(db, student, idIn(req)))
  })

  // These two need no sign-in. The ticket says which student and which quiz it is.
  app.post('/api/quiz/call', async (req, res) => {
    const ticket = checkTicket(req.body?.ticket)
    tooManyCalls.count(ticket)
    res.json({ state: await quizzes.phoneCalls(db, ticket, req.body?.writing === true) })
  })

  app.post('/api/quiz/hand-in', async (req, res) => {
    const answers = checkHandIn(req.body)
    tooManyCalls.count(answers.ticket)
    await quizzes.handIn(db, answers)
    res.json({})
  })

  // ---------- Only in the demo ----------

  const tooManyFreshStarts = makeLimit(5, 10, 'The demo was just started fresh a few times. Please wait ten minutes.')

  app.post('/api/demo/fresh', async (req, res) => {
    await need(req, 'admin')
    tooManyFreshStarts.count('everybody')
    await startFresh(db)
    res.json({})
  })

  app.use('/api', () => {
    throw new Problem(404, 'There is nothing at this address.')
  })

  // ---------- The website itself (only after "npm run build") ----------

  const built = fileURLToPath(new URL('../../dist', import.meta.url))
  if (existsSync(built)) {
    app.use('/assets', express.static(`${built}/assets`, { immutable: true, maxAge: '1y' }))
    app.use(express.static(built))
    // Every other address is a page. The website finds out which one, also when the address is broken.
    app.use((_req, res) => res.sendFile('index.html', { root: built }))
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

function messageIn(req: Request): string {
  const message = clean(req.body?.message)
  if (message.length < 3) throw new Problem(400, 'Paste the message first.', 'message')
  if (message.length > MESSAGE_MAX || wordsOf(message).length > WORDS_MAX) throw new Problem(400, 'That message is too long. Paste only the part about the notice.', 'message')
  return message
}

/** Each phone keeps a random number, so that we can count phones without knowing people. We store it only scrambled. */
function phoneOf(req: Request): string | undefined {
  const phone = readCookie(req, PHONE_COOKIE)
  return phone && /^[0-9a-f]{32}$/.test(phone) ? hashToken(phone) : undefined
}

function newPhone(res: Response): string {
  const phone = randomBytes(16).toString('hex')
  res.cookie(PHONE_COOKIE, phone, { ...cookieOptions, maxAge: 365 * 24 * 3600_000 })
  return hashToken(phone)
}

function codeIn(req: Request): string {
  const code = readCode(String(req.params.code))
  if (!code) throw new Problem(400, 'That code has a mistake in it.')
  return code
}

/** Where a request comes from. Our live site sits behind Cloudflare, which passes the visitor's address on in this header. */
const addressOf = (req: Request) => req.get('cf-connecting-ip') ?? req.ip

/** The id that a form makes once. Sending the same form twice carries the same id. */
function requestIn(req: Request): string {
  const id = String(req.body?.requestId ?? '')
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw new Problem(400, 'Please reload the page and try again.')
  return id
}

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

/** The number of an office or a question that somebody picked. Undefined when it cannot be one of ours. */
const idFrom = (value: unknown) => (Number.isInteger(value) && Number(value) > 0 && Number(value) < 1e9 ? Number(value) : undefined)

function readCookie(req: Request, name: string): string | undefined {
  const pair = req.headers.cookie?.split('; ').find((part) => part.startsWith(`${name}=`))
  return pair?.slice(name.length + 1)
}

const toMe = ({ id, name, role, office }: Person): Me => ({ id, name, role, office })

const showProblem: ErrorRequestHandler = (error, _req, res: Response, _next) => {
  if (error instanceof Problem) {
    res.status(error.status).json({ message: error.message, field: error.field })
  } else if (error?.status >= 400 && error?.status < 500) {
    // Express itself could not read it: a broken address, broken JSON, or far too much of it.
    res.status(400).json({ message: 'We could not read that. Please try again.' })
  } else if (isGone(error)) {
    res.status(404).json({ message: 'Somebody has just deleted this. Please load the page again.' })
  } else {
    console.error(error)
    res.status(500).json({ message: 'Something went wrong on our side. Please try again.' })
  }
}
