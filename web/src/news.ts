// Has anything happened to a notice since somebody checked it on this phone?

import type { NoticeCard } from '../../shared/src/types.ts'

/** How a notice was when somebody checked it on this phone. */
export interface Seen {
  code: string
  /** Which version of the words they saw. */
  number: number
  withdrawn: boolean
}

/** changed: the office wrote new words. withdrawn: it took the notice back. restored: the notice counts again. */
export type News = 'changed' | 'withdrawn' | 'restored'

/** A notice that was checked on this phone, the way it is now. */
export interface CheckedNotice {
  notice: NoticeCard
  /** What happened since they looked. null means nothing. */
  news: News | null
}

export function newsAbout(now: NoticeCard, seen: Seen): News | null {
  const withdrawn = now.state === 'withdrawn'
  if (withdrawn !== seen.withdrawn) return withdrawn ? 'withdrawn' : 'restored'
  return now.number === seen.number ? null : 'changed'
}
