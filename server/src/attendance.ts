// Who was in the room. The teacher's laptop plays a new chirp every few seconds, and
// phones that hear it report its code.
//
// What stops a friend at home:
// - A code works for a few seconds only, so a recording arrives too late.
// - One chirp is not enough. A phone needs three different ones, close together.
// - One phone counts for one student in a round.
//
// We never save "present" for a phone. It follows from the chirps the phone heard, so
// two reports at the same moment cannot disturb each other. The teacher has the last word.

import { EVERY_SECONDS, LIVES_SECONDS, NEEDED, REOPEN_HOURS, ROUND_SECONDS, WITHIN, makeRoomCode } from '../../shared/src/attendance.ts'
import type { ClassCard, HereAnswer, OwnRound, Round, RoundStudent } from '../../shared/src/types.ts'
import type { Db } from './db.ts'
import type { Person } from './people.ts'
import { Problem } from './problem.ts'

const ROUNDS_SHOWN = 5
/** Two chirps this close together mean that two windows are playing the same round. */
const TOO_SOON = EVERY_SECONDS - 1
/** A listening phone says so every 6 seconds. After this many silent seconds it has stopped. */
const GONE_AFTER = 15

/**
 * For every student: how many chirps they heard, and if NEEDED of them were close enough together.
 * "earlier" is the chirp they heard two before this one, so the two and everything between fit in WITHIN.
 * "which" picks the rounds, so we never read more of the table than we need.
 */
const progress = (which: string) => `
  select round_id, person_id, count(*)::int as heard, bool_or(number - earlier < ${WITHIN}) as enough
  from (select round_id, person_id, number,
               lag(number, ${NEEDED - 1}) over (partition by round_id, person_id order by number) as earlier
        from round_heard where ${which}) h
  group by round_id, person_id`

/** The newest decision by hand for every student, and who made it. */
const fixes = (which: string) => `
  select distinct on (x.round_id, x.person_id) x.round_id, x.person_id, x.present, p.name as fixed_by
  from round_fixes x join people p on p.id = x.fixed_by
  where ${which}
  order by x.round_id, x.person_id, x.id desc`

/** The admin may look after every class. */
export const teacherId = (person: Person) => (person.role === 'admin' ? null : person.id)

// ---------- The teacher ----------

export async function classesOf(db: Db, person: Person): Promise<Omit<ClassCard, 'quizzes'>[]> {
  const classes = await db.query<{ id: number; name: string; students: number }>(
    `select k.id, k.name, (select count(*)::int from class_students where class_id = k.id) as students
     from classes k where $1::int is null or k.teacher_id = $1::int order by k.name`,
    [teacherId(person)],
  )
  const rounds = await db.query<{ id: number; class_id: number; started_at: Date; open: boolean; present: number }>(
    `with latest as (
       select * from (select *, row_number() over (partition by class_id order by id desc) as place
                      from rounds where class_id = any($1::int[])) r
       where place <= $2
     )
     select l.id, l.class_id, l.started_at, l.open_until > now() as open,
            (count(*) filter (where coalesce(f.present, g.enough, false)))::int as present
     from latest l
     left join class_students s on s.class_id = l.class_id
     left join (${progress('round_id in (select id from latest)')}) g on g.round_id = l.id and g.person_id = s.person_id
     left join (${fixes('x.round_id in (select id from latest)')}) f on f.round_id = l.id and f.person_id = s.person_id
     group by l.id, l.class_id, l.started_at, l.open_until
     order by l.id desc`,
    [classes.map((each) => each.id), ROUNDS_SHOWN],
  )
  return classes.map((each) => ({
    ...each,
    rounds: rounds
      .filter((round) => round.class_id === each.id)
      .map((round) => ({ id: round.id, startedAt: round.started_at.toISOString(), present: round.present, open: round.open })),
  }))
}

/** Starts a round and returns its number. If one is running for this class, returns that one. */
export async function startRound(db: Db, person: Person, classId: number): Promise<number> {
  return db.together(async (step) => {
    // Locking the class makes two presses go one after the other, and the second finds the first one's round.
    const [found] = await step.query<{ id: number }>(
      'select id from classes where id = $1 and ($2::int is null or teacher_id = $2::int) for update',
      [classId, teacherId(person)],
    )
    if (!found) throw new Problem(404, 'You have no class like this.')
    const [running] = await step.query<{ id: number }>(
      'select id from rounds where class_id = $1 and open_until > now() order by id desc limit 1',
      [classId],
    )
    if (running) return running.id
    const [made] = await step.query<{ id: number }>(
      `insert into rounds (class_id, started_by, open_until)
       values ($1, $2, now() + make_interval(secs => $3::int)) returning id`,
      [classId, person.id, ROUND_SECONDS],
    )
    return made.id
  })
}

/** Makes the next chirp. Only the page that plays it ever gets this code. */
export async function nextChirp(db: Db, person: Person, roundId: number): Promise<{ code: string; number: number }> {
  await findRound(db, person, roundId)
  for (;;) {
    const code = makeRoomCode()
    const [chirp] = await db.query<{ number: number }>(
      `insert into round_chirps (round_id, number, code)
       select r.id, coalesce((select max(number) from round_chirps where round_id = r.id), 0) + 1, $2
       from rounds r
       where r.id = $1 and r.open_until > now()
         and not exists (select 1 from round_chirps where round_id = r.id and played_at > now() - interval '${TOO_SOON} seconds')
       on conflict do nothing
       returning number`,
      [roundId, code],
    )
    if (chirp) return { code, number: chirp.number }

    const [round] = await db.query<{ open: boolean; busy: boolean }>(
      `select open_until > now() as open,
              exists (select 1 from round_chirps where round_id = $1 and played_at > now() - interval '${TOO_SOON} seconds') as busy
       from rounds where id = $1`,
      [roundId],
    )
    if (!round.open) throw new Problem(410, 'This attendance is closed.')
    if (round.busy) throw new Problem(409, 'This attendance is already playing in another window.')
    // Neither: the random code was taken. Try another one.
  }
}

/** Who the last attendance of a class counted, if there was one between two moments. Otherwise null. */
export async function countedBetween(db: Db, classId: number, from: Date, to: Date): Promise<Set<number> | null> {
  const [round] = await db.query<{ id: number }>(
    'select id from rounds where class_id = $1 and started_at between $2 and $3 order by id desc limit 1',
    [classId, from, to],
  )
  if (!round) return null
  const counted = await db.query<{ person_id: number }>(
    `select s.person_id from class_students s
     left join (${progress('round_id = $1')}) g on g.person_id = s.person_id
     left join (${fixes('x.round_id = $1')}) f on f.person_id = s.person_id
     where s.class_id = $2 and coalesce(f.present, g.enough, false)`,
    [round.id, classId],
  )
  return new Set(counted.map((student) => student.person_id))
}

export async function stopRound(db: Db, person: Person, roundId: number): Promise<void> {
  await findRound(db, person, roundId)
  await db.query('update rounds set open_until = now() where id = $1 and open_until > now()', [roundId])
}

/** Opens a round again, for students who came late. */
export async function playMore(db: Db, person: Person, roundId: number): Promise<void> {
  await findRound(db, person, roundId)
  const opened = await db.query(
    `update rounds set open_until = now() + make_interval(secs => $2::int)
     where id = $1 and started_at > now() - make_interval(hours => $3::int) returning id`,
    [roundId, ROUND_SECONDS, REOPEN_HOURS],
  )
  if (opened.length === 0) throw new Problem(409, 'This attendance is from an earlier class. Please start a new one.')
}

/** The teacher marks a student by hand: a phone without power, or a phone without its student. */
export async function fixStudent(db: Db, person: Person, roundId: number, studentId: number, present: boolean): Promise<void> {
  await findRound(db, person, roundId)
  const fixed = await db.query(
    `insert into round_fixes (round_id, person_id, present, fixed_by)
     select r.id, s.person_id, $3, $4 from rounds r join class_students s on s.class_id = r.class_id
     where r.id = $1 and s.person_id = $2 returning id`,
    [roundId, studentId, present, person.id],
  )
  if (fixed.length === 0) throw new Problem(404, 'This student is not in the class.')
}

export async function saveHeads(db: Db, person: Person, roundId: number, heads: number): Promise<void> {
  await findRound(db, person, roundId)
  if (!Number.isInteger(heads) || heads < 0 || heads > 2000) throw new Problem(400, 'Write how many people you counted.', 'heads')
  await db.query('update rounds set heads = $2 where id = $1', [roundId, heads])
}

export async function roundOf(db: Db, person: Person, roundId: number): Promise<Round> {
  const round = await findRound(db, person, roundId)
  const students = await db.query<RoundStudent>(
    `select p.id, s.roll, p.name,
            coalesce(f.present, g.enough, false) as present,
            coalesce(g.heard, 0) as heard,
            case when l.last_seen > now() - interval '${GONE_AFTER} seconds' then 'now'
                 when l.last_seen is not null then 'before' end as listening,
            f.fixed_by as "byHand",
            exists (select 1 from round_phones where round_id = $1 and person_id = p.id)
              and exists (select 1 from round_phones where round_id < $1 and person_id = p.id)
              and not exists (select 1 from round_phones used join round_phones before
                                on before.phone = used.phone and before.person_id = used.person_id and before.round_id < $1
                              where used.round_id = $1 and used.person_id = p.id) as "newPhone"
     from class_students s
     join people p on p.id = s.person_id
     left join (${progress('round_id = $1')}) g on g.person_id = p.id
     left join (${fixes('x.round_id = $1')}) f on f.person_id = p.id
     left join round_listeners l on l.round_id = $1 and l.person_id = p.id
     where s.class_id = $2
     order by s.roll`,
    [roundId, round.class_id],
  )
  return {
    id: round.id,
    className: round.class_name,
    startedAt: round.started_at.toISOString(),
    secondsLeft: round.seconds_left,
    lastHeard: round.last_heard,
    heads: round.heads,
    students,
  }
}

interface RoundRow {
  id: number
  class_id: number
  class_name: string
  started_at: Date
  seconds_left: number
  last_heard: number
  heads: number | null
}

/** Finds a round the person may work on. Other teachers' rounds look like they do not exist. */
async function findRound(db: Db, person: Person, roundId: number): Promise<RoundRow> {
  const [round] = await db.query<RoundRow>(
    `select r.id, r.class_id, k.name as class_name, r.started_at, r.heads,
            greatest(0, ceil(extract(epoch from r.open_until - now())))::int as seconds_left,
            coalesce((select max(number) from round_heard where round_id = r.id), 0) as last_heard
     from rounds r join classes k on k.id = r.class_id
     where r.id = $1 and ($2::int is null or k.teacher_id = $2::int)`,
    [roundId, teacherId(person)],
  )
  if (!round) throw new Problem(404, 'There is no attendance like this.')
  return round
}

// ---------- The student ----------

/** A student's phone heard a chirp. "phone" is the scrambled number that we gave this phone. */
export async function heardChirp(db: Db, student: Person, phone: string, code: string): Promise<HereAnswer> {
  const [chirp] = await db.query<{ round_id: number; number: number; class_name: string; fresh: boolean; listed: boolean }>(
    `select c.round_id, c.number, k.name as class_name,
            c.played_at > now() - make_interval(secs => $2::int) as fresh,
            exists (select 1 from class_students where class_id = k.id and person_id = $3) as listed
     from round_chirps c join rounds r on r.id = c.round_id join classes k on k.id = r.class_id
     where c.code = $1`,
    [code, LIVES_SECONDS, student.id],
  )
  if (!chirp) throw new Problem(404, 'We do not know this chirp.')
  if (!chirp.fresh) throw new Problem(410, 'That chirp was too old. Only a chirp that is playing right now counts.')
  if (!chirp.listed) throw new Problem(403, `This is the attendance for ${chirp.class_name}. You are not on its list, so please tell the teacher.`)

  // The first student a phone reports for keeps it. If the row is already there, we get its student back.
  const [holder] = await db.query<{ person_id: number }>(
    `insert into round_phones (round_id, phone, person_id) values ($1, $2, $3)
     on conflict (round_id, phone) do update set phone = excluded.phone
     returning person_id`,
    [chirp.round_id, phone, student.id],
  )
  if (holder.person_id !== student.id) {
    throw new Problem(409, 'This phone has already counted for another student in this class. Please ask the teacher to mark you by hand.')
  }
  await db.query('insert into round_heard (round_id, number, person_id) values ($1, $2, $3) on conflict do nothing', [
    chirp.round_id,
    chirp.number,
    student.id,
  ])

  const [result] = await db.query<{ lately: number; enough: boolean | null; decided: boolean | null }>(
    `select g.enough, f.present as decided,
            (select count(*)::int from round_heard
             where round_id = $1 and person_id = $2
               and number > (select max(number) from round_chirps where round_id = $1) - ${WITHIN}) as lately
     from (${progress('round_id = $1 and person_id = $2')}) g
     left join (${fixes('x.round_id = $1 and x.person_id = $2')}) f on true`,
    [chirp.round_id, student.id],
  )
  if (result.decided === false) throw new Problem(409, 'Your teacher has marked you as not here. Please talk to them.')
  const present = result.decided === true || result.enough === true
  return { className: chirp.class_name, heard: present ? NEEDED : Math.min(result.lately, NEEDED), present }
}

/** A student's phone is listening. The teacher sees that, and the phone learns if anything is running. */
export async function listening(db: Db, student: Person): Promise<OwnRound[]> {
  await db.query(
    `insert into round_listeners (round_id, person_id)
     select r.id, s.person_id from class_students s join rounds r on r.class_id = s.class_id
     where s.person_id = $1 and r.open_until > now()
     on conflict (round_id, person_id) do update set last_seen = now()`,
    [student.id],
  )
  return roundsOfStudent(db, student)
}

/** The latest rounds of a student's classes. Students can see at once if something is wrong. */
export async function roundsOfStudent(db: Db, student: Person): Promise<OwnRound[]> {
  const rounds = await db.query<{ id: number; class_name: string; started_at: Date; open: boolean; present: boolean }>(
    `with latest as (
       select r.*, k.name as class_name
       from class_students s join classes k on k.id = s.class_id join rounds r on r.class_id = k.id
       where s.person_id = $1 order by r.id desc limit ${ROUNDS_SHOWN}
     )
     select l.id, l.class_name, l.started_at, l.open_until > now() as open, coalesce(f.present, g.enough, false) as present
     from latest l
     left join (${progress('person_id = $1 and round_id in (select id from latest)')}) g on g.round_id = l.id
     left join (${fixes('x.person_id = $1 and x.round_id in (select id from latest)')}) f on f.round_id = l.id
     order by l.id desc`,
    [student.id],
  )
  return rounds.map((round) => ({
    id: round.id,
    className: round.class_name,
    startedAt: round.started_at.toISOString(),
    open: round.open,
    present: round.present,
  }))
}
