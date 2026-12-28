import type { NoticeTexts } from '../../../../shared/src/types.ts'

interface WordsToCheckProps {
  /** The new words. They wait for approval. */
  text: NoticeTexts
  /** The words that students see now. null for a new notice. */
  live: NoticeTexts | null
}

/** Shows an approver every word they are about to approve, in all languages. */
export function WordsToCheck({ text }: WordsToCheckProps) {
  // Person 3 builds this. See docs/tasks/person-3.md, prompt 5.
  return <p className="mt-3 whitespace-pre-line">{text.en.body}</p>
}
