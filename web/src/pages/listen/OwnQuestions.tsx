import { Link } from 'react-router'
import type { AskedMessage } from '../../../../shared/src/types.ts'
import { NextIcon } from '../../ui/Icons.tsx'

interface OwnQuestionsProps {
  /** The messages this phone asked about, newest first. */
  questions: AskedMessage[]
}

/** On the front page: what the offices answered to this student's questions. */
export function OwnQuestions({ questions }: OwnQuestionsProps) {
  if (questions.length === 0) return null

  return (
    <div className="mb-10">
      <h2 className="poster text-[2.3rem]">
        You asked about
      </h2>

      <ul className="mt-3 grid gap-x-12 md:grid-cols-2">
        {questions.map((question, index) => {
          const answer = question.state === 'waiting'
            ? question.late
              ? `${question.office} has not answered for more than a day`
              : `Waiting for ${question.office}`
            : question.state === 'denied'
              ? `${question.office} did not send this`
              : question.state === 'posted'
                ? `${question.office} posted a notice about it`
                : `${question.office} closed it without an answer`

          const colour = question.state === 'denied'
            ? 'text-eye'
            : question.state === 'posted'
              ? 'text-ink'
              : 'text-ash'

          return (
            <li key={`${question.message}-${index}`} className="border-t-2 border-line">
              <Link
                to="/check"
                state={{ message: question.message }}
                className="group flex items-center gap-4 py-4"
              >
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[1.15rem] leading-snug font-semibold group-hover:underline">
                    {question.message}
                  </span>

                  <span className={`mt-0.5 block text-[0.95rem] font-semibold ${colour}`}>
                    {answer}
                  </span>
                </span>

                <NextIcon className="size-5 text-ash" />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}