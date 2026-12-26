// Fills an empty database with the made-up college.

import { withCheck } from '../../shared/src/code.ts'
import { DEMO_PASSWORD, DEMO_PEOPLE } from '../../shared/src/demo.ts'
import { tonesOf } from '../../shared/src/tones.ts'
import type { Db } from './db.ts'
import { hashPassword } from './people.ts'
import { SAMPLE_NOTICES } from './sample/notices.ts'

export async function seedIfEmpty(db: Db): Promise<boolean> {
  const [{ count }] = await db.query<{ count: number }>('select count(*)::int as count from people')
  if (count > 0) return false

  await db.together(async (step) => {
    const password = await hashPassword(DEMO_PASSWORD)
    for (const person of DEMO_PEOPLE) {
      if (person.office) await step.query('insert into offices (name) values ($1) on conflict do nothing', [person.office])
      await step.query(
        `insert into people (login, name, role, office_id, password)
         values ($1, $2, $3, (select id from offices where name = $4), $5)`,
        [person.login, person.name, person.role, person.office, password],
      )
    }
    // Spread the notices over the last few hours, so the list looks lived in.
    let hoursAgo = SAMPLE_NOTICES.length * 5
    for (const sample of SAMPLE_NOTICES) {
      await addNotice(step, sample, (hoursAgo -= 5))
    }
  })
  return true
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
