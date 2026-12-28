// The rules of a quiz in airplane mode, its code, and the lock on its questions.
//
// Phones get the questions before the quiz, but locked. The key is the code that a chirp
// plays in the classroom. So a phone needs no internet to open them, and nobody can read
// them early. The right answers are not even in there: they stay on our server.

import { ALPHABET } from './code.ts'
import type { OpenQuestion } from './types.ts'

/** A phone with internet says so this often... */
export const PING_SECONDS = 2
/** ...and after this many silent seconds, we call it offline. */
export const OFFLINE_AFTER = 5
/** So long after the end, answers are still in time. A phone needs a moment to find its network again. */
export const HAND_IN_MINUTES = 3
/** Leaving the page for a shorter time is nothing the teacher has to know. */
export const AWAY_SECONDS = 5
/** A quiz that the teacher forgets to close, closes by itself this long after its end. */
export const FORGOTTEN_MINUTES = 60

export const QUIZ_MOST = { minutes: 60, questions: 15, options: 4, title: 60, text: 300, option: 100 }

/** Codes of a quiz start with QU. Codes of notices have no U at all, and codes of attendance start with it. */
const MARK = 'QU'
const RANDOM_LETTERS = 6

export function makeQuizCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(RANDOM_LETTERS))
  return MARK + Array.from(bytes, (byte) => ALPHABET[byte & 31]).join('')
}

/** Reads a code that was heard or typed. Returns null when it is not from a quiz. */
export function readQuizCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
  if (code.length !== MARK.length + RANDOM_LETTERS || !code.startsWith(MARK)) return null
  return [...code.slice(MARK.length)].every((letter) => ALPHABET.includes(letter)) ? code : null
}

export const isQuizCode = (code: string) => code.startsWith(MARK)

/** Questions that only the right code can open. */
export interface Locked {
  salt: string
  start: string
  data: string
}

/**
 * There are a billion codes. Turning one into a key takes a million rounds of scrambling: a phone
 * needs about a second for its one code, but somebody who wants to guess needs that for every try.
 */
const ROUNDS = 1_000_000

async function keyFrom(code: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const words = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey'])
  const how = { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }
  return crypto.subtle.deriveKey(how, words, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

/** Locks the questions. AES-GCM also notices when anything in them was changed afterwards. */
export async function lock(questions: OpenQuestion[], code: string): Promise<Locked> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const start = crypto.getRandomValues(new Uint8Array(12))
  const words = new TextEncoder().encode(JSON.stringify(questions))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: start }, await keyFrom(code, salt), words)
  return { salt: toText(salt), start: toText(start), data: toText(new Uint8Array(data)) }
}

/** Opens the questions. Returns null when this is not the right code. */
export async function unlock({ salt, start, data }: Locked, code: string): Promise<OpenQuestion[] | null> {
  const key = await keyFrom(code, toBytes(salt))
  try {
    const words = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: toBytes(start) }, key, toBytes(data))
    return JSON.parse(new TextDecoder().decode(words))
  } catch {
    return null
  }
}

const toText = (bytes: Uint8Array) => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
const toBytes = (text: string) => Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0))
