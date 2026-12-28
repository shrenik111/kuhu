import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, test } from 'node:test'
import { DEMO_CLASS, DEMO_PASSWORD, DEMO_PEOPLE } from '../../shared/src/demo.ts'
import { FORGOTTEN_MINUTES, HAND_IN_MINUTES, OFFLINE_AFTER, unlock, type Locked } from '../../shared/src/quiz.ts'
import type { Answers, ClassCard, OwnQuiz, Quiz, QuizDraft, QuizResult, QuizState } from '../../shared/src/types.ts'
import { makeApp } from '../src/app.ts'
import { openDb, type Db } from '../src/db.ts'
import { hashPassword } from '../src/people.ts'
import { addSamples } from '../src/seed.ts'

// Uses a throwaway database in memory, or a real Postgres when TEST_DATABASE_URL is set.
let db: Db
let address: string
let stop: () => void

before(async () => {
  db = await openDb(process.env.TEST_DATABASE_URL)
  await addSamples(db)
  // A second teacher with a class of their own, and a student who is in no class.
  const password = await hashPassword(DEMO_PASSWORD)
  await db.query(
    `insert into people (login, name, role, password) values
     ('other-teacher', 'Ravi C', 'teacher', $1), ('visitor', 'Tara Q', 'student', $1) on conflict do nothing`,
    [password],
  )
  await db.query("insert into classes (name, teacher_id) select 'Physics', id from people where login = 'other-teacher' on conflict do nothing")
  const server = makeApp(db).listen(0)
  await new Promise((ready) => server.once('listening', ready))
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  stop = () => server.close()
})

beforeEach(async () => {
  await db.query('delete from quizzes')
  await db.query('delete from rounds')
})

after(async () => {
  stop()
  await db.close()
})

/** One browser: it keeps its cookies, like a real phone or laptop. */
class Browser {
  cookies = new Map<string, string>()

  async send<T = object>(method: string, path: string, body?: unknown): Promise<{ status: number; body: T & { message: string; field?: string } }> {
    const response = await fetch(address + path, {
      method,
      headers: { 'content-type': 'application/json', cookie: Array.from(this.cookies, ([name, value]) => `${name}=${value}`).join('; ') },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    for (const line of response.headers.getSetCookie()) {
      const [name, value] = line.split(';')[0].split('=')
      this.cookies.set(name, value)
    }
    return { status: response.status, body: await response.json() }
  }

  async signIn(login: string) {
    assert.equal((await this.send('POST', '/api/session', { login, password: DEMO_PASSWORD })).status, 200)
    return this
  }

  getReady = (quiz: number) => this.send<{ ticket: string; locked: Locked }>('POST', `/api/quiz/${quiz}/ready`)
  call = (ticket: string, writing = false) => this.send<{ state: QuizState }>('POST', '/api/quiz/call', { ticket, writing })
  handIn = (ticket: string, answers: Answers, more = {}) => this.send('POST', '/api/quiz/hand-in', { ticket, answers, ...more })
  own = async () => (await this.send<OwnQuiz[]>('GET', '/api/quiz')).body as OwnQuiz[]
}

const browserOf = (login: string) => new Browser().signIn(login)

const DRAFT: QuizDraft = {
  title: 'Trees',
  minutes: 10,
  questions: [
    { text: 'How many roots has a tree?', options: ['One', 'Two', 'Many'], right: 0 },
    { text: 'Who has no children?', options: ['The root', 'A leaf'], right: 1 },
  ],
}

/** A teacher with a new quiz, and some handy steps. */
async function newQuiz(draft: Partial<QuizDraft> = {}) {
  const laptop = await browserOf('teacher')
  const [own] = (await laptop.send<ClassCard[]>('GET', '/api/classes')).body as ClassCard[]
  const make = (body: object) => laptop.send<{ id: number }>('POST', `/api/classes/${own.id}/quizzes`, body)
  const made = await make({ requestId: crypto.randomUUID(), ...DRAFT, ...draft })
  assert.equal(made.status, 201, made.body.message)
  const id = made.body.id
  const look = async () => (await laptop.send<Quiz>('GET', `/api/quizzes/${id}`)).body as Quiz
  return {
    laptop,
    id,
    make,
    classId: own.id,
    look,
    open: async () => (await laptop.send<Quiz>('POST', `/api/quizzes/${id}/open`)).body as Quiz,
    close: async () => (await laptop.send<Quiz>('POST', `/api/quizzes/${id}/close`)).body as Quiz,
    async student(login: string) {
      const name = DEMO_PEOPLE.find((person) => person.login === login)!.name
      return (await look()).students.find((student) => student.name === name)!
    },
  }
}

/** Moves the start of the quiz back, so that a test does not have to wait. */
const later = (quiz: number, minutes: number) =>
  db.query('update quizzes set opened_at = opened_at - make_interval(mins => $2::int) where id = $1', [quiz, minutes])

/** Lets a phone be silent for a while. */
const silent = (quiz: number, seconds: number) =>
  db.query('update quiz_sheets set last_seen = last_seen - make_interval(secs => $2::int) where quiz_id = $1', [quiz, seconds])

test('a whole quiz: locked questions, the chirp, answers, results', async () => {
  const quiz = await newQuiz()
  const phone = await browserOf('student')
  assert.deepEqual(await phone.own(), [
    { id: quiz.id, className: DEMO_CLASS.name, title: 'Trees', minutes: 10, questions: 2, state: 'ready', step: 'none', score: null },
  ])

  const got = await phone.getReady(quiz.id)
  assert.equal(got.status, 200)
  assert.equal((await quiz.student('student')).phone, 'online')
  await silent(quiz.id, OFFLINE_AFTER + 1)
  assert.equal((await quiz.student('student')).phone, 'offline')
  assert.equal((await quiz.look()).code, null, 'nobody has the code yet, not even the teacher')

  const { code, state, secondsLeft } = await quiz.open()
  assert.equal(state, 'open')
  assert.ok(secondsLeft > 590 && secondsLeft <= 600)
  const questions = await unlock(got.body.locked, code!)
  assert.deepEqual(questions, DRAFT.questions.map(({ text, options }) => ({ text, options })), 'the right answers are not in there')

  assert.equal((await phone.handIn(got.body.ticket, [0, 0], { online: 0, away: 0 })).status, 200)
  const done = await quiz.student('student')
  assert.deepEqual([done.phone, done.score, done.late, done.caught, done.typed], ['done', 1, 0, false, false])

  assert.equal((await phone.send('GET', `/api/quiz/${quiz.id}/result`)).status, 409, 'no results while others are still writing')
  assert.equal((await phone.own())[0].score, null)
  assert.equal((await quiz.close()).state, 'closed')
  const result = (await phone.send<QuizResult>('GET', `/api/quiz/${quiz.id}/result`)).body
  assert.deepEqual([result.score, result.answers, result.questions[1].right], [1, [0, 0], 1])
  assert.equal((await phone.own())[0].score, 1)
})

test('a phone that calls while its questions are open is caught, also after it went offline again', async () => {
  const quiz = await newQuiz()
  const [phone, honest] = [await browserOf('student'), await browserOf('student-2')]
  const { ticket } = (await phone.getReady(quiz.id)).body
  const other = (await honest.getReady(quiz.id)).body.ticket
  await quiz.open()
  assert.equal((await honest.call(other, false)).body.state, 'open')
  assert.equal((await quiz.student('student')).caught, false)
  assert.equal((await phone.call(ticket, true)).status, 200)
  await phone.call(ticket, false)
  await silent(quiz.id, 60)
  assert.deepEqual([(await quiz.student('student')).caught, (await quiz.student('student')).phone], [true, 'offline'])
  assert.equal((await quiz.student('student-2')).caught, false)
  await phone.handIn(ticket, [0, 1], { online: 12, away: 7, typed: true })
  const { caught, online, away, typed, score } = await quiz.student('student')
  assert.deepEqual([caught, online, away, typed, score], [true, 12, 7, true, 2], 'the answers are kept, and the teacher decides')
})

test('one phone for one student, also when both ask at the same moment', async () => {
  const quiz = await newQuiz()
  const phone = await browserOf('student')
  await phone.getReady(quiz.id)
  await phone.signIn('student-2')
  const second = await phone.getReady(quiz.id)
  assert.equal(second.status, 409)
  assert.match(second.body.message, /Another student/)

  const [one, two] = [await browserOf('student-3'), await browserOf('student-3')]
  // Both phones have their own number already, like phones that were here before.
  await db.query('delete from quiz_sheets where quiz_id = $1', [quiz.id])
  const answers = await Promise.all([one.getReady(quiz.id), two.getReady(quiz.id)])
  assert.deepEqual(answers.map((answer) => answer.status).sort(), [200, 409])
  assert.match(answers.find((answer) => answer.status === 409)!.body.message, /another phone/)
})

test('the same phone can ask again, and the old ticket stops working', async () => {
  const quiz = await newQuiz()
  const phone = await browserOf('student')
  const first = (await phone.getReady(quiz.id)).body.ticket
  const second = (await phone.getReady(quiz.id)).body.ticket
  assert.equal((await phone.call(first)).status, 404)
  assert.equal((await phone.call(second)).status, 200)
  assert.equal((await quiz.student('student')).again, false, 'before the start, nobody minds')
  await quiz.open()
  await phone.getReady(quiz.id)
  assert.equal((await quiz.student('student')).again, true)
})

test('only the first answers count, and sending them twice is fine', async () => {
  const quiz = await newQuiz()
  const phone = await browserOf('student')
  const { ticket } = (await phone.getReady(quiz.id)).body
  assert.equal((await phone.handIn(ticket, [0, 1])).status, 409, 'the quiz has not started')
  await quiz.open()
  const both = await Promise.all([phone.handIn(ticket, [0, 1]), phone.handIn(ticket, [0, 1])])
  assert.deepEqual(both.map((answer) => answer.status), [200, 200])
  assert.equal((await phone.handIn(ticket, [2, 0])).status, 200)
  assert.equal((await quiz.student('student')).score, 2)
  const again = await phone.getReady(quiz.id)
  assert.equal(again.status, 409)
  assert.match(again.body.message, /already handed in/)
})

test('answers that come late are kept, and the teacher sees how late', async () => {
  const quiz = await newQuiz()
  const phones = await Promise.all(['student', 'student-2', 'student-3'].map(browserOf))
  const tickets = await Promise.all(phones.map(async (phone) => (await phone.getReady(quiz.id)).body.ticket))
  await quiz.open()
  await later(quiz.id, DRAFT.minutes + HAND_IN_MINUTES - 1)
  await phones[0].handIn(tickets[0], [0, 1])
  assert.equal((await quiz.student('student')).late, 0, 'turning the internet on takes a moment')
  await later(quiz.id, 5)
  await phones[1].handIn(tickets[1], [0, 1])
  assert.equal((await quiz.student('student-2')).late, 4 + 1)
  await quiz.close()
  assert.equal((await phones[2].handIn(tickets[2], [0, 1])).status, 200, 'a phone without internet must not lose its answers')
  assert.ok((await quiz.student('student-3')).late > 0)
})

test('answers after the teacher closed the quiz are always late, even when time was left', async () => {
  const quiz = await newQuiz()
  const phone = await browserOf('student')
  const { ticket } = (await phone.getReady(quiz.id)).body
  await quiz.open()
  await quiz.close()
  await phone.handIn(ticket, [0, 1])
  assert.equal((await quiz.student('student')).late, 1)
})

test('a quiz that the teacher forgets closes by itself', async () => {
  const quiz = await newQuiz()
  const phone = await browserOf('student')
  const { ticket } = (await phone.getReady(quiz.id)).body
  await quiz.open()
  await phone.handIn(ticket, [0, 1])
  await later(quiz.id, DRAFT.minutes + FORGOTTEN_MINUTES - 1)
  assert.equal((await quiz.look()).state, 'open')
  await later(quiz.id, 2)
  assert.equal((await quiz.look()).state, 'closed')
  assert.equal((await phone.own())[0].score, 2)
  assert.equal((await (await browserOf('student-2')).getReady(quiz.id)).status, 410)
})

test('the teacher lets a student start again on another phone', async () => {
  const quiz = await newQuiz()
  const phone = await browserOf('student')
  const old = (await phone.getReady(quiz.id)).body.ticket
  await quiz.open()
  await phone.handIn(old, [2, 0])
  const { id } = await quiz.student('student')
  const after = (await quiz.laptop.send<Quiz>('POST', `/api/quizzes/${quiz.id}/students/${id}/again`)).body
  assert.equal(after.students.find((student) => student.id === id)!.phone, 'none')
  assert.equal((await phone.handIn(old, [0, 1])).status, 404)

  const borrowed = await browserOf('student')
  const { ticket } = (await borrowed.getReady(quiz.id)).body
  await borrowed.handIn(ticket, [0, 1])
  assert.equal((await quiz.student('student')).score, 2)
  const [kept] = await db.query<{ count: number }>('select count(*)::int as count from quiz_sheets where quiz_id = $1', [quiz.id])
  assert.equal(kept.count, 2, 'the first sheet is not forgotten')
  await quiz.close()
  assert.equal((await quiz.laptop.send('POST', `/api/quizzes/${quiz.id}/students/${id}/again`)).status, 409)
})

test('opening twice keeps the first start, and saving a form twice makes one quiz', async () => {
  const quiz = await newQuiz()
  const requestId = crypto.randomUUID()
  const twice = await Promise.all([quiz.make({ requestId, ...DRAFT }), quiz.make({ requestId, ...DRAFT })])
  assert.equal(twice[0].body.id, twice[1].body.id)
  const first = await quiz.open()
  await later(quiz.id, 2)
  const second = await quiz.open()
  assert.equal(first.code, second.code)
  assert.ok(second.secondsLeft <= 480)
  assert.equal((await quiz.laptop.send('DELETE', `/api/quizzes/${quiz.id}`)).status, 409, 'a quiz with answers stays')
  assert.equal((await quiz.laptop.send('DELETE', `/api/quizzes/${twice[0].body.id}`)).status, 200)
  assert.equal((await quiz.laptop.send('GET', `/api/quizzes/${twice[0].body.id}`)).status, 404)
})

test('the teacher sees who attendance did not count', async () => {
  const quiz = await newQuiz()
  assert.equal((await quiz.student('student')).inRoom, null, 'nobody took attendance')
  const round = (await quiz.laptop.send<{ id: number }>('POST', `/api/classes/${quiz.classId}/rounds`)).body.id
  const { id } = await quiz.student('student')
  await quiz.laptop.send('POST', `/api/rounds/${round}/students/${id}`, { present: true })
  assert.equal((await quiz.student('student')).inRoom, true)
  assert.equal((await quiz.student('student-2')).inRoom, false)
  await db.query("update rounds set started_at = now() - interval '5 hours'")
  assert.equal((await quiz.student('student')).inRoom, null, 'that was another lesson')
})

test('nobody sees or changes what is not theirs', async () => {
  const quiz = await newQuiz()
  const [student, stranger, other, clerk] = await Promise.all(['student', 'visitor', 'other-teacher', 'exam-clerk'].map(browserOf))
  const path = `/api/quizzes/${quiz.id}`
  for (const [browser, status] of [[student, 403], [clerk, 403], [other, 404], [new Browser(), 401]] as const) {
    assert.equal((await browser.send('GET', path)).status, status)
    assert.equal((await browser.send('POST', `${path}/open`)).status, status)
    assert.equal((await browser.send('POST', `${path}/close`)).status, status)
    assert.equal((await browser.send('DELETE', path)).status, status)
  }
  assert.equal((await other.send('POST', `/api/classes/${quiz.classId}/quizzes`, { requestId: crypto.randomUUID(), ...DRAFT })).status, 404)
  assert.equal((await stranger.getReady(quiz.id)).status, 404)
  assert.deepEqual(await stranger.own(), [])
  assert.equal((await student.send('GET', `/api/quiz/${quiz.id}/result`)).status, 404)
  assert.equal((await quiz.look()).state, 'ready')

  // Somebody who got the quiz but never handed in does not see the right answers either.
  await student.getReady(quiz.id)
  await quiz.open()
  await quiz.close()
  assert.equal((await student.send('GET', `/api/quiz/${quiz.id}/result`)).status, 404)
  assert.ok(!JSON.stringify(await student.own()).includes('root'))
})

test('wrong forms and strange answers are refused with words that help', async () => {
  const quiz = await newQuiz()
  const [good] = DRAFT.questions
  const forms: [body: object, field: string | undefined][] = [
    [{ title: '' }, 'title'],
    [{ title: 'x'.repeat(61) }, 'title'],
    [{ minutes: 0 }, 'minutes'],
    [{ minutes: 2.5 }, 'minutes'],
    [{ questions: [] }, undefined],
    [{ questions: Array(16).fill(good) }, undefined],
    [{ questions: [good, { ...good, text: ' ' }] }, 'question 1'],
    [{ questions: [{ ...good, options: ['One', ' '] }] }, 'question 0'],
    [{ questions: [{ ...good, options: ['One', 'One'] }] }, 'question 0'],
    [{ questions: [{ ...good, right: 3 }] }, 'question 0'],
    [{ questions: [{ ...good, options: ['One', '', 'Two'], right: 1 }] }, 'question 0'],
    [{ questions: [null] }, 'question 0'],
  ]
  for (const [body, field] of forms) {
    const answer = await quiz.make({ requestId: crypto.randomUUID(), ...DRAFT, ...body })
    assert.deepEqual([answer.status, answer.body.field], [400, field], JSON.stringify(body).slice(0, 80))
  }
  // Empty boxes disappear, and the right answer moves along.
  const gaps = await quiz.make({ requestId: crypto.randomUUID(), ...DRAFT, questions: [{ ...good, options: ['', 'One', '', 'Two'], right: 3 }] })
  const saved = (await quiz.laptop.send<Quiz>('GET', `/api/quizzes/${gaps.body.id}`)).body
  assert.deepEqual(saved.questions, [{ text: good.text, options: ['One', 'Two'], right: 1 }])

  const phone = await browserOf('student')
  const { ticket } = (await phone.getReady(quiz.id)).body
  await quiz.open()
  for (const answers of [[0], [0, 1, 0], [0, 2], [0, -1], [0, '1'], 'all right']) {
    assert.equal((await phone.handIn(ticket, answers as Answers)).status, 400, JSON.stringify(answers))
  }
  assert.equal((await phone.handIn('nonsense', [0, 1])).status, 400)
  assert.equal((await phone.handIn('0'.repeat(32), [0, 1])).status, 404)
  assert.equal((await phone.handIn(ticket, [null, null], { online: -5, away: 1e9, typed: 'yes' })).status, 200)
  const { score, online, away, typed } = await quiz.student('student')
  assert.deepEqual([score, online, away, typed], [0, 0, 0, false])
})
