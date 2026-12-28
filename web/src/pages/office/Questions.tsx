import { useState } from 'react'
import type { OfficeQuestion } from '../../../../shared/src/types.ts'
import { api, type ApiProblem } from '../../api.ts'
import { useLoad } from '../../hooks.tsx'
import { Sheet } from '../../ui/Screen.tsx'
import { QuestionRow } from './QuestionRow.tsx'

interface QuestionsProps {
  isAdmin: boolean
  /** Shows a message at the top of the page. */
  onSaid: (message: string) => void
}

/** Messages that students asked about. They come first on the page, because people are waiting for an answer. */
export function Questions({ isAdmin, onSaid }: QuestionsProps) {
  const { data: questions, reload } = useLoad(api.officeQuestions, 'office questions')
  const { data: offices } = useLoad(api.offices, 'offices')
  const [busy, setBusy] = useState<number>()

  if (!questions?.length || !offices) return null

  async function act(question: OfficeQuestion, work: () => Promise<unknown>, message: string) {
    setBusy(question.id)
    await work().then(
      () => onSaid(message),
      (problem: ApiProblem) => onSaid(problem.message),
    )
    reload()
    setBusy(undefined)
  }

  const groups: [title: string, questions: OfficeQuestion[]][] = [
    ['Students ask', questions.filter((question) => !question.decision)],
    ['Answered lately', questions.filter((question) => question.decision)],
  ]
  return groups.map(
    ([title, list]) =>
      list.length > 0 && (
        <section key={title} className="mt-8">
          <h2 className="text-[1.35rem] font-bold">
            {title} ({list.length})
          </h2>
          <ul className="mt-3 grid gap-3">
            {list.map((question) => (
              <li key={question.id}>
                <Sheet className="p-4 sm:p-5">
                  <QuestionRow
                    question={question}
                    others={offices.filter((office) => office.name !== question.office)}
                    isAdmin={isAdmin}
                    busy={busy === question.id}
                    onDeny={() => act(question, () => api.deny(question.id), 'Answered. Everybody who checks this message sees that you did not send it.')}
                    onDismiss={() => act(question, () => api.dismiss(question.id), 'Closed without an answer.')}
                    onPass={(office) => act(question, () => api.passToOffice(question.id, office.id), `Passed on to ${office.name}.`)}
                    onReopen={() => act(question, () => api.reopen(question.id), 'Your answer is taken back. The question is open again.')}
                  />
                </Sheet>
              </li>
            ))}
          </ul>
        </section>
      ),
  )
}
