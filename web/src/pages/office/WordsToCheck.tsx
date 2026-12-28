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
  return (
    <section aria-label="Words to check" className="mt-4 grid gap-4 rounded-key border-2 border-koel/15 bg-koel/5 p-4">
      <h4 className="font-bold">Check every word before approving</h4>
      {LANGS.map((lang) => (
        <LanguageWords key={lang} lang={lang} current={text[lang]} previous={live?.[lang]} />
      ))}
    </section>
  )
}

function LanguageWords({ lang, current, previous }: { lang: Lang; current?: NoticeText; previous?: NoticeText }) {
  return (
    <section className="border-t border-koel/15 pt-3" lang={lang}>
      <h5 className="font-semibold">{NAMES[lang]}</h5>
      {current && previous ? (
        <ComparedWords lang={lang} previous={previous} current={current} />
      ) : current ? (
        <>
          {previous === undefined && <p className="mt-1 font-medium text-eye">New translation in this version.</p>}
          <p className="mt-2 text-[1.05rem] leading-[1.7] font-bold">{current.title}</p>
          <p className="mt-1 whitespace-pre-line text-[1.05rem] leading-[1.7]">{current.body}</p>
        </>
      ) : previous ? (
        <>
          <p className="mt-1 font-medium text-eye">Not changed in this version.</p>
          <p className="mt-2 text-[1.05rem] leading-[1.7] font-bold">{previous.title}</p>
          <p className="mt-1 whitespace-pre-line text-[1.05rem] leading-[1.7]">{previous.body}</p>
        </>
      ) : (
        <p className="mt-1 font-medium text-eye">No {NAMES[lang]} words were provided.</p>
      )}
    </section>
  )
}

function ComparedWords({ lang, previous, current }: { lang: Lang; previous: NoticeText; current: NoticeText }) {
  const pieces = whatChanged(previous, current)
  const changed = pieces.some((piece) => piece.kind !== 'same')
  return (
    <>
      {!changed && <p className="mt-1 font-medium text-eye">Not changed in this version.</p>}
      <MarkedText pieces={pieces} lang={lang} small />
    </>
  )
}
