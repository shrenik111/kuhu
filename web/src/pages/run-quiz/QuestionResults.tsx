import type { Quiz } from '../../../../shared/src/types.ts'
import { TickIcon } from '../../ui/Icons.tsx'

/** How the class answered every question, without names. So a teacher can talk about it right away. */
export function QuestionResults({ quiz }: { quiz: Quiz }) {
  const sheets = quiz.students.flatMap((student) => (student.answers ? [student.answers] : []))
  return (
    <ol className="grid gap-7">
      {quiz.questions.map((question, place) => {
        const chose = (option: number) => sheets.filter((answers) => answers[place] === option).length
        return (
          <li key={place}>
            <h3 className="text-[1.15rem] leading-snug font-bold break-words">
              {place + 1}. {question.text}
            </h3>
            <ul className="mt-2 grid gap-1.5">
              {question.options.map((option, at) => {
                const right = at === question.right
                const share = sheets.length > 0 ? (chose(at) / sheets.length) * 100 : 0
                return (
                  <li key={at} className="relative flex min-h-11 items-center gap-2 overflow-hidden rounded-key bg-koel/5 px-3 py-1.5">
                    <span
                      className={`absolute inset-y-0 left-0 ${right ? 'bg-ink/20' : 'bg-koel/10'}`}
                      style={{ width: `${share}%` }}
                      aria-hidden="true"
                    />
                    <span className={`relative min-w-0 flex-1 leading-snug break-words ${right ? 'font-semibold text-ink' : ''}`}>{option}</span>
                    {right && <TickIcon className="relative size-5 text-ink" />}
                    <span className="relative w-6 text-right font-semibold tabular-nums">{chose(at)}</span>
                  </li>
                )
              })}
            </ul>
          </li>
        )
      })}
    </ol>
  )
}
