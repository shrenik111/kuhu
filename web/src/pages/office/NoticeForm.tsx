import { useState, type FormEvent } from 'react'
import type { NoticeTexts } from '../../../../shared/src/types.ts'
import type { ApiProblem } from '../../api.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'

interface NoticeFormProps {
  /** The words to start from, when an old notice is being changed. */
  start?: NoticeTexts
  busy: boolean
  /** What the server said. problem.field tells which box to point at, such as "en.title". */
  problem?: ApiProblem
  onSend: (text: NoticeTexts) => void
}

/** The form for a notice. Person 3 adds Hindi, Telugu and more. See docs/tasks/person-3.md. */
export function NoticeForm({ start, busy, problem, onSend }: NoticeFormProps) {
  const [title, setTitle] = useState(start?.en.title ?? '')
  const [body, setBody] = useState(start?.en.body ?? '')

  function submit(event: FormEvent) {
    event.preventDefault()
    onSend({ ...start, en: { title, body } })
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <Field label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
      <Field label="Notice" long value={body} onChange={(event) => setBody(event.target.value)} />
      {problem && (
        <p role="alert" className="font-medium text-eye">
          {problem.message}
        </p>
      )}
      <Button type="submit" busy={busy}>
        Send for approval
      </Button>
    </form>
  )
}
