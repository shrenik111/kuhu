import { NEEDED } from '../../../shared/src/attendance.ts'
import type { RoundStudent } from '../../../shared/src/types.ts'

interface RoundDialProps {
  students: RoundStudent[]
  /** The number of the chirp that is playing. Every new one sends a ring outwards. */
  chirp?: number
  className?: string
}

const START = 55
const LENGTH = 24
/** With more students than this, their numbers would be too small to read. */
const MOST_NUMBERS = 45

/**
 * The class as a circle, with one white slot for every student. A slot gets a dot of ink when
 * the phone listens, fills up with every chirp it hears, and is full when the student is counted.
 */
export function RoundDial({ students, chirp, className = '' }: RoundDialProps) {
  const present = students.filter((student) => student.present).length
  const numbers = students.length <= MOST_NUMBERS
  const thick = Math.min(12, ((2 * Math.PI * (START + LENGTH / 2)) / students.length) * 0.5)
  return (
    <svg viewBox="-100 -100 200 200" className={className} role="img" aria-label={`${present} of ${students.length} students are here`}>
      {chirp !== undefined && (
        <circle key={chirp} r="98" fill="none" stroke="var(--color-ink)" strokeWidth="3" className="animate-chirp" />
      )}
      {students.map((student, place) => {
        const turn = (place / students.length) * 360
        const filled = student.present ? 1 : student.byHand ? 0 : Math.min(student.heard, NEEDED - 1) / NEEDED
        const empty = filled === 0 && (student.byHand !== null || student.listening !== 'now')
        const slot = { y1: -START, y2: -(START + LENGTH), strokeLinecap: 'round' as const }
        return (
          // Without numbers around it, the circle can be larger.
          <g key={student.id} transform={`rotate(${turn}) scale(${numbers ? 1 : 1.2})`}>
            <line {...slot} stroke="var(--color-paper)" strokeWidth={thick} />
            <line
              {...slot}
              stroke="var(--color-ink)"
              // A little wider than the slot, so no white edge shines through.
              strokeWidth={thick + 0.9}
              // The ink is always there in full length, and only its first part is drawn.
              strokeDasharray={`${filled * LENGTH} ${LENGTH * 3}`}
              className={`transition-[stroke-dasharray,opacity] duration-500 ease-stamp ${empty ? 'opacity-0' : ''}`}
            />
            {numbers && (
              <text
                transform={`translate(0 -93) rotate(${-turn})`}
                textAnchor="middle"
                dominantBaseline="central"
                fill={student.present ? 'var(--color-ink)' : 'var(--color-koel)'}
                style={{ fontSize: students.length > 24 ? 7 : 9.500, fontWeight: student.present ? 800 : 550 }}
              >
                {student.roll.slice(-2)}
              </text>
            )}
          </g>
        )
      })}
      <g fill="var(--color-koel)" textAnchor="middle">
        <text y="13" style={{ fontSize: 56, fontWeight: 800, fontStretch: '78%', letterSpacing: '-0.02em' }}>
          {present}
        </text>
        <text y="31" style={{ fontSize: 13, fontWeight: 650 }}>
          of {students.length}
        </text>
      </g>
    </svg>
  )
}
