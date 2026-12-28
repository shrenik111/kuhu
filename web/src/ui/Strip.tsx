import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { NextIcon } from './Icons.tsx'

/** A violet line at the very top of a page, for something that should not wait. "to" can also be a place on this page, such as "#checked". */
export function Strip({ to, children }: { to: string; children: ReactNode }) {
  const look = 'mb-4 bg-ink font-semibold text-paper hover:underline'
  const line = (
    <span className="gutter mx-auto flex min-h-12 max-w-[1240px] items-center gap-3 py-2.5 leading-snug">
      <span className="flex-1">{children}</span>
      <NextIcon className="size-5" />
    </span>
  )
  return to.startsWith('#') ? (
    <a href={to} className={look}>
      {line}
    </a>
  ) : (
    <Link to={to} className={look}>
      {line}
    </Link>
  )
}
