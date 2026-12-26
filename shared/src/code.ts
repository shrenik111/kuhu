// The code a chirp carries: 6 random characters, then 2 check characters.
//
// The check characters are worked out from the first six. If noise changes a
// letter on the way, the check no longer matches and we ask to hear it again
// instead of showing the wrong notice.

/** 32 letters and digits. I, L, O and U are left out because they are easy to misread. */
export const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

const ID_LENGTH = 6
export const CODE_LENGTH = ID_LENGTH + 2

// The check is a pair of sums over the letters: a plain one, and one where every
// place has its own weight. Any one or two wrong letters always break at least
// one of them, and so does swapping two letters. (This is a small Reed-Solomon
// code. Adding is XOR, and multiplying wraps around inside the 32 letters.)

/** Multiplies a letter's number by 2, staying between 0 and 31. */
const double = (value: number) => (value & 16 ? ((value << 1) ^ 0b100101) & 31 : value << 1)

/** POWER[n] is 2 multiplied by itself n times. The powers go through all of 1 to 31. */
const POWER = [1]
while (POWER.length < 31) POWER.push(double(POWER[POWER.length - 1]))

function times(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return POWER[(POWER.indexOf(a) + POWER.indexOf(b)) % 31]
}

function checkLetters(id: string): string {
  let plain = 0
  let weighted = 0
  Array.from(id).forEach((letter, place) => {
    const value = ALPHABET.indexOf(letter)
    plain ^= value
    weighted ^= times(value, POWER[place])
  })
  // Choose the last two letters so that both sums come out as zero.
  const last = times(weighted ^ times(plain, POWER[ID_LENGTH]), INVERSE)
  return ALPHABET[plain ^ last] + ALPHABET[last]
}

/** Undoes the weights of the last two places: 1 / (POWER[6] + POWER[7]). */
const INVERSE = POWER[(31 - POWER.indexOf(POWER[ID_LENGTH] ^ POWER[ID_LENGTH + 1])) % 31]

/** Adds the two check characters to a six-character id. */
export function withCheck(id: string): string {
  return id + checkLetters(id)
}

/** Makes a new random code. 32^6 gives about a billion possibilities. */
export function makeCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ID_LENGTH))
  return withCheck(Array.from(bytes, (byte) => ALPHABET[byte & 31]).join(''))
}

/**
 * Reads a code that was heard or typed. Forgives small letters, spaces, dashes
 * and look-alikes. Returns null when it cannot be a real code.
 */
export function readCode(text: string): string | null {
  const code = text
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
  if (code.length !== CODE_LENGTH) return null
  if ([...code].some((letter) => !ALPHABET.includes(letter))) return null
  return withCheck(code.slice(0, ID_LENGTH)) === code ? code : null
}

/** K7QX2MD5 becomes K7QX-2MD5, which is easier to read out loud. */
export function showCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`
}

// Looks ahead without moving on, because two of these can overlap. In "Code K7QX-2MD5"
// both "Code K7QX" and "K7QX-2MD5" have the shape of a code, and only one is real.
const CODE_SHAPE = /\b(?=([0-9A-Za-z]{4}[- ]?[0-9A-Za-z]{4})\b)/g

/** Every code inside a longer text, such as a forwarded message or a link, and how it was written there. */
export function codesIn(text: string): { code: string; written: string }[] {
  return Array.from(text.matchAll(CODE_SHAPE), ([, written]) => ({ code: readCode(written), written })).filter(
    (found): found is { code: string; written: string } => found.code !== null,
  )
}
