import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'

/**
 * main:  the one thing to do on this screen. Use it once.
 * plain: anything else on paper or mango.
 * quiet: small extra actions.
 * stop:  takes something away from other people, such as a notice.
 * light: the one thing to do on a dark ground.
 */
type Look = 'main' | 'plain' | 'quiet' | 'stop' | 'light'

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-key px-5 text-[1.05rem] leading-tight font-semibold ' +
  'transition-[transform,background-color,opacity] duration-150 active:scale-[0.97] disabled:opacity-55 disabled:active:scale-100'

const LOOKS: Record<Look, string> = {
  main: 'bg-koel text-paper hover:bg-ink',
  plain: 'bg-koel/8 text-koel hover:bg-koel/15',
  quiet: 'px-3 underline decoration-2 underline-offset-4 hover:decoration-ink',
  stop: 'bg-eye text-paper hover:bg-koel',
  light: 'bg-mango text-koel hover:bg-paper',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: Look
  /** Shows that we are working, and stops a second press. */
  busy?: boolean
}

export function Button({ look = 'main', busy, className = '', children, ...rest }: ButtonProps) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy} aria-busy={busy} className={`${BASE} ${LOOKS[look]} ${className}`}>
      {busy ? 'One moment…' : children}
    </button>
  )
}

/** Looks like a button, but goes to another page. */
export function ButtonLink({ to, look = 'main', className = '', children }: { to: string; look?: Look; className?: string; children: ReactNode }) {
  return (
    <Link to={to} className={`${BASE} ${LOOKS[look]} ${className}`}>
      {children}
    </Link>
  )
}
