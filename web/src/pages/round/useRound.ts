import { useEffect, useRef, useState } from 'react'
import type { Round } from '../../../../shared/src/types.ts'
import { api, type ApiProblem } from '../../api.ts'

const LOOK_EVERY = 2000
/** The last reports arrive a few seconds after the last chirp. We look this many times more, then rest. */
const LAST_LOOKS = 6

/** Asks for a round again and again while it runs, so that new students show up by themselves. */
export function useRound(id: number) {
  const [round, setRound] = useState<Round>()
  const [problem, setProblem] = useState<ApiProblem>()
  const [restarts, setRestarts] = useState(0)
  // Goes up when the teacher changes something here. An answer we asked for before that is out of date.
  const changes = useRef(0)

  useEffect(() => {
    let current = true
    let timer: ReturnType<typeof setTimeout>
    let closedLooks = 0

    async function look() {
      const before = changes.current
      try {
        const fresh = await api.round(id)
        if (!current) return
        if (before === changes.current) setRound(fresh)
        setProblem(undefined)
        closedLooks = fresh.secondsLeft > 0 ? 0 : closedLooks + 1
      } catch (error) {
        if (!current) return
        const problem = error as ApiProblem
        setProblem(problem)
        // Signed out, or there is no such round. Asking again would not help.
        if (problem.status >= 400 && problem.status < 500) return
      }
      if (closedLooks < LAST_LOOKS) timer = setTimeout(look, LOOK_EVERY)
    }

    void look()
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [id, restarts])

  return {
    round,
    problem,
    /** Shows a newer round that the server sent back after a change. */
    change: (fresh: Round) => {
      changes.current++
      setRound(fresh)
    },
    lookAgain: () => setRestarts((count) => count + 1),
  }
}
