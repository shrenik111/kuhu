import { useEffect, useState } from 'react'
import { PING_SECONDS } from '../../../../shared/src/quiz.ts'
import type { QuizState } from '../../../../shared/src/types.ts'
import { api, type ApiProblem } from '../../api.ts'

/** What the phone itself says about its connection. In airplane mode, "offline" is true. */
export function useOffline(): boolean {
  const [offline, setOffline] = useState(!navigator.onLine)
  useEffect(() => {
    const look = () => setOffline(!navigator.onLine)
    addEventListener('online', look)
    addEventListener('offline', look)
    // Some phones forget to tell us, so we also look by ourselves.
    const timer = setInterval(look, 1000)
    return () => {
      removeEventListener('online', look)
      removeEventListener('offline', look)
      clearInterval(timer)
    }
  }, [])
  return offline
}

interface Calls {
  /** The last call got through. So this phone has internet, whatever it says. */
  reached: boolean
  /** How the quiz is, when we heard about it last. */
  state?: QuizState
  /** The teacher let this student start again, so our ticket is no longer good. */
  gone?: string
}

/**
 * Calls our server again and again while the phone has a quiz. When the calls stop, the teacher sees the phone go offline.
 * And when one gets through while the questions are open, that call is what tells the teacher.
 */
export function useCalls(ticket: string, writing: boolean, offline: boolean, over: boolean): Calls {
  const [calls, setCalls] = useState<Calls>({ reached: false })
  useEffect(() => {
    if (over) return
    let current = true
    let timer: ReturnType<typeof setTimeout>

    async function call() {
      try {
        const { state } = await api.quizCall(ticket, writing)
        if (current) setCalls({ reached: true, state })
      } catch (error) {
        if (!current) return
        const { status, message } = error as ApiProblem
        if (status === 404) return setCalls({ reached: true, gone: message })
        // Any answer means that there is internet, also a refusal.
        setCalls(({ state }) => ({ reached: status > 0, state }))
      }
      if (current) timer = setTimeout(call, PING_SECONDS * 1000)
    }

    void call()
    return () => {
      current = false
      clearTimeout(timer)
    }
    // When the phone goes online or offline, we call at once.
  }, [ticket, writing, offline, over])
  return calls
}

/** Keeps the screen on. A dark phone stops this page, and that looks as if somebody left it. */
export function useAwake() {
  useEffect(() => {
    let lock: Promise<WakeLockSentinel | null> | undefined
    const ask = () => {
      if (!document.hidden) lock = navigator.wakeLock?.request('screen').catch(() => null)
    }
    ask()
    // The browser gives it back whenever the page is hidden.
    document.addEventListener('visibilitychange', ask)
    return () => {
      document.removeEventListener('visibilitychange', ask)
      void lock?.then((held) => held?.release())
    }
  }, [])
}
