import type { Lang, PublicVersion } from '../../../../shared/src/types.ts'

interface EarlierVersionsProps {
  /** Older versions of the notice, newest first. Empty when it never changed. */
  versions: PublicVersion[]
  lang: Lang
}

/** Shows what the notice said before it was changed. */
export function EarlierVersions(_props: EarlierVersionsProps) {
  // Person 2 builds this. See docs/tasks/person-2.md, step 3.
  return null
}
