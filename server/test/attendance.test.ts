import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, test } from 'node:test'
import { EVERY_SECONDS, LIVES_SECONDS, NEEDED, WITHIN, makeRoomCode } from '../../shared/src/attendance.ts'
import { DEMO_CLASS, DEMO_PASSWORD, DEMO_PEOPLE } from '../../shared/src/demo.ts'
import type { ClassCard, HereAnswer, OwnRound, Round, RoundStudent } from '../../shared/src/types.ts'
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
  await db.query('delete from rounds')
})

after(async () => {
  stop()
  await db.close()
})

/** One browser: it keeps its cookies, like a real phone or laptop. */
class Browser {
  cookies = new Map<string, string>()

  async send<T = object>(method: string, path: string, body?: unknown): Promise<{ status: number; body: T & { message: string } }> {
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

  hear = (code: string) => this.send<HereAnswer>('POST', '/api/here', { code })
}

const browserOf = (login: string) => new Browser().signIn(login)

/** A teacher with a running round, and some handy steps. */
async function startClass(teacher?: Browser) {
  const laptop = teacher ?? (await browserOf('teacher'))
  const classes = (await laptop.send<ClassCard[]>('GET', '/api/classes')).body as ClassCard[]
  const start = await laptop.send<{ id: number }>('POST', `/api/classes/${classes[0].id}/rounds`)
  const id = start.body.id
  return {
    laptop,
    id,
    classId: classes[0].id,
    /** Plays the next chirp. Time is moved on first, so the test does not have to wait. */
    async chirp() {
      await older(id, EVERY_SECONDS)
      const answer = await laptop.send<{ code: string; number: number }>('POST', `/api/rounds/${id}/chirp`)
      assert.equal(answer.status, 200, answer.body.message)
      return answer.body.code
    },
    look: async () => (await laptop.send<Round>('GET', `/api/rounds/${id}`)).body as Round,
    async student(login: string): Promise<RoundStudent> {
      const name = DEMO_PEOPLE.find((person) => person.login === login)!.name
      return (await this.look()).students.find((student) => student.name === name)!
    },
  }
}

/** Makes every chirp of a round older, as if some seconds had passed. */
const older = (round: number, seconds: number) =>
  db.query('update round_chirps set played_at = played_at - make_interval(secs => $2::int) where round_id = $1', [round, seconds])

test('a phone that hears three different chirps is counted', async () => {
  const room = await startClass()
  const phone = await browserOf('student')
  for (let i = 1; i <= NEEDED; i++) {
    const { status, body } = await phone.hear(await room.chirp())
    assert.equal(status, 200)
    assert.deepEqual([body.className, body.heard, body.present], [DEMO_CLASS.name, i, i === NEEDED])
  }
  const arjun = await room.student('student')
  assert.deepEqual([arjun.present, arjun.heard, arjun.byHand, arjun.newPhone], [true, 3, null, false])
  assert.equal((await room.look()).students.filter((student) => student.present).length, 1)
})

test('the same chirp again and again counts once', async () => {
  const room = await startClass()
  const phone = await browserOf('student')
  const code = await room.chirp()
  const answers = await Promise.all(Array.from({ length: 8 }, () => phone.hear(code)))
  assert.ok(answers.every((answer) => answer.status === 200 && answer.body.heard === 1 && !answer.body.present))
})

test('three chirps reported at the same moment are all kept', async () => {
  const room = await startClass()
  const phone = await browserOf('student')
  await phone.hear(await room.chirp())
  // Two codes can be alive together. Both reports arrive at once.
  const second = await room.chirp()
  const third = await room.chirp()
  await older(room.id, -EVERY_SECONDS)
  await Promise.all([phone.hear(second), phone.hear(third)])
  assert.equal((await room.student('student')).present, true)
})

test('a recording comes too late', async () => {
  const room = await startClass()
  const friend = await browserOf('student-2')
  const code = await room.chirp()
  await older(room.id, LIVES_SECONDS)
  const { status, body } = await friend.hear(code)
  assert.equal(status, 410)
  assert.match(body.message, /too old/)
  assert.equal((await room.student('student-2')).heard, 0)
})

test('single chirps that slip through a call now and then are not enough', async () => {
  const room = await startClass()
  const friend = await browserOf('student-3')
  // Seven chirps apart, three times. Without the "close together" rule this would count.
  for (let i = 1; i <= 2 * WITHIN + 3; i++) {
    const code = await room.chirp()
    if (i % (WITHIN + 1) === 1) await friend.hear(code)
  }
  const student = await room.student('student-3')
  assert.deepEqual([student.heard, student.present], [3, false])
})

test('missing half of the chirps in a noisy room is fine', async () => {
  const room = await startClass()
  const phone = await browserOf('student-3')
  let last
  for (let i = 1; i <= 5; i++) {
    const code = await room.chirp()
    if (i % 2 === 1) last = await phone.hear(code)
  }
  assert.equal(last!.body.present, true)
})

test('one phone cannot count for a friend as well', async () => {
  const room = await startClass()
  const phone = await browserOf('student')
  for (let i = 0; i < NEEDED; i++) await phone.hear(await room.chirp())

  await phone.send('DELETE', '/api/session')
  await phone.signIn('student-2')
  const { status, body } = await phone.hear(await room.chirp())
  assert.equal(status, 409)
  assert.match(body.message, /already counted for another student/)
  assert.equal((await room.student('student-2')).heard, 0)
  assert.equal((await room.student('student')).present, true)
})

test('two students racing with one phone: only one of them gets it', async () => {
  const room = await startClass()
  const first = await browserOf('student-4')
  const second = await browserOf('student-5')
  const number = 'a'.repeat(32)
  first.cookies.set('kuhu_phone', number)
  second.cookies.set('kuhu_phone', number)
  const code = await room.chirp()
  const answers = await Promise.all([first.hear(code), second.hear(code)])
  assert.deepEqual(answers.map((answer) => answer.status).sort(), [200, 409])
})

test('the teacher sees when a student comes with a phone we do not know', async () => {
  const usual = await browserOf('student-6')
  const first = await startClass()
  await usual.hear(await first.chirp())
  assert.equal((await first.student('student-6')).newPhone, false, 'the first phone of a student is not suspicious')
  await first.laptop.send('POST', `/api/rounds/${first.id}/stop`)

  // Next class: a friend signs in for them, in a private window.
  const next = await startClass(first.laptop)
  assert.notEqual(next.id, first.id)
  await (await browserOf('student-6')).hear(await next.chirp())
  assert.equal((await next.student('student-6')).newPhone, true)

  // When their usual phone also turns up, there is nothing to look at.
  await usual.hear(await next.chirp())
  assert.equal((await next.student('student-6')).newPhone, false)
})

test('students of another class are told so', async () => {
  const room = await startClass()
  const { status, body } = await (await browserOf('visitor')).hear(await room.chirp())
  assert.equal(status, 403)
  assert.match(body.message, /not on its list/)
})

test('made-up codes, notice codes and visitors get nowhere', async () => {
  await startClass()
  const phone = await browserOf('student')
  assert.equal((await phone.hear(makeRoomCode())).status, 404)
  assert.equal((await phone.hear('K7QX2MD5')).status, 400)
  assert.equal((await phone.hear('')).status, 400)
  assert.equal((await new Browser().hear(makeRoomCode())).status, 401)
  assert.equal((await (await browserOf('teacher')).hear(makeRoomCode())).status, 403)
})

test('guessing codes is stopped after a minute full of tries', async () => {
  const phone = await browserOf('student-7')
  const answers = await Promise.all(Array.from({ length: 61 }, () => phone.hear(makeRoomCode())))
  assert.equal(answers.filter((answer) => answer.status === 429).length, 1)
})

test('pressing Start twice, or in two windows, gives one round', async () => {
  const laptop = await browserOf('teacher')
  const [data] = (await laptop.send<ClassCard[]>('GET', '/api/classes')).body as ClassCard[]
  const starts = await Promise.all(Array.from({ length: 5 }, () => laptop.send<{ id: number }>('POST', `/api/classes/${data.id}/rounds`)))
  assert.equal(new Set(starts.map((start) => start.body.id)).size, 1)
})

test('two windows cannot play the same round over each other', async () => {
  const room = await startClass()
  const answers = await Promise.all(Array.from({ length: 5 }, () => room.laptop.send('POST', `/api/rounds/${room.id}/chirp`)))
  assert.deepEqual(answers.map((answer) => answer.status).sort(), [200, 409, 409, 409, 409])
  assert.match(answers.find((answer) => answer.status === 409)!.body.message, /another window/)
})

test('after Stop there are no new chirps, but the last one still counts', async () => {
  const room = await startClass()
  const phone = await browserOf('student')
  await phone.hear(await room.chirp())
  await phone.hear(await room.chirp())
  const last = await room.chirp()
  const stopped = await room.laptop.send<Round>('POST', `/api/rounds/${room.id}/stop`)
  assert.equal(stopped.body.secondsLeft, 0)
  assert.equal((await room.laptop.send('POST', `/api/rounds/${room.id}/chirp`)).status, 410)
  assert.equal((await phone.hear(last)).body.present, true)
})

test('latecomers can still be counted, but not a day later', async () => {
  const room = await startClass()
  await room.laptop.send('POST', `/api/rounds/${room.id}/stop`)
  const more = await room.laptop.send<Round>('POST', `/api/rounds/${room.id}/more`)
  assert.ok(more.body.secondsLeft > 100)
  await room.chirp()

  await db.query("update rounds set started_at = now() - interval '1 day', open_until = now() - interval '1 day' where id = $1", [room.id])
  assert.equal((await room.laptop.send('POST', `/api/rounds/${room.id}/more`)).status, 409)
})

test('the teacher has the last word, and every decision is kept', async () => {
  const room = await startClass()
  const phone = await browserOf('student')
  for (let i = 0; i < NEEDED; i++) await phone.hear(await room.chirp())
  const arjun = await room.student('student')
  const diya = await room.student('student-2')

  // Arjun's phone is here, but Arjun is not. Diya is here, but her phone has no power.
  await room.laptop.send('POST', `/api/rounds/${room.id}/students/${arjun.id}`, { present: false })
  const { body } = await room.laptop.send<Round>('POST', `/api/rounds/${room.id}/students/${diya.id}`, { present: true })
  const now = (id: number) => body.students.find((student) => student.id === id)!
  assert.deepEqual([now(arjun.id).present, now(arjun.id).byHand], [false, 'Meera V'])
  assert.deepEqual([now(diya.id).present, now(diya.id).byHand], [true, 'Meera V'])

  // More chirps do not overrule the teacher, and the phone says so. Only the teacher can change it.
  const answer = await phone.hear(await room.chirp())
  assert.equal(answer.status, 409)
  assert.match(answer.body.message, /marked you as not here/)
  assert.equal((await room.student('student')).present, false)
  await room.laptop.send('POST', `/api/rounds/${room.id}/students/${arjun.id}`, { present: true })
  assert.equal((await room.student('student')).present, true)
  const kept = await db.query('select present from round_fixes where round_id = $1 and person_id = $2 order by id', [room.id, arjun.id])
  assert.deepEqual(kept, [{ present: false }, { present: true }])
})

test('a student marked by hand is counted at the first chirp', async () => {
  const room = await startClass()
  const diya = await room.student('student-2')
  await room.laptop.send('POST', `/api/rounds/${room.id}/students/${diya.id}`, { present: true })
  const { body } = await (await browserOf('student-2')).hear(await room.chirp())
  assert.deepEqual([body.present, body.heard], [true, NEEDED])
})

test('students see their own record, and nobody else’s', async () => {
  const room = await startClass()
  const phone = await browserOf('student')
  const own = async (browser: Browser) => (await browser.send<OwnRound[]>('GET', '/api/here')).body as OwnRound[]
  assert.deepEqual((await own(phone)).map((round) => [round.id, round.className, round.open, round.present]), [[room.id, DEMO_CLASS.name, true, false]])
  for (let i = 0; i < NEEDED; i++) await phone.hear(await room.chirp())
  await room.laptop.send('POST', `/api/rounds/${room.id}/stop`)
  assert.deepEqual((await own(phone)).map((round) => [round.id, round.open, round.present]), [[room.id, false, true]])
  assert.deepEqual((await own(await browserOf('student-2'))).map((round) => round.present), [false])
  assert.deepEqual(await own(await browserOf('visitor')), [])
  assert.equal((await new Browser().send('GET', '/api/here')).status, 401)
  assert.equal((await room.laptop.send('GET', '/api/here')).status, 403)
})

test('the teacher sees whose phone is listening, also when it hears nothing', async () => {
  const room = await startClass()
  const friend = await browserOf('student-8')
  assert.equal((await room.student('student-8')).listening, null)
  const answer = await friend.send<OwnRound[]>('POST', '/api/here/listening')
  assert.equal((answer.body as OwnRound[])[0].open, true)
  const now = await room.student('student-8')
  assert.deepEqual([now.listening, now.heard, now.present], ['now', 0, false])

  await db.query("update round_listeners set last_seen = last_seen - interval '1 minute'")
  assert.equal((await room.student('student-8')).listening, 'before')

  // Without a running round there is nothing to note.
  await room.laptop.send('POST', `/api/rounds/${room.id}/stop`)
  await (await browserOf('student-9')).send('POST', '/api/here/listening')
  assert.equal((await room.student('student-9')).listening, null)
  assert.equal((await new Browser().send('POST', '/api/here/listening')).status, 401)
})

test('someone who is not in the class cannot be marked', async () => {
  const room = await startClass()
  const [visitor] = await db.query<{ id: number }>("select id from people where login = 'visitor'")
  assert.equal((await room.laptop.send('POST', `/api/rounds/${room.id}/students/${visitor.id}`, { present: true })).status, 404)
  const arjun = await room.student('student')
  assert.equal((await room.laptop.send('POST', `/api/rounds/${room.id}/students/${arjun.id}`, { present: 'yes' })).status, 400)
})

test('the head count is saved, and nonsense is refused', async () => {
  const room = await startClass()
  assert.equal((await room.laptop.send<Round>('POST', `/api/rounds/${room.id}/heads`, { heads: 11 })).body.heads, 11)
  for (const heads of [-1, 2.5, 'many', null, 99999]) {
    assert.equal((await room.laptop.send('POST', `/api/rounds/${room.id}/heads`, { heads })).status, 400, `${heads}`)
  }
  assert.equal((await room.look()).heads, 11)
})

test('a class belongs to its teacher, and the admin can help', async () => {
  const room = await startClass()
  const other = await browserOf('other-teacher')
  const arjun = await room.student('student')
  const steps: [string, string, unknown?][] = [
    ['GET', `/api/rounds/${room.id}`],
    ['POST', `/api/rounds/${room.id}/chirp`],
    ['POST', `/api/rounds/${room.id}/stop`],
    ['POST', `/api/rounds/${room.id}/more`],
    ['POST', `/api/rounds/${room.id}/heads`, { heads: 3 }],
    ['POST', `/api/rounds/${room.id}/students/${arjun.id}`, { present: true }],
    ['POST', `/api/classes/${room.classId}/rounds`],
  ]
  const student = await browserOf('student')
  const clerk = await browserOf('exam-clerk')
  for (const [method, path, body] of steps) {
    assert.equal((await other.send(method, path, body)).status, 404, `another teacher: ${method} ${path}`)
    assert.equal((await student.send(method, path, body)).status, 403, `a student: ${method} ${path}`)
    assert.equal((await clerk.send(method, path, body)).status, 403, `a clerk: ${method} ${path}`)
    assert.equal((await new Browser().send(method, path, body)).status, 401, `nobody: ${method} ${path}`)
  }
  assert.deepEqual(((await other.send<ClassCard[]>('GET', '/api/classes')).body as ClassCard[]).map((each) => each.name), ['Physics'])

  const admin = await browserOf('admin')
  assert.equal(((await admin.send<ClassCard[]>('GET', '/api/classes')).body as ClassCard[]).length, 2)
  assert.equal((await admin.send('POST', `/api/rounds/${room.id}/students/${arjun.id}`, { present: true })).status, 200)
})

test('the class page counts the latest rounds', async () => {
  const room = await startClass()
  const phone = await browserOf('student')
  for (let i = 0; i < NEEDED; i++) await phone.hear(await room.chirp())
  await room.laptop.send('POST', `/api/rounds/${room.id}/students/${(await room.student('student-2')).id}`, { present: true })
  const [card] = (await room.laptop.send<ClassCard[]>('GET', '/api/classes')).body as ClassCard[]
  assert.equal(card.students, 12)
  assert.deepEqual(card.rounds.map((round) => [round.id, round.present, round.open]), [[room.id, 2, true]])
})

test('no answer to a student or a teacher ever repeats a phone number or a code', async () => {
  const room = await startClass()
  const phone = await browserOf('student')
  const code = await room.chirp()
  const answer = JSON.stringify((await phone.hear(code)).body) + JSON.stringify(await room.look())
  assert.ok(!answer.includes(code))
  assert.ok(!answer.includes(phone.cookies.get('kuhu_phone')!))
  const [saved] = await db.query<{ phone: string }>('select phone from round_phones')
  assert.notEqual(saved.phone, phone.cookies.get('kuhu_phone'))
})

test('strange numbers in the address are refused', async () => {
  const laptop = await browserOf('teacher')
  for (const id of ['0', '-1', 'abc', '1e9', '99999999999', '1;drop']) assert.equal((await laptop.send('GET', `/api/rounds/${id}`)).status, 404)
  assert.equal((await laptop.send('GET', '/api/rounds/999999')).status, 404)
})
