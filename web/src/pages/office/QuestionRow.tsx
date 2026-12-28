import type { Office, OfficeQuestion } from '../../../../shared/src/types.ts'

interface QuestionRowProps {
  question: OfficeQuestion
  /** The other offices, for a question that belongs to one of them. */
  others: Office[]
  /** The admin helps every office. So show the name of the office, but no notice button: only an office can post notices. */
  isAdmin: boolean
  busy: boolean
  /** "We did not send this." */
  onDeny: () => void
  /** Closes a joke without an answer. */
  onDismiss: () => void
  onPass: (office: Office) => void
  /** Takes the answer back. */
  onReopen: () => void
}

/** One message that students asked about, with everything the office can do. */
export function QuestionRow({ question }: QuestionRowProps) {
  // Person 3 builds this. See docs/tasks/person-3.md, prompt 8.
  return <p className="whitespace-pre-line">{question.message}</p>
}
