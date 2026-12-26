import type { Lang } from '../../../../shared/src/types.ts'

interface LanguageSwitchProps {
  /** The languages this notice was written in. English is always there. */
  available: Lang[]
  value: Lang
  onChange: (lang: Lang) => void
}

/** Lets a student read the notice in English, Hindi or Telugu. */
export function LanguageSwitch(_props: LanguageSwitchProps) {
  // Person 2 builds this. See docs/tasks/person-2.md, step 2.
  return null
}
