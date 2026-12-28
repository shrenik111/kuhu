// Playing a notice's sound, and saving it as a file for a voice note.

import { noticeSound } from '../../../shared/src/call.ts'
import { openChirper, type Band } from '../../../shared/src/chirp.ts'
import { showCode } from '../../../shared/src/code.ts'
import { saveFile } from '../saveFile.ts'
import { watchLevels, type Levels } from './levels.ts'
import { tellPhone } from './listen.ts'

const RATE = 48_000
/** Seconds of silence between two plays of the same sound. */
const PAUSE = 1.2
let context: AudioContext | undefined

export interface Playing {
  levels: Levels
  /** Done when the sound has ended, or when somebody stopped it. */
  finished: Promise<void>
  stop(): void
}

/** Browsers allow sound only after a tap. Call this inside one, and a page that opens next may play too. */
export async function wakeSpeaker(): Promise<AudioContext> {
  tellPhone('playback')
  context ??= new AudioContext()
  await context.resume()
  return context
}

export const speakerIsAwake = () => context?.state === 'running'

interface PlayOptions {
  band?: Band
  times?: number
  /** Starts with the koel's call. Notices do, attendance does not. */
  call?: boolean
}

/** Plays a code out loud, once or several times. Must be called from a tap the first time. */
export async function play(code: string, { band = 'voice', times = 1, call = band === 'voice' }: PlayOptions = {}): Promise<Playing> {
  const awake = wakeSpeaker()
  const samples = call ? await noticeSound(code, RATE) : await chirpAlone(code, band)
  const context = await awake

  const step = samples.length + PAUSE * RATE
  const buffer = context.createBuffer(1, step * times - PAUSE * RATE, RATE)
  for (let i = 0; i < times; i++) buffer.getChannelData(0).set(samples, i * step)
  const speaker = context.createBufferSource()
  speaker.buffer = buffer
  speaker.connect(context.destination)
  const finished = new Promise<void>((done) => (speaker.onended = () => done()))
  speaker.start()
  return { levels: watchLevels(context, speaker), finished, stop: () => speaker.stop() }
}

async function chirpAlone(code: string, band: Band): Promise<Float32Array> {
  const chirper = await openChirper(RATE)
  const samples = chirper.encode(code, band)
  chirper.close()
  return samples
}

/** Shares the sound to an app such as WhatsApp, or saves it where sharing is not possible. */
export async function shareSound(code: string, title: string): Promise<void> {
  const file = new File([toWav(await noticeSound(code, RATE))], `kuhu-${showCode(code)}.wav`, { type: 'audio/wav' })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title }).catch((error: Error) => {
      if (error.name !== 'AbortError') throw error
    })
    return
  }
  saveFile(file)
}

/** Packs samples into a WAV file: a 44-byte description, then 16-bit numbers. */
function toWav(samples: Float32Array): ArrayBuffer {
  const bytes = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(bytes)
  const write = (at: number, text: string) => Array.from(text).forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  write(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  write(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // plain numbers, not compressed
  view.setUint16(22, 1, true) // one channel
  view.setUint32(24, RATE, true)
  view.setUint32(28, RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((sample, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true))
  return bytes
}
