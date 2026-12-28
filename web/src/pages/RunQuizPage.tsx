import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { showCode } from '../../../shared/src/code.ts'
import type { Quiz, QuizStudent } from '../../../shared/src/types.ts'
import { api, type ApiProblem } from '../api.ts'
import { useHere, useSession } from '../hooks.tsx'
import { play, wakeSpeaker, type Playing } from '../sound/play.ts'
import { Button, ButtonLink } from '../ui/Button.tsx'
import { ClassDial, type Slot } from '../ui/ClassDial.tsx'
import { PlayIcon, SaveIcon, StopIcon } from '../ui/Icons.tsx'
import { QrCode } from '../ui/QrCode.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'
import { SureButton } from '../ui/SureButton.tsx'
import { TimeLeft } from '../ui/TimeLeft.tsx'
import { useWatch } from '../useWatch.ts'
import { Verdict } from './notice/Verdict.tsx'
import { QuestionResults } from './run-quiz/QuestionResults.tsx'
import { QuizStudents } from './run-quiz/QuizStudents.tsx'
import { saveScores } from './run-quiz/saveScores.ts'

/** Some phones miss the first chirp, and a phone in airplane mode can't tell us. */
const TIMES = 3

/** A dot of ink: got the questions. Half full: offline. Full: handed in. Red: was online with open questions. */
const slotOf = ({ id, roll, phone, caught, online }: QuizStudent): Slot => ({
  id,
  label: roll.slice(-2),
  filled: phone === 'done' ? 1 : phone === 'offline' ? 0.5 : 0,
  dot: phone === 'online',
  red: caught || online > 0,
})

/** Runs one quiz, on a classroom's projector: who is offline, the chirp that opens the questions, and the results. */
export function RunQuizPage() {
  const id = Number(useParams().id)
  const { me } = useSession()
  const { data: quiz, problem, change, lookAgain } = useWatch(() => api.quiz(id), `quiz ${id}`, { over: ({ state }) => state === 'closed' })
  const [playing, setPlaying] = useState<Playing>()
  const [trouble, setTrouble] = useState<string>()
  const here = useHere()
  const navigate = useNavigate()
  // Leaving the page stops the sound.
  useEffect(() => () => playing?.stop(), [playing])

  async function act(step: () => Promise<Quiz>) {
    setTrouble(undefined)
    try {
      const fresh = await step()
      change(fresh)
      return fresh
    } catch (error) {
      setTrouble((error as ApiProblem).message)
    }
  }

  async function chirp(code: string) {
    setTrouble(undefined)
    try {
      const sound = await play(code, { times: TIMES })
      if (!here.current) return sound.stop()
      setPlaying(sound)
      await sound.finished
    } catch {
      setTrouble('The sound did not play. Check the speaker of this device, then play the chirp again.')
    }
    setPlaying(undefined)
  }

  async function open() {
    // Browsers only allow sound after a tap, and this is the tap.
    void wakeSpeaker()
    const opened = await act(() => api.openQuiz(id))
    if (opened?.code) void chirp(opened.code)
  }

  async function close() {
    playing?.stop()
    if (await act(() => api.closeQuiz(id))) lookAgain()
  }

  async function remove() {
    try {
      await api.deleteQuiz(id)
      navigate('/classes', { replace: true })
    } catch (error) {
      setTrouble((error as ApiProblem).message)
    }
  }

  if (me === null) return <Navigate to="/sign-in" replace />
  if (!quiz) {
    return (
      <Screen title="Quiz">
        {problem && (
          <>
            <Verdict kind="unknown" title="There is nothing here" more={problem.message} />
            <div className="gutter py-6">
              <ButtonLink to={me?.role === 'student' ? `/quiz/${id}` : '/classes'}>
                {me?.role === 'student' ? 'Go to the quiz' : 'Go to your classes'}
              </ButtonLink>
            </div>
          </>
        )}
      </Screen>
    )
  }

  const { state, students, questions, code } = quiz
  const count = (phone: QuizStudent['phone']) => students.filter((student) => student.phone === phone).length
  const [online, offline, done] = [count('online'), count('offline'), count('done')]
  const timeIsUp = state === 'open' && quiz.secondsLeft === 0
  const alert = trouble ?? problem?.message

  return (
    <Screen title={`${quiz.title}, ${quiz.className}`}>
      <div className="mx-auto grid w-full max-w-[1240px] flex-1 content-start gap-y-5 pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-x-4 lg:pt-4">
        <ClassDial
          slots={students.map(slotOf)}
          count={state === 'ready' ? offline : done}
          words={state === 'ready' ? 'offline' : 'handed in'}
          chirp={playing && 1}
          className="mx-auto w-[min(90vw,30rem)] lg:sticky lg:top-6 lg:ml-5 lg:w-[calc(100%-1.25rem)] lg:self-start"
        />

        <div className="gutter grid min-w-0 content-start gap-5">
          <div>
            <p className="font-semibold">
              {quiz.title}, {quiz.className}
            </p>
            <h1 className="poster mt-1 text-[clamp(2.7rem,11vw,4.6rem)]" role={state === 'open' ? 'timer' : undefined}>
              {state === 'ready' && 'Turn on airplane mode'}
              {state === 'open' && (timeIsUp ? 'Time is up' : <TimeLeft seconds={quiz.secondsLeft} />)}
              {state === 'closed' && averageOf(quiz)}
            </h1>
            {state === 'ready' && (
              <div className="mt-3 flex items-center gap-4 sm:gap-6">
                <QrCode path={`/quiz/${id}`} className="size-32 lg:size-44" />
                <ol className="grid min-w-0 list-decimal gap-1.5 pl-5 text-[1.1rem] leading-snug">
                  <li>
                    Scan this, or open Kuhu at <strong className="font-bold wrap-anywhere text-ink">{location.host}</strong>
                  </li>
                  <li>Tap Get ready</li>
                  <li>Turn on airplane mode, and Wi-Fi off</li>
                </ol>
              </div>
            )}
            <p className="mt-3 max-w-[46ch] text-[1.15rem] leading-snug" role="status">
              {state === 'ready' && readyWords(offline, online, students.length)}
              {state === 'open' &&
                (timeIsUp
                  ? 'Turn the internet back on. Your answers go out by themselves.'
                  : 'Stay offline. When your phone finds internet, the questions disappear and this page shows it.')}
              {state === 'closed' && done > 0 && `That is the average. ${done} of ${students.length} handed in.`}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {state === 'ready' && (
                <>
                  <Button onClick={open}>
                    <PlayIcon /> Start the quiz
                  </Button>
                  <SureButton question="Delete this quiz? Phones that have it will lose it." yes="Delete it" onYes={remove}>
                    Delete
                  </SureButton>
                </>
              )}
              {state === 'open' && (
                <>
                  <Button look={timeIsUp ? 'plain' : 'main'} onClick={playing ? playing.stop : () => chirp(code!)}>
                    {playing ? <StopIcon /> : <PlayIcon />} {playing ? 'Stop' : 'Play the chirp again'}
                  </Button>
                  <SureButton
                    look={timeIsUp ? 'main' : 'plain'}
                    question={online + offline > 0 ? `${phones(online + offline)} not handed in yet. Close the quiz anyway?` : undefined}
                    yes="Close it"
                    onYes={close}
                  >
                    Close and show results
                  </SureButton>
                </>
              )}
              {state === 'closed' && (
                <>
                  <Button look="plain" onClick={() => saveScores(quiz)}>
                    <SaveIcon /> Save the scores
                  </Button>
                  <ButtonLink look="plain" to={`/classes/${quiz.classId}/quiz?from=${id}`}>
                    Use these questions again
                  </ButtonLink>
                </>
              )}
            </div>
            {alert && (
              <p role="alert" className="mt-4 font-semibold">
                {alert}
              </p>
            )}
            {state === 'ready' && (
              <p className="mt-4 text-[0.95rem]">
                {questions.length === 1 ? '1 question' : `${questions.length} questions`}, {quiz.minutes} minutes. This page never shows them before the
                end, because it may be on the projector.
                {students.every(({ inRoom }) => inRoom === null) && ' Take attendance first, and you will also see who is not in the room.'}
              </p>
            )}
            {code && <ChirpHelp code={code} />}
          </div>

          {state === 'closed' ? (
            <>
              <Sheet className="p-4 sm:p-6">
                <QuestionResults quiz={quiz} />
              </Sheet>
              <Sheet className="px-4 py-2 sm:px-6">
                <details>
                  <summary className="min-h-11 content-center text-[1.25rem] font-bold">Scores with names</summary>
                  <p className="mb-4 text-[0.95rem] text-ash">Take this page off the projector first.</p>
                  <QuizStudents quiz={quiz} onChange={change} />
                </details>
              </Sheet>
            </>
          ) : (
            <Sheet className="p-4 sm:p-5">
              <QuizStudents quiz={quiz} onChange={change} />
            </Sheet>
          )}
        </div>
      </div>
    </Screen>
  )
}

function readyWords(offline: number, online: number, all: number): string {
  if (offline === all) return 'Every phone is offline. You can start.'
  if (offline + online === 0) return 'Nobody has the quiz yet.'
  const waiting = online > 0 ? `${online === 1 ? '1 phone is' : `${online} phones are`} still online. ` : ''
  return `${waiting}${offline} of ${all} are offline and ready.`
}

const phones = (number: number) => (number === 1 ? '1 phone has' : `${number} phones have`)

/** "3.4 of 5" right answers. */
function averageOf({ students, questions }: Quiz): string {
  const scores = students.flatMap(({ score }) => score ?? [])
  if (scores.length === 0) return 'Nobody handed in'
  const average = scores.reduce((sum, score) => sum + score, 0) / scores.length
  return `${Number(average.toFixed(1))} of ${questions.length} right`
}

/** For a phone that hears nothing. It can't ask us for help, because it is offline. */
function ChirpHelp({ code }: { code: string }) {
  return (
    <details className="mt-4 rounded-key bg-mango-light px-4 py-1">
      <summary className="min-h-11 py-2.5 font-semibold">A phone hears nothing?</summary>
      <ul className="mb-3 grid list-disc gap-1 pl-5">
        <li>Turn this device up to full volume and play the chirp again.</li>
        <li>
          Or let the student type this code: <strong className="font-bold text-ink">{showCode(code)}</strong>. You will see who did.
        </li>
      </ul>
    </details>
  )
}
