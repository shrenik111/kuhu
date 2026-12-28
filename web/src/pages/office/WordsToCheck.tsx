import { whatChanged } from '../../../../shared/src/compare.ts'
import { LANGS, type Lang, type NoticeText, type NoticeTexts } from '../../../../shared/src/types.ts'
import { MarkedText } from '../check/MarkedText.tsx'

interface WordsToCheckProps {
  /** The new words. They wait for approval. */
  text: NoticeTexts
  /** The words that students see now. null for a new notice. */
  live: NoticeTexts | null
}

const NAMES: Record<Lang, string> = { en: 'English', hi: 'Hindi', te: 'Telugu' }

/** Shows an approver every word they are about to approve, in all languages. */
export function WordsToCheck({ text, live }: WordsToCheckProps) {
  const used = LANGS.filter((lang) => text[lang] || live?.[lang])
  return (
    <section aria-label="Words to check" className="mt-4 grid gap-4 rounded-key border-2 border-koel/15 bg-koel/5 p-4">
      <h4 className="font-bold">Check every word before approving</h4>
      {used.map((lang) => (
        <LanguageWords key={lang} lang={lang} current={text[lang]} previous={live?.[lang]} isNew={live === null} />
      ))}
      {live && (
        <p className="text-[0.95rem] text-ash">
          <del>Crossed out</del>: what students see now. <ins className="underline-offset-4">Underlined</ins>: the new words.
        </p>
      )}
    </section>
  )
}

interface LanguageWordsProps {
  lang: Lang
  current?: NoticeText
  previous?: NoticeText
  /** True when students have never seen this notice. */
  isNew: boolean
}

function LanguageWords({ lang, current, previous, isNew }: LanguageWordsProps) {
  // The new version replaces the old one completely. So a language that is missing here disappears.
  if (!current) {
    return (
      <p className="border-t border-koel/15 pt-3 font-medium text-eye">
        The {NAMES[lang]} words will disappear. Students see them now, but this version has none.
      </p>
    )
  }

  // Without old words, we compare the text with itself, so that nothing is marked.
  const pieces = whatChanged(previous ?? current, current)
  const same = pieces.every((piece) => piece.kind === 'same')
  return (
    <section className="border-t border-koel/15 pt-3">
      <h5 className="font-semibold">{NAMES[lang]}</h5>
      {!previous && !isNew && <p className="mt-1 font-medium text-ink">New in this version.</p>}
      {previous && same && <p className="mt-1 font-medium text-eye">Not changed in this version.</p>}
      <MarkedText pieces={pieces} lang={lang} wrong="Students see now" right="New words" small />
    </section>
  )
}
