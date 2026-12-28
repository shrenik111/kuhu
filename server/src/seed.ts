// Fills the database with our made-up college.

import { withCheck } from '../../shared/src/code.ts'
import { DEMO_CLASS, DEMO_PASSWORD, DEMO_PEOPLE, rollNumber } from '../../shared/src/demo.ts'
import { tonesOf } from '../../shared/src/tones.ts'
import { isDeadlock, type Db } from './db.ts'
import { hashPassword, type Person } from './people.ts'
import { fingerprintOf } from './questions.ts'
import { makeQuiz } from './quiz.ts'
import { SAMPLE_NOTICES } from './sample/notices.ts'
import { SAMPLE_QUESTIONS } from './sample/questions.ts'
import { SAMPLE_QUIZ } from './sample/quiz.ts'

/** Adds the samples that are missing. An older database keeps everything it has. Returns true if something was added. */
export async function addSamples(db: Db): Promise<boolean> {
  const added = [await db.together(addPeople)]
  for (const add of [addNotices, addQuestions, addQuiz]) added.push(await db.together(add))
  return added.includes(true)
}

/**
 * Puts the demo back to its samples. People stay, so nobody is signed out.
 * This is only for a demo that everybody can sign in to. A real college must never have it,
 * because it deletes what the offices wrote, and also the log of who did it.
 */
export async function startFresh(db: Db): Promise<void> {
  for (let tries = 1; ; tries++) {
    try {
      return await db.together(replaceAll)
    } catch (error) {
      // Somebody wrote something at the same moment, and we waited for each other. Then we begin once more.
      if (tries === 3 || !isDeadlock(error)) throw error
    }
  }
}

async function replaceAll(db: Db): Promise<void> {
  // Whoever wants to write now waits until we are done, also a second admin who pressed at the same moment.
  // Reading goes on. We lock the class first, because startRound does that too.
  await db.query('select 1 from classes for no key update')
  await db.query('lock table questions, notices, rounds, quizzes in exclusive mode')
  // The database also deletes what hangs on these: versions, answers, marks and so on.
  for (const table of ['questions', 'notices', 'rounds', 'quizzes']) await db.query(`delete from ${table}`)
  for (const add of [addNotices, addQuestions, addQuiz]) await add(db)
}

/** The people that are missing, and their class. */
async function addPeople(db: Db): Promise<boolean> {
  const known = new Set((await db.query<{ login: string }>('select login from people')).map((person) => person.login))
  const missing = DEMO_PEOPLE.filter((person) => !known.has(person.login))
  if (missing.length === 0) return false

  const password = await hashPassword(DEMO_PASSWORD)
  for (const person of missing) {
    if (person.office) await db.query('insert into offices (name) values ($1) on conflict do nothing', [person.office])
    await db.query(
      `insert into people (login, name, role, office_id, password)
       values ($1, $2, $3, (select id from offices where name = $4), $5) on conflict do nothing`,
      [person.login, person.name, person.role, person.office, password],
    )
  }
  await addClass(db)
  return true
}

/** Only while no office has written anything. */
async function addNotices(db: Db): Promise<boolean> {
  if ((await db.query('select 1 from notices limit 1')).length > 0) return false
  // Spread the notices over the last few hours, so the list looks lived in.
  let hoursAgo = SAMPLE_NOTICES.length * 5
  for (const sample of SAMPLE_NOTICES) await addNotice(db, sample, (hoursAgo -= 5))
  return true
}

/** Only while nobody has ever asked anything. */
async function addQuestions(db: Db): Promise<boolean> {
  if ((await db.query('select 1 from questions limit 1')).length > 0) return false
  for (const { office, message, people, hoursAgo, deniedBy } of SAMPLE_QUESTIONS) {
    await db.query(
      `insert into questions (office_id, message, fingerprint, created_at, decision, decided_by, decided_at)
       select o.id, $2, $3, now() - make_interval(hours => $4::int), case when p.id is null then null else 'denied' end,
              p.id, case when p.id is null then null else now() - make_interval(hours => $4::int - 1) end
       from offices o left join people p on p.login = $5
       where o.name = $1`,
      [office, message, fingerprintOf(message), hoursAgo, deniedBy ?? null],
    )
    await db.query(
      `insert into question_phones (question_id, phone, asked_at)
       select q.id, 'sample ' || n, q.created_at from questions q, generate_series(1, $2::int) n where q.message = $1`,
      [message, people],
    )
  }
  return true
}

/** Only while no teacher has made a quiz. */
async function addQuiz(db: Db): Promise<boolean> {
  if ((await db.query('select 1 from quizzes limit 1')).length > 0) return false
  const [own] = await db.query<{ id: number; teacher_id: number }>('select id, teacher_id from classes where name = $1', [DEMO_CLASS.name])
  if (!own) return false
  const teacher: Person = { id: own.teacher_id, name: '', role: 'teacher', office: null, officeId: null }
  await makeQuiz(db, teacher, own.id, crypto.randomUUID(), SAMPLE_QUIZ)
  return true
}

async function addClass(db: Db) {
  await db.query('insert into classes (name, teacher_id) select $1, id from people where login = $2 on conflict do nothing', [
    DEMO_CLASS.name,
    DEMO_CLASS.teacher,
  ])
  const students = DEMO_PEOPLE.filter((person) => person.role === 'student')
  for (const [place, student] of students.entries()) {
    await db.query(
      `insert into class_students (class_id, person_id, roll)
       select k.id, p.id, $3 from classes k, people p where k.name = $1 and p.login = $2 on conflict do nothing`,
      [DEMO_CLASS.name, student.login, rollNumber(place)],
    )
  }
}

async function addNotice(db: Db, sample: (typeof SAMPLE_NOTICES)[number], hoursAgo: number) {
  const code = withCheck(sample.id)
  const waiting = sample.state === 'waiting'
  const people = await db.query<{ id: number; login: string; office_id: number }>(
    'select id, login, office_id from people where login in ($1, $2)',
    [sample.writer, sample.approver],
  )
  const writer = people.find((person) => person.login === sample.writer)!
  const approver = people.find((person) => person.login === sample.approver)!

  const [notice] = await db.query<{ id: number }>(
    'insert into notices (code, tones, office_id, request_id) values ($1, $2, $3, gen_random_uuid()) returning id',
    [code, await tonesOf(code), writer.office_id],
  )
  const log = (person: number, action: string, detail: string | null, minutes: number) =>
    db.query(
      `insert into log (notice_id, person_id, action, detail, at)
       values ($1, $2, $3, $4, now() - make_interval(mins => $5::int))`,
      [notice.id, person, action, detail, minutes],
    )

  for (const [index, text] of sample.versions.entries()) {
    const number = index + 1
    const minutes = hoursAgo * 60 + (sample.versions.length - number) * 180 + 20
    await db.query(
      `insert into versions (notice_id, number, text, written_by, created_at, state, decided_by, decided_at)
       values ($1, $2, $3, $4, now() - make_interval(mins => $5::int), $6, $7,
               case when $7::int is null then null else now() - make_interval(mins => $5::int - 12) end)`,
      [notice.id, number, JSON.stringify(text), writer.id, minutes, waiting ? 'waiting' : 'approved', waiting ? null : approver.id],
    )
    await log(writer.id, number === 1 ? 'wrote' : 'changed the words', null, minutes)
    if (!waiting) await log(approver.id, 'approved', null, minutes - 12)
  }
  if (!waiting) await db.query('update notices set live_version = $2 where id = $1', [notice.id, sample.versions.length])
  if (sample.state === 'withdrawn') {
    await db.query(
      'update notices set withdrawn_at = now(), withdrawn_by = $2, withdraw_reason = $3 where id = $1',
      [notice.id, approver.id, sample.withdrawReason],
    )
    await log(approver.id, 'withdrew', sample.withdrawReason ?? null, 0)
  }
}
