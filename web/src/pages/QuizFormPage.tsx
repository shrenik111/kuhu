import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { QUIZ_MOST } from '../../../shared/src/quiz.ts'
import type { QuizQuestion } from '../../../shared/src/types.ts'
import { api, type ApiProblem } from '../api.ts'
import { useLoad, useSession } from '../hooks.tsx'
import { read, write } from '../remember.ts'
import { Button } from '../ui/Button.tsx'
import { Field } from '../ui/Field.tsx'
import { PlusIcon } from '../ui/Icons.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'
import { QuestionFields } from './run-quiz/QuestionFields.tsx'

interface Draft {
  title: string
  minutes: string
  questions: QuizQuestion[]
}

/** Four empty boxes, and no right answer yet. */
const newQuestion = (): QuizQuestion => ({ text: '', options: ['', '', '', ''], right: -1 })
const EMPTY: Draft = { title: '', minutes: '10', questions: [newQuestion()] }
const KEY = 'kuhu-new-quiz'

/** A teacher writes a quiz, or starts from the questions of an old one. */
export function QuizFormPage() {
  const { me } = useSession()
  const classId = Number(useParams().id)
  const from = Number(useSearchParams()[0].get('from'))
  const navigate = useNavigate()
  const { data: classes } = useLoad(api.classes, `classes ${me?.id}`)
  // Half a quiz is a lot of work, so this browser remembers it until it is saved.
  const [draft, setDraft] = useState<Draft>(() => (from ? null : (read(KEY) as Draft | null)) ?? EMPTY)
  const [requestId] = useState(() => crypto.randomUUID())
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<ApiProblem>()

  useEffect(() => {
    if (!from) return
    api.quiz(from).then(
      ({ title, minutes, questions }) => setDraft({ title, minutes: String(minutes), questions: questions.map(withFourBoxes) }),
      setProblem,
    )
  }, [from])

  // In a long form, the red words can be far above the button.
  useEffect(() => {
    if (problem?.field) document.querySelector('[aria-invalid=true]')?.scrollIntoView({ block: 'center' })
  }, [problem])

  function change(next: Partial<Draft>) {
    const fresh = { ...draft, ...next }
    setDraft(fresh)
    setProblem(undefined)
    if (!from) write(KEY, fresh)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      const { id } = await api.makeQuiz(classId, requestId, { ...draft, minutes: Number(draft.minutes) })
      if (!from) write(KEY, null)
      navigate(`/run-quiz/${id}`, { replace: true })
    } catch (error) {
      setProblem(error as ApiProblem)
      setBusy(false)
    }
  }

  if (me === null) return <Navigate to="/sign-in" replace />
  const { title, minutes, questions } = draft
  const problemOf = (field: string) => (problem?.field === field ? problem.message : undefined)

  return (
    <Screen title="New quiz">
      <form onSubmit={save} noValidate className="gutter mx-auto grid w-full max-w-[760px] gap-5 py-4 lg:py-10">
        <div>
          <p className="font-semibold">{classes?.find((each) => each.id === classId)?.name}</p>
          <h1 className="poster mt-1 text-[clamp(3rem,13vw,5rem)]">Write a quiz</h1>
          <p className="mt-3 max-w-[48ch] text-[1.15rem] leading-snug">
            Phones get the questions before the quiz, but locked. They open when you play the chirp, and only while a phone is offline.
          </p>
        </div>

        <Sheet className="grid gap-4 p-5 sm:grid-cols-[1fr_9rem] sm:p-6">
          <Field
            label="Name of the quiz"
            value={title}
            maxLength={QUIZ_MOST.title}
            problem={problemOf('title')}
            onChange={(event) => change({ title: event.target.value })}
          />
          <Field
            label="Minutes"
            inputMode="numeric"
            value={minutes}
            problem={problemOf('minutes')}
            onChange={(event) => change({ minutes: event.target.value.replace(/\D/g, '').slice(0, 2) })}
          />
        </Sheet>

        {questions.map((question, place) => (
          <QuestionFields
            key={place}
            place={place}
            question={question}
            problem={problemOf(`question ${place}`)}
            onChange={(next) => change({ questions: questions.with(place, next) })}
            onRemove={questions.length > 1 ? () => change({ questions: questions.toSpliced(place, 1) }) : undefined}
          />
        ))}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" busy={busy}>
            Save the quiz
          </Button>
          {questions.length < QUIZ_MOST.questions && (
            <Button look="plain" onClick={() => change({ questions: [...questions, newQuestion()] })}>
              <PlusIcon /> Add a question
            </Button>
          )}
        </div>
        {problem && (
          <p role="alert" className="font-semibold">
            {problem.field ? 'Something is missing. Look for the red words above.' : problem.message}
          </p>
        )}
      </form>
    </Screen>
  )
}

const withFourBoxes = (question: QuizQuestion): QuizQuestion => ({
  ...question,
  options: Array.from({ length: QUIZ_MOST.options }, (_, place) => question.options[place] ?? ''),
})
