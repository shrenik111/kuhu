// The rules of attendance, and the code that an attendance chirp carries.
//
// The code looks like a notice's code, but it starts with U, a letter that notice codes
// never use. So a notice can never be mistaken for attendance, or the other way round.
// It works for a few seconds only: see server/src/attendance.ts.

import { ALPHABET, readCode, withCheck } from './code.ts'

/** A phone counts after hearing this many different chirps... */
export const NEEDED = 3
/**
 * ...out of this many in a row. In our test, 1 of 30 chirps got through a WhatsApp call.
 * A friend on a call may catch one now and then, but almost never three close together.
 */
export const WITHIN = 6
/** Seconds from the start of one chirp to the start of the next. A chirp itself lasts 1.6 seconds. */
export const EVERY_SECONDS = 3
/**
 * After this many seconds a chirp is too old. Recording it and sending it on takes longer.
 * A phone in the room usually reports it about 2 seconds after it starts, so slow internet is fine too.
 */
export const LIVES_SECONDS = 6
/** Chirps stop by themselves after two minutes. The teacher can play more. */
export const ROUND_SECONDS = 120
/** For this many hours a round can be opened again, for students who came late. */
export const REOPEN_HOURS = 3

const MARK = 'U'
const RANDOM_LETTERS = 5

/** Makes the code for one chirp: U, five random letters and two check letters. */
export function makeRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(RANDOM_LETTERS))
  const letters = Array.from(bytes, (byte) => ALPHABET[byte & 31]).join('')
  // A 0 stands in for the U while the check letters are worked out.
  return MARK + withCheck(`0${letters}`).slice(1)
}

/** Reads a code that was heard. Returns null when it is not an attendance code. */
export function readRoomCode(text: string): string | null {
  if (text[0] !== MARK) return null
  const code = readCode(`0${text.slice(1)}`)
  return code && MARK + code.slice(1)
}

export const isRoomCode = (code: string) => code[0] === MARK
