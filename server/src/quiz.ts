// Quizzes that only open in airplane mode.
//
// Before the quiz, phones get the questions, but locked. The teacher's laptop plays the key as a
// chirp. A phone shows the questions only while it is offline, and it keeps calling us: the first
// call that gets through hides the questions and tells the teacher. The answers come at the end.
//
// - One sheet for a student and one for a phone. The database makes sure of it.
// - A phone shows its ticket, not a sign-in. So answers arrive even when the sign-in has ended.
// - Whatever a student sends is kept, also when it is late. The teacher sees it and decides.

import { randomBytes } from 'node:crypto'
import { FORGOTTEN_MINUTES, HAND_IN_MINUTES, OFFLINE_AFTER, lock, makeQuizCode, type Locked } from '../../shared/src/quiz.ts'
import type {
  Answers,
  ClassCard,
  HandIn,
  OwnQuiz,
  Quiz,
  QuizDraft,
  QuizQuestion,
  QuizResult,
  QuizState,
  QuizStudent,
} from '../../shared/src/types.ts'
import { countedBetween, teacherId } from './attendance.ts'
import type { Db } from './db.ts'
import { hashToken, type Person } from './people.ts'
import { Problem } from './problem.ts'

const QUIZZES_SHOWN = 5
/** Attendance belongs to the same lesson when it was taken at most this long before the quiz. */
const LESSON_HOURS = 3

/** The moment a quiz closes: when the teacher closes it, or by itself if they forget. */
const CLOSES = `coalesce(q.closed_at, q.opened_at + make_interval(mins => q.minutes + ${FORGOTTEN_MINUTES}))`
const STATE = `case when ${CLOSES} <= now() then 'closed' when q.opened_at is null then 'ready' else 'open' end`

const scoreOf = (questions: QuizQuestion[], answers: Answers) =>
  questions.filter((question, place) => question.right === answers[place]).length

// ---------- The teacher ----------

/** Saves a quiz and returns its number. The same form sent twice makes one quiz. */
export async function makeQuiz(db: Db, person: Person, classId: number, requestId: string, draft: QuizDraft): Promise<number> {
  const code = makeQuizCode()
  const locked = await lock(draft.questions.map(({ text, options }) => ({ text, options })), code)
  const [made] = await db.query<{ id: number }>(
    `insert into quizzes (class_id, title, minutes, questions, locked, code, made_by, request_id)
     select id, $2, $3, $4, $5, $6, $7, $8 from classes where id = $1 and ($9::int is null or teacher_id = $9::int)
     on conflict (request_id) do nothing returning id`,
    [classId, draft.title, draft.minutes, JSON.stringify(draft.questions), JSON.stringify(locked), code, person.id, requestId, teacherId(person)],
  )
  if (made) return made.id
  const [old] = await db.query<{ id: number }>('select id from quizzes where request_id = $1 and made_by = $2', [requestId, person.id])
  if (!old) throw new Problem(404, 'You have no class like this.')
  return old.id
}

/** Adds the latest quizzes to the cards of some classes, newest first. */
export async function withQuizzes(db: Db, classes: Omit<ClassCard, 'quizzes'>[]): Promise<ClassCard[]> {
  const quizzes = await db.query<ClassCard['quizzes'][number] & { class_id: number }>(
    `select q.id, q.class_id, q.title, ${STATE} as state,
            (select count(*)::int from quiz_sheets where quiz_id = q.id and handed_in_at is not null and dropped_at is null) as "handedIn"
     from (select *, row_number() over (partition by class_id order by id desc) as place from quizzes where class_id = any($1::int[])) q
     where q.place <= ${QUIZZES_SHOWN} order by q.id desc`,
    [classes.map((each) => each.id)],
  )
  return classes.map((each) => ({
    ...each,
    quizzes: quizzes.filter((quiz) => quiz.class_id === each.id).map(({ class_id: _, ...card }) => card),
  }))
}

/** Opens the quiz. From now on, the teacher's page gets the code for the chirp. A second press changes nothing. */
export async function openQuiz(db: Db, person: Person, quizId: number): Promise<void> {
  await findQuiz(db, person, quizId)
  await db.query('update quizzes set opened_at = now() where id = $1 and opened_at is null', [quizId])
}

export async function closeQuiz(db: Db, person: Person, quizId: number): Promise<void> {
  await findQuiz(db, person, quizId)
  await db.query('update quizzes q set closed_at = now() where id = $1 and opened_at is not null and closed_at is null', [quizId])
}

/** Only a quiz that nobody has opened yet. Everything else has answers from students. */
export async function deleteQuiz(db: Db, person: Person, quizId: number): Promise<void> {
  await findQuiz(db, person, quizId)
  const gone = await db.query('delete from quizzes where id = $1 and opened_at is null returning id', [quizId])
  if (gone.length === 0) throw new Problem(409, 'This quiz has already started, so it stays.')
}

/** For a student whose phone broke, or who pressed Finish too early. The old sheet is kept, but it no longer counts. */
export async function letStartAgain(db: Db, person: Person, quizId: number, studentId: number): Promise<void> {
  const quiz = await findQuiz(db, person, quizId)
  if (quiz.state === 'closed') throw new Problem(409, 'This quiz is closed.')
  await db.query(
    'update quiz_sheets set dropped_at = now(), dropped_by = $3 where quiz_id = $1 and person_id = $2 and dropped_at is null',
    [quizId, studentId, person.id],
  )
}

export async function quizOf(db: Db, person: Person, quizId: number): Promise<Quiz> {
  const quiz = await findQuiz(db, person, quizId)
  const [rows, counted] = await Promise.all([
    db.query<Omit<QuizStudent, 'inRoom' | 'score'>>(
      `select p.id, s.roll, p.name,
              case when h.id is null then 'none' when h.handed_in_at is not null then 'done'
                   when h.last_seen > now() - interval '${OFFLINE_AFTER} seconds' then 'online' else 'offline' end as phone,
              h.caught_at is not null as caught, h.got_again_at is not null as again,
              coalesce(h.online_seconds, 0) as online, coalesce(h.away_seconds, 0) as away, coalesce(h.typed, false) as typed,
              h.answers,
              coalesce(greatest(0, ceil(extract(epoch from h.handed_in_at - least(${CLOSES},
                q.opened_at + make_interval(mins => q.minutes + ${HAND_IN_MINUTES}))) / 60)), 0)::int as late
       from quizzes q
       join class_students s on s.class_id = q.class_id
       join people p on p.id = s.person_id
       left join quiz_sheets h on h.quiz_id = q.id and h.person_id = p.id and h.dropped_at is null
       where q.id = $1 order by s.roll`,
      [quizId],
    ),
    countedBetween(db, quiz.class_id, quiz.lesson_start, quiz.lesson_end),
  ])
  return {
    id: quiz.id,
    classId: quiz.class_id,
    className: quiz.class_name,
    title: quiz.title,
    minutes: quiz.minutes,
    questions: quiz.questions,
    state: quiz.state,
    secondsLeft: quiz.seconds_left,
    code: quiz.state === 'open' ? quiz.code : null,
    students: rows.map((student) => ({
      ...student,
      inRoom: counted && counted.has(student.id),
      score: student.answers && scoreOf(quiz.questions, student.answers),
    })),
  }
}

interface QuizRow {
  id: number
  class_id: number
  class_name: string
  title: string
  minutes: number
  questions: QuizQuestion[]
  code: string
  state: QuizState
  seconds_left: number
  lesson_start: Date
  lesson_end: Date
}

/** Finds a quiz the person may work on. Other teachers' quizzes look like they do not exist. */
async function findQuiz(db: Db, person: Person, quizId: number): Promise<QuizRow> {
  const [quiz] = await db.query<QuizRow>(
    `select q.id, q.class_id, k.name as class_name, q.title, q.minutes, q.questions, q.code, ${STATE} as state,
            coalesce(greatest(0, ceil(extract(epoch from q.opened_at + make_interval(mins => q.minutes) - now()))), 0)::int as seconds_left,
            coalesce(q.opened_at, now()) - interval '${LESSON_HOURS} hours' as lesson_start,
            least(now(), ${CLOSES}) as lesson_end
     from quizzes q join classes k on k.id = q.class_id
     where q.id = $1 and ($2::int is null or k.teacher_id = $2::int)`,
    [quizId, teacherId(person)],
  )
  if (!quiz) throw new Problem(404, 'There is no quiz like this.')
  return quiz
}

// ---------- The student ----------

/** The latest quizzes of a student's classes. */
export async function quizzesOfStudent(db: Db, student: Person): Promise<OwnQuiz[]> {
  const quizzes = await db.query<Omit<OwnQuiz, 'questions' | 'score'> & { questions: QuizQuestion[]; answers: Answers | null }>(
    `select q.id, k.name as "className", q.title, q.minutes, q.questions, ${STATE} as state, h.answers,
            case when h.id is null then 'none' when h.handed_in_at is null then 'got' else 'done' end as step
     from class_students s
     join classes k on k.id = s.class_id
     join quizzes q on q.class_id = k.id
     left join quiz_sheets h on h.quiz_id = q.id and h.person_id = s.person_id and h.dropped_at is null
     where s.person_id = $1 order by q.id desc limit ${QUIZZES_SHOWN}`,
    [student.id],
  )
  return quizzes.map(({ questions, answers, ...quiz }) => ({
    ...quiz,
    questions: questions.length,
    score: quiz.state === 'closed' && answers ? scoreOf(questions, answers) : null,
  }))
}

/** Gives a phone the locked questions, and a ticket that says whose they are. */
export async function getReady(db: Db, student: Person, phone: string, quizId: number): Promise<{ ticket: string; locked: Locked }> {
  const [quiz] = await db.query<{ locked: Locked; state: QuizState }>(
    `select q.locked, ${STATE} as state from quizzes q join class_students s on s.class_id = q.class_id
     where q.id = $1 and s.person_id = $2`,
    [quizId, student.id],
  )
  if (!quiz) throw new Problem(404, 'There is no quiz like this in your classes.')
  if (quiz.state === 'closed') throw new Problem(410, 'This quiz is over.')

  const ticket = randomBytes(16).toString('hex')
  const values = [quizId, student.id, phone, hashToken(ticket)]
  const fresh = await db.query(
    'insert into quiz_sheets (quiz_id, person_id, phone, ticket) values ($1, $2, $3, $4) on conflict do nothing returning id',
    values,
  )
  if (fresh.length > 0) return { ticket, locked: quiz.locked }

  // The same student on the same phone may ask again, for example after closing the page. The new ticket replaces the old one.
  const again = await db.query(
    `update quiz_sheets h set ticket = $4, last_seen = now(), got_again_at = case when q.opened_at is null then null else now() end
     from quizzes q where q.id = h.quiz_id and h.quiz_id = $1 and h.person_id = $2 and h.phone = $3
       and h.dropped_at is null and h.handed_in_at is null returning h.id`,
    values,
  )
  if (again.length > 0) return { ticket, locked: quiz.locked }

  const [own] = await db.query<{ done: boolean }>(
    'select handed_in_at is not null as done from quiz_sheets where quiz_id = $1 and person_id = $2 and dropped_at is null',
    [quizId, student.id],
  )
  if (own?.done) throw new Problem(409, 'You have already handed in this quiz.')
  if (own) throw new Problem(409, 'You got this quiz on another phone. Go on there, or ask your teacher to let you start again.')
  throw new Problem(409, 'Another student already has the quiz on this phone. Everybody needs their own.')
}

/** A phone with internet calls. "writing" means that its questions are open, and then it should not have any. */
export async function phoneCalls(db: Db, ticket: string, writing: boolean): Promise<QuizState> {
  const [sheet] = await db.query<{ state: QuizState }>(
    `update quiz_sheets h set last_seen = now(), caught_at = case when $2 then coalesce(h.caught_at, now()) else h.caught_at end
     from quizzes q where q.id = h.quiz_id and h.ticket = $1 and h.dropped_at is null
     returning ${STATE} as state`,
    [hashToken(ticket), writing],
  )
  if (!sheet) throw noSheet()
  return sheet.state
}

/** Saves the answers. Only the first ones count, so a phone can send them again when it did not hear back from us. */
export async function handIn(db: Db, { ticket, answers, typed, online, away }: HandIn): Promise<void> {
  const [sheet] = await db.query<{ id: number; questions: QuizQuestion[]; state: QuizState }>(
    `select h.id, q.questions, ${STATE} as state from quiz_sheets h join quizzes q on q.id = h.quiz_id
     where h.ticket = $1 and h.dropped_at is null`,
    [hashToken(ticket)],
  )
  if (!sheet) throw noSheet()
  if (sheet.state === 'ready') throw new Problem(409, 'This quiz has not started yet.')
  const fits =
    answers.length === sheet.questions.length &&
    answers.every((answer, place) => answer === null || sheet.questions[place].options[answer] !== undefined)
  if (!fits) throw new Problem(400, 'These answers do not fit the quiz.')
  await db.query(
    `update quiz_sheets set answers = $2, typed = $3, online_seconds = $4, away_seconds = $5, handed_in_at = now()
     where id = $1 and handed_in_at is null`,
    [sheet.id, JSON.stringify(answers), typed, online, away],
  )
}

const noSheet = () => new Problem(404, 'Your teacher has let you start this quiz again. Please open it once more.')

/** Only after the quiz, and only for students who handed in. Nobody else may see the right answers. */
export async function resultOf(db: Db, student: Person, quizId: number): Promise<QuizResult> {
  const [found] = await db.query<{ title: string; questions: QuizQuestion[]; answers: Answers; state: QuizState }>(
    `select q.title, q.questions, h.answers, ${STATE} as state from quizzes q join quiz_sheets h on h.quiz_id = q.id
     where q.id = $1 and h.person_id = $2 and h.dropped_at is null and h.handed_in_at is not null`,
    [quizId, student.id],
  )
  if (!found) throw new Problem(404, 'You did not hand in this quiz.')
  if (found.state !== 'closed') throw new Problem(409, 'You see the results when your teacher closes the quiz.')
  const { title, questions, answers } = found
  return { title, questions, answers, score: scoreOf(questions, answers) }
}
