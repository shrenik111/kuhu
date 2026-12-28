import { api } from '../../api.ts'
import { useLoad } from '../../hooks.tsx'
import { TickIcon } from '../../ui/Icons.tsx'
import { Screen, Sheet } from '../../ui/Screen.tsx'

/** After the quiz: the score, and the right answer of every question. */
export function Result({ quizId }: { quizId: number }) {
  const { data: result, problem } = useLoad(() => api.quizResult(quizId), `result ${quizId}`)
  return (
    <Screen title="Your result">
      <div className="gutter mx-auto w-full max-w-[720px] py-4 lg:py-10">
        {problem && (
          <p role="alert" className="font-semibold">
            {problem.message}
          </p>
        )}
        {result && (
          <>
            <p className="font-semibold">{result.title}</p>
            <h1 className="poster mt-1 text-[clamp(3rem,13vw,5rem)]">
              {result.score} of {result.questions.length} right
            </h1>
            <ol className="mt-5 grid gap-4">
              {result.questions.map(({ text, options, right }, place) => {
                const chosen = result.answers[place]
                return (
                  <li key={place}>
                    <Sheet className="p-5 sm:p-6">
                      <h2 className="text-[1.15rem] leading-snug font-bold break-words">
                        {place + 1}. {text}
                      </h2>
                      <p className="mt-2 flex items-start gap-2 leading-snug font-semibold text-ink">
                        <TickIcon className="size-5" /> <span className="min-w-0 break-words">{options[right]}</span>
                      </p>
                      {chosen !== right && (
                        <p className="mt-1.5 leading-snug text-eye">
                          {chosen === null ? 'You gave no answer.' : <>You chose: {options[chosen]}</>}
                        </p>
                      )}
                    </Sheet>
                  </li>
                )
              })}
            </ol>
          </>
        )}
      </div>
    </Screen>
  )
}
