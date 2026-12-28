import { Link } from 'react-router'
import type { OwnQuiz } from '../../../../shared/src/types.ts'
import { NextIcon } from '../../ui/Icons.tsx'
import { Strip } from '../../ui/Strip.tsx'

interface OwnQuizzesProps {
  quizzes: OwnQuiz[] | undefined
}

/** A quiz that waits for this student. */
export function QuizStrip({ quizzes }: OwnQuizzesProps) {
  const next = quizzes?.find(({ state, step }) => state !== 'closed' && step !== 'done')
  if (!next) return null
  return (
    <Strip to={`/quiz/${next.id}`}>
      Quiz: {next.title}. {next.state === 'open' ? 'It has started.' : 'Get your phone ready.'}
    </Strip>
  )
}

function result({ state, step, score, questions }: OwnQuiz): string {
  if (score !== null) return `${score} of ${questions}`
  if (step === 'done') return 'Handed in'
  if (state === 'closed') return 'Not handed in'
  return state === 'open' ? 'Running now' : 'Soon'
}

/** The quizzes of this student's classes, with the results. */
export function OwnQuizzes({ quizzes }: OwnQuizzesProps) {
  if (!quizzes || quizzes.length === 0) return null
  return (
    <section className="gutter bg-paper pb-8">
      <div className="mx-auto max-w-[720px]">
        <h2 className="poster text-[2.1rem]">Your quizzes</h2>
        <ul className="mt-3">
          {quizzes.map((quiz) => (
            <li key={quiz.id} className="border-t-2 border-line">
              <Link to={`/quiz/${quiz.id}`} className="group flex min-h-15 items-center gap-3 py-2">
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block font-semibold group-hover:underline">{quiz.title}</span>
                  <span className="block text-[0.95rem] text-ash">{quiz.className}</span>
                </span>
                <span className={`font-semibold ${quiz.score === null ? 'text-ash' : 'text-ink'}`}>{result(quiz)}</span>
                <NextIcon className="size-5 text-ash" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
