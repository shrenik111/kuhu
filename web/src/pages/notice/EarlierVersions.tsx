import type { Lang, PublicNotice } from '../../../../shared/src/types.ts'

interface EarlierVersionsProps {
  /** The notice as it is now. notice.earlier has its older versions, newest first. */
  notice: PublicNotice
  lang: Lang
}

/** Shows what the notice said before it was changed. */
export function EarlierVersions(_props: EarlierVersionsProps) {
  // Person 2 builds this. See docs/tasks/person-2.md, prompt 3.
  return null
}
