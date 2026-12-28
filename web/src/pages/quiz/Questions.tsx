import type { OpenQuestion } from '../../../../shared/src/types.ts'
import { Screen, Sheet as Paper } from '../../ui/Screen.tsx'
import { SureButton } from '../../ui/SureButton.tsx'
import { minutesOf } from '../../ui/TimeLeft.tsx'
import { useAwake } from './connection.ts'
import type { Sheet } from './sheet.ts'

interface QuestionsProps {
  sheet: Sheet
  questions: OpenQuestion[]
  secondsLeft: number
  onAnswer: (question: number, option: number) => void
  onFinish: () => void
}

/** The quiz itself. It is only on the screen while the phone is offline. */
export function Questions({ sheet, questions, secondsLeft, onAnswer, onFinish }: QuestionsProps) {
  useAwake()
  const { answers, order } = sheet
  const empty = answers.filter((answer) => answer === null).length

  return (
    <Screen title={sheet.title}>
      <div className="gutter mx-auto w-full max-w-[720px] flex-1 pt-1 pb-8">
        <h1 className="poster text-[2.5rem]">{sheet.title}</h1>
        <p className="mt-1 font-semibold">{sheet.student}</p>
        <ol className="mt-4 grid gap-4">
          {order!.questions.map((question, place) => (
            <li key={question}>
              <Paper className="p-5 sm:p-6">
                <fieldset>
                  <legend className="text-[1.2rem] leading-snug font-bold break-words">
                    {place + 1}. {questions[question].text}
                  </legend>
                  <div className="mt-3 grid gap-2">
                    {order!.options[question].map((option) => (
                      <label
                        key={option}
                        className="flex min-h-13 cursor-pointer items-center gap-3 rounded-key bg-koel/5 px-4 py-2.5 leading-snug transition-colors has-checked:bg-ink has-checked:font-semibold has-checked:text-paper"
                      >
                        <input
                          type="radio"
                          name={`question ${question}`}
                          checked={answers[question] === option}
                          onChange={() => onAnswer(question, option)}
                          className="size-5 shrink-0 accent-mango"
                        />
                        <span className="min-w-0 break-words">{questions[question].options[option]}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </Paper>
            </li>
          ))}
        </ol>
      </div>
      <div className="sticky bottom-0 z-10 bg-koel text-paper">
        <div className="gutter mx-auto flex max-w-[720px] flex-wrap items-center gap-x-5 gap-y-3 py-3">
          <p className={`poster text-[2rem] tabular-nums ${secondsLeft <= 30 ? 'text-mango' : ''}`} role="timer">
            {minutesOf(secondsLeft)}
          </p>
          <p className="flex-1 leading-snug">
            {answers.length - empty} of {answers.length} answered
          </p>
          <SureButton
            look="light"
            question={empty > 0 ? `${empty === 1 ? '1 question has' : `${empty} questions have`} no answer yet.` : undefined}
            yes="Finish anyway"
            onYes={onFinish}
          >
            Finish
          </SureButton>
        </div>
      </div>
    </Screen>
  )
}
