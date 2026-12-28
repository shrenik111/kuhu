import { Stamp } from '../../ui/Seal.tsx'
import { when } from '../../words.ts'

const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** The whole page turns violet, so a teacher sees from the front row who is counted. */
export function Counted({ className, tones }: { className: string; tones: string }) {
  const now = new Date()
  // Only the first part of a long name fits around the stamp.
  const subject = className.split(',')[0].slice(0, 22)
  return (
    <section role="status" className="gutter flex flex-1 flex-col items-center justify-center bg-ink py-8 text-center text-paper">
      <Stamp
        top={subject}
        bottom={day.format(now)}
        tones={tones}
        label={`Stamp for ${subject}, ${day.format(now)}`}
        className="w-[min(74vw,21rem)] -rotate-6 animate-stamp text-mango"
      />
      <h1 className="poster mt-6 text-[clamp(3.4rem,16vw,6rem)]">You’re counted</h1>
      <p className="mt-3 text-[1.25rem] leading-snug font-semibold">{className}</p>
      <p className="mt-1 text-[1.1rem] leading-snug">Counted {when(now.toISOString())}. You can put your phone away.</p>
    </section>
  )
}
