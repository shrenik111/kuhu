import type { AskedMessage, Office } from '../../../../shared/src/types.ts'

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
export function AskOffice(_props: AskOfficeProps) {
  // Person 2 builds this. See docs/tasks/person-2.md, prompt 6.
  return null
}
