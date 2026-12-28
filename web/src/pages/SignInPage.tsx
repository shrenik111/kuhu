import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { DEMO_PASSWORD, DEMO_PEOPLE } from '../../../shared/src/demo.ts'
import type { ApiProblem } from '../api.ts'
import { homeOf, useSession } from '../hooks.tsx'
import { Button } from '../ui/Button.tsx'
import { DemoPeople } from '../ui/DemoPeople.tsx'
import { Field } from '../ui/Field.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'

const OFFICES = DEMO_PEOPLE.filter((person) => person.role !== 'teacher' && person.role !== 'student')
/** The teacher and one student are enough here. The other students are on the attendance page. */
const CLASS = DEMO_PEOPLE.filter((person) => person.role === 'teacher' || person.login === 'student')

export function SignInPage() {
  const { signIn } = useSession()
  const navigate = useNavigate()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function enter(asLogin: string, withPassword: string) {
    setBusy(true)
    setProblem(undefined)
    try {
      navigate(homeOf(await signIn(asLogin, withPassword)).to)
    } catch (error) {
      setProblem((error as ApiProblem).message)
      setBusy(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void enter(login, password)
  }

  return (
    <Screen title="Sign in">
      <div className="gutter mx-auto grid w-full max-w-[1080px] items-start gap-8 py-6 lg:grid-cols-2 lg:gap-14 lg:py-12">
        <div>
          <h1 className="poster text-[clamp(3rem,13vw,5rem)]">Sign in</h1>
          <p className="mt-3 max-w-[40ch] text-[1.15rem] leading-snug">
            Checking a notice needs no account. You only sign in to post notices, or for attendance in class.
          </p>
          <Sheet className="mt-6 p-5">
            <form onSubmit={submit} className="grid gap-4">
              <Field label="Login" value={login} onChange={(event) => setLogin(event.target.value)} autoComplete="username" autoCapitalize="none" required />
              <Field
                label="Password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                problem={problem}
              />
              <Button type="submit" busy={busy}>
                Sign in
              </Button>
            </form>
          </Sheet>
        </div>

        <div>
          <h2 className="text-[1.35rem] font-bold">Trying the demo? Tap a person.</h2>
          <p className="mt-1">These people are made up. Their password is {DEMO_PASSWORD}.</p>
          <h3 className="mt-5 mb-2 font-bold">Offices post notices</h3>
          <DemoPeople people={OFFICES} busy={busy} onPick={(person) => enter(person.login, DEMO_PASSWORD)} />
          <h3 className="mt-5 mb-2 font-bold">A class takes attendance</h3>
          <DemoPeople people={CLASS} busy={busy} onPick={(person) => enter(person.login, DEMO_PASSWORD)} />
        </div>
      </div>
    </Screen>
  )
}
