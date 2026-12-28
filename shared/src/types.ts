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

/** One line in the list of latest notices. */
export interface NoticeCard {
  code: string
  tones: string
  office: string
  state: NoticeState
  title: string
  approvedAt: string
}

/** The answer to "is this message real?" */
export type FindAnswer =
  /** The notice the message was copied from, and the language the message is in. */
  | { notice: PublicNotice; lang: Lang }
  /** No office posted this. These notices are the closest, if any are close. */
  | { notice: null; close: NoticeCard[] }

export type Role = 'student' | 'teacher' | 'writer' | 'approver' | 'admin'

export interface Me {
  id: number
  name: string
  role: Role
  office: string | null
}

export type VersionState = 'waiting' | 'approved' | 'sent_back'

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
