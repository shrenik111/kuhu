
import type { Lang } from '../../../../shared/src/types.ts'

interface LanguageSwitchProps {
  /** The languages this notice was written in. English is always there. */
  available: Lang[]
  value: Lang
  onChange: (lang: Lang) => void
}

/** Lets a student read the notice in English, Hindi or Telugu. */
export function LanguageSwitch({ available, value, onChange }: LanguageSwitchProps) {
  if (available.length === 1) return null

  const names: Record<Lang, string> = {
    en: 'English',
    hi: 'हिन्दी',
    te: 'తెలుగు',
  }

  return (
    <div role="group" aria-label="Language" className="mb-5 flex flex-wrap gap-2">
      {available.map((lang) => (
        <button
          key={lang}
          type="button"
          lang={lang}
          aria-pressed={value === lang}
          onClick={() => onChange(lang)}
          className={`min-h-11 rounded-key px-4 font-semibold transition-colors ${
            value === lang
              ? 'bg-ink text-paper'
              : 'bg-ink-wash text-ink hover:bg-ink/15'
          }`}
        >
          {names[lang]}
        </button>
      ))}
    </div>
  )
}
