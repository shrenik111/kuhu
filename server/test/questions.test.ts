import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { DEMO_PASSWORD } from '../../shared/src/demo.ts'
import type { AskedMessage, NothingFound, Office, OfficeQuestion, PublicNotice } from '../../shared/src/types.ts'
import { makeApp } from '../src/app.ts'
import { openDb, type Db } from '../src/db.ts'
import { addSamples } from '../src/seed.ts'

// Uses a throwaway database in memory, or a real Postgres when TEST_DATABASE_URL is set.
let db: Db
let address: string
let stop: () => void
let exam: number
let hostel: number

before(async () => {
  db = await openDb(process.env.TEST_DATABASE_URL)
  await addSamples(db)
  const server = makeApp(db).listen(0)
  await new Promise((ready) => server.once('listening', ready))
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  stop = () => server.close()
  const offices = (await call<Office[]>('GET', '/api/offices')).body
  exam = offices.find((office) => office.name === 'Exam Branch')!.id
  hostel = offices.find((office) => office.name === 'Hostel Office')!.id
})

after(async () => {
  stop()
  await db.close()
})

async function call<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: T; cookie: string }> {
  const response = await fetch(address + path, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] ?? '' }
}

// Every pretend phone has its own number, and its own network, so the limits do not mix up the tests.
let phones = 0
function newPhone() {
  const number = ++phones
  const headers = { cookie: `kuhu_phone=${number.toString(16).padStart(32, '0')}`, 'cf-connecting-ip': `10.0.${number >> 8}.${number & 255}` }
  return {
    ask: (message: string, office = exam) => call<AskedMessage>('POST', '/api/questions', { message, office }, headers),
    check: async (message: string) => (await call<Omit<NothingFound, 'notice'> & { notice: PublicNotice | null }>('POST', '/api/notices/find', { message }, headers)).body,
    own: async () => (await call<AskedMessage[]>('GET', '/api/questions', undefined, headers)).body,
  }
}

const cookies = new Map<string, string>()
async function as(login: string) {
  if (!cookies.has(login)) cookies.set(login, (await call('POST', '/api/session', { login, password: DEMO_PASSWORD })).cookie)
  const headers = { cookie: cookies.get(login)! }
  const list = async () => (await call<OfficeQuestion[]>('GET', '/api/office/questions', undefined, headers)).body
  return {
    list,
    find: async (message: string) => (await list()).find((question) => question.message === message),
    act: (id: number, action: string, body: unknown = {}) => call<{ message?: string }>('POST', `/api/office/questions/${id}/${action}`, body, headers),
    write: (title: string, text: string, question?: number) =>
      call<{ code: string }>('POST', '/api/office/notices', { requestId: randomUUID(), text: { en: { title, body: text } }, question }, headers),
    approve: (code: string, number = 1) => call('POST', `/api/office/notices/${code}/approve`, { number }, headers),
  }
}

test('the same message from many people is one question', async () => {
  const message = 'Practical records must be submitted before Wednesday evening at the lab counter.'
  const first = await newPhone().ask(message)
  assert.equal(first.status, 201)
  assert.deepEqual([first.body.state, first.body.people, first.body.mine, first.body.office], ['waiting', 1, true, 'Exam Branch'])

  // Another greeting, stars and a forwarded note: still the same message.
  const second = await newPhone().ask(`Good morning all 🙏\n*${message}*\nPlease share`)
  assert.equal(second.body.people, 2)
  // Somebody who only looks is not counted.
  const asked = (await newPhone().check(`Dear students, ${message}`)).asked!
  assert.deepEqual([asked.people, asked.mine], [2, false])
  // Another day is another message.
  assert.equal((await newPhone().check(message.replace('Wednesday', 'Thursday'))).asked, null)
  assert.equal((await newPhone().ask(message.replace('Wednesday', 'Thursday'))).body.people, 1)
})

test('forty phones at the same moment make one question with forty people', async () => {
  const message = 'The college bus fee goes up by two thousand rupees from tomorrow morning.'
  const answers = await Promise.all(Array.from({ length: 40 }, () => newPhone().ask(message)))
  assert.ok(answers.every((answer) => answer.status === 201))
  const list = (await (await as('exam-head')).list()).filter((question) => question.message === message)
  assert.deepEqual(list.map((question) => question.people), [40])
})

test('one phone counts once, however often it asks', async () => {
  const phone = newPhone()
  const message = 'Everyone has to change the exam hall because of the cricket match.'
  for (let i = 0; i < 8; i++) assert.equal((await phone.ask(message)).status, 201)
  assert.equal((await phone.ask(message)).body.people, 1)
  assert.deepEqual((await phone.own()).map((own) => own.message), [message])
  assert.deepEqual(await newPhone().own(), [])
})

test('an answer reaches everybody with the same message, and can be taken back', async () => {
  const message = 'All second year students have to pay a library deposit by Friday noon.'
  const phone = newPhone()
  await phone.ask(message)
  const clerk = await as('exam-clerk')
  const { id } = (await clerk.find(message))!
  assert.equal((await clerk.act(id, 'deny')).status, 200)
  assert.equal((await phone.own())[0].state, 'denied')
  const seen = (await newPhone().check(`Forwarded many times\n${message}`)).asked!
  assert.equal(seen.state, 'denied')
  assert.ok(seen.answeredAt)

  assert.equal((await clerk.act(id, 'reopen')).status, 200)
  assert.equal((await phone.own())[0].state, 'waiting')
  assert.equal((await clerk.act(id, 'reopen')).status, 409)
})

test('when two people answer at the same moment, only one answer counts', async () => {
  const message = 'The results of the last semester will be read out in the main hall.'
  await newPhone().ask(message)
  const clerk = await as('exam-clerk')
  const head = await as('exam-head')
  const { id } = (await clerk.find(message))!
  const answers = await Promise.all([clerk.act(id, 'deny'), head.act(id, 'dismiss'), clerk.act(id, 'deny'), head.act(id, 'pass', { office: hostel })])
  // The others hear that it is answered, or that it now belongs to another office.
  assert.deepEqual(answers.map((answer) => answer.status === 200), answers.map((answer) => ![404, 409].includes(answer.status)))
  assert.equal(answers.filter((answer) => answer.status === 200).length, 1)
})

test('an office sees only its own questions, and can pass one on', async () => {
  const message = 'Hostel gates will close at eight in the evening from this Saturday.'
  await newPhone().ask(message, exam)
  const clerk = await as('exam-clerk')
  const warden = await as('hostel-head')
  assert.equal(await warden.find(message), undefined)
  const { id } = (await clerk.find(message))!
  assert.equal((await warden.act(id, 'deny')).status, 404)

  assert.equal((await clerk.act(id, 'pass', { office: exam })).status, 409)
  assert.equal((await clerk.act(id, 'pass', { office: 99_999 })).status, 409)
  assert.equal((await clerk.act(id, 'pass', { office: hostel })).status, 200)
  assert.equal(await clerk.find(message), undefined)
  assert.equal((await clerk.act(id, 'deny')).status, 404)
  assert.equal((await warden.find(message))!.passedBy, 'Kavya R, Exam Branch')
  assert.equal((await newPhone().check(message)).asked!.office, 'Hostel Office')
  // The admin sees every office.
  assert.ok(await (await as('admin')).find(message))
})

test('a yes needs a notice, and the notice needs a second person', async () => {
  const message = 'Guys the mid sem lab exam got shifted to the new block, second floor, check before you come.'
  const phone = newPhone()
  await phone.ask(message)
  const clerk = await as('exam-clerk')
  const head = await as('exam-head')
  const { id } = (await clerk.find(message))!
  const { code } = (await clerk.write('Lab exams move to the new block', 'The mid-semester lab exams will be held in the new block, second floor.', id)).body

  // Written, but not approved: the students still wait.
  assert.equal((await clerk.find(message))!.drafted, true)
  assert.equal((await phone.own())[0].state, 'waiting')
  assert.equal((await head.approve(code)).status, 200)
  const own = (await phone.own())[0]
  assert.deepEqual([own.state, own.notice?.code], ['posted', code])
  assert.equal(await clerk.find(message), undefined)
  assert.equal((await clerk.act(id, 'deny')).status, 409)

  // The office used its own words. That must not look as if somebody had changed the message.
  const seen = await newPhone().check(message)
  assert.equal(seen.notice, null)
  assert.equal(seen.asked!.state, 'posted')
})

test('a message that an office has posted needs no question', async () => {
  const text = 'The seminar hall is closed for repairs until the twentieth of January.'
  const phone = newPhone()
  assert.equal((await phone.check(text)).notice, null)
  const { code } = (await (await as('exam-clerk')).write('Seminar hall closed', text)).body
  await (await as('exam-head')).approve(code)
  assert.equal((await phone.ask(text)).status, 409)
  assert.equal((await phone.check(text)).notice?.code, code)
})

test('one phone cannot flood an office', async () => {
  const phone = newPhone()
  const subjects = ['physics', 'chemistry', 'drawing', 'biology', 'history', 'music']
  const answers = []
  for (const subject of subjects) answers.push(await phone.ask(`The ${subject} class test moves to next week, bring two pens and a ruler.`))
  assert.deepEqual(answers.map((answer) => answer.status), [201, 201, 201, 201, 201, 429])

  // A script can send all of them at the same moment. That must not help.
  const script = newPhone()
  const together = await Promise.all(subjects.map((subject) => script.ask(`There is no ${subject} class tomorrow because the teacher is ill.`)))
  assert.deepEqual(together.map((answer) => answer.status).sort(), [201, 201, 201, 201, 201, 429])
})

test('one network cannot pretend to be a crowd', async () => {
  const message = 'The college gives a free laptop to everybody who comes to the main gate tonight.'
  const network = { 'cf-connecting-ip': '10.9.9.9' }
  // Without the number that we give to a phone, every request looks like a new phone.
  const asks = []
  for (let times = 0; times < 21; times++) {
    asks.push(...(await Promise.all(Array.from({ length: 10 }, () => call<AskedMessage>('POST', '/api/questions', { message, office: exam }, network)))))
  }
  assert.equal(asks.filter((answer) => answer.status === 201).length, 200)
  assert.equal((await newPhone().ask(message)).body.people, 201)
})

test('a prankster on the campus Wi-Fi does not hold up a phone that we know', async () => {
  const from = (phone: string) => ({ cookie: `kuhu_phone=${phone.padStart(32, 'a')}`, 'cf-connecting-ip': '10.8.8.8' })
  const ask = (message: string, phone: string) => call<AskedMessage>('POST', '/api/questions', { message, office: exam }, from(phone))
  assert.equal((await ask('The seminar about solar cars moves to the big hall.', '1')).status, 201)
  await db.query("update question_phones set asked_at = now() - interval '2 days' where question_id = (select max(id) from questions)")

  const names = ['Asha', 'Bala', 'Chitra', 'Deepa', 'Esha', 'Farid']
  for (let phone = 0; phone < 29; phone++) {
    assert.equal((await ask(`${names[phone % 6]} told room ${phone} that the lift number ${phone * 7} is broken since yesterday.`, `b${phone}`)).status, 201)
  }
  assert.equal((await ask('Is the swimming pool closed for the whole of next summer?', 'c')).status, 429)
  assert.equal((await ask('Is the swimming pool closed for the whole of next summer?', '1')).status, 201)
})

test('a phone whose questions were jokes has to wait', async () => {
  const phone = newPhone()
  const head = await as('exam-head')
  for (const joke of ['Breaking news: the principal gives free biryani to all sleepy students', 'Urgent: canteen samosas are now part of the final exam syllabus']) {
    await phone.ask(joke)
    await head.act((await head.find(joke))!.id, 'dismiss')
    assert.equal((await phone.own()).find((own) => own.message === joke)!.state, 'dismissed')
  }
  assert.equal((await phone.ask('Is there really a holiday on the ninth of January for everybody?')).status, 429)
})

test('nobody sees what somebody else wrote around the message', async () => {
  const rumour = 'The hostel fee goes up by two thousand rupees from next month and must be paid in cash.'
  const [first, second] = [newPhone(), newPhone()]
  await first.ask(`Hello, I am Anjali from room 214.\n${rumour}\nDo not tell my father that I ask.`)
  // Somebody else has only the message itself, and joins the question.
  const joined = (await second.ask(rumour)).body
  assert.equal(joined.people, 2)
  assert.equal(joined.message, rumour.slice(0, -1))
  assert.equal((await second.own())[0].message, rumour)
  assert.equal((await newPhone().check(rumour)).asked?.message, rumour.slice(0, -1))
  assert.match((await first.own())[0].message, /Anjali/)
})

test('a denied message stays denied with a name in front or words around it', async () => {
  const rumour = 'There is a fine of 900 rupees for every student without a college belt from Wednesday.'
  const phone = newPhone()
  await phone.ask(rumour)
  const head = await as('exam-head')
  await head.act((await head.find(rumour))!.id, 'deny')
  for (const message of [`[26/12, 9:14 pm] Ravi: ${rumour}`, `Is this true?\n${rumour}`, `Got this from my senior: ${rumour} He seems very sure.`]) {
    const { asked } = await newPhone().check(message)
    assert.equal(asked?.state, 'denied', message)
  }
  // We show the words that the office said no to, and nothing else that somebody wrote around them.
  const { asked } = await newPhone().check(`Got this from my senior: ${rumour} The library is open today.`)
  assert.equal(asked?.message, rumour.slice(0, -1))
  for (const other of [rumour.replace('900', '90'), rumour.replace('There is a', 'There is no')]) {
    assert.equal((await newPhone().check(other)).asked, null, other)
  }
})

test('empty, tiny and endless messages and unknown offices are refused', async () => {
  const phone = newPhone()
  assert.equal((await phone.ask('')).status, 400)
  assert.equal((await phone.ask('🙏🙏🙏🙏🙏')).status, 400)
  assert.equal((await phone.ask('exam tomorrow')).status, 400)
  assert.equal((await phone.ask('word '.repeat(2000))).status, 400)
  assert.equal((await phone.ask('a '.repeat(1300))).status, 400)
  assert.equal((await phone.ask('No water in the first year block on the coming Monday.', 99_999)).status, 400)
  assert.equal((await phone.ask('No water in the first year block on the coming Monday.', 'exam' as never)).status, 400)
  assert.equal((await call('GET', '/api/office/questions')).status, 401)
  assert.equal((await call('POST', '/api/office/questions/1/deny', {}, { cookie: (await call('POST', '/api/session', { login: 'student', password: DEMO_PASSWORD })).cookie })).status, 403)
})

test('a question that waits for more than a day is marked as late', async () => {
  const message = 'The swimming pool stays closed for the whole of January, says the sports secretary.'
  const phone = newPhone()
  await phone.ask(message)
  assert.equal((await phone.own())[0].late, false)
  await db.query("update questions set created_at = now() - interval '25 hours' where message = $1", [message])
  assert.equal((await phone.own())[0].late, true)
  assert.equal((await (await as('exam-head')).list())[0].message, message)
})
