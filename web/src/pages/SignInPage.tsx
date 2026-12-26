import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { DEMO_PASSWORD, DEMO_PEOPLE } from '../../../shared/src/demo.ts'
import type { ApiProblem } from '../api.ts'
import { useSession } from '../hooks.tsx'
import { Button } from '../ui/Button.tsx'
import { Field } from '../ui/Field.tsx'
import { NextIcon } from '../ui/Icons.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'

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
      await signIn(asLogin, withPassword)
      navigate(asLogin === 'student' ? '/' : '/office')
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
          <h1 className="poster text-[clamp(3rem,13vw,5rem)]">Sign in to post a notice</h1>
          <p className="mt-3 max-w-[40ch] text-[1.15rem] leading-snug">Checking a notice needs no account. Only offices sign in.</p>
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
          <ul className="mt-4 grid gap-2">
            {DEMO_PEOPLE.map((person) => (
              <li key={person.login}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => enter(person.login, DEMO_PASSWORD)}
                  className="flex min-h-16 w-full items-center gap-3 rounded-key bg-mango-light px-4 py-2.5 text-left transition-colors hover:bg-paper"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{person.name}</span>
                    <span className="block text-[0.95rem] leading-snug">{person.can}</span>
                  </span>
                  <NextIcon className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Screen>
  )
}
