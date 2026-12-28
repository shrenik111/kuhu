// What this phone remembers by itself. Our server keeps none of it.

import type { Lang, PublicNotice } from '../../shared/src/types.ts'
import type { Seen } from './news.ts'

// Person 2 builds these four. See docs/tasks/person-2.md, prompt 4.

/** Remembers how a notice is right now, so that the front page can say when it changes. */
export function rememberNotice(_notice: PublicNotice) {}

/** The notices that were checked on this phone, newest first. */
export function seenNotices(): Seen[] {
  return []
}

export function rememberLanguage(_lang: Lang) {}

/** The language they chose last. */
export function rememberedLanguage(): Lang {
  return 'en'
}
