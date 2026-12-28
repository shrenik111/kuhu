import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { AWAY_SECONDS, unlock } from '../../../shared/src/quiz.ts'
import { tonesOf } from '../../../shared/src/tones.ts'
import type { OpenQuestion } from '../../../shared/src/types.ts'
import { api } from '../api.ts'
import { useSession } from '../hooks.tsx'
import { ButtonLink } from '../ui/Button.tsx'
import { OnlyStudents } from '../ui/OnlyStudents.tsx'
import { Screen } from '../ui/Screen.tsx'
import { OWN_TONES } from '../ui/SealDial.tsx'
import { StampPage } from '../ui/StampPage.tsx'
import { WhoAreYou } from '../ui/WhoAreYou.tsx'
import { useWatch } from '../useWatch.ts'
import { Verdict } from './notice/Verdict.tsx'
import { useCalls, useOffline } from './quiz/connection.ts'
import { GetReady } from './quiz/GetReady.tsx'
import { Questions } from './quiz/Questions.tsx'
import { Result } from './quiz/Result.tsx'
import { SendAnswers } from './quiz/SendAnswers.tsx'
import { newOrder, useSheet, type ChangeSheet, type Sheet } from './quiz/sheet.ts'
import { Waiting } from './quiz/Waiting.tsx'
import { WrongWay } from './quiz/WrongWay.tsx'

/** A quiz on a student's phone. While the phone has a sheet, this page needs neither internet nor a sign-in. */
export function QuizPage() {
  const id = Number(useParams().id)
  return <QuizNumber key={id} id={id} />
}

function QuizNumber({ id }: { id: number }) {
  const { me } = useSession()
  const { sheet, save, change } = useSheet(id)
  const [tones, setTones] = useState(OWN_TONES)
  const [note, setNote] = useState<string>()

  if (sheet) {
    return (
      <OwnSheet
        key={sheet.ticket}
        sheet={sheet}
        onChange={change}
        onSent={async () => {
          // The stamp on the last page is drawn from the chirp of this quiz.
          setTones(await tonesOf(sheet.code!).catch(() => OWN_TONES))
          save(null)
        }}
        onGone={(message) => {
          setNote(message)
          save(null)
        }}
      />
    )
  }
  if (me === undefined) return <Screen title="Quiz">{null}</Screen>
  if (me === null) return <WhoAreYou name="Quiz" why="Kuhu has to know whose answers these are." />
  if (me.role !== 'student') return <OnlyStudents name="Quiz" title="This page is for students" next={`/quiz/${id}`} />
  return <BeforeAndAfter key={me.id} id={id} tones={tones} note={note} onReady={save} />
}

interface BeforeAndAfterProps {
  id: number
  tones: string
  note?: string
  onReady: (sheet: Sheet) => void
}

/** Without a sheet, our server knows how things are: not started, handed in, or over. */
function BeforeAndAfter({ id, tones, note, onReady }: BeforeAndAfterProps) {
  const { data: quizzes, problem } = useWatch(api.ownQuizzes, 'own quizzes', { every: 4000 })
  const quiz = quizzes?.find((each) => each.id === id)

  if (!quizzes) return <Screen title="Quiz">{problem && <Verdict kind="unknown" title="That did not work" more={problem.message} />}</Screen>
  if (quiz?.step === 'done') {
    if (quiz.state === 'closed') return <Result quizId={id} />
    return (
      <Screen title="Handed in">
        <StampPage title="Handed in" name={quiz.title} tones={tones}>
          <p>Your teacher has your answers. The results show up here when the quiz is over.</p>
        </StampPage>
      </Screen>
    )
  }
  if (quiz && quiz.state !== 'closed') return <GetReady quiz={quiz} note={note} onReady={onReady} />
  return (
    <Screen title="Quiz">
      <Verdict
        kind="unknown"
        title={quiz ? 'This quiz is over' : 'There is no quiz here'}
        more={quiz ? 'You did not hand in any answers. If that is wrong, please talk to your teacher.' : 'It may belong to another class. Ask your teacher.'}
      />
      <div className="gutter py-6">
        <ButtonLink to="/here">Go to your class page</ButtonLink>
      </div>
    </Screen>
  )
}

interface OwnSheetProps {
  sheet: Sheet
  onChange: ChangeSheet
  onSent: () => void
  onGone: (message: string) => void
}

/** From the locked questions until the answers are handed in. */
function OwnSheet({ sheet, onChange, onSent, onGone }: OwnSheetProps) {
  const offline = useOffline()
  const { code, startedAt, seen = false, finished = false } = sheet
  const { reached, state, gone } = useCalls(sheet.ticket, seen, offline, finished)
  // The phone may say "offline" and be wrong. A call that got through is never wrong.
  const online = !offline || reached
  const [questions, setQuestions] = useState<OpenQuestion[] | null>(null)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (gone) onGone(gone)
  }, [gone])

  /** Tries a code from a chirp, or one that was typed. */
  async function open(code: string, typed: boolean): Promise<boolean> {
    const opened = await unlock(sheet.locked, code)
    if (!opened) return false
    setQuestions(opened)
    setNow(Date.now())
    // The time never starts a second time, also not in another tab.
    onChange((old) => (old.startedAt ? {} : { code, typed, startedAt: Date.now(), order: newOrder(opened) }))
    return true
  }

  // After a reload or in a second tab, the code that we kept opens the questions again.
  useEffect(() => {
    if (code && !questions) void unlock(sheet.locked, code).then(setQuestions)
  }, [code])

  const end = (startedAt ?? 0) + sheet.minutes * 60_000
  const running = startedAt !== undefined && !finished
  const showing = running && !online && questions !== null
  // Every step starts at the top of the page.
  useEffect(() => {
    scrollTo(0, 0)
  }, [running])
  useEffect(() => {
    if (showing && !seen) onChange({ seen: true, lastOpen: Date.now() })
  }, [showing, seen])

  // Watches the time, the connection, and if somebody leaves this page.
  useEffect(() => {
    if (!running) return
    function look() {
      const moment = Date.now()
      setNow(moment)
      // While the page is hidden we count nothing. The gap shows up when it is open again.
      if (seen && !document.hidden) onChange((old) => count(old, Math.min(moment, end), online))
      if (moment >= end) onChange({ finished: true })
    }
    const timer = setInterval(look, 500)
    return () => clearInterval(timer)
  }, [running, seen, online, end])

  if (finished) return <SendAnswers sheet={sheet} offline={offline} onSent={onSent} onGone={onGone} />
  if (!running) return <Waiting sheet={sheet} online={online} started={state === 'open'} onCode={open} />
  const secondsLeft = Math.max(0, Math.ceil((end - now) / 1000))
  if (online) return <WrongWay sheet={sheet} secondsLeft={secondsLeft} />
  if (!questions) return <Screen title={sheet.title}>{null}</Screen>
  return (
    <Questions
      sheet={sheet}
      questions={questions}
      secondsLeft={secondsLeft}
      onAnswer={(question, option) => onChange(({ answers }) => ({ answers: answers.with(question, option) }))}
      onFinish={() => onChange({ finished: true })}
    />
  )
}

/** Adds the time since the last look: to "away" when it is a long gap, and to "online" when the phone had internet. */
function count({ lastOpen = Date.now(), away, online }: Sheet, moment: number, hasInternet: boolean): Partial<Sheet> {
  const gap = Math.max(0, moment - lastOpen)
  if (gap >= AWAY_SECONDS * 1000) return { lastOpen: moment, away: away + gap }
  return { lastOpen: moment, online: hasInternet ? online + gap : online }
}
