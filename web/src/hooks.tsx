import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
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
  signIn(login: string, password: string): Promise<void>
  signOut(): Promise<void>
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>()
  useEffect(() => {
    api.me().then(setMe, () => setMe(null))
  }, [])

  const session: Session = {
    me,
    signIn: async (login, password) => setMe(await api.signIn(login, password)),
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
