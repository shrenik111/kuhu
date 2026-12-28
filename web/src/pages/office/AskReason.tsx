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
export function AskReason(_props: AskReasonProps) {
  // Person 3 builds this. See docs/tasks/person-3.md, prompt 5.
  return null
}
