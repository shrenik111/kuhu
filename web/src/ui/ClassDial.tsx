export interface Slot {
  id: number
  /** A short name that fits next to the slot, such as the end of a roll number. */
  label: string
  /** How much of the slot is full of ink, from 0 to 1. */
  filled: number
  /** Shows a dot of ink, although nothing is filled yet. */
  dot?: boolean
  /** Red ink, for something that the teacher should look at. */
  red?: boolean
}

interface ClassDialProps {
  slots: Slot[]
  /** The large number in the middle, and what it counts. */
  count: number
  words?: string
  /** Every new number sends a ring outwards. */
  chirp?: number
  className?: string
}

const START = 55
const LENGTH = 24
/** With more students than this, their numbers would be too small to read. */
const MOST_NUMBERS = 45

/** A class as a circle, with one white slot for every student. The slots fill up with ink. */
export function ClassDial({ slots, count, words, chirp, className = '' }: ClassDialProps) {
  const numbers = slots.length <= MOST_NUMBERS
  const thick = Math.min(12, ((2 * Math.PI * (START + LENGTH / 2)) / slots.length) * 0.5)
  return (
    <svg viewBox="-100 -100 200 200" className={className} role="img" aria-label={`${count} of ${slots.length} ${words ?? 'students are here'}`}>
      {chirp !== undefined && (
        <circle key={chirp} r="98" fill="none" stroke="var(--color-ink)" strokeWidth="3" className="animate-chirp" />
      )}
      {slots.map(({ id, label, filled, dot, red }, place) => {
        const turn = (place / slots.length) * 360
        const line = { y1: -START, y2: -(START + LENGTH), strokeLinecap: 'round' as const }
        const ink = red ? 'var(--color-eye)' : 'var(--color-ink)'
        const strong = filled === 1 || red
        return (
          // Without numbers around it, the circle can be larger.
          <g key={id} transform={`rotate(${turn}) scale(${numbers ? 1 : 1.2})`}>
            <line {...line} stroke="var(--color-paper)" strokeWidth={thick} />
            <line
              {...line}
              stroke={ink}
              // A little wider than the slot, so no white edge shines through.
              strokeWidth={thick + 0.9}
              // The ink is always there in full length, and only its first part is drawn.
              strokeDasharray={`${filled * LENGTH} ${LENGTH * 3}`}
              className={`transition-[stroke-dasharray,opacity,stroke] duration-500 ease-stamp ${filled === 0 && !dot ? 'opacity-0' : ''}`}
            />
            {numbers && (
              <text
                transform={`translate(0 -93) rotate(${-turn})`}
                textAnchor="middle"
                dominantBaseline="central"
                fill={strong ? ink : 'var(--color-koel)'}
                style={{ fontSize: slots.length > 24 ? 7 : 9.500, fontWeight: strong ? 800 : 550 }}
              >
                {label}
              </text>
            )}
          </g>
        )
      })}
      <g fill="var(--color-koel)" textAnchor="middle">
        <text y={words ? 7 : 13} style={{ fontSize: 56, fontWeight: 800, fontStretch: '78%', letterSpacing: '-0.02em' }}>
          {count}
        </text>
        <text y={words ? 23 : 31} style={{ fontSize: 13, fontWeight: 650 }}>
          of {slots.length}
        </text>
        {words && (
          <text y="38" style={{ fontSize: 11, fontWeight: 650 }}>
            {words}
          </text>
        )}
      </g>
    </svg>
  )
}
