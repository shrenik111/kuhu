import { useId, useMemo } from 'react'
import { showCode } from '../../../shared/src/code.ts'
import { sealPath } from '../../../shared/src/seal.ts'
import { KoelShape } from './Koel.tsx'

interface SealProps {
  code: string
  tones: string
  office: string
  className?: string
}

/** A notice's full stamp: its office, its code, and the lines drawn from its chirp. */
export function Seal({ code, tones, office, className }: SealProps) {
  return <Stamp top={office} bottom={showCode(code)} tones={tones} label={`Seal of ${office}, code ${showCode(code)}`} className={className} />
}

interface StampProps {
  top: string
  bottom: string
  tones: string
  /** What a screen reader says. */
  label: string
  className?: string
}

/** A round stamp with words around the lines of a chirp. */
export function Stamp({ top, bottom, tones, label, className = 'size-40' }: StampProps) {
  const id = useId()
  const lines = useMemo(() => sealPath(tones, 68), [tones])
  return (
    <svg viewBox="-100 -100 200 200" className={className} role="img" aria-label={label}>
      <defs>
        <path id={`${id}top`} d="M-78 0 A78 78 0 0 1 78 0" />
        <path id={`${id}bottom`} d="M-87.500 0 A87.500 87.500 0 0 0 87.500 0" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle r="97" strokeWidth="3.5" />
        <circle r="72" strokeWidth="1.2" />
        <path d={lines} strokeWidth="0.7" />
      </g>
      <g fill="currentColor" style={{ fontWeight: 750, fontStretch: '88%', fontSize: 15.500, letterSpacing: '0.06em' }}>
        <text textAnchor="middle">
          <textPath href={`#${id}top`} startOffset="50%">
            {top.toUpperCase()}
          </textPath>
        </text>
        <text textAnchor="middle">
          <textPath href={`#${id}bottom`} startOffset="50%">
            {bottom}
          </textPath>
        </text>
        <circle cx="-84.5" r="2.4" />
        <circle cx="84.5" r="2.4" />
      </g>
      <g transform="translate(-14.500 -14.500) scale(0.430)">
        <KoelShape eye="var(--color-paper)" />
      </g>
    </svg>
  )
}

/** A small seal for lists: fewer, thicker lines, so it stays sharp. */
export function SmallSeal({ tones, className = 'size-12' }: { tones: string; className?: string }) {
  const lines = useMemo(() => sealPath(tones, 92, [0, 2]), [tones])
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true">
      <circle r="96" fill="none" stroke="currentColor" strokeWidth="5" />
      <path d={lines} fill="none" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  )
}
