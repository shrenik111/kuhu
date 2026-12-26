// The shape of a notice's seal, drawn from its own chirp.
//
// A chirp plays six tones together, five times in a row: 30 tones. The seal has
// 30 lines, one for each tone. The higher the tone, the wider its line swings.
// Two notices never share a code, so they never share a chirp or a seal.

/** Tones playing at the same moment. Each one gets its own ring in the seal. */
export const RINGS = 6
/** Moments in the chirp. Each one gets its own line in every ring. */
export const STEPS = 5

const TURN = Math.PI * 2
// The middle is left open: the bird sits there, or the Listen button.
const INNER = 0.38
const RING_GAP = 0.1

export interface SealShape {
  /** How many petals each ring has. */
  petals: number[]
  /** How far each line swings, from 0 to 1. Read as swing[ring][step]. */
  swing: number[][]
}

/** Works out the shape from the 30 tones, written as 30 characters from 0 to f. */
export function sealShape(tones: string): SealShape {
  const petals: number[] = []
  const swing: number[][] = []
  for (let ring = 0; ring < RINGS; ring++) {
    const pitches = Array.from({ length: STEPS }, (_, step) => parseInt(tones[step * RINGS + ring], 16) || 0)
    petals.push(6 + (pitches.reduce((sum, pitch) => sum + pitch, 0) % 9))
    swing.push(pitches.map((pitch) => pitch / 15))
  }
  return { petals, swing }
}

/** How far one line is from the centre at one angle. 1 is the edge of the seal. */
export function lineRadius(shape: SealShape, ring: number, step: number, angle: number): number {
  const reach = RING_GAP * (0.22 + 0.78 * shape.swing[ring][step])
  const shift = (step / STEPS) * TURN
  return INNER + ring * RING_GAP + reach * Math.cos(shape.petals[ring] * angle + shift)
}

/** The whole seal as one SVG path, centred on 0,0 with the given radius. */
export function sealPath(tones: string, radius: number, steps: number[] = [0, 1, 2, 3, 4]): string {
  const shape = sealShape(tones)
  let path = ''
  for (let ring = 0; ring < RINGS; ring++) {
    const points = shape.petals[ring] * 12
    for (const step of steps) {
      for (let i = 0; i < points; i++) {
        const angle = (i / points) * TURN
        const distance = lineRadius(shape, ring, step, angle) * radius
        const x = (Math.sin(angle) * distance).toFixed(1)
        const y = (-Math.cos(angle) * distance).toFixed(1)
        path += `${i === 0 ? 'M' : 'L'}${x} ${y}`
      }
      path += 'Z'
    }
  }
  return path
}
