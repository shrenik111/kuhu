import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import type { Me } from '../../shared/src/types.ts'
import { api, ApiProblem } from './api.ts'

/** Loads something from the server when the page opens. Call reload() to ask again. */
export function useLoad<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ key: string; data?: T; problem?: ApiProblem }>({ key })
  const [round, setRound] = useState(0)

  useEffect(() => {
    let current = true
    load().then(
      (data) => current && setState({ key, data }),
      (problem) => current && setState({ key, problem }),
    )
    return () => {
      current = false
    }
    // "load" is a new function on every render, so "key" says when to load again.
  }, [key, round])

  const fresh = state.key === key ? state : { key }
  return { data: fresh.data, problem: fresh.problem, reload: useCallback(() => setRound((n) => n + 1), []) }
}

/** Opens every new page at its top. Going back keeps the place where you were. */
export function StartAtTop() {
  // Every step to a page has its own key, also when it leads to the same page with something else on it.
  const { key } = useLocation()
  const how = useNavigationType()
  useEffect(() => {
    if (how !== 'POP') scrollTo(0, 0)
  }, [key])
  return null
}

/** True while this page is open. Check it after waiting for something slow, such as the microphone. */
export function useHere() {
  const here = useRef(true)
  useEffect(() => {
    here.current = true
    return () => {
      here.current = false
    }
  }, [])
  return here
}

interface Session {
  /** undefined while we are still asking, null when nobody is signed in. */
  me: Me | null | undefined
  signIn(login: string, password: string): Promise<Me>
  signOut(): Promise<void>
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>()
  useEffect(() => {
    const look = () =>
      api.me().then(setMe, (problem: ApiProblem) => {
        setMe(null)
        // Kuhu was opened without internet, as in a quiz. They may still be signed in, so we ask again.
        if (problem.status === 0) addEventListener('online', look, { once: true })
      })
    void look()
  }, [])

  const session: Session = {
    me,
    signIn: async (login, password) => {
      const person = await api.signIn(login, password)
      setMe(person)
      return person
    },
    signOut: async () => {
      await api.signOut()
      setMe(null)
    },
  }
  return <SessionContext value={session}>{children}</SessionContext>
}

export function useSession(): Session {
  return useContext(SessionContext)!
}

/** The page where somebody's work is, and what we call it at the top of the screen. */
export function homeOf(me: Me): { to: string; name: string } {
  if (me.role === 'student') return { to: '/here', name: 'In class' }
  if (me.role === 'teacher') return { to: '/classes', name: 'Your classes' }
  return { to: '/office', name: me.office ?? 'All offices' }
}
