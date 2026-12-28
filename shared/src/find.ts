// Finds the notice that a forwarded message was copied from.
//
// Common words such as "the" or "exam" say little about which notice it is. Rare
// words, such as a hall number, say a lot. So each word counts for more when fewer
// notices use it.

import { compare, wordsOf } from './compare.ts'

export interface Candidate {
  text: string
}

export interface Found<T> {
  item: T
  /** 0 to 1: how much of the message or of the notice is covered by the other. */
  likeness: number
}

/** Above this, the message is a copy of the notice, perhaps with changes. */
const COPY = 0.55
/** Above this, the notice is about something close. */
const CLOSE = 0.22
/** A copy needs this many words in the same order, so "exam on Monday" is not enough. */
const ENOUGH_WORDS = 5

/** The words of a notice never change, so we work them out once and keep them. That is most of the work. */
const known = new Map<string, Set<string>>()

function keysOf(text: string): Set<string> {
  const before = known.get(text)
  if (before) return before
  const keys = new Set(wordsOf(text).map((word) => word.key))
  if (known.size >= 5000) known.clear()
  known.set(text, keys)
  return keys
}

export function findNotice<T extends Candidate>(message: string, notices: T[]): { copy: Found<T> | null; close: Found<T>[] } {
  const sent = new Set(wordsOf(message).map((word) => word.key))
  const all = notices.map((item) => ({ item, words: keysOf(item.text) }))

  const usedBy = new Map<string, number>()
  for (const { words } of all) for (const word of words) usedBy.set(word, (usedBy.get(word) ?? 0) + 1)
  const worth = (word: string) => Math.log(1 + all.length / (usedBy.get(word) ?? 0.5))
  const total = (words: Iterable<string>) => Array.from(words).reduce((sum, word) => sum + worth(word), 0)
  const sentTotal = total(sent)

  const ranked = all
    .map(({ item, words }) => {
      const both = total([...sent].filter((word) => words.has(word)))
      // Either side may be longer: a greeting around the notice, or only its first line.
      return { item, likeness: both === 0 ? 0 : both / Math.min(sentTotal, total(words)) }
    })
    .filter(({ likeness }) => likeness >= CLOSE)
    .sort((a, b) => b.likeness - a.likeness)

  // Of the likely ones, the best copy is the one that shares the most words in the same order.
  let copy: Found<T> | null = null
  let most = ENOUGH_WORDS - 1
  for (const found of ranked.slice(0, 8)) {
    if (found.likeness < COPY) break
    const { shared, pieces } = compare(message, found.item.text)
    const wrong = pieces.filter((piece) => piece.kind === 'wrong').length
    if (shared - wrong / 10 > most) {
      most = shared - wrong / 10
      copy = found
    }
  }
  return { copy, close: ranked }
}
