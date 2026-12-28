import type { ReactNode } from 'react'
import { Stamp } from './Seal.tsx'

const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

interface StampPageProps {
  title: string
  /** The words on the stamp, above today's date. Only the first part of a long name fits. */
  name: string
  tones: string
  children: ReactNode
}

/** Something is done and counts. The whole page turns violet, so a teacher sees it from the front row. */
export function StampPage({ title, name, tones, children }: StampPageProps) {
  const today = day.format(new Date())
  const short = name.split(',')[0].slice(0, 22)
  return (
    <section role="status" className="gutter flex flex-1 flex-col items-center justify-center bg-ink py-8 text-center text-paper">
      <Stamp
        top={short}
        bottom={today}
        tones={tones}
        label={`Stamp for ${short}, ${today}`}
        className="w-[min(74vw,21rem)] -rotate-6 animate-stamp text-mango"
      />
      <h1 className="poster mt-6 text-[clamp(3.4rem,16vw,6rem)]">{title}</h1>
      <div className="mt-3 text-[1.1rem] leading-snug">{children}</div>
    </section>
  )
}
