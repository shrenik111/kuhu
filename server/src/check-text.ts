// Checks what an office typed before it goes into the database.

import { asSeen } from '../../shared/src/compare.ts'
import { LANGS, type Lang, type NoticeTexts } from '../../shared/src/types.ts'
import { Problem } from './problem.ts'

const NAMES: Record<Lang, string> = { en: 'English', hi: 'Hindi', te: 'Telugu' }
export const TITLE_MAX = 120
export const BODY_MAX = 2000

export function checkTexts(input: unknown): NoticeTexts {
  const given = (input ?? {}) as Partial<Record<Lang, { title?: unknown; body?: unknown }>>
  const texts: Partial<NoticeTexts> = {}
  for (const lang of LANGS) {
    const title = clean(given[lang]?.title)
    const body = clean(given[lang]?.body)
    if (!title && !body && lang !== 'en') continue
    if (title.length < 4) throw new Problem(400, `Write a title in ${NAMES[lang]}.`, `${lang}.title`)
    if (title.length > TITLE_MAX) throw new Problem(400, `Keep the title under ${TITLE_MAX} letters.`, `${lang}.title`)
    if (body.length < 10) throw new Problem(400, `Write the notice in ${NAMES[lang]}.`, `${lang}.body`)
    if (body.length > BODY_MAX) throw new Problem(400, `Keep the notice under ${BODY_MAX} letters.`, `${lang}.body`)
    texts[lang] = { title, body }
  }
  return texts as NoticeTexts
}

export function checkLine(input: unknown, message: string, field: string): string {
  const line = clean(input)
  if (line.length < 4 || line.length > 300) throw new Problem(400, message, field)
  return line
}

/**
 * What somebody typed, ready to compare and to store. Takes out what no keyboard makes and what
 * Postgres refuses: control characters, and halves of a broken emoji.
 */
export const clean = (input: unknown) =>
  typeof input === 'string'
    ? asSeen(input).replace(/\r\n/g, '\n').replace(/(?![\n\t])[\p{Cc}\p{Cs}]/gu, '').trim()
    : ''
