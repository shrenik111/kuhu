// Everything that can happen to a notice: write, change, approve, send back, withdraw.
//
// Two people may press a button at the same moment. So we never check first and
// change later. Each change is one database step that only works if the notice is
// still in the state we expect. Whoever comes second is told what happened.

import { asOneText } from '../../shared/src/compare.ts'
import { codesIn, makeCode } from '../../shared/src/code.ts'
import { findNotice } from '../../shared/src/find.ts'
import { tonesOf } from '../../shared/src/tones.ts'
import {
  LANGS,
  OFFICE_SHOWN,
  type FoundNotice,
  type Lang,
  type LogLine,
  type NoticeCard,
  type NoticeState,
  type NoticeTexts,
  type NothingFound,
  type OfficeNotice,
  type PublicNotice,
  type VersionState,
} from '../../shared/src/types.ts'
import { isDuplicate, type Db } from './db.ts'
import type { Person } from './people.ts'
import { Problem } from './problem.ts'

// ---------- What students see ----------

interface PublicRow {
  code: string
  tones: string
  office: string
  live_version: number
  withdrawn_at: Date | null
  withdraw_reason: string | null
  number: number
  text: NoticeTexts
  decided_at: Date
}

/** The original notice behind a code, or null when no office has posted it. */
export async function publicNotice(db: Db, code: string): Promise<PublicNotice | null> {
  const rows = await db.query<PublicRow>(
    `select n.code, n.tones, o.name as office, n.live_version, n.withdrawn_at, n.withdraw_reason,
            v.number, v.text, v.decided_at
     from notices n
     join offices o on o.id = n.office_id
     join versions v on v.notice_id = n.id and v.state = 'approved'
     where n.code = $1 and n.live_version is not null
     order by v.number desc`,
    [code],
  )
  const live = rows.find((row) => row.number === row.live_version)
  if (!live) return null
  const earlier = rows.filter((row) => row.number < live.number)
  return {
    code: live.code,
    tones: live.tones,
    office: live.office,
    state: stateOf(live.withdrawn_at, earlier.length > 0),
    number: live.number,
    text: live.text,
    approvedAt: live.decided_at.toISOString(),
    withdrawnAt: live.withdrawn_at?.toISOString() ?? null,
    withdrawReason: live.withdraw_reason,
    earlier: earlier.map((row) => ({
      number: row.number,
      text: row.text,
      approvedAt: row.decided_at.toISOString(),
    })),
  }
}

/** The newest approved notices, for the front page. */
export const latestNotices = (db: Db, count = 20) => readCards(db, 'order by v.decided_at desc limit $1', count)

/** Some approved notices, short enough for a list. Codes that nobody has posted are left out. */
export const noticeCards = (db: Db, codes: string[]) => readCards(db, 'where n.code = any($1)', codes)

async function readCards(db: Db, which: string, value: unknown): Promise<NoticeCard[]> {
  const rows = await db.query<PublicRow & { changed: boolean }>(
    `select n.code, n.tones, o.name as office, n.withdrawn_at, v.number, v.text, v.decided_at,
            exists (select 1 from versions e
                    where e.notice_id = n.id and e.state = 'approved' and e.number < n.live_version) as changed
     from notices n
     join offices o on o.id = n.office_id
     join versions v on v.notice_id = n.id and v.number = n.live_version
     ${which}`,
    [value],
  )
  return rows.map((row) => ({
    code: row.code,
    number: row.number,
    tones: row.tones,
    office: row.office,
    state: stateOf(row.withdrawn_at, row.changed),
    title: row.text.en.title,
    approvedAt: row.decided_at.toISOString(),
  }))
}

/**
 * Finds the notice that a forwarded message was copied from. Old versions count too,
 * so that an outdated copy still leads to the newest words.
 *
 * This reads the newest 500 notices each time. That is fast for one college. With
 * many more, Postgres would have to do the searching.
 */
export async function findByMessage(db: Db, message: string): Promise<FoundNotice | Omit<NothingFound, 'asked'>> {
  const rows = await db.query<{ code: string; text: NoticeTexts }>(
    `select n.code, v.text
     from (select id, code from notices where live_version is not null order by id desc limit 500) n
     join versions v on v.notice_id = n.id and v.state = 'approved'`,
  )
  const texts = rows.flatMap(({ code, text }) =>
    LANGS.flatMap((lang) => (text[lang] ? [{ code, lang, text: asOneText(text[lang]) }] : [])),
  )

  // A code or a link in the message says which notice it claims to be.
  const claimed = codesIn(message).find(({ code }) => texts.some((text) => text.code === code))?.code
  const { copy, close } = findNotice(message, claimed ? texts.filter((text) => text.code === claimed) : texts)
  const code = claimed ?? copy?.item.code
  if (code) {
    const lang: Lang = (copy ?? close[0])?.item.lang ?? 'en'
    return { notice: (await publicNotice(db, code))!, lang }
  }

  const codes = [...new Set(close.map((found) => found.item.code))].slice(0, 3)
  const cards = await noticeCards(db, codes)
  return { notice: null, close: codes.map((each) => cards.find((card) => card.code === each)!) }
}

function stateOf(withdrawnAt: Date | null, changed: boolean): NoticeState {
  if (withdrawnAt) return 'withdrawn'
  return changed ? 'changed' : 'real'
}

// ---------- What offices do ----------

/** Writes a new notice and returns its code. It stays hidden until someone else approves it. */
export async function writeNotice(db: Db, writer: Person, requestId: string, text: NoticeTexts): Promise<string> {
  for (;;) {
    const [sentBefore] = await db.query<{ code: string }>('select code from notices where request_id = $1', [requestId])
    if (sentBefore) return sentBefore.code

    const code = makeCode()
    const tones = await tonesOf(code)
    const made = await db.together(async (step) => {
      const [notice] = await step.query<{ id: number }>(
        `insert into notices (code, tones, office_id, request_id) values ($1, $2, $3, $4)
         on conflict do nothing returning id`,
        [code, tones, writer.officeId, requestId],
      )
      if (!notice) return false
      await step.query('insert into versions (notice_id, number, text, written_by) values ($1, 1, $2, $3)', [
        notice.id,
        JSON.stringify(text),
        writer.id,
      ])
      await addLog(step, notice.id, writer, 'wrote')
      return true
    })
    if (made) return code
    // The form was sent twice, or the random code was taken. Going round again settles both.
  }
}

/** Proposes new words for a notice. The old words stay up until the new ones are approved. */
export async function changeNotice(db: Db, writer: Person, code: string, text: NoticeTexts): Promise<void> {
  const notice = await findForOffice(db, writer, code)
  if (notice.withdrawn_at) throw new Problem(409, 'This notice was withdrawn. Please write a new one.')
  try {
    await db.together(async (step) => {
      await step.query(
        `insert into versions (notice_id, number, text, written_by)
         select $1::int, max(number) + 1, $2::jsonb, $3::int from versions where notice_id = $1::int`,
        [notice.id, JSON.stringify(text), writer.id],
      )
      await addLog(step, notice.id, writer, 'changed the words')
    })
  } catch (error) {
    if (isDuplicate(error)) throw new Problem(409, 'Another change to this notice is already waiting for approval.')
    throw error
  }
}

/**
 * Approves a version or sends it back. The number is the version the approver was
 * looking at, so nobody can approve words they have not seen.
 */
export async function decide(
  db: Db,
  approver: Person,
  code: string,
  number: number,
  approve: boolean,
  note: string | null,
): Promise<void> {
  const notice = await findForOffice(db, approver, code)
  await db.together(async (step) => {
    const decided = await step.query(
      `update versions set state = $4, decided_by = $3, decided_at = now(), note = $5
       where notice_id = $1 and number = $2 and state = 'waiting' and written_by <> $3
       returning number`,
      [notice.id, number, approver.id, approve ? 'approved' : 'sent_back', note],
    )
    if (decided.length === 0) throw await whyNotDecided(step, notice.id, number, approver)
    if (approve) {
      const shown = await step.query(
        'update notices set live_version = $2 where id = $1 and withdrawn_at is null returning id',
        [notice.id, number],
      )
      if (shown.length === 0) throw new Problem(409, 'This notice was withdrawn, so it cannot be approved.')
    }
    await addLog(step, notice.id, approver, approve ? 'approved' : 'sent back', note)
  })
}

async function whyNotDecided(db: Db, noticeId: number, number: number, approver: Person): Promise<Problem> {
  const [version] = await db.query<{ state: VersionState; written_by: number; decider: string | null }>(
    `select v.state, v.written_by, p.name as decider
     from versions v left join people p on p.id = v.decided_by
     where v.notice_id = $1 and v.number = $2`,
    [noticeId, number],
  )
  if (!version) return new Problem(404, 'That version does not exist.')
  if (version.state !== 'waiting') {
    return new Problem(409, `${version.decider} has already ${version.state === 'approved' ? 'approved this' : 'sent this back'}.`)
  }
  if (version.written_by === approver.id) {
    return new Problem(403, 'You wrote this, so someone else has to approve it.')
  }
  return new Problem(409, 'This notice just changed. Please look again.')
}

/** Takes a live notice back. Students who check it will see the reason. */
export async function withdraw(db: Db, person: Person, code: string, reason: string): Promise<void> {
  const notice = await findForOffice(db, person, code)
  await db.together(async (step) => {
    const done = await step.query(
      `update notices set withdrawn_at = now(), withdrawn_by = $2, withdraw_reason = $3
       where id = $1 and withdrawn_at is null and live_version is not null
       returning id`,
      [notice.id, person.id, reason],
    )
    if (done.length === 0) throw new Problem(409, 'This notice is not live, so there is nothing to withdraw.')
    await addLog(step, notice.id, person, 'withdrew', reason)
  })
}

/** Puts a withdrawn notice back, for when it was withdrawn by mistake. */
export async function restore(db: Db, admin: Person, code: string): Promise<void> {
  const notice = await findForOffice(db, admin, code)
  await db.together(async (step) => {
    const done = await step.query(
      `update notices set withdrawn_at = null, withdrawn_by = null, withdraw_reason = null
       where id = $1 and withdrawn_at is not null
       returning id`,
      [notice.id],
    )
    if (done.length === 0) throw new Problem(409, 'This notice is not withdrawn.')
    await addLog(step, notice.id, admin, 'put back')
  })
}

interface OfficeRow {
  code: string
  tones: string
  office: string
  live_version: number | null
  live_text: NoticeTexts | null
  withdrawn_at: Date | null
  withdraw_reason: string | null
  changed: boolean
  number: number
  text: NoticeTexts
  state: VersionState
  written_by: number
  writer: string
  note: string | null
  created_at: Date
}

/** All notices of the person's office, newest first. The admin sees every office. */
export async function officeNotices(db: Db, person: Person): Promise<OfficeNotice[]> {
  const rows = await db.query<OfficeRow>(
    `select n.code, n.tones, o.name as office, n.live_version, shown.text as live_text, n.withdrawn_at, n.withdraw_reason,
            exists (select 1 from versions e
                    where e.notice_id = n.id and e.state = 'approved' and e.number < n.live_version) as changed,
            v.number, v.text, v.state, v.written_by, w.name as writer, v.note, v.created_at
     from notices n
     join offices o on o.id = n.office_id
     join versions v on v.notice_id = n.id
      and v.number = (select max(number) from versions where notice_id = n.id)
     join people w on w.id = v.written_by
     left join versions shown on shown.notice_id = n.id and shown.number = n.live_version
     where $1::int is null or n.office_id = $1::int
     order by v.state = 'waiting' and n.withdrawn_at is null desc, v.created_at desc, n.id desc
     limit $2`,
    [person.officeId, OFFICE_SHOWN],
  )
  return rows.map((row) => ({
    code: row.code,
    tones: row.tones,
    office: row.office,
    state: row.live_version === null ? null : stateOf(row.withdrawn_at, row.changed),
    withdrawReason: row.withdraw_reason,
    live: row.live_text,
    latest: {
      number: row.number,
      text: row.text,
      state: row.state,
      writtenBy: row.writer,
      mine: row.written_by === person.id,
      note: row.note,
      createdAt: row.created_at.toISOString(),
    },
  }))
}

export async function noticeLog(db: Db, person: Person, code: string): Promise<LogLine[]> {
  const notice = await findForOffice(db, person, code)
  const rows = await db.query<{ at: Date; who: string; action: string; detail: string | null }>(
    `select l.at, p.name as who, l.action, l.detail
     from log l join people p on p.id = l.person_id
     where l.notice_id = $1 order by l.id desc`,
    [notice.id],
  )
  return rows.map((row) => ({ ...row, at: row.at.toISOString() }))
}

// ---------- Shared steps ----------

/** Finds a notice the person may work on. Other offices' notices look like they do not exist. */
async function findForOffice(db: Db, person: Person, code: string) {
  const [notice] = await db.query<{ id: number; withdrawn_at: Date | null }>(
    `select id, withdrawn_at from notices
     where code = $1 and ($2::int is null or office_id = $2::int)`,
    [code, person.officeId],
  )
  if (!notice) throw new Problem(404, 'Your office has no notice with this code.')
  return notice
}

async function addLog(db: Db, noticeId: number, person: Person, action: string, detail: string | null = null) {
  await db.query('insert into log (notice_id, person_id, action, detail) values ($1, $2, $3, $4)', [
    noticeId,
    person.id,
    action,
    detail,
  ])
}
