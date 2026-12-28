import { useId } from 'react'
import { QUIZ_MOST } from '../../../../shared/src/quiz.ts'
import type { QuizQuestion } from '../../../../shared/src/types.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { Sheet } from '../../ui/Screen.tsx'

interface QuestionFieldsProps {
  place: number
  question: QuizQuestion
  problem?: string
  onChange: (question: QuizQuestion) => void
  onRemove?: () => void
}

/** One question of a new quiz: its text, up to four answers, and which one is right. */
export function QuestionFields({ place, question, problem, onChange, onRemove }: QuestionFieldsProps) {
  const { text, options, right } = question
  const id = useId()
  return (
    <Sheet className="p-5 sm:p-6">
      <Field
        long
        rows={2}
        label={`Question ${place + 1}`}
        value={text}
        maxLength={QUIZ_MOST.text}
        problem={problem}
        onChange={(event) => onChange({ ...question, text: event.target.value })}
      />
      <fieldset className="mt-4">
        <legend className="font-semibold">Answers to choose from</legend>
        <p className="text-[0.95rem] text-ash">Mark the right one. Every phone shows them in a different order.</p>
        <ul className="mt-3 grid gap-2">
          {options.map((option, at) => (
            <li key={at} className="flex items-center gap-1">
              <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
                <input
                  type="radio"
                  name={id}
                  checked={right === at}
                  onChange={() => onChange({ ...question, right: at })}
                  aria-label={`Answer ${at + 1} is right`}
                  className="size-6 accent-ink"
                />
              </label>
              <input
                value={option}
                maxLength={QUIZ_MOST.option}
                aria-label={`Answer ${at + 1}`}
                placeholder={at < 2 ? '' : 'Can stay empty'}
                onChange={(event) => onChange({ ...question, options: options.with(at, event.target.value) })}
                className={`min-h-12 min-w-0 flex-1 rounded-key border-2 bg-paper px-4 text-[1.05rem] placeholder:text-ash/85 focus:border-ink focus:outline-none ${
                  right === at ? 'border-ink bg-ink-wash font-semibold' : 'border-ash/70'
                }`}
              />
            </li>
          ))}
        </ul>
      </fieldset>
      {onRemove && (
        <Button look="quiet" className="mt-3 -ml-3" onClick={onRemove}>
          Remove question {place + 1}
        </Button>
      )}
    </Sheet>
  )
}
