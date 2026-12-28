// Compares a message somebody received with the words an office really wrote.
//
// Forwarded messages come with greetings, emojis and "please share". So we first
// find the part of the message that was copied from the notice, and then look for
// differences inside that part. Everything around it is reported separately.

import { codesIn } from './code.ts'
import { LANGS, type Lang, type NoticeText, type NoticeTexts, type PublicNotice } from './types.ts'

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
  /** The part of the message that was copied, in the message's own words. */
  copied: string
}

interface Word {
  /** The word in a plain form, so that 5.30 PM and 5:30 pm count as the same. */
  key: string
  start: number
  end: number
}

// What counts as a word:
// - a.m. and p.m., a number with its separators (5:30, 10–4, 18/01/2027), and a word in any script
// - letters that are drawn as pictures, such as 🅽🅾🆃, because people read them too
// - the few signs that change what a text says: ₹, %, < and > in front of a number, and ❌
// A word starts with a letter, because many emojis have an invisible part: ⚠️ is ⚠ and one more character.
const PICTURES = 'Ⓐ-ⓩ\\u{1f110}-\\u{1f129}\\u{1f130}-\\u{1f149}\\u{1f150}-\\u{1f169}\\u{1f170}-\\u{1f189}\\u{1f1e6}-\\u{1f1ff}'
const WORD = new RegExp(
  [
    '[ap]\\.\\s?m(?![\\p{L}\\p{M}])\\.?',
    '\\p{N}+(?:(?::\\s?|[.,/\\-\\u2010-\\u2015\\u2212])\\p{N}+)*',
    `[\\p{L}${PICTURES}][\\p{L}\\p{M}\\u200c\\u200d\\ufe0f${PICTURES}]*(?:['’][\\p{L}\\p{M}]+)*`,
    '[\\p{Sc}%❌❎✖✗✘🚫🙅👎🆓⇄]|[<>≤≥≠](?=\\s?\\p{N})',
  ].join('|'),
  'giu',
)

/**
 * A text as people see it. Hidden marks can turn the reading direction around: somebody sends 12, and the
 * phone shows 21. None of our three languages needs them, so we put a sign in their place that everybody
 * can see. The other marks are invisible and would only get in the way.
 */
export const asSeen = (text: string) =>
  text.replace(/[\u200f\u061c\u202b\u202e\u2067]/g, '⇄').replace(/[\u00ad\u200b\u200e\u202a\u202c\u202d\u2060-\u2066\u2068\u2069\ufeff]/g, '')

export function wordsOf(text: string): Word[] {
  const words: Word[] = []
  for (const match of text.matchAll(WORD)) {
    const start = match.index
    // The flag is made of the letters I and N, but it is only decoration.
    if (match[0].replaceAll('🇮🇳', '') === '') continue
    const key = plain(match[0])
    // Read 18th as 18.
    const last = words.at(-1)
    if (last?.end === start && /^\d+$/.test(last.key) && /^(st|nd|rd|th)$/.test(key)) continue
    words.push({ key, start, end: start + match[0].length })
  }
  return words
}

/** Other ways to write the same word. */
const SAME = new Map(
  (
    'jan=january feb=february mar=march apr=april jun=june jul=july aug=august sep=september sept=september oct=october nov=november dec=december ' +
    'mon=monday tue=tuesday tues=tuesday wed=wednesday thu=thursday thur=thursday thurs=thursday fri=friday sat=saturday sun=sunday ' +
    '₹=rs inr=rs %=percent'
  )
    .split(' ')
    .map((pair) => pair.split('=') as [string, string]),
)

/** 🅐, 🅰 and 🇦 are the first letters of three alphabets that are drawn as pictures. */
const PICTURE_ALPHABETS = [0x1f150, 0x1f170, 0x1f1e6]

/** Turns 🅽 into n. */
function plainLetter(picture: string): string {
  const number = picture.codePointAt(0)!
  const first = PICTURE_ALPHABETS.find((start) => number >= start && number < start + 26)
  return first === undefined ? picture : String.fromCharCode('a'.charCodeAt(0) + number - first)
}

function plain(word: string): string {
  const simple = word
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200c\u200d\ufe0f()]/g, '')
    .replace(/’/g, "'")
    .replace(/[\u{1f150}-\u{1f1ff}]/gu, plainLetter)
    // Hindi and Telugu digits become 0 to 9.
    .replace(/[\u0966-\u096f]/g, (digit) => String(digit.charCodeAt(0) - 0x0966))
    .replace(/[\u0c66-\u0c6f]/g, (digit) => String(digit.charCodeAt(0) - 0x0c66))
  if (/^[ap]\.\s?m/.test(simple)) return `${simple[0]}m`
  if (!/^\d/.test(simple)) return SAME.get(simple) ?? simple
  return simple
    .replace(/[,\s]/g, '')
    .split(/[:./\-\u2010-\u2015\u2212]/)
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
  // Comparing two numbers is faster than comparing two words, and this happens a million times.
  const numbers = new Map<string, number>()
  const numberOf = ({ key }: Word) => numbers.get(key) ?? numbers.set(key, numbers.size).get(key)!
  const theirs = message.map(numberOf)
  const ours = notice.map(numberOf)
  let best = 0
  let bestAt = 0
  for (let m = 1; m <= theirs.length; m++) {
    for (let n = 1; n <= ours.length; n++) {
      const at = m * width + n
      const same = theirs[m - 1] === ours[n - 1] ? score[at - width - 1] + MATCH : 0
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
 * Words that people put around a forwarded message. Text made only of these is harmless. Anything else
 * is reported, because only the office can say if it is true. So no word may be in here that could
 * build a statement, such as "is", "new" or "evening".
 */
const GREETINGS = new Set(
  (
    'dear hi hello hey all everyone everybody students student friends guys folks team sir madam mam respected greetings ' +
    'please pls plz kindly share shared sharing forward forwarding forwarded fwd fwded fw circulate many times ' +
    'this that message msg with your the to and of a in from group groups class batch cr hod ' +
    'important urgent attention notice note fyi read carefully gentle reminder info information announcement official ' +
    'as received posted regards thanks thank you code kuhu ' +
    'नमस्ते सुप्रभात प्रिय सभी छात्र छात्रों दोस्तों को में कृपया शेयर साझा करें सूचना धन्यवाद ध्यान दें महत्वपूर्ण नोटिस ' +
    'నమస్కారం శుభోదయం ప్రియమైన విద్యార్థులకు విద్యార్థులారా అందరికీ అందరూ దయచేసి షేర్ చేయండి గమనిక ధన్యవాదాలు ముఖ్యమైన నోటీసు గమనించండి'
  ).split(' '),
)

/** These are harmless only as a whole. "Good evening" is a greeting, but "evening batch" is not. */
const PHRASES = (
  'good morning, good afternoon, good evening, good night, for your information, for all, for everyone, ' +
  'check this, check this out, see this, see below, find below, given below, find the notice below, here is, this is to inform, ' +
  'new notice, latest notice, new update, latest update, must read, do share, have a look, ' +
  'is this true, is it true, is this real, is it real, is this correct, is this official, is this fake'
)
  .split(', ')
  .map((phrase) => phrase.split(' '))

/** For every word: is it only a greeting, "please share" or the name of the office? */
function areHarmless(words: Word[], office = ''): boolean[] {
  const harmless = words.map(({ key }) => GREETINGS.has(key))
  for (const phrase of [...PHRASES, wordsOf(office).map(({ key }) => key)]) {
    words.forEach((_, at) => {
      if (phrase.length > 0 && phrase.every((key, i) => words[at + i]?.key === key)) harmless.fill(true, at, at + phrase.length)
    })
  }
  return harmless
}

/** What a piece of text says without greetings, decoration and the name of the office. Empty when nothing is left. */
function says(text: string, office: string): string {
  const words = wordsOf(text)
  if (areHarmless(words, office).every(Boolean)) return ''
  return text.slice(words[0].start).replace(/[\s*_~]+$/u, '')
}

/** WhatsApp puts "[26/12, 9:14 pm] Ravi: " in front of copied messages, and "26/12/26, 9:14 pm - Ravi: " in a saved chat. */
const SENDER = /^\[?\d{1,4}[/.-]\d{1,2}(?:[/.-]\d{2,4})?,? \d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s?[ap]\.?m\.?)?(?:\]| -) [^\n:,!?]{1,25}: /gim
/** WhatsApp shows ~these words~ crossed out, so they do not count. */
const CROSSED_OUT = /(^|[^\p{L}\p{N}~])~[^~\s](?:[^~\n]*[^~\s])?~(?![\p{L}\p{N}~])/gu

/** A message without what WhatsApp adds to it. */
const withoutWhatsApp = (message: string) => asSeen(message).replace(SENDER, '').replace(CROSSED_OUT, '$1 ')

/** A message without the greetings before and after it. */
export function withoutGreetings(message: string): string {
  const text = withoutWhatsApp(message)
  const words = wordsOf(text)
  const harmless = areHarmless(words)
  const first = harmless.indexOf(false)
  if (first === -1) return text.trim()
  return text.slice(words[first].start, words[harmless.lastIndexOf(false)].end)
}

/**
 * Do two forwarded messages say the same? Greetings do not matter, every other word does. The first may be only a
 * part of the other. With "inside", the first may also have the whole other one inside it, and more around that.
 * Returns the part they share, in the words of the first, or null when they say something else.
 */
export function samePart(message: string, other: string, inside = false): string | null {
  // A greeting can also be the first word of a real sentence, such as "The" or "All". So we try with and without it.
  for (const text of [withoutWhatsApp(other), withoutGreetings(other)]) {
    const { changed, added, partial, brief, shared, copied } = compare(withoutWhatsApp(message), text)
    if (shared >= CHANCE && !changed && !brief && (added.length === 0 || (inside && !partial))) return copied
  }
  return null
}

/** After these words, even a comma turns the meaning around. */
const TURNS = new Set("no not never only without except unless don't नहीं मत లేదు కాదు వద్దు".split(' '))

/** "No! Hot water in Block C" says the opposite of "No hot water in Block C", with the same words. */
const turnsAround = (word: Word, sent: string, real: string) => TURNS.has(word.key) && /[.,:;!?…।–—-]/.test(sent) && !/[.,:;!?…।–—-]/.test(real)

export function compare(message: string, notice: string, office = ''): Comparison {
  const sent = wordsOf(message)
  const real = wordsOf(notice)
  const pairs = lineUp(sent, real)
  const shared = pairs.length
  if (shared === 0) {
    return { pieces: [], changed: false, added: [says(message, office)].filter(Boolean), partial: true, brief: false, shared, copied: '' }
  }
  const [firstSent, firstReal] = pairs[0]
  const [lastSent, lastReal] = pairs.at(-1)!
  const partial = shared < real.length
  const copied = message.slice(sent[firstSent].start, sent[lastSent].end)

  // A few words typed from a photo leave most of the notice out. That is no lie, so
  // there we only check the numbers: dates, times, rooms and amounts.
  if (sent.length < real.length * 0.6 && shared / (lastReal - firstReal + 1) < 0.75) {
    const known = new Set(real.map((word) => word.key))
    const wrong = sent.filter(({ key }) => /^\d/.test(key) && !known.has(key))
    const added = wrong.map(({ start, end }) => message.slice(start, end))
    return { pieces: [{ kind: 'same', text: notice }], changed: added.length > 0, added, partial, brief: true, shared, copied }
  }

  const pieces: Piece[] = []
  const added: string[] = []
  const add = (kind: Piece['kind'], text: string) => addTo(pieces, kind, text)
  const realText = (from: number, to: number) => cut(notice, real, from, to)
  // A notice can start with a symbol, so the first word is not always at the very beginning.
  const startsSentence = (n: number) => n === 0 || n >= real.length || /[\n.!?।]\s*$/.test(notice.slice(0, real[n].start))

  // Before the copied part. Leaving out whole sentences is fine, but leaving out half
  // of one is not: "No bus on Monday" must not pass as "bus on Monday".
  const before = says(message.slice(0, sent[firstSent].start), office)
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
    const next = pairs[i + 1]
    if (next && turnsAround(sent[m], message.slice(sent[m].end, sent[m + 1].start), notice.slice(real[n].end, real[n + 1].start))) {
      add('wrong', message.slice(sent[m].start, sent[m + 1].start))
      add('right', realText(n, n + 1))
    } else add('same', realText(n, n + 1))
    if (!next) return
    if (next[0] > m + 1) add('wrong', `${message.slice(sent[m + 1].start, sent[next[0] - 1].end)} `)
    add('right', realText(n + 1, next[1]))
  })

  // After the copied part, in the same way.
  const after = says(message.slice(sent[lastSent].end), office)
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

  return { pieces, changed: pieces.some((piece) => piece.kind !== 'same'), added, partial, brief: false, shared, copied }
}

/** Joins a piece to the one before it when both are of the same kind. */
function addTo(pieces: Piece[], kind: Piece['kind'], text: string) {
  const last = pieces.at(-1)
  if (last?.kind === kind) last.text += text
  else if (text) pieces.push({ kind, text })
}

/** Some words of a text, with the spaces and commas that follow them. */
function cut(text: string, words: Word[], from: number, to: number): string {
  if (from === to) return ''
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

/** Decides what is true about a message, once we know which notice it is about. Our own address is needed to know our own links. */
export function checkMessage(message: string, notice: PublicNotice, lang: Lang, site = ''): Comparison & { state: MessageState } {
  const words = withoutExtras(message, notice.code, site)
  const now = compare(inOneLanguage(words, notice.text, lang), asOneText(notice.text[lang] ?? notice.text.en), notice.office)
  if (now.shared < CHANCE) {
    // They have this notice's code. Is the rest about something else?
    const said = wordsOf(withoutGreetings(words)).length
    return { ...now, pieces: [], state: said >= 3 && now.shared * 2 < said ? 'other' : 'about' }
  }
  if (!now.changed) return { ...now, state: now.added.length > 0 ? 'added' : now.brief ? 'about' : 'same' }
  const wasTrue = notice.earlier.some((version) => {
    const text = version.text[lang]
    return text !== undefined && !compare(inOneLanguage(words, version.text, lang), asOneText(text), notice.office).changed
  })
  return { ...now, state: wasTrue ? 'old' : 'changed' }
}

/** More sentences than any notice has in three languages. */
const MANY_SENTENCES = 200

/**
 * Offices often send a notice in two languages at once. This leaves out the sentences that
 * the office wrote in another language, so that nobody seems to have added them.
 */
function inOneLanguage(message: string, texts: NoticeTexts, lang: Lang): string {
  const keysOf = (text: string) => ` ${wordsOf(text).map((word) => word.key).join(' ')} `
  const own = keysOf(asOneText(texts[lang] ?? texts.en))
  const others = LANGS.flatMap((each) => (texts[each] ? [asOneText(texts[each])] : [])).map((text) => ({ text, keys: keysOf(text) }))
  const isOther = (sentence: string) => {
    const keys = keysOf(withoutGreetings(sentence))
    if (own.includes(keys)) return false
    return others.some((other) => {
      if (!other.keys.includes(keys)) return false
      // Half a sentence does not count here either. "Bus on Monday" is not "No bus on Monday".
      const { changed, added } = compare(sentence, other.text)
      return !changed && added.length === 0
    })
  }
  const sentences = message.match(/[\s\S]+?(?:[.!?।]+(?=\s)|\n|$)/g) ?? []
  return sentences.length > MANY_SENTENCES ? message : sentences.filter((sentence) => !isOther(sentence)).join('')
}

/** Takes out what WhatsApp and Kuhu add themselves, such as the notice's own link and code. A link to another website stays in. */
function withoutExtras(message: string, code: string, site: string): string {
  const isOurs = (link: string) => site !== '' && link.startsWith(site) && /^\/(n|play)\//.test(link.slice(site.length))
  const text = withoutWhatsApp(message).replace(/https?:\/\/\S+/gi, (link) => (isOurs(link) ? ' ' : link))
  const own = codesIn(text).filter((found) => found.code === code)
  return own.reduce((rest, { written }) => rest.replaceAll(written, ' '), text)
}
