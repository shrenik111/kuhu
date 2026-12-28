import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { showCode, withCheck } from '../../shared/src/code.ts'
import { DEMO_PASSWORD } from '../../shared/src/demo.ts'
import type { FindAnswer, NoticeCard, OfficeNotice, PublicNotice } from '../../shared/src/types.ts'
import { makeApp } from '../src/app.ts'
import { openDb, type Db } from '../src/db.ts'
import { addSamples } from '../src/seed.ts'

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

interface Answer<T> {
  status: number
  body: T & { message?: string; field?: string }
}

async function call<T = object>(method: string, path: string, body?: unknown, cookie = ''): Promise<Answer<T>> {
  const response = await fetch(address + path, {
    method,
    headers: { 'content-type': 'application/json', cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

const cookies = new Map<string, string>()
async function as(login: string) {
  if (!cookies.has(login)) {
    const response = await fetch(`${address}/api/session`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ login, password: DEMO_PASSWORD }),
    })
    assert.equal(response.status, 200)
    cookies.set(login, response.headers.get('set-cookie')!.split(';')[0])
  }
  const cookie = cookies.get(login)!
  return {
    get: <T>(path: string) => call<T>('GET', `/api/office${path}`, undefined, cookie),
    post: <T>(path: string, body: unknown = {}) => call<T>('POST', `/api/office${path}`, body, cookie),
  }
}

const text = (title: string) => ({ en: { title, body: `${title}. Please read this carefully.` } })

async function newNotice(title: string): Promise<string> {
  const clerk = await as('exam-clerk')
  const sent = await clerk.post<{ code: string }>('/notices', { requestId: randomUUID(), text: text(title) })
  assert.equal(sent.status, 201)
  return sent.body.code
}

const see = (code: string) => call<PublicNotice>('GET', `/api/notices/${code}`)

test('a notice is hidden until a second person approves it', async () => {
  const code = await newNotice('Library closes early on Friday')
  assert.equal((await see(code)).status, 404)

  const clerk = await as('exam-clerk')
  assert.equal((await clerk.post(`/notices/${code}/approve`, { number: 1 })).status, 403)
  assert.equal((await see(code)).status, 404)

  const head = await as('exam-head')
  assert.equal((await head.post(`/notices/${code}/approve`, { number: 1 })).status, 200)
  const seen = await see(showCode(code).toLowerCase())
  assert.equal(seen.status, 200)
  assert.equal(seen.body.state, 'real')
  assert.equal(seen.body.office, 'Exam Branch')
  assert.equal(seen.body.text.en.title, 'Library closes early on Friday')
})

test('an approver cannot approve their own notice', async () => {
  const head = await as('exam-head')
  const sent = await head.post<{ code: string }>('/notices', { requestId: randomUUID(), text: text('Written by the head') })
  const answer = await head.post(`/notices/${sent.body.code}/approve`, { number: 1 })
  assert.equal(answer.status, 403)
  assert.match(answer.body.message!, /someone else/)
})

test('the database itself refuses a notice approved by its writer', async () => {
  const code = await newNotice('Straight to the database')
  await assert.rejects(
    db.query(
      `update versions set state = 'approved', decided_by = written_by, decided_at = now()
       where notice_id = (select id from notices where code = $1)`,
      [code],
    ),
  )
})

test('pressing Send twice makes one notice', async () => {
  const clerk = await as('exam-clerk')
  const form = { requestId: randomUUID(), text: text('Pressed twice') }
  const answers = await Promise.all(Array.from({ length: 6 }, () => clerk.post<{ code: string }>('/notices', form)))
  assert.equal(new Set(answers.map((answer) => answer.body.code)).size, 1)
  const list = await clerk.get<OfficeNotice[]>('/notices')
  assert.equal((list.body as OfficeNotice[]).filter((notice) => notice.latest.text.en.title === 'Pressed twice').length, 1)
})

test('when two people decide at the same moment, only one decision counts', async () => {
  const head = await as('exam-head')
  const admin = await as('admin')
  for (let round = 0; round < 5; round++) {
    const code = await newNotice(`Race number ${round}`)
    const answers = await Promise.all([
      head.post(`/notices/${code}/approve`, { number: 1 }),
      admin.post(`/notices/${code}/send-back`, { number: 1, note: 'Please add the room number.' }),
      head.post(`/notices/${code}/approve`, { number: 1 }),
      admin.post(`/notices/${code}/approve`, { number: 1 }),
    ])
    assert.deepEqual(answers.map((answer) => answer.status).sort(), [200, 409, 409, 409])
  }
})

test('two changes sent at the same moment leave one waiting', async () => {
  const code = await newNotice('Sports day on Saturday')
  await (await as('exam-head')).post(`/notices/${code}/approve`, { number: 1 })
  const clerk = await as('exam-clerk')
  const head = await as('exam-head')
  const answers = await Promise.all([
    clerk.post(`/notices/${code}/change`, { text: text('Sports day on Sunday') }),
    head.post(`/notices/${code}/change`, { text: text('Sports day on Monday') }),
  ])
  assert.deepEqual(answers.map((answer) => answer.status).sort(), [200, 409])
})

test('a change shows only after approval, and the old words are kept', async () => {
  const code = await newNotice('Fees due on 5 January')
  const clerk = await as('exam-clerk')
  const head = await as('exam-head')
  await head.post(`/notices/${code}/approve`, { number: 1 })
  await clerk.post(`/notices/${code}/change`, { text: text('Fees due on 9 January') })
  assert.equal((await see(code)).body.text.en.title, 'Fees due on 5 January')
  // The approver gets both, to see what is about to change.
  const row = ((await head.get<OfficeNotice[]>('/notices')).body as OfficeNotice[]).find((notice) => notice.code === code)!
  assert.deepEqual([row.live?.en.title, row.latest.text.en.title], ['Fees due on 5 January', 'Fees due on 9 January'])

  await head.post(`/notices/${code}/approve`, { number: 2 })
  const seen = (await see(code)).body
  assert.equal(seen.state, 'changed')
  assert.equal(seen.text.en.title, 'Fees due on 9 January')
  assert.deepEqual(seen.earlier.map((version) => version.text.en.title), ['Fees due on 5 January'])
})

test('nobody can approve words they have not seen', async () => {
  const code = await newNotice('First words')
  const clerk = await as('exam-clerk')
  const head = await as('exam-head')
  await head.post(`/notices/${code}/send-back`, { number: 1, note: 'Please add the date.' })
  await clerk.post(`/notices/${code}/change`, { text: text('Second words') })
  assert.equal((await head.post(`/notices/${code}/approve`, { number: 1 })).status, 409)
  assert.equal((await head.post(`/notices/${code}/approve`, { number: 2 })).status, 200)
})

test('a decision without a real version number is refused', async () => {
  const head = await as('exam-head')
  for (const number of [undefined, null, 'x', 1.5, 0, 1e12]) {
    assert.equal((await head.post('/notices/E5HT6V8N/approve', { number })).status, 400)
  }
})

test('a withdrawn notice shows its reason and cannot be changed or approved', async () => {
  const code = await newNotice('Holiday on Tuesday')
  const clerk = await as('exam-clerk')
  const head = await as('exam-head')
  assert.equal((await head.post(`/notices/${code}/withdraw`, { reason: 'Not live yet' })).status, 409)
  await head.post(`/notices/${code}/approve`, { number: 1 })
  await clerk.post(`/notices/${code}/change`, { text: text('Holiday on Wednesday') })
  assert.equal((await clerk.post(`/notices/${code}/withdraw`, { reason: 'Clerks cannot do this' })).status, 403)
  assert.equal((await head.post(`/notices/${code}/withdraw`, { reason: 'The holiday was cancelled.' })).status, 200)
  assert.equal((await head.post(`/notices/${code}/approve`, { number: 2 })).status, 409)
  assert.equal((await clerk.post(`/notices/${code}/change`, { text: text('Holiday again') })).status, 409)

  const seen = (await see(code)).body
  assert.equal(seen.state, 'withdrawn')
  assert.equal(seen.withdrawReason, 'The holiday was cancelled.')

  assert.equal((await (await as('admin')).post(`/notices/${code}/restore`)).status, 200)
  assert.equal((await see(code)).body.state, 'real')
})

test('one office cannot touch the notices of another', async () => {
  const code = await newNotice('Exam Branch only')
  const other = await as('bus-head')
  assert.equal((await other.post(`/notices/${code}/approve`, { number: 1 })).status, 404)
  assert.equal((await other.get(`/notices/${code}/log`)).status, 404)
  const list = (await other.get<OfficeNotice[]>('/notices')).body as OfficeNotice[]
  assert.ok(list.every((notice) => notice.office === 'Transport Office'))
})

test('students and visitors cannot reach the office pages', async () => {
  assert.equal((await (await as('student')).get('/notices')).status, 403)
  assert.equal((await call('GET', '/api/office/notices')).status, 401)
})

test('a missing title points at the field to fix', async () => {
  const clerk = await as('exam-clerk')
  const answer = await clerk.post('/notices', { requestId: randomUUID(), text: { en: { title: '', body: 'Some words here.' } } })
  assert.equal(answer.status, 400)
  assert.equal(answer.body.field, 'en.title')
})

test('a mistyped code is different from an unknown one', async () => {
  assert.equal((await see('K7QX2M00')).status, 400)
  assert.equal((await see(withCheck('ZZZZZZ'))).status, 404)
})

test('the front page shows live and withdrawn notices, never waiting ones', async () => {
  const { body } = await call<NoticeCard[]>('GET', '/api/notices')
  const titles = (body as NoticeCard[]).map((card) => card.title)
  assert.ok(titles.length > 0)
  assert.ok(!titles.includes('Hall tickets are ready from 13 January'))
})

test('a phone can ask how the notices it has checked are now', async () => {
  const clerk = await as('exam-clerk')
  const head = await as('exam-head')
  const code = await newNotice('Bring your own calculator to the exam')
  const waiting = await newNotice('Nobody has approved this one')
  await head.post(`/notices/${code}/approve`, { number: 1 })
  const ask = async (codes: string) => (await call<NoticeCard[]>('GET', `/api/notices?codes=${codes}`)).body as NoticeCard[]

  // Mistyped, unknown and waiting notices are left out.
  const before = await ask([code, 'nonsense', withCheck('ZZZZZZ'), waiting].join())
  assert.deepEqual(before.map((card) => [card.code, card.number, card.state]), [[code, 1, 'real']])

  await clerk.post(`/notices/${code}/change`, { text: text('Calculators are not allowed in the exam') })
  assert.equal((await ask(code))[0].number, 1)
  await head.post(`/notices/${code}/approve`, { number: 2 })
  assert.deepEqual((await ask(code)).map((card) => [card.number, card.state]), [[2, 'changed']])
  assert.deepEqual(await ask(''), [])
})

test('a pasted message leads to its notice, in the right language', async () => {
  const find = async (message: string) => (await call<FindAnswer>('POST', '/api/notices/find', { message })).body as FindAnswer
  const real = await see(withCheck('K7QX2M'))

  const english = await find(`Dear all\n${real.body.text.en.title}\n${real.body.text.en.body.replace('18', '25')}`)
  assert.equal(english.notice?.code, real.body.code)
  const telugu = await find(real.body.text.te!.body)
  assert.deepEqual([telugu.notice?.code, telugu.notice && telugu.lang], [real.body.code, 'te'])
  const byLink = await find(`Is this true? https://kuhu.example/n/${real.body.code}`)
  assert.equal(byLink.notice?.code, real.body.code)

  const borrowed = await find(`Everyone must pay a development fee of 5000 rupees at the counter. Code ${showCode(real.body.code)}`)
  assert.equal(borrowed.notice?.code, real.body.code)

  const fake = await find('The college is closed until 10 January because of the cyclone. By order of the Principal.')
  assert.equal(fake.notice, null)
})

test('a pasted message never leads to a notice that is still waiting', async () => {
  const code = await newNotice('Secret plan for the annual day drone show')
  const message = 'Secret plan for the annual day drone show. Please read this carefully.'
  const { body } = await call<FindAnswer>('POST', '/api/notices/find', { message: `${message} ${code}` })
  assert.equal((body as FindAnswer).notice, null)
})

test('an empty or endless message is refused', async () => {
  assert.equal((await call('POST', '/api/notices/find', { message: ' ' })).status, 400)
  assert.equal((await call('POST', '/api/notices/find', { message: 'a '.repeat(5000) })).status, 400)
})

test('an office list stays short, and what waits is never cut off', async () => {
  const waiting = await newNotice('Waits behind three hundred newer notices')
  await db.query(`
    with new as (
      insert into notices (code, tones, office_id, request_id, live_version)
      select 'many' || n, '', p.office_id, gen_random_uuid(), 1 from generate_series(1, 300) n, people p where p.login = 'exam-clerk'
      returning id)
    insert into versions (notice_id, number, text, state, written_by, decided_by, decided_at, created_at)
    select new.id, 1, '{"en": {"title": "One of many", "body": "It is newer."}}', 'approved', w.id, h.id, now(), now() + interval '1 minute'
    from new, people w, people h where w.login = 'exam-clerk' and h.login = 'exam-head'`)
  const { body: list } = await (await as('exam-clerk')).get<OfficeNotice[]>('/notices')
  await db.query("delete from notices where code like 'many%'")
  assert.equal(list.length, 300)
  assert.ok(list.some(({ code }) => code === waiting))
})

test('strange input gets a clear answer and never breaks anything', async () => {
  // A broken address, and characters that Postgres refuses.
  assert.equal((await call('GET', '/api/notices/%E0%A4%A')).status, 400)
  assert.equal((await call('POST', '/api/session', { login: 'admin\u0000 or somebody', password: 'x' })).status, 401)
  assert.equal((await call('POST', '/api/questions', { message: 'Is the canteen really closed\u0000 today?', office: 2 ** 31 })).status, 400)

  const clerk = await as('exam-clerk')
  const body = 'Half an emoji \ud83c and a\u0007 bell are taken out.'
  const sent = await clerk.post<{ code: string }>('/notices', { requestId: randomUUID(), text: { en: { title: '“Kuhu Day”\u0000', body } } })
  const notice = (await clerk.get<OfficeNotice[]>('/notices')).body.find(({ code }) => code === sent.body.code)!
  assert.deepEqual(notice.latest.text.en, { title: '“Kuhu Day”', body: 'Half an emoji  and a bell are taken out.' })
})

test('the log keeps every step', async () => {
  const code = await newNotice('Logged from start to end')
  const head = await as('exam-head')
  await head.post(`/notices/${code}/approve`, { number: 1 })
  await head.post(`/notices/${code}/withdraw`, { reason: 'Posted by mistake.' })
  const log = (await head.get<{ who: string; action: string }[]>(`/notices/${code}/log`)).body as { who: string; action: string }[]
  assert.deepEqual(log.map((line) => `${line.who} ${line.action}`), ['Suresh N withdrew', 'Suresh N approved', 'Kavya R wrote'])
})

test('guessing passwords is stopped after ten tries', async () => {
  const guess = () => call('POST', '/api/session', { login: 'hostel-head', password: 'wrong' })
  for (let i = 0; i < 10; i++) assert.equal((await guess()).status, 401)
  assert.equal((await guess()).status, 429)
  // The same address can still sign in to other accounts.
  const other = await call('POST', '/api/session', { login: 'hostel-clerk', password: DEMO_PASSWORD })
  assert.equal(other.status, 200)
})

test('a student cannot lock a teacher out by typing wrong passwords', async () => {
  const signIn = (password: string, cookie = '', login = 'teacher') =>
    fetch(`${address}/api/session`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ login, password }),
    })
  const cookiesOf = (response: Response) => response.headers.getSetCookie().map((line) => line.split(';')[0]).join('; ')
  const laptop = cookiesOf(await signIn(DEMO_PASSWORD))
  for (let i = 0; i < 10; i++) assert.equal((await signIn('wrong')).status, 401)

  assert.equal((await signIn(DEMO_PASSWORD)).status, 429)
  assert.equal((await signIn(DEMO_PASSWORD, laptop)).status, 200)
  // A made-up stamp does not help, and neither does one from another person.
  assert.equal((await signIn(DEMO_PASSWORD, `kuhu_device=${'0'.repeat(64)}`)).status, 429)
  assert.equal((await signIn(DEMO_PASSWORD, cookiesOf(await signIn(DEMO_PASSWORD, '', 'student')))).status, 429)
  // Her own laptop gets ten tries as well, and no more.
  for (let i = 0; i < 10; i++) assert.equal((await signIn('wrong', laptop)).status, 401)
  assert.equal((await signIn(DEMO_PASSWORD, laptop)).status, 429)
})
