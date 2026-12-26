// Reads the tones out of a chirp, so its seal can be drawn from them.
// The server does this once, when a notice gets its code.

import { BLOCK, openChirper } from './chirp.ts'
import { RINGS, STEPS } from './seal.ts'

// Where the tones sit inside a chirp made at 48,000 samples a second.
const SAMPLE_RATE = 48_000
const FIRST_TONE_HZ = 1875
const TONE_GAP_HZ = SAMPLE_RATE / BLOCK
const START_BLOCKS = 16
const BLOCKS_PER_STEP = 9
const PITCHES = 16

/** How strong one pitch is in a block of sound (the Goertzel method). */
function strength(samples: Float32Array, start: number, hz: number): number {
  const turn = 2 * Math.cos((2 * Math.PI * hz) / SAMPLE_RATE)
  let last = 0
  let beforeLast = 0
  for (let i = 0; i < BLOCK; i++) {
    const now = samples[start + i] + turn * last - beforeLast
    beforeLast = last
    last = now
  }
  return last * last + beforeLast * beforeLast - turn * last * beforeLast
}

/** The 30 tones in a code's chirp, written as 30 characters from 0 to f. */
export async function tonesOf(code: string): Promise<string> {
  const chirper = await openChirper(SAMPLE_RATE)
  const samples = chirper.encode(code, 'voice')
  chirper.close()

  let tones = ''
  for (let step = 0; step < STEPS; step++) {
    const middle = (START_BLOCKS + step * BLOCKS_PER_STEP + 4) * BLOCK
    for (let ring = 0; ring < RINGS; ring++) {
      let loudest = 0
      let best = 0
      for (let pitch = 0; pitch < PITCHES; pitch++) {
        const hz = FIRST_TONE_HZ + (ring * PITCHES + pitch) * TONE_GAP_HZ
        const power = strength(samples, middle, hz)
        if (power > loudest) {
          loudest = power
          best = pitch
        }
      }
      tones += best.toString(16)
    }
  }
  return tones
}
