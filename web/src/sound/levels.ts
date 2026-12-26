// Measures how loud each of the chirp's 96 tones is right now.
// The seal on the screen moves with these numbers.

const TONES = 96
const FIRST_TONE_HZ = 1875
const TONE_GAP_HZ = 46.875
const QUIET_DB = -85
const LOUD_DB = -35

/** Returns 96 numbers from 0 (silent) to 1 (loud), lowest tone first. */
export type Levels = () => Float32Array

export function watchLevels(context: AudioContext, source: AudioNode): Levels {
  const analyser = context.createAnalyser()
  analyser.fftSize = 2048
  analyser.smoothingTimeConstant = 0.35
  source.connect(analyser)

  const spectrum = new Float32Array(analyser.frequencyBinCount)
  const levels = new Float32Array(TONES)
  const hzPerSlot = context.sampleRate / analyser.fftSize

  return () => {
    analyser.getFloatFrequencyData(spectrum)
    for (let tone = 0; tone < TONES; tone++) {
      const slot = Math.round((FIRST_TONE_HZ + tone * TONE_GAP_HZ) / hzPerSlot)
      const db = spectrum[slot] ?? QUIET_DB
      levels[tone] = Math.min(1, Math.max(0, (db - QUIET_DB) / (LOUD_DB - QUIET_DB)))
    }
    return levels
  }
}
