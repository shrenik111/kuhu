import { useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import type { ClassCard, QuizState } from '../../../shared/src/types.ts'
import { api, type ApiProblem } from '../api.ts'
import { homeOf, useLoad, useSession } from '../hooks.tsx'
import { wakeSpeaker } from '../sound/play.ts'
import { Button, ButtonLink } from '../ui/Button.tsx'
import { NextIcon, PeopleIcon, QuizIcon } from '../ui/Icons.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'
import { SignedInAs } from '../ui/SignedInAs.tsx'
import { when } from '../words.ts'

/** A teacher's classes. One tap starts attendance. */
export function ClassesPage() {
  const { me } = useSession()
  const { data: classes, problem } = useLoad(api.classes, `classes ${me?.id}`)

  if (me === undefined) return <Screen title="Classes">{null}</Screen>
  if (!me) return <Navigate to="/sign-in" replace />
  if (me.role !== 'teacher' && me.role !== 'admin') return <Navigate to={homeOf(me).to} replace />

  return (
    <Screen title="Classes">
      <div className="gutter mx-auto w-full max-w-[860px] py-4 lg:py-10">
        <h1 className="poster text-[clamp(3rem,13vw,5rem)]">{me.role === 'admin' ? 'All classes' : 'Your classes'}</h1>
        <SignedInAs />
        {problem && (
          <p role="alert" className="mt-6 font-semibold">
            {problem.message}
          </p>
        )}
        {classes?.length === 0 && <p className="mt-6 text-[1.15rem]">There is no class for you yet. Please ask the admin.</p>}
        <ul className="mt-6 grid gap-4">
          {classes?.map((each) => (
            <ClassRow key={each.id} data={each} />
          ))}
        </ul>
      </div>
    </Screen>
  )
}

function ClassRow({ data }: { data: ClassCard }) {
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<string>()
  const navigate = useNavigate()
  const running = data.rounds.some((round) => round.open)

  async function start() {
    setBusy(true)
    setTrouble(undefined)
    // Browsers only allow sound after a tap. This one counts for the next page too.
    void wakeSpeaker()
    try {
      navigate(`/round/${(await api.startRound(data.id)).id}`)
    } catch (error) {
      setTrouble((error as ApiProblem).message)
      setBusy(false)
    }
  }

  return (
    <li>
      <Sheet className="p-4 sm:p-6">
        <h2 className="text-[1.45rem] leading-tight font-bold">{data.name}</h2>
        <p className="mt-0.5 text-ash">{data.students} students</p>
        <div className="mt-4 flex flex-wrap gap-2 max-sm:grid">
          <Button busy={busy} onClick={start}>
            <PeopleIcon /> {running ? 'Go on with attendance' : 'Take attendance'}
          </Button>
          <ButtonLink look="plain" to={`/classes/${data.id}/quiz`}>
            <QuizIcon /> Write a quiz
          </ButtonLink>
        </div>
        {trouble && (
          <p role="alert" className="mt-3 font-medium text-eye">
            {trouble}
          </p>
        )}
        {data.quizzes.length > 0 && (
          <Rows title="Quizzes">
            {data.quizzes.map((quiz) => (
              <Row key={quiz.id} to={`/run-quiz/${quiz.id}`} name={quiz.title} now={quiz.state === 'open'}>
                {quizWords(quiz.state, quiz.handedIn, data.students)}
              </Row>
            ))}
          </Rows>
        )}
        {data.rounds.length > 0 && (
          <Rows title="Attendance">
            {data.rounds.map((round) => (
              <Row key={round.id} to={`/round/${round.id}`} name={when(round.startedAt)} now={round.open}>
                {round.open ? 'Running now' : `${round.present} of ${data.students} here`}
              </Row>
            ))}
          </Rows>
        )}
      </Sheet>
    </li>
  )
}

function quizWords(state: QuizState, handedIn: number, students: number): string {
  if (state === 'ready') return 'Ready to start'
  return state === 'open' ? 'Running now' : `${handedIn} of ${students} handed in`
}

function Rows({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h3 className="mt-6 text-[1.1rem] font-bold">{title}</h3>
      <ul className="mt-1.5">{children}</ul>
    </>
  )
}

/** "now" means that it is running at this moment. */
function Row({ to, name, now, children }: { to: string; name: string; now: boolean; children: ReactNode }) {
  return (
    <li className="border-t-2 border-line">
      <Link to={to} className="group flex min-h-13 items-center gap-3 py-2">
        <span className="min-w-0 flex-1 leading-snug font-semibold group-hover:underline">{name}</span>
        <span className={now ? 'font-semibold text-ink' : 'text-ash'}>{children}</span>
        <NextIcon className="size-5 text-ash" />
      </Link>
    </li>
  )
}
