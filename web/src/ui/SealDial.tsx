import { useEffect, useRef } from 'react'
import { RINGS, STEPS, lineRadius, sealShape, type SealShape } from '../../../shared/src/seal.ts'
import type { Levels } from '../sound/levels.ts'

/** The tones of the word "kuhukuhu". This is Kuhu's own seal, for when there is no other. */
export const OWN_TONES = '808101b6578657b657865721923b88'

interface SealDialProps {
  /** The seal to rest on. When it changes, the dial closes and opens into the new one. */
  tones: string
  /** Live loudness of each tone. While this is given, the lines move with the sound. */
  levels?: Levels
  className?: string
}

const CALM = 0.05
const PITCHES = 16

/** The large moving seal. With no sound its rings lie flat, and a chirp makes them bloom. */
export function SealDial({ tones, levels, className }: SealDialProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const wanted = useRef({ tones, levels })
  wanted.current = { tones, levels }

  useEffect(() => {
    const element = canvas.current!
    const pen = element.getContext('2d')!
    const colour = getComputedStyle(element).color
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches

    let shown = tones
    const shape: SealShape = sealShape(tones)
    const size = { width: 0, scale: 1 }
    const observer = new ResizeObserver(() => {
      size.scale = Math.min(2, devicePixelRatio)
      size.width = element.clientWidth
      element.width = element.height = Math.round(size.width * size.scale)
    })
    observer.observe(element)

    let frame = 0
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw)
      if (size.width === 0 || document.hidden) return
      move()
      paint(still ? 0 : time)
    }

    /** Moves every line a little towards where it should be. */
    function move() {
      const { tones: nextTones, levels: live } = wanted.current
      const next = sealShape(nextTones)
      const closing = !live && nextTones !== shown
      if (closing && shape.swing.every((ring) => ring.every((swing) => swing < CALM * 2))) {
        shown = nextTones
        shape.petals = next.petals
      }
      const sound = live?.()
      for (let ring = 0; ring < RINGS; ring++) {
        let loud = 0
        let pitch = 0
        if (sound) {
          for (let i = 0; i < PITCHES; i++) {
            const level = sound[ring * PITCHES + i]
            if (level > loud) {
              loud = level
              pitch = i / (PITCHES - 1)
            }
          }
          // Ignore the hum of a quiet room.
          loud = Math.max(0, (loud - 0.35) / 0.65)
        }
        for (let step = 0; step < STEPS; step++) {
          const goal = sound ? CALM + loud * (0.35 + 0.65 * pitch) : closing ? 0 : next.swing[ring][step]
          // Each line follows at its own speed, so the ring ripples.
          const speed = sound ? 0.34 - step * 0.05 : closing ? 0.3 : 0.12
          shape.swing[ring][step] += (goal - shape.swing[ring][step]) * (still ? 1 : speed)
        }
      }
    }

    function paint(time: number) {
      const middle = element.width / 2
      const radius = middle * 0.985
      pen.clearRect(0, 0, element.width, element.height)
      pen.strokeStyle = colour
      pen.lineWidth = Math.max(1, size.width / 330) * size.scale
      pen.lineJoin = 'round'
      for (let ring = 0; ring < RINGS; ring++) {
        const turn = ((ring % 2 ? 1 : -1) * time) / (46_000 + ring * 7_000)
        const points = shape.petals[ring] * 12
        for (let step = 0; step < STEPS; step++) {
          pen.beginPath()
          for (let i = 0; i <= points; i++) {
            const angle = (i / points) * Math.PI * 2
            const distance = lineRadius(shape, ring, step, angle) * radius
            const x = middle + Math.sin(angle + turn) * distance
            const y = middle - Math.cos(angle + turn) * distance
            if (i === 0) pen.moveTo(x, y)
            else pen.lineTo(x, y)
          }
          pen.stroke()
        }
      }
    }

    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return <canvas ref={canvas} className={`aspect-square text-ink ${className ?? ''}`} aria-hidden="true" />
}
