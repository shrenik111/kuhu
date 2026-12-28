import { useState } from 'react'
import { Link } from 'react-router'
import { DEMO_PASSWORD, DEMO_PEOPLE } from '../../../shared/src/demo.ts'
import type { ApiProblem } from '../api.ts'
import { useSession } from '../hooks.tsx'
import { DemoPeople } from './DemoPeople.tsx'
import { Screen } from './Screen.tsx'

const STUDENTS = DEMO_PEOPLE.filter((person) => person.role === 'student')

/** For a page that only a student can use, when nobody is signed in yet. "why" says what we need the name for. */
export function WhoAreYou({ name, why }: { name: string; why: string }) {
  const { signIn } = useSession()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()

  async function pick(login: string) {
    setBusy(true)
    setProblem(undefined)
    try {
      await signIn(login, DEMO_PASSWORD)
    } catch (error) {
      setProblem((error as ApiProblem).message)
      setBusy(false)
    }
  }

  return (
    <Screen title={name}>
      <div className="gutter mx-auto w-full max-w-[860px] py-4 lg:py-10">
        <h1 className="poster text-[clamp(3rem,13vw,5rem)]">Who are you?</h1>
        <p className="mt-3 max-w-[44ch] text-[1.15rem] leading-snug">
          {why} This is a demo, so tap any of these made-up students, a different one on every phone.
        </p>
        {problem && (
          <p role="alert" className="mt-4 font-semibold">
            {problem}
          </p>
        )}
        <div className="mt-5">
          <DemoPeople people={STUDENTS} busy={busy} onPick={(person) => pick(person.login)} />
        </div>
        <p className="mt-5">
          Or{' '}
          <Link to="/sign-in" className="font-semibold underline decoration-2 underline-offset-4 hover:decoration-ink">
            sign in with a login and a password
          </Link>
          . Students stay signed in for the whole semester.
        </p>
      </div>
    </Screen>
  )
}
