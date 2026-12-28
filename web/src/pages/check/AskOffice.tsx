import { useState } from 'react'
import type { AskedMessage, Office } from '../../../../shared/src/types.ts'
import { ApiProblem } from '../../api.ts'
import { Button } from '../../ui/Button.tsx'

interface AskOfficeProps {
  offices: Office[]
  /** The question about this message, if somebody already asked. It is still waiting for an answer. */
  asked: AskedMessage | null
  /**
   * Sends the message to an office. Without an office, it joins the people who already asked.
   * When something is wrong, this throws an ApiProblem.
   */
  onAsk: (office?: number) => Promise<void>
}

/** For a message that no office has posted: lets a student ask an office about it. */
export function AskOffice({ offices, asked, onAsk }: AskOfficeProps) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  async function ask(office?: number) {
    setBusy(true)
    setProblem('')

    try {
      await onAsk(office)
    } catch (error) {
      if (error instanceof ApiProblem) {
        setProblem(error.message)
      } else {
        setProblem('Something went wrong. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {asked === null ? (
        <>
          <h2 className="text-[1.35rem] font-bold">Ask the office</h2>
          <p className="mt-1">
            Who should know about this? They see the message, but not who you are.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {offices.map(office => (
              <Button
                key={office.id}
                look="plain"
                disabled={busy}
                onClick={() => ask(office.id)}
              >
                {office.name}
              </Button>
            ))}
          </div>
        </>
      ) : asked.mine ? (
        <>
          <h2 className="text-[1.35rem] font-bold">
            You asked {asked.office}
          </h2>
          <p className="mt-1">
            This page changes when they answer. You will also find the answer on the front page.
          </p>
        </>
      ) : (
        <>
          <h2 className="text-[1.35rem] font-bold">
            Did you get this message too?
          </h2>
          <p className="mt-1">
            The more people ask, the sooner the office looks at it.
          </p>

          <div className="mt-4">
            <Button busy={busy} onClick={() => ask()}>
              Ask too
            </Button>
          </div>
        </>
      )}

      {asked !== null && asked.late && (
        <p className="mt-3 font-medium text-eye">
          They have not answered for more than a day. Better ask them in person.
        </p>
      )}

      {problem && (
        <p role="alert" className="mt-3 font-medium text-eye">
          {problem}
        </p>
      )}
    </div>
  )
}