import { useEffect, useRef, useState } from 'react'
import type { ApiProblem } from './api.ts'

const LOOK_EVERY = 2000
/** The last reports arrive a little after the end. We look this many times more, then rest. */
const LAST_LOOKS = 6

interface WatchOptions<T> {
  every?: number
  /** Says when nothing more will happen. Without it, we never stop looking. */
  over?: (data: T) => boolean
}

/** Loads something again and again, so that news from other phones shows up by itself. */
export function useWatch<T>(load: () => Promise<T>, key: string, { every = LOOK_EVERY, over = () => false }: WatchOptions<T> = {}) {
  const [state, setState] = useState<{ key: string; data?: T; problem?: ApiProblem }>({ key })
  const [restarts, setRestarts] = useState(0)
  // Goes up when somebody changes something on this page. An answer we asked for before that is out of date.
  const changes = useRef(0)

  useEffect(() => {
    let current = true
    let timer: ReturnType<typeof setTimeout>
    let looksAfterEnd = 0

    async function look() {
      const before = changes.current
      try {
        const data = await load()
        if (!current) return
        if (before === changes.current) setState({ key, data })
        looksAfterEnd = over(data) ? looksAfterEnd + 1 : 0
      } catch (error) {
        if (!current) return
        const problem = error as ApiProblem
        // What we saw last stays on the screen.
        setState((now) => (now.key === key ? { ...now, problem } : { key, problem }))
        // Signed out, or there is no such thing. Asking again would not help.
        if (problem.status >= 400 && problem.status < 500) return
      }
      if (looksAfterEnd < LAST_LOOKS) timer = setTimeout(look, every)
    }

    void look()
    return () => {
      current = false
      clearTimeout(timer)
    }
    // "load" and "over" are new functions on every render, so "key" says when to start again.
  }, [key, restarts])

  const fresh = state.key === key ? state : { key }
  return {
    data: fresh.data,
    problem: fresh.problem,
    /** Shows a newer state that the server sent back after a change. */
    change: (data: T) => {
      changes.current++
      setState({ key, data })
    },
    lookAgain: () => setRestarts((count) => count + 1),
  }
}
