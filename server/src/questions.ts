// Messages that no office has posted. A student can ask an office about them, and one
// answer is for everybody: the same message from forty phones is one question.
//
// One person in an office can say "we did not send this". There is no way to say yes here.
// For that the office posts a notice, and a notice needs two people. Otherwise one stolen
// account could make a fake message look real.

import { createHash } from 'node:crypto'
import { checkMessage, samePart, withoutGreetings, wordsOf } from '../../shared/src/compare.ts'
import { findNotice } from '../../shared/src/find.ts'
import type { AskedMessage, AskedState, FindAnswer, Office, OfficeQuestion } from '../../shared/src/types.ts'
import type { Db } from './db.ts'
import { findByMessage, noticeCards } from './notices.ts'
import type { Person } from './people.ts'
import { Problem } from './problem.ts'

/** Fewer words than this are not a message, and no office could answer. */
const ENOUGH_WORDS = 4
/** One phone may ask about this many messages a day. */
const PER_DAY = 5
/** After this many questions that offices closed as jokes, a phone has to wait for a week. */
const JOKES = 2

export const offices = (db: Db) => db.query<Office>('select id, name from offices order by name')

// ---------- What students do ----------

interface QuestionRow {
  id: number
  message: string
  office: string
  people: number
  mine: boolean
  late: boolean
  decision: 'denied' | 'dismissed' | null
  decided_at: Date | null
  decider: string | null
  passer: string | null
  code: string | null
  posted_at: Date | null
  created_at: Date
}

/** Everything about some questions. $1 is the phone that is looking, "which" picks the questions. */
const read = (which: string) => `
  select q.id, coalesce(mine.message, q.message) as message, o.name as office, q.decision, q.decided_at, q.created_at,
         d.name as decider, p.name || ', ' || coalesce(po.name, 'admin') as passer,
         n.code, v.decided_at as posted_at,
         q.created_at < now() - interval '1 day' as late,
         (select count(*)::int from question_phones a where a.question_id = q.id) as people,
         mine.phone is not null as mine
  from questions q
  left join question_phones mine on mine.question_id = q.id and mine.phone = $1
  join offices o on o.id = q.office_id
  left join people d on d.id = q.decided_by
  left join people p on p.id = q.passed_by
  left join offices po on po.id = p.office_id
  left join notices n on n.id = q.notice_id
  left join versions v on v.notice_id = n.id and v.number = n.live_version
  ${which}`

async function toStudent(db: Db, row: QuestionRow): Promise<AskedMessage> {
  // A posted notice always wins, whatever somebody pressed before.
  const state: AskedState = row.posted_at ? 'posted' : (row.decision ?? 'waiting')
  return {
    id: row.id,
    message: row.message,
    office: row.office,
    state,
    people: row.people,
    mine: row.mine,
    askedAt: row.created_at.toISOString(),
    late: state === 'waiting' && row.late,
    answeredAt: (row.posted_at ?? row.decided_at)?.toISOString() ?? null,
    notice: row.posted_at ? (await noticeCards(db, [row.code!]))[0] : null,
  }
}

export const fingerprintOf = (message: string) =>
  createHash('sha256')
    .update(wordsOf(withoutGreetings(message)).map((word) => word.key).join(' '))
    .digest('hex')

/** The question that somebody already asked about this message, and the words of the message that it is about. */
async function findQuestion(db: Db, message: string): Promise<{ id: number; words: string } | undefined> {
  const [exact] = await db.query<{ id: number }>('select id from questions where fingerprint = $1', [fingerprintOf(message)])
  if (exact) return { id: exact.id, words: message }
  // Perhaps they have only a part of the message, or somebody wrote more around it.
  const recent = await db.query<{ id: number; text: string; denied: boolean }>(
    "select id, message as text, decision is not distinct from 'denied' as denied from questions order by id desc limit 500",
  )
  const { close } = findNotice(message, recent)
  for (const { item } of close.slice(0, 5)) {
    // When an office said no to a message, that stays true when somebody writes more around it.
    const words = samePart(message, item.text, item.denied)
    if (words) return { id: item.id, words }
  }
}

/** What became of a message that no office has posted. null when nobody has asked about it. */
export async function askedAbout(db: Db, message: string, phone: string): Promise<AskedMessage | null> {
  const found = await findQuestion(db, message)
  if (!found) return null
  const [row] = await db.query<QuestionRow>(read('where q.id = $2'), [phone, found.id])
  // We show them their own words, never those of the first person who asked.
  return toStudent(db, { ...row, message: found.words })
}

/** Everything we know about a pasted message: the notice it was copied from, or what an office said about it. */
export async function checkPasted(db: Db, message: string, phone: string): Promise<FindAnswer> {
  const found = await findByMessage(db, message)
  if (found.notice && checkMessage(message, found.notice, found.lang).state === 'same') return found
  const asked = await askedAbout(db, message, phone)
  if (!found.notice) return { ...found, asked }
  // The office wrote this notice as its answer to this very message, in its own words. So nobody changed anything.
  return asked?.notice?.code === found.notice.code ? { notice: null, close: [], asked } : found
}

/**
 * Asks an office about a message, or joins the others who already did.
 * onAsk runs before we count a phone that we have never seen before, so that the caller can stop a network that
 * sends too many of them. Phones that we know are not held up by a prankster on the same campus.
 */
export async function askOffice(db: Db, message: string, officeId: number, phone: string, onAsk: (isNew: boolean) => void): Promise<AskedMessage> {
  if (wordsOf(message).length < ENOUGH_WORDS) throw new Problem(400, 'Paste the whole message, so that the office knows what you mean.', 'message')
  return db.together(async (step) => {
    // The questions of one phone go one after the other. Otherwise twenty at the same moment would all be the first one today.
    await step.query('select pg_advisory_xact_lock(hashtext($1))', [phone])
    const before = await askedAbout(step, message, phone)
    if (before?.mine) return before
    await checkPhone(step, phone)

    let id = (await findQuestion(step, message))?.id
    // An office may have posted it while the student was reading.
    if (!id && (await findByMessage(step, message)).notice) throw new Problem(409, 'An office has posted a notice about this. Please check your message again.')
    if (!(await isKnown(step, phone))) onAsk(!id)
    id ??= await addQuestion(step, message, officeId)
    await step.query('insert into question_phones (question_id, phone, message) values ($1, $2, $3) on conflict do nothing', [id, phone, message])
    return (await askedAbout(step, message, phone))!
  })
}

/** Two people may ask at the same moment. Both land on the same question, because the fingerprint can exist only once. */
async function addQuestion(db: Db, message: string, officeId: number): Promise<number> {
  const fingerprint = fingerprintOf(message)
  await db.query(
    `insert into questions (office_id, message, fingerprint) select id, $2, $3 from offices where id = $1
     on conflict do nothing`,
    [officeId, message, fingerprint],
  )
  const [question] = await db.query<{ id: number }>('select id from questions where fingerprint = $1', [fingerprint])
  if (!question) throw new Problem(400, 'Pick the office that should know.', 'office')
  return question.id
}

/** True for a phone that we know from class, or from a question on another day. Without cookies, a phone is new every time. */
async function isKnown(db: Db, phone: string): Promise<boolean> {
  const known = await db.query(
    `select 1 from round_phones where phone = $1
     union all select 1 from quiz_sheets where phone = $1
     union all select 1 from question_phones where phone = $1 and asked_at < now() - interval '1 day' limit 1`,
    [phone],
  )
  return known.length > 0
}

/** Stops one phone from filling an office's page. */
async function checkPhone(db: Db, phone: string): Promise<void> {
  const [past] = await db.query<{ today: number; jokes: number }>(
    `select count(*) filter (where a.asked_at > now() - interval '1 day')::int as today,
            count(*) filter (where q.decision = 'dismissed')::int as jokes
     from question_phones a join questions q on q.id = a.question_id
     where a.phone = $1 and a.asked_at > now() - interval '7 days'`,
    [phone],
  )
  if (past.jokes >= JOKES) throw new Problem(429, 'The offices found no question in your last messages. You can ask again in a week.')
  if (past.today >= PER_DAY) throw new Problem(429, `You already asked about ${PER_DAY} messages today. You can ask again tomorrow.`)
}

/** The questions this phone asked in the last two weeks, newest first. This is how the answer finds the student. */
export async function questionsOfPhone(db: Db, phone: string): Promise<AskedMessage[]> {
  const rows = await db.query<QuestionRow>(
    read(`join question_phones own on own.question_id = q.id and own.phone = $1
          where own.asked_at > now() - interval '14 days' order by own.asked_at desc limit 10`),
    [phone],
  )
  return Promise.all(rows.map((row) => toStudent(db, row)))
}

// ---------- What offices do ----------

/** The open questions of the person's office, and what was decided in the last three days. The admin sees every office. */
export async function officeQuestions(db: Db, person: Person): Promise<OfficeQuestion[]> {
  const rows = await db.query<QuestionRow>(
    read(`where ($2::int is null or q.office_id = $2::int)
            and v.decided_at is null
            and (q.decision is null or q.decided_at > now() - interval '3 days')
          order by q.decision is not null, late desc, people desc, q.id desc limit 100`),
    ['', person.officeId],
  )
  return rows.map((row) => ({
    id: row.id,
    message: row.message,
    office: row.office,
    people: row.people,
    askedAt: row.created_at.toISOString(),
    late: row.decision === null && row.late,
    passedBy: row.passer,
    drafted: row.code !== null,
    decision: row.decision,
    decidedBy: row.decider,
    decidedAt: row.decided_at?.toISOString() ?? null,
  }))
}

/** The part of every change below that makes it safe: only an open question of the person's own office. */
const OPEN = `where q.id = $1 and ($2::int is null or q.office_id = $2::int) and q.decision is null
  and not exists (select 1 from notices n where n.id = q.notice_id and n.live_version is not null)`

/** denied: we did not send this message. dismissed: there is no question in it. */
export async function decide(db: Db, person: Person, id: number, decision: 'denied' | 'dismissed'): Promise<void> {
  const done = await db.query(`update questions q set decision = $3, decided_by = $4, decided_at = now() ${OPEN} returning id`, [
    id,
    person.officeId,
    decision,
    person.id,
  ])
  if (done.length === 0) throw await whyNot(db, person, id)
}

/** The student picked the wrong office. The question keeps its age, so nobody can gain time by passing it on. */
export async function passToOffice(db: Db, person: Person, id: number, officeId: number): Promise<void> {
  const done = await db.query(
    `update questions q set office_id = $3, passed_by = $4 ${OPEN}
       and q.office_id <> $3 and exists (select 1 from offices where id = $3) returning id`,
    [id, person.officeId, officeId, person.id],
  )
  if (done.length === 0) throw await whyNot(db, person, id)
}

/** Takes a decision back, for when somebody pressed the wrong button. */
export async function reopen(db: Db, person: Person, id: number): Promise<void> {
  const done = await db.query(
    `update questions set decision = null, decided_by = null, decided_at = null
     where id = $1 and ($2::int is null or office_id = $2::int) and decision is not null returning id`,
    [id, person.officeId],
  )
  if (done.length === 0) throw await whyNot(db, person, id)
}

/** Remembers which notice answers a question. It counts as an answer only once the notice is approved. */
export async function linkNotice(db: Db, person: Person, id: number, code: string): Promise<void> {
  await db.query(`update questions q set notice_id = (select id from notices where code = $3) ${OPEN}`, [id, person.officeId, code])
}

async function whyNot(db: Db, person: Person, id: number): Promise<Problem> {
  const [row] = await db.query<QuestionRow>(read('where q.id = $2 and ($3::int is null or q.office_id = $3::int)'), ['', id, person.officeId])
  if (!row) return new Problem(404, 'Your office does not have this question. Perhaps somebody passed it on.')
  if (row.posted_at) return new Problem(409, 'Your office has already posted a notice about this.')
  if (row.decision) return new Problem(409, `${row.decider} has already answered this.`)
  return new Problem(409, 'This question is open, so there is nothing to change.')
}
