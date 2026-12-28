import { useState } from 'react'
import type { OwnQuiz } from '../../../../shared/src/types.ts'
import { api, type ApiProblem } from '../../api.ts'
import { useSession } from '../../hooks.tsx'
import { listen, passOn } from '../../sound/listen.ts'
import { Button } from '../../ui/Button.tsx'
import { EarIcon, PlaneIcon, SaveIcon } from '../../ui/Icons.tsx'
import { Screen, Sheet as Paper } from '../../ui/Screen.tsx'
import { SignedInAs } from '../../ui/SignedInAs.tsx'
import { keepForOffline } from './keepForOffline.ts'
import type { Sheet } from './sheet.ts'

interface GetReadyProps {
  quiz: OwnQuiz
  /** Why this student is here again, if there is a reason. */
  note?: string
  onReady: (sheet: Sheet) => void
}

const STEPS = [
  { Icon: SaveIcon, title: 'Get the questions', more: 'They are locked. Nobody can read them yet.' },
  { Icon: PlaneIcon, title: 'Turn on airplane mode', more: 'You only see the questions while your phone is offline.' },
  { Icon: EarIcon, title: 'Wait for the chirp', more: 'Your teacher plays it, and it unlocks the questions.' },
]

/** Before the quiz: explains it, then gets the locked questions and everything else that the phone needs offline. */
export function GetReady({ quiz, note, onReady }: GetReadyProps) {
  const { me } = useSession()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()

  async function begin() {
    setBusy(true)
    setProblem(undefined)
    // The microphone comes first, because iPhones only start it right after a tap. Without one, the code can be typed.
    const microphone = listen(() => {}).catch(() => null)
    try {
      const [{ ticket, locked }, kept, listening] = await Promise.all([api.getReady(quiz.id), keepForOffline(), microphone])
      if (listening) passOn(listening)
      const { title, minutes, questions } = quiz
      onReady({ student: me!.name, title, minutes, ticket, locked, kept, answers: Array(questions).fill(null), online: 0, away: 0 })
    } catch (error) {
      void microphone.then((listening) => listening?.stop())
      setProblem((error as ApiProblem).message)
      setBusy(false)
    }
  }

  return (
    <Screen title={quiz.title}>
      <div className="gutter mx-auto w-full max-w-[720px] py-4 lg:py-10">
        <p className="font-semibold">Quiz, {quiz.className}</p>
        <h1 className="poster mt-1 text-[clamp(3rem,13vw,5rem)]">{quiz.title}</h1>
        <p className="mt-2 text-[1.15rem]">
          {quiz.questions === 1 ? '1 question' : `${quiz.questions} questions`}, {quiz.minutes} minutes
        </p>
        <SignedInAs next={`/quiz/${quiz.id}`} />
        {note && <p className="mt-3 font-semibold">{note}</p>}

        <Paper className="mt-5 p-5 sm:p-6">
          <ol className="grid gap-4">
            {STEPS.map(({ Icon, title, more }, place) => (
              <li key={title} className="flex items-center gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-ink-wash text-ink">
                  <Icon />
                </span>
                <span className="leading-snug">
                  <strong className="block text-[1.1rem] font-bold">
                    {place + 1}. {title}
                  </strong>
                  {more}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-5 border-t-2 border-line pt-4 leading-snug">
            <strong className="font-semibold text-eye">Going online tells your teacher.</strong> When your phone finds internet before you finish, the
            questions disappear and your teacher sees it.
          </p>
          <Button busy={busy} onClick={begin} className="mt-5 w-full sm:w-auto">
            Get ready
          </Button>
          {problem && (
            <p role="alert" className="mt-3 font-medium text-eye">
              {problem}
            </p>
          )}
        </Paper>
        <p className="mt-4 text-[0.95rem]">Your browser asks for the microphone. We only listen for the chirp, and nothing is recorded.</p>
      </div>
    </Screen>
  )
}
