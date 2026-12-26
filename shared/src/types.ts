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

export type Role = 'student' | 'writer' | 'approver' | 'admin'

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
