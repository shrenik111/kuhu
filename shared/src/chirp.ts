// Turns a short text into sound and back, using the open-source ggwave library.
// Used by the website (to play and listen) and by the server (to draw seals).

import type { GGWave } from 'ggwave'

/**
 * voice: tones you can hear. They survive a WhatsApp voice note.
 * room:  very high tones, which only young ears may notice. Voice notes throw them away,
 *        so only phones that are really in the room can catch them.
 */
export type Band = 'voice' | 'room'

/** ggwave builds its sounds from blocks of this many samples. */
export const BLOCK = 1024

/**
 * How much sound we hand over for listening at a time. This has to be large.
 * With smaller blocks ggwave drops the leftover samples whenever the microphone
 * does not run at 48,000 samples a second, and then misses nearly every chirp.
 */
const LISTEN_BLOCK = 4096

let library: Promise<GGWave> | undefined

/** Fetches ggwave once, and only when a page needs sound. Call it early to be ready sooner. */
export function loadLibrary(): Promise<GGWave> {
  library ??= import('ggwave').then((ggwave) => ggwave.default({ print() {}, printErr() {} }))
  return library
}

/** Copies numbers between typed arrays without changing the bytes behind them. */
function sameBytes<T>(from: ArrayBufferView, As: new (buffer: ArrayBuffer) => T): T {
  const bytes = new Uint8Array(from.byteLength)
  bytes.set(new Uint8Array(from.buffer, from.byteOffset, from.byteLength))
  return new As(bytes.buffer)
}

export interface Chirper {
  /** The sound for a text, as samples between -1 and 1. */
  encode(text: string, band: Band): Float32Array
  /** Feed sound of any length. Returns the text once a whole chirp has been heard. */
  hear(samples: Float32Array): string | null
  close(): void
}

export async function openChirper(sampleRate: number): Promise<Chirper> {
  const ggwave = await loadLibrary()
  const settings = ggwave.getDefaultParameters()
  settings.sampleRateInp = sampleRate
  settings.sampleRateOut = sampleRate
  const instance = ggwave.init(settings)

  const protocol = {
    voice: ggwave.ProtocolId.GGWAVE_PROTOCOL_AUDIBLE_NORMAL,
    room: ggwave.ProtocolId.GGWAVE_PROTOCOL_ULTRASOUND_NORMAL,
  }

  const waiting = new Float32Array(LISTEN_BLOCK)
  let filled = 0

  return {
    encode(text, band) {
      const volume = 25
      const samples = sameBytes(ggwave.encode(instance, text, protocol[band], volume), Float32Array)
      return toFullVolume(samples)
    },
    hear(samples) {
      let text: string | null = null
      for (let at = 0; at < samples.length; ) {
        const part = samples.subarray(at, at + LISTEN_BLOCK - filled)
        waiting.set(part, filled)
        filled += part.length
        at += part.length
        if (filled < LISTEN_BLOCK) break
        filled = 0
        const heard = ggwave.decode(instance, sameBytes(waiting, Int8Array))
        if (heard.length > 0) text = new TextDecoder().decode(sameBytes(heard, Uint8Array))
      }
      return text
    },
    close() {
      ggwave.free(instance)
    },
  }
}

/** Makes the loudest moment 0.9, so small phone speakers are used fully. */
function toFullVolume(samples: Float32Array): Float32Array {
  let peak = 0
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
  if (peak === 0) return samples
  return samples.map((sample) => (sample / peak) * 0.9)
}
