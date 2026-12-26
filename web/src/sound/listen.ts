// Listening for chirps: from the microphone, or from a voice note file.

import { openChirper } from '../../../shared/src/chirp.ts'
import { readCode } from '../../../shared/src/code.ts'
import { watchLevels, type Levels } from './levels.ts'

export interface Listening {
  levels: Levels
  stop(): void
}

/** The person said no, or the browser has no microphone to give. */
export class NoMicrophone extends Error {}

/**
 * Turns the microphone on and calls onCode for every chirp it hears.
 * Must be called from a tap, or iPhones refuse to start.
 */
export async function listen(onCode: (code: string) => void): Promise<Listening> {
  if (!navigator.mediaDevices?.getUserMedia) throw new NoMicrophone()
  tellPhone('play-and-record')
  const context = new AudioContext()
  const started = context.resume()

  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // Phones clean up speech by removing steady tones. A chirp is made of steady tones.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    })
  } catch {
    void context.close()
    throw new NoMicrophone()
  }

  const stop = () => {
    stream.getTracks().forEach((track) => track.stop())
    if (context.state !== 'closed') void context.close()
    chirper?.close()
    chirper = undefined
  }

  let chirper: Awaited<ReturnType<typeof openChirper>> | undefined
  try {
    await started
    await context.audioWorklet.addModule('/mic-worklet.js')
    chirper = await openChirper(context.sampleRate)
    const microphone = context.createMediaStreamSource(stream)
    const blocks = new AudioWorkletNode(context, 'mic-blocks', { numberOfOutputs: 0 })
    blocks.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      const code = readCode(chirper?.hear(data) ?? '')
      if (code) onCode(code)
    }
    microphone.connect(blocks)
    return { levels: watchLevels(context, microphone), stop }
  } catch (error) {
    stop()
    throw error
  }
}

/** Finds the first chirp inside a sound file, such as a WhatsApp voice note. */
export async function hearFile(file: Blob): Promise<string | null> {
  const rate = 48_000
  const reader = new OfflineAudioContext(1, 1, rate)
  const sound = await reader.decodeAudioData(await file.arrayBuffer())
  const chirper = await openChirper(rate)
  try {
    const samples = sound.getChannelData(0)
    const second = rate
    for (let at = 0; at < samples.length; at += second) {
      const code = readCode(chirper.hear(samples.subarray(at, at + second)) ?? '')
      if (code) return code
    }
    // A little silence, so a chirp at the very end is finished too.
    return readCode(chirper.hear(new Float32Array(second)) ?? '')
  } finally {
    chirper.close()
  }
}

/** Tells iPhones what we are doing with sound, so the silent switch does not mute a chirp. */
export function tellPhone(purpose: 'playback' | 'play-and-record') {
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = purpose
}
