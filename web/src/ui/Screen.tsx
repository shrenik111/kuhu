import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { COLLEGE } from '../../../shared/src/demo.ts'
import { homeOf, useSession } from '../hooks.tsx'
import { Koel } from './Koel.tsx'

/** The frame around every page: the name at the top, then the page. */
export function Screen({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = title === 'Kuhu' ? title : `${title} | Kuhu`
  }, [title])

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <TopBar />
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="gutter mx-auto w-full max-w-[1240px] py-5 text-[0.9rem]">
        A demo for {COLLEGE}, a made-up college. All names and notices are samples.
      </footer>
    </div>
  )
}

function TopBar() {
  const { me } = useSession()
  const link = 'inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4 hover:decoration-ink'
  return (
    <header className="gutter mx-auto flex w-full max-w-[1240px] items-center justify-between gap-4 py-2.5">
      <Link to="/" className="inline-flex min-h-11 items-center gap-1.5">
        <Koel className="size-9" />
        <span className="poster text-[1.75rem]">Kuhu</span>
      </Link>
      <nav className="flex gap-5">
        {me === null && (
          <Link to="/here" className={link}>
            In class?
          </Link>
        )}
        {me !== undefined && (
          <Link to={me ? homeOf(me).to : '/sign-in'} className={link}>
            {me ? homeOf(me).name : 'Sign in'}
          </Link>
        )}
      </nav>
    </header>
  )
}

/** A white sheet of paper. */
export function Sheet({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-sheet bg-paper shadow-sheet ${className}`}>{children}</section>
}
