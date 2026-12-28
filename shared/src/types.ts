// The shapes that the server sends and the website shows.
// If you change something here, both sides have to change with it.

export type Lang = 'en' | 'hi' | 'te'
export const LANGS: Lang[] = ['en', 'hi', 'te']

export interface NoticeText {
  title: string
  body: string
}

/** English is always there. Hindi and Telugu are there when the office wrote them. */
export type NoticeTexts = { en: NoticeText } & Partial<Record<Lang, NoticeText>>

/**
 * real:      the office posted this and it still stands
 * changed:   real, but the office has changed the words since the first version
 * withdrawn: the office took it back
 */
export type NoticeState = 'real' | 'changed' | 'withdrawn'

export interface PublicVersion {
  number: number
  text: NoticeTexts
  approvedAt: string
}

/** What a student sees after hearing a chirp or typing a code. */
export interface PublicNotice extends PublicVersion {
  code: string
  tones: string
  office: string
  state: NoticeState
  withdrawnAt: string | null
  withdrawReason: string | null
  /** Older versions, newest first. */
  earlier: PublicVersion[]
}

/** One line in a list of notices. */
export interface NoticeCard {
  code: string
  /** Which version of the words this is. It goes up when the office changes them. */
  number: number
  tones: string
  office: string
  state: NoticeState
  title: string
  approvedAt: string
}

/** The notice that a message was copied from, and the language the message is in. */
export interface FoundNotice {
  notice: PublicNotice
  lang: Lang
}

/** No office posted this message. */
export interface NothingFound {
  notice: null
  /** The closest notices, if any are close. */
  close: NoticeCard[]
  /** What an office said about it. null when nobody has asked yet. */
  asked: AskedMessage | null
}

/** The answer to "is this message real?" */
export type FindAnswer = FoundNotice | NothingFound

export interface Office {
  id: number
  name: string
}

/**
 * waiting:   the office has not answered yet
 * denied:    the office did not send this message
 * posted:    the office posted a notice about it
 * dismissed: the office found no question in it, for example in a joke
 */
export type AskedState = 'waiting' | 'denied' | 'posted' | 'dismissed'

/** A message that no office has posted, after somebody asked an office about it. */
export interface AskedMessage {
  id: number
  /** The words of the person who is looking. Somebody else may have added a name or a private line, and nobody else sees that. */
  message: string
  office: string
  state: AskedState
  /** How many phones asked about this message. */
  people: number
  /** True when this phone is one of them. */
  mine: boolean
  askedAt: string
  /** True when the office has left it waiting for more than a day. */
  late: boolean
  answeredAt: string | null
  /** The notice about it, once it is posted. */
  notice: NoticeCard | null
}

export type Role = 'student' | 'teacher' | 'writer' | 'approver' | 'admin'

export interface Me {
  id: number
  name: string
  role: Role
  office: string | null
}

export type VersionState = 'waiting' | 'approved' | 'sent_back'

/** So many notices an office gets at once. More would be slow on a phone. What waits for approval comes first. */
export const OFFICE_SHOWN = 300

/** What the office sees, including versions that nobody has approved yet. */
export interface OfficeNotice {
  code: string
  tones: string
  office: string
  /** null until the first version is approved. */
  state: NoticeState | null
  withdrawReason: string | null
  /** The words that students see now. null until the first version is approved. */
  live: NoticeTexts | null
  latest: {
    number: number
    text: NoticeTexts
    state: VersionState
    writtenBy: string
    /** True when the person looking wrote it, so they cannot approve it. */
    mine: boolean
    note: string | null
    createdAt: string
  }
}

/** A question from students, the way the office sees it. */
export interface OfficeQuestion {
  id: number
  message: string
  office: string
  people: number
  askedAt: string
  late: boolean
  /** Who sent it here from another office, such as "Kavya R, Exam Branch". */
  passedBy: string | null
  /** True when somebody wrote a notice about it, and nobody has approved that notice yet. */
  drafted: boolean
  /** null while the office has not decided. */
  decision: 'denied' | 'dismissed' | null
  decidedBy: string | null
  decidedAt: string | null
}

export interface LogLine {
  at: string
  who: string
  action: string
  detail: string | null
}

// ---------- Attendance ----------

/** What a student's phone is told after it heard a chirp in class. */
export interface HereAnswer {
  className: string
  /** Different chirps heard lately, up to the number we need. */
  heard: number
  present: boolean
}

/** One round on a student's own page. */
export interface OwnRound {
  id: number
  className: string
  startedAt: string
  open: boolean
  present: boolean
}

/** One class on the teacher's page. */
export interface ClassCard {
  id: number
  name: string
  students: number
  /** The latest rounds of attendance, newest first. */
  rounds: { id: number; startedAt: string; present: number; open: boolean }[]
  /** The latest quizzes, newest first. */
  quizzes: { id: number; title: string; state: QuizState; handedIn: number }[]
}

export interface RoundStudent {
  id: number
  roll: string
  name: string
  present: boolean
  /** How many different chirps the phone has heard. */
  heard: number
  /** If the phone is listening now, or was listening before. */
  listening: 'now' | 'before' | null
  /** Who decided this by hand, if anybody did. Then it no longer matters what the phone heard. */
  byHand: string | null
  /** We have not seen this phone with this student before, but we know another one. */
  newPhone: boolean
}

/** One round of attendance: a class, on one day. */
export interface Round {
  id: number
  className: string
  startedAt: string
  /** How long chirps can still be played. 0 when the round is closed. */
  secondsLeft: number
  /** The number of the newest chirp that any phone heard. */
  lastHeard: number
  /** How many people the teacher counted in the room. */
  heads: number | null
  students: RoundStudent[]
}

/** ready: phones can get the questions, but they are locked. open: the chirp has played. closed: everybody sees results. */
export type QuizState = 'ready' | 'open' | 'closed'

/** A question the way a phone shows it. */
export interface OpenQuestion {
  text: string
  options: string[]
}

/** A question the way the teacher writes it. */
export interface QuizQuestion extends OpenQuestion {
  /** The place of the right option, counted from 0. A phone gets this only after the quiz. */
  right: number
}

export interface QuizDraft {
  title: string
  minutes: number
  questions: QuizQuestion[]
}

/** The option a student chose for every question, or null where they chose nothing. */
export type Answers = (number | null)[]

export interface QuizStudent {
  id: number
  roll: string
  name: string
  /** none: has not got the questions. online or offline: has them. done: handed in. */
  phone: 'none' | 'online' | 'offline' | 'done'
  /** Our server heard from this phone while its questions were open. */
  caught: boolean
  /** Seconds with internet, and seconds away from the page, while the questions were open. The phone tells us at the end. */
  online: number
  away: number
  /** They typed the code. So we do not know if the phone heard the chirp in the room. */
  typed: boolean
  /** They got the questions once more after the quiz had started. */
  again: boolean
  /** How many minutes too late the answers came. 0 is in time. */
  late: number
  /** If the attendance of this lesson counted them. null when nobody took attendance. */
  inRoom: boolean | null
  answers: Answers | null
  /** How many answers are right. null until they hand in. */
  score: number | null
}

/** What the teacher sees. */
export interface Quiz extends QuizDraft {
  id: number
  classId: number
  className: string
  state: QuizState
  /** Counts down while the quiz is open. */
  secondsLeft: number
  /** What the chirp carries. null until the teacher opens the quiz. */
  code: string | null
  students: QuizStudent[]
}

/** A quiz the way a student finds it on their page. */
export interface OwnQuiz {
  id: number
  className: string
  title: string
  minutes: number
  /** How many questions it has. */
  questions: number
  state: QuizState
  /** none: this student has not got the questions. got: they have them. done: they handed in. */
  step: 'none' | 'got' | 'done'
  /** After the quiz is closed. */
  score: number | null
}

/** After the quiz, for a student who handed in. */
export interface QuizResult {
  title: string
  questions: QuizQuestion[]
  answers: Answers
  score: number
}

/** What a phone sends when the quiz is over. */
export interface HandIn {
  /** Proves whose answers these are. The phone got it together with the locked questions. */
  ticket: string
  answers: Answers
  typed: boolean
  online: number
  away: number
}
