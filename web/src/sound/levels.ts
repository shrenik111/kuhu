// Measures how loud each of the chirp's 96 tones is right now.
// The seal on the screen moves with these numbers.

const TONES = 96
const TONE_GAP_HZ = 46.875
/** Normal chirps start at the first tone here, and high ones at the second. High sounds reach us much softer. */
const BANDS = [
  { firstHz: 1875, quietDb: -85, loudDb: -35 },
  { firstHz: 15_000, quietDb: -105, loudDb: -60 },
]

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
      levels[tone] = 0
      for (const { firstHz, quietDb, loudDb } of BANDS) {
        const slot = Math.round((firstHz + tone * TONE_GAP_HZ) / hzPerSlot)
        const level = ((spectrum[slot] ?? quietDb) - quietDb) / (loudDb - quietDb)
        levels[tone] = Math.max(levels[tone], Math.min(1, level))
      }
    }
    return levels
  }
}
