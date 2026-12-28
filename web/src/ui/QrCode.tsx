import { useMemo } from 'react'
import { encode } from 'uqr'
import { KoelShape } from './Koel.tsx'

interface QrCodeProps {
  /** The page of our own site that it opens, such as "/here". */
  path: string
  className?: string
}

/** So many squares around the code stay empty. Without them, a camera can't find its edge. */
const MARGIN = 4
/** Our koel covers so many squares in the middle. The code can repair a quarter of its squares, so it still works. */
const KOEL = 7

/** For people who don't have Kuhu open yet. It is only a way to our site: a chirp proves a notice, a QR code does not. */
export function QrCode({ path, className = 'size-32' }: QrCodeProps) {
  const { data, size } = useMemo(() => encode(location.origin + path, { ecc: 'Q', border: 0 }), [path])
  const start = (size - KOEL) / 2
  const underKoel = (place: number) => place >= start && place < start + KOEL
  const squares = data.flatMap((row, y) => row.map((dark, x) => (dark && !(underKoel(x) && underKoel(y)) ? `M${x} ${y}h1v1h-1z` : '')))
  const side = size + 2 * MARGIN
  return (
    <svg
      viewBox={`${-MARGIN} ${-MARGIN} ${side} ${side}`}
      className={`shrink-0 rounded-key bg-paper text-koel ${className}`}
      role="img"
      aria-label={`QR code for ${location.host}${path}`}
    >
      <path d={squares.join('')} fill="currentColor" shapeRendering="crispEdges" />
      <svg x={start} y={start} width={KOEL} height={KOEL} viewBox="0 0 68 68">
        <KoelShape />
      </svg>
    </svg>
  )
}
