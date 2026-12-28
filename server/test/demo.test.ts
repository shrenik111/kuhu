import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { DEMO_PASSWORD } from '../../shared/src/demo.ts'
import type { ClassCard, NoticeCard, OfficeNotice, OfficeQuestion, PublicNotice } from '../../shared/src/types.ts'
import { makeApp } from '../src/app.ts'
import { openDb, type Db } from '../src/db.ts'
import { addSamples, startFresh } from '../src/seed.ts'

// Uses a throwaway database in memory, or a real Postgres when TEST_DATABASE_URL is set.
let db: Db
let address: string
let stop: () => void

before(async () => {
  db = await openDb(process.env.TEST_DATABASE_URL)
  await addSamples(db)
  const server = makeApp(db).listen(0)
  await new Promise((ready) => server.once('listening', ready))
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  stop = () => server.close()
})

after(async () => {
  stop()
  await db.close()
})

/** Signs somebody in and returns a way to call the server as them. Without a login, it is a visitor. */
async function as(login?: string) {
  let cookie = ''
  const send = async <T = object>(method: string, path: string, body?: unknown) => {
    const response = await fetch(`${address}/api${path}`, {
      method,
      headers: { 'content-type': 'application/json', cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    cookie = [cookie, ...response.headers.getSetCookie().map((line) => line.split(';')[0])].filter(Boolean).join('; ')
    return { status: response.status, body: (await response.json()) as T }
  }
  if (login) assert.equal((await send('POST', '/session', { login, password: DEMO_PASSWORD })).status, 200)
  return send
}

/** Everything in the demo that people can change, without times and numbers that differ every time. */
async function everything() {
  const [admin, visitor] = [await as('admin'), await as()]
  const notices = (await admin<OfficeNotice[]>('GET', '/office/notices')).body
  const questions = (await admin<OfficeQuestion[]>('GET', '/office/questions')).body
  const classes = (await admin<ClassCard[]>('GET', '/classes')).body
  const cards = (await visitor<NoticeCard[]>('GET', '/notices')).body
  return {
    notices: notices.map(({ code, state, latest }) => `${code} ${state} ${latest.number} ${latest.state}`).sort(),
    questions: questions.map(({ message, people, decision }) => `${message} ${people} ${decision}`).sort(),
    classes: classes.map(({ name, students, rounds, quizzes }) => ({ name, students, rounds: rounds.length, quizzes: quizzes.map((quiz) => `${quiz.title} ${quiz.state}`) })),
    front: cards.map(({ code, state, number }) => `${code} ${state} ${number}`),
  }
}

/** What happens to a demo that everybody can use. */
async function makeAMess() {
  const [clerk, head, teacher, student] = await Promise.all(['exam-clerk', 'exam-head', 'teacher', 'student'].map(as))
  const text = { en: { title: 'Free pizza', body: 'Free pizza for everybody, today and tomorrow.' } }
  const { code } = (await clerk<{ code: string }>('POST', '/office/notices', { requestId: randomUUID(), text })).body
  assert.equal((await head('POST', `/office/notices/${code}/approve`, { number: 1 })).status, 200)
  assert.equal((await head('POST', '/office/notices/K7QX2MD5/withdraw', { reason: 'Somebody only wanted to try this button.' })).status, 200)
  const asked = await student('POST', '/questions', { message: 'The library gives one hundred rupees to everyone who comes on Sunday.', office: 1 })
  assert.equal(asked.status, 201)
  const [own] = (await teacher<ClassCard[]>('GET', '/classes')).body
  const round = (await teacher<{ id: number }>('POST', `/classes/${own.id}/rounds`)).body.id
  const chirp = (await teacher<{ code: string }>('POST', `/rounds/${round}/chirp`)).body.code
  assert.equal((await student('POST', '/here', { code: chirp })).status, 200)
  const quiz = own.quizzes[0].id
  assert.equal((await student('POST', `/quiz/${quiz}/ready`)).status, 200)
  assert.equal((await teacher('POST', `/quizzes/${quiz}/open`)).status, 200)
  return { code, round, quiz, teacher, student }
}

test('the admin can put the demo back to its samples', async () => {
  const samples = await everything()
  const { code, round, quiz, teacher, student } = await makeAMess()
  assert.notDeepEqual(await everything(), samples)

  const admin = await as('admin')
  assert.equal((await admin('POST', '/demo/fresh')).status, 200)
  assert.deepEqual(await everything(), samples)

  // A chirp that somebody recorded before still leads to the exam notice.
  assert.equal((await student<PublicNotice>('GET', '/notices/K7QX2MD5')).body.state, 'changed')
  assert.equal((await student('GET', `/notices/${code}`)).status, 404)
  // Nobody was signed out, and old pages are told that their attendance or quiz is gone.
  assert.equal((await teacher('GET', `/rounds/${round}`)).status, 404)
  assert.equal((await teacher('GET', `/quizzes/${quiz}`)).status, 404)
  assert.equal((await student('GET', `/quiz/${quiz}/result`)).status, 404)
})

test('only the admin can do that', async () => {
  const samples = await everything()
  assert.equal((await (await as())('POST', '/demo/fresh')).status, 401)
  for (const login of ['exam-clerk', 'exam-head', 'teacher', 'student']) {
    assert.equal((await (await as(login))('POST', '/demo/fresh')).status, 403, login)
  }
  assert.deepEqual(await everything(), samples)
})

test('starting fresh twice at the same moment leaves every sample once', async () => {
  const samples = await everything()
  await makeAMess()
  await Promise.all([startFresh(db), startFresh(db), startFresh(db)])
  assert.deepEqual(await everything(), samples)
})

test('the demo can not be started fresh again and again', async () => {
  const admin = await as('admin')
  const answers: number[] = []
  for (let time = 0; time < 6; time++) answers.push((await admin('POST', '/demo/fresh')).status)
  assert.equal(answers.at(-1), 429)
})
