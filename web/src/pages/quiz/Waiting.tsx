import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isQuizCode, readQuizCode } from '../../../../shared/src/quiz.ts'
import { useHere } from '../../hooks.tsx'
import { listen, takeOver, type Listening } from '../../sound/listen.ts'
import { Button } from '../../ui/Button.tsx'
import { DialPage } from '../../ui/DialPage.tsx'
import { Field } from '../../ui/Field.tsx'
import { EarIcon, PlaneIcon } from '../../ui/Icons.tsx'
import type { Sheet } from './sheet.ts'

interface WaitingProps {
  sheet: Sheet
  online: boolean
  /** The teacher has already started the quiz. */
  started: boolean
  /** Tries to open the questions. Returns false when it is the wrong code. */
  onCode: (code: string, typed: boolean) => Promise<boolean>
}

/** The phone has the locked questions. Now it has to go offline and hear the chirp. */
export function Waiting({ sheet, online, started, onCode }: WaitingProps) {
  const [listening, setListening] = useState<Listening | null>(null)
  const [opening, setOpening] = useState(false)
  const running = useRef<Listening>(null)
  const here = useHere()

  function begin(next: Listening) {
    running.current = next
    next.onCode = (code) => {
      if (isQuizCode(code)) void open(code)
    }
    setListening(next)
  }

  function stop() {
    running.current?.stop()
    running.current = null
    setListening(null)
  }

  async function open(code: string) {
    setOpening(true)
    if (await onCode(code, false)) {
      navigator.vibrate?.([60, 60, 120])
      stop()
    }
    // A chirp from another quiz, perhaps through the wall. We go on listening.
    if (here.current) setOpening(false)
  }

  useEffect(() => {
    const passed = takeOver()
    if (passed) begin(passed)
    // Waiting a moment, because React opens every page twice on a developer's laptop.
    return () => void setTimeout(() => here.current || stop())
  }, [])

  async function start() {
    try {
      const next = await listen(() => {})
      if (!here.current) return next.stop()
      begin(next)
    } catch {
      setListening(null)
    }
  }

  const [title, more] = opening
    ? ['Heard it', 'Opening the questions…']
    : online
      ? ['Turn on airplane mode', started ? 'The quiz has started. Go offline, then ask for the chirp again.' : 'This page notices it. If Wi-Fi stays on, switch it off too.']
      : listening
        ? ['You are ready', 'Hold your phone up when the chirp plays. The questions open by themselves.']
        : ['Tap to listen', 'Your phone has to hear the chirp. If that does not work, type the code below.']

  return (
    <DialPage
      name={sheet.title}
      title={title}
      more={more}
      levels={listening && !online ? listening.levels : undefined}
      onPress={listening ? undefined : start}
      middle={
        online && listening ? (
          <PlaneIcon className="size-[48%]" />
        ) : (
          <>
            <EarIcon className="size-[40%]" />
            <span className="-mt-0.5">{listening ? 'Ready' : 'Listen'}</span>
          </>
        )
      }
    >
      <p className="max-w-[30rem] rounded-key bg-mango-light px-4 py-2.5 leading-snug">
        This is the quiz of <strong className="font-semibold">{sheet.student}</strong>.
        {!sheet.kept && ' Please do not reload the page, because this browser could not save it.'}
      </p>
      <TypeCode onCode={(code) => onCode(code, true)} />
    </DialPage>
  )
}

/** For a phone that does not hear the chirp. The teacher can read the code out, and sees later who typed it. */
function TypeCode({ onCode }: { onCode: (code: string) => Promise<boolean> }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()

  async function submit(event: FormEvent) {
    event.preventDefault()
    const code = readQuizCode(text)
    if (!code) return setProblem('The code has 8 letters and numbers. It starts with QU.')
    setBusy(true)
    if (await onCode(code)) return
    setBusy(false)
    setProblem('That is not the code of this quiz.')
  }

  return (
    <details className="max-w-[30rem] rounded-key bg-mango-light px-4 py-1">
      <summary className="min-h-11 py-2.5 font-semibold">Your phone does not hear it?</summary>
      <form onSubmit={submit} className="grid gap-3 pb-4">
        <Field
          label="Type the code"
          hint="Ask your teacher for it."
          value={text}
          problem={problem}
          autoComplete="off"
          autoCapitalize="characters"
          onChange={(event) => {
            setText(event.target.value)
            setProblem(undefined)
          }}
        />
        <Button type="submit" busy={busy} className="justify-self-start">
          Open the questions
        </Button>
      </form>
    </details>
  )
}
