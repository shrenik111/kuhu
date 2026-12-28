import type { Office, OfficeQuestion } from '../../../../shared/src/types.ts'
import { Button, ButtonLink } from '../../ui/Button.tsx'
import { PenIcon } from '../../ui/Icons.tsx'
import { peopleAsked, when } from '../../words.ts'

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
export function QuestionRow({ question, others, isAdmin, busy, onDeny, onDismiss, onPass, onReopen }: QuestionRowProps) {
  const { decision } = question
  return (
    <div>
      <p className="text-[0.95rem] text-ash">
        {isAdmin && `${question.office}: `}
        {peopleAsked(question.people)}, first {when(question.askedAt)}
      </p>
      <p className="mt-2 rounded-key bg-ink-wash p-4 break-words whitespace-pre-line">{question.message}</p>
      {question.passedBy && <p className="mt-2 text-[0.95rem] text-ash">Passed on by {question.passedBy}</p>}
      {question.late && <p className="mt-2 font-medium text-eye">Waiting for more than a day</p>}
      {question.drafted && !decision && <p className="mt-2 font-medium">Somebody wrote a notice about this. It still has to be approved.</p>}
      {decision ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="font-medium">
            {question.decidedBy} {decision === 'denied' ? 'answered: “We did not send this.”' : 'closed this without an answer.'}
          </p>
          <Button look="plain" busy={busy} onClick={onReopen}>
            Take it back
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button busy={busy} onClick={onDeny}>
              We did not send this
            </Button>
            {!isAdmin && (
              <ButtonLink to={`/office/write?question=${question.id}`} look="plain">
                <PenIcon /> Answer with a notice
              </ButtonLink>
            )}
          </div>
          <details className="mt-2">
            <summary className="min-h-11 cursor-pointer content-center font-semibold">Not for your office?</summary>
            <div className="mt-1 flex flex-wrap gap-2">
              {others.map((office) => (
                <Button key={office.id} look="plain" disabled={busy} onClick={() => onPass(office)}>
                  Pass on to {office.name}
                </Button>
              ))}
              <Button look="plain" disabled={busy} onClick={onDismiss}>
                Close it, this is a joke
              </Button>
            </div>
          </details>
        </>
      )}
    </div>
  )
}
