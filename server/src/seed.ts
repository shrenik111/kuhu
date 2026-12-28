// Fills the database with our made-up college.

import { withCheck } from '../../shared/src/code.ts'
import { DEMO_CLASS, DEMO_PASSWORD, DEMO_PEOPLE, rollNumber } from '../../shared/src/demo.ts'
import { tonesOf } from '../../shared/src/tones.ts'
import type { Db } from './db.ts'
import { hashPassword } from './people.ts'
import { SAMPLE_NOTICES } from './sample/notices.ts'

/** Adds the sample people that are missing, and in an empty database also the notices. Returns true if it added anything. */
export async function addSamples(db: Db): Promise<boolean> {
  const known = new Set((await db.query<{ login: string }>('select login from people')).map((person) => person.login))
  const missing = DEMO_PEOPLE.filter((person) => !known.has(person.login))
  if (missing.length === 0) return false

  await db.together(async (step) => {
    const password = await hashPassword(DEMO_PASSWORD)
    for (const person of missing) {
      if (person.office) await step.query('insert into offices (name) values ($1) on conflict do nothing', [person.office])
      await step.query(
        `insert into people (login, name, role, office_id, password)
         values ($1, $2, $3, (select id from offices where name = $4), $5) on conflict do nothing`,
        [person.login, person.name, person.role, person.office, password],
      )
    }
    await addClass(step)
    if (known.size > 0) return
    // Spread the notices over the last few hours, so the list looks lived in.
    let hoursAgo = SAMPLE_NOTICES.length * 5
    for (const sample of SAMPLE_NOTICES) {
      await addNotice(step, sample, (hoursAgo -= 5))
    }
  })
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
