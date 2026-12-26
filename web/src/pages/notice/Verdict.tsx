import { TickIcon, WarnIcon } from '../../ui/Icons.tsx'

interface VerdictProps {
  /** real: trust it. stop: do not act on it. unknown: we cannot say. */
  kind: 'real' | 'stop' | 'unknown'
  title: string
  more: string
}

const GROUND = { real: 'bg-ink', stop: 'bg-eye', unknown: 'bg-koel' }

/** The answer, in one glance: the whole top of the page changes colour. */
export function Verdict({ kind, title, more }: VerdictProps) {
  const Icon = kind === 'real' ? TickIcon : WarnIcon
  return (
    <section className={`${GROUND[kind]} gutter pt-7 pb-24 text-paper`} role="status">
      <div className="mx-auto max-w-[720px]">
        <Icon className="size-12" />
        <h1 className="poster mt-2 max-w-[12ch] text-[clamp(3rem,13vw,5rem)]">{title}</h1>
        <p className="mt-3 max-w-[48ch] text-[1.15rem] leading-snug">{more}</p>
      </div>
    </section>
  )
}
