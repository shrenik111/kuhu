// What people hear when a notice is played: a koel's call, then the notice's code.
//
// The call is ours, made from two whistled notes. It tells people "this is a Kuhu
// notice" before the code starts. Phones ignore it. The code starts at 1,875 Hz, so the
// call stays well below that: in an echoing hall, a higher call hid some of the code.

import { openChirper } from './chirp.ts'

interface Whistle {
  from: number
  to: number
  seconds: number
}

/** "ku" is short and low. "hoo" is longer and climbs, like the bird. */
const KU: Whistle = { from: 760, to: 840, seconds: 0.13 }
const HOO: Whistle = { from: 880, to: 1240, seconds: 0.36 }

function whistle({ from, to, seconds }: Whistle, rate: number): Float32Array {
  const samples = new Float32Array(Math.round(seconds * rate))
  let turn = 0
  for (let i = 0; i < samples.length; i++) {
    const done = i / samples.length
    // Climb quickly at first and settle near the end.
    const hz = from + (to - from) * Math.sin((done * Math.PI) / 2)
    turn += (2 * Math.PI * hz) / rate
    const swell = Math.sin(Math.PI * done) ** 0.7
    samples[i] = 0.6 * swell * Math.sin(turn)
  }
  return samples
}

function join(parts: Float32Array[]): Float32Array {
  const joined = new Float32Array(parts.reduce((length, part) => length + part.length, 0))
  let at = 0
  for (const part of parts) {
    joined.set(part, at)
    at += part.length
  }
  return joined
}

/** The full sound of a notice, about two and a half seconds long. */
export async function noticeSound(code: string, rate: number): Promise<Float32Array> {
  const chirper = await openChirper(rate)
  const chirp = chirper.encode(code, 'voice')
  chirper.close()
  const pause = (seconds: number) => new Float32Array(Math.round(seconds * rate))
  return join([pause(0.05), whistle(KU, rate), pause(0.05), whistle(HOO, rate), pause(0.12), chirp, pause(0.15)])
}
