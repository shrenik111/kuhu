import type { AskedMessage } from '../../../../shared/src/types.ts'

interface OwnQuestionsProps {
  /** The messages this phone asked about, newest first. */
  questions: AskedMessage[]
}

/** On the front page: what the offices answered to this student's questions. */
export function OwnQuestions(_props: OwnQuestionsProps) {
  // Person 2 builds this. See docs/tasks/person-2.md, prompt 6.
  return null
}
