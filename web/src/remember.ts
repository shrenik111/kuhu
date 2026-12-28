// What this phone remembers by itself. Our server keeps none of it.

import { LANGS, type Lang, type PublicNotice } from '../../shared/src/types.ts'
import type { Seen } from './news.ts'

export function read(key: string): unknown {
  try {
    const value = localStorage.getItem(key)
    return value === null ? null : JSON.parse(value)
  } catch {
    return null
  }
}

export function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // The browser may refuse to save data.
  }
}

/** Remembers how a notice is right now, so that the front page can say when it changes. */
export function rememberNotice(notice: PublicNotice) {
  const updated: Seen[] = [
    {
      code: notice.code,
      number: notice.number,
      withdrawn: notice.state === 'withdrawn',
    },
    ...seenNotices().filter(item => item.code !== notice.code),
  ]

  write('kuhu-notices', updated.slice(0, 6))
}

/** The notices that were checked on this phone, newest first. */
export function seenNotices(): Seen[] {
  const value = read('kuhu-notices')
  return Array.isArray(value) ? value : []
}

export function rememberLanguage(lang: Lang) {
  write('kuhu-language', lang)
}

/** The language they chose last. */
export function rememberedLanguage(): Lang {
  const value = read('kuhu-language')
  return LANGS.find(lang => lang === value) ?? 'en'
}