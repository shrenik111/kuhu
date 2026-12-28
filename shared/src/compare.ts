// Compares a message somebody received with the words an office really wrote.
//
// Forwarded messages come with greetings, emojis and "please share". So we first
// find the part of the message that was copied from the notice, and then look for
// differences inside that part. Everything around it is reported separately.

import { codesIn } from './code.ts'
import type { Lang, NoticeText, PublicNotice } from './types.ts'

export interface Piece {
  text: string
  /** same: in both. wrong: only in the message. right: only in the notice. */
  kind: 'same' | 'wrong' | 'right'
}

export interface Comparison {
  /** The notice's words, with the message's own words next to them where they differ. */
  pieces: Piece[]
  /** True when words of the notice were changed, or left out where that matters. */
  changed: boolean
  /** What somebody else wrote around the notice, apart from greetings. */
  added: string[]
  /** True when the message has only a part of the notice. */
  partial: boolean
  /** True for a few words typed from a photo or from memory, instead of a copy. */
  brief: boolean
  /** How many words the message and the notice share, in the same order. */
  shared: number
}

interface Word {
  /** The word in a plain form, so that 5.30 PM and 5:30 pm count as the same. */
  key: string
  start: number
  end: number
}

// A number with its separators (5:30, 18/01/2027), or a word in any script.
const WORD = /\p{N}+(?:[:.,/-]\p{N}+)*|[\p{L}\p{M}\u200c\u200d]+(?:['’][\p{L}\p{M}]+)*/gu

export function wordsOf(text: string): Word[] {
  const words: Word[] = []
  for (const match of text.matchAll(WORD)) {
    const start = match.index
    const key = plain(match[0])
    // Read 18th as 18.
    const last = words.at(-1)
    if (last?.end === start && /^\d+$/.test(last.key) && /^(st|nd|rd|th)$/.test(key)) continue
    words.push({ key, start, end: start + match[0].length })
  }
  return words
}

function plain(word: string): string {
  const simple = word
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200c\u200d]/g, '')
    .replace(/’/g, "'")
    // Hindi and Telugu digits become 0 to 9.
    .replace(/[\u0966-\u096f]/g, (digit) => String(digit.charCodeAt(0) - 0x0966))
    .replace(/[\u0c66-\u0c6f]/g, (digit) => String(digit.charCodeAt(0) - 0x0c66))
  if (!/^\d/.test(simple)) return simple
  return simple
    .replace(/,/g, '')
    .split(/[:./-]/)
    .map((part) => part.replace(/^0+(?=\d)/, ''))
    .join(':')
}

const MATCH = 2
const SKIP = -1

/**
 * Lines up two lists of words (the Smith-Waterman method). Every matching word
 * scores 2 and every skipped word costs 1, so the best score marks the copied part.
 * When skipping is free, it lines up as many words as possible, from start to end.
 * Returns the pairs of matching places, in order.
 */
function lineUp(message: Word[], notice: Word[], skip = SKIP): [message: number, notice: number][] {
  const width = notice.length + 1
  const score = new Int32Array((message.length + 1) * width)
  let best = 0
  let bestAt = 0
  for (let m = 1; m <= message.length; m++) {
    for (let n = 1; n <= notice.length; n++) {
      const at = m * width + n
      const same = message[m - 1].key === notice[n - 1].key ? score[at - width - 1] + MATCH : 0
      score[at] = Math.max(0, same, score[at - width] + skip, score[at - 1] + skip)
      if (score[at] > 0 && score[at] >= best) {
        best = score[at]
        bestAt = at
      }
    }
  }

  const pairs: [number, number][] = []
  for (let at = bestAt; score[at] > 0; ) {
    const m = Math.floor(at / width)
    const n = at % width
    if (message[m - 1].key === notice[n - 1].key && score[at] === score[at - width - 1] + MATCH) {
      pairs.push([m - 1, n - 1])
      at -= width + 1
    } else if (score[at] === score[at - width] + skip) at -= width
    else at -= 1
  }
  return pairs.reverse()
}

/**
 * Words that people put around a forwarded message. Text made only of these is
 * harmless. Anything else is reported, because only the office can say if it is true.
 */
const GREETINGS = new Set(
  (
    'dear hi hello all everyone students student friends guys sir madam good morning afternoon evening night ' +
    'please pls kindly share forward forwarded many times this message with your the in to and of a groups group class batch ' +
    'important urgent notice note fyi read carefully as received thanks thank you regards code kuhu ' +
    'नमस्ते सुप्रभात प्रिय सभी छात्र छात्रों दोस्तों को में कृपया शेयर साझा करें सूचना धन्यवाद ' +
    'నమస్కారం శుభోదయం ప్రియమైన విద్యార్థులకు విద్యార్థులారా అందరికీ అందరూ దయచేసి షేర్ చేయండి గమనిక ధన్యవాదాలు'
  ).split(' '),
)

/** What a piece of text says once greetings and decoration are gone. Empty when nothing is left. */
function says(text: string): string {
  if (wordsOf(text).every((word) => GREETINGS.has(word.key))) return ''
  return text.replace(/^[\s\p{P}\p{S}]+|[\s*_~]+$/gu, '')
}

/** A message without the greetings before and after it. */
export function withoutGreetings(text: string): string {
  const words = wordsOf(text)
  const first = words.findIndex((word) => !GREETINGS.has(word.key))
  if (first === -1) return text.trim()
  const last = words.findLastIndex((word) => !GREETINGS.has(word.key))
  return text.slice(words[first].start, words[last].end)
}

/** Do two forwarded messages say the same? Greetings do not matter, every other word does. The first may be only a part. */
export function saysTheSame(message: string, other: string): boolean {
  const { changed, added, brief, shared } = compare(withoutGreetings(message), withoutGreetings(other))
  return shared >= CHANCE && !changed && added.length === 0 && !brief
}

export function compare(message: string, notice: string): Comparison {
  const sent = wordsOf(message)
  const real = wordsOf(notice)
  const pairs = lineUp(sent, real)
  const shared = pairs.length
  if (shared === 0) {
    return { pieces: [], changed: false, added: [says(message)].filter(Boolean), partial: true, brief: false, shared }
  }
  const [firstSent, firstReal] = pairs[0]
  const [lastSent, lastReal] = pairs.at(-1)!
  const partial = shared < real.length

  // A few words typed from a photo leave most of the notice out. That is no lie, so
  // there we only check the numbers: dates, times, rooms and amounts.
  if (sent.length < real.length * 0.6 && shared / (lastReal - firstReal + 1) < 0.75) {
    const known = new Set(real.map((word) => word.key))
    const wrong = sent.filter(({ key }) => /^\d/.test(key) && !known.has(key))
    const added = wrong.map(({ start, end }) => message.slice(start, end))
    return { pieces: [{ kind: 'same', text: notice }], changed: added.length > 0, added, partial, brief: true, shared }
  }

  const pieces: Piece[] = []
  const added: string[] = []
  const add = (kind: Piece['kind'], text: string) => addTo(pieces, kind, text)
  const realText = (from: number, to: number) => cut(notice, real, from, to)
  const startsSentence = (n: number) => n >= real.length || /(^|[\n.!?।])\s*$/.test(notice.slice(0, real[n].start))

  // Before the copied part. Leaving out whole sentences is fine, but leaving out half
  // of one is not: "No bus on Monday" must not pass as "bus on Monday".
  const before = says(message.slice(0, sent[firstSent].start))
  if (firstReal === 0) {
    if (before) added.push(before)
  } else if (before) {
    add('wrong', `${before} `)
    add('right', realText(0, firstReal))
  } else {
    let from = firstReal
    while (!startsSentence(from)) from--
    add('same', realText(0, from))
    add('right', realText(from, firstReal))
  }

  pairs.forEach(([m, n], i) => {
    add('same', realText(n, n + 1))
    const next = pairs[i + 1]
    if (!next) return
    if (next[0] > m + 1) add('wrong', `${message.slice(sent[m + 1].start, sent[next[0] - 1].end)} `)
    add('right', realText(n + 1, next[1]))
  })

  // After the copied part, in the same way.
  const after = says(message.slice(sent[lastSent].end))
  if (lastReal === real.length - 1) {
    if (after) added.push(after)
  } else if (after) {
    add('wrong', `${after} `)
    add('right', realText(lastReal + 1, real.length))
  } else {
    let to = lastReal + 1
    while (!startsSentence(to)) to++
    add('right', realText(lastReal + 1, to))
    add('same', realText(to, real.length))
  }

  return { pieces, changed: pieces.some((piece) => piece.kind !== 'same'), added, partial, brief: false, shared }
}

/** Joins a piece to the one before it when both are of the same kind. */
function addTo(pieces: Piece[], kind: Piece['kind'], text: string) {
  const last = pieces.at(-1)
  if (last?.kind === kind) last.text += text
  else if (text) pieces.push({ kind, text })
}

/** Some words of a text, with the spaces and commas that follow them. */
function cut(text: string, words: Word[], from: number, to: number): string {
  return text.slice(from === 0 ? 0 : (words[from]?.start ?? text.length), words[to]?.start ?? text.length)
}

export const asOneText = ({ title, body }: NoticeText) => `${title}\n${body}`

/**
 * What an office changed: the words it took out are "wrong", the words it put in are "right".
 * Both texts come from the office, so unlike compare, this never leaves anything out.
 */
export function whatChanged(before: NoticeText, after: NoticeText): Piece[] {
  const [old, now] = [asOneText(before), asOneText(after)]
  const [oldWords, nowWords] = [wordsOf(old), wordsOf(now)]
  const pieces: Piece[] = []
  let o = 0
  let n = 0
  // The last "pair" is the end of both texts, so that changes after the last shared word are not lost.
  for (const [nextOld, nextNow] of [...lineUp(oldWords, nowWords, 0), [oldWords.length, nowWords.length]]) {
    if (nextOld > o) {
      const start = oldWords[o].start
      // The old words had a space in front of them, even where the new text has none.
      const gap = /\S$/.test(pieces.at(-1)?.text ?? '') && /\s/.test(old[start - 1]) ? ' ' : ''
      addTo(pieces, 'wrong', `${gap}${old.slice(start, oldWords[nextOld - 1].end)} `)
    }
    if (nextNow > n) addTo(pieces, 'right', cut(now, nowWords, n, nextNow))
    addTo(pieces, 'same', cut(now, nowWords, nextNow, nextNow + 1))
    o = nextOld + 1
    n = nextNow + 1
  }
  return pieces
}

/**
 * same:    the message says what the office wrote
 * old:     it says what the office wrote before it changed the notice
 * added:   the notice is right, but somebody put more words around it
 * changed: somebody changed the words
 * about:   only a few words, and none of the numbers are wrong
 * other:   it carries this notice's code, but says something else
 */
export type MessageState = 'same' | 'old' | 'added' | 'changed' | 'about' | 'other'

/** Fewer shared words than this is chance. */
const CHANCE = 5

/** Decides what is true about a message, once we know which notice it is about. */
export function checkMessage(message: string, notice: PublicNotice, lang: Lang): Comparison & { state: MessageState } {
  const words = withoutExtras(message, notice.code)
  const now = compare(words, asOneText(notice.text[lang] ?? notice.text.en))
  if (now.shared < CHANCE) {
    return { ...now, pieces: [], state: wordsOf(words).length >= CHANCE * 2 ? 'other' : 'about' }
  }
  if (!now.changed) return { ...now, state: now.added.length > 0 ? 'added' : now.brief ? 'about' : 'same' }
  const wasTrue = notice.earlier.some((version) => {
    const text = version.text[lang]
    return text !== undefined && !compare(words, asOneText(text)).changed
  })
  return { ...now, state: wasTrue ? 'old' : 'changed' }
}

/**
 * Takes out what WhatsApp and Kuhu add themselves: the notice's own link and code, and
 * the "[26/12, 9:14 pm] Ravi:" that WhatsApp puts in front of copied messages.
 */
function withoutExtras(message: string, code: string): string {
  const text = message.replace(/^\[[^\]\n]{4,40}\] [^:\n]{1,40}: /gm, '').replace(/https?:\S+\/n\/\S+/gi, ' ')
  const own = codesIn(text).filter((found) => found.code === code)
  return own.reduce((rest, { written }) => rest.replaceAll(written, ' '), text)
}
