import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'

interface AskReasonProps {
  /** The words on the button, such as "Withdraw". */
  button: string
  /** What we ask before we do it, such as "Why do you take it back?" */
  question: string
  /** Who will read the answer. */
  hint: string
  /** Sends the reason to the server. When the server refuses it, this throws an ApiProblem. */
  onSend: (reason: string) => Promise<void>
}

/** A button that asks for a reason before it does something serious. */
export function AskReason({ button, question, hint, onSend }: AskReasonProps) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProblem(undefined)
    setBusy(true)
    try {
      await onSend(reason)
      setReason('')
      setOpen(false)
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function cancel() {
    setReason('')
    setProblem(undefined)
    setOpen(false)
  }

  return (
    <div className={open ? 'w-full' : ''}>
      {!open ? (
        <Button look="plain" onClick={() => setOpen(true)}>
          {button}
        </Button>
      ) : (
        <form className="grid gap-3" onSubmit={submit}>
          <Field
            label={question}
            hint={hint}
            long
            autoFocus
            value={reason}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setReason(event.target.value)}
            problem={problem}
          />
          <div className="flex flex-wrap gap-2">
            <Button look="stop" type="submit" busy={busy}>
              {button}
            </Button>
            <Button look="plain" type="button" disabled={busy} onClick={cancel}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
