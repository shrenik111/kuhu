import { useEffect, useState } from 'react'
import { api, type ApiProblem } from '../../api.ts'
import { DialPage } from '../../ui/DialPage.tsx'
import { PlaneIcon, ShareIcon } from '../../ui/Icons.tsx'
import type { Sheet } from './sheet.ts'

interface SendAnswersProps {
  sheet: Sheet
  offline: boolean
  onSent: () => void
  /** The teacher let this student start again, so these answers no longer count. */
  onGone: (message: string) => void
}

/** The student is done. The answers wait in the phone until it has internet again. */
export function SendAnswers({ sheet, offline, onSent, onGone }: SendAnswersProps) {
  const [problem, setProblem] = useState<string>()

  useEffect(() => {
    let current = true
    let timer: ReturnType<typeof setTimeout>

    async function send() {
      const { ticket, answers, typed = false, online, away } = sheet
      try {
        await api.handIn({ ticket, answers, typed, online: Math.round(online / 1000), away: Math.round(away / 1000) })
        if (current) onSent()
        return
      } catch (error) {
        if (!current) return
        const { status, message } = error as ApiProblem
        if (status === 404) return onGone(message)
        setProblem(status === 0 ? undefined : message)
      }
      // Every phone waits a little differently, so that a whole class does not come at the same moment.
      timer = setTimeout(send, 1500 + Math.random() * 1500)
    }

    void send()
    return () => {
      current = false
      clearTimeout(timer)
    }
    // When the internet is back, we send at once.
  }, [offline])

  return (
    <DialPage
      name={sheet.title}
      title={offline ? 'Turn the internet back on' : 'Handing in…'}
      more={offline ? 'Your answers are safe in this phone. They go to your teacher by themselves.' : 'Leave this page open. We try until it works.'}
      middle={offline ? <PlaneIcon className="size-[48%]" /> : <ShareIcon className="size-[44%]" />}
    >
      {problem && (
        <p role="alert" className="font-semibold">
          {problem}
        </p>
      )}
    </DialPage>
  )
}
