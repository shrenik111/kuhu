
import type { Lang, PublicNotice } from '../../../../shared/src/types.ts'
import { whatChanged } from '../../../../shared/src/compare.ts'
import { MarkedText } from '../check/MarkedText.tsx'
import { when } from '../../words.ts'

interface EarlierVersionsProps {
  /** The notice as it is now. notice.earlier has its older versions, newest first. */
  notice: PublicNotice
  lang: Lang
}

/** Shows what the notice said before it was changed. */
export function EarlierVersions({ notice, lang }: EarlierVersionsProps) {
  if (notice.earlier.length === 0) return null

  const versions = [notice, ...notice.earlier]

  return (
    <section className="mt-9">
      <h2 className="text-[1.5rem] font-bold">
        What it said before
      </h2>

      <ul className="mt-3 grid gap-3">
        {notice.earlier.map((version, index) => {
          const after = versions[index]

          if (after === undefined) return null

          const nextVersion =
            index === 0 ? notice : notice.earlier[index - 1]

          if (!nextVersion) return null

          const oldText = version.text[lang]
          const newText = nextVersion.text[lang]

          const canCompare =
            oldText !== undefined && newText !== undefined

          const pieces = canCompare
            ? whatChanged(oldText, newText)
            : whatChanged(version.text.en, nextVersion.text.en)

          return (
            <li key={version.number}>
              <details
                className="rounded-key bg-mango-light px-5 py-3"
                open={index === 0}
              >
                <summary className="min-h-11 cursor-pointer content-center font-semibold">
                  Until {when(nextVersion.approvedAt)}
                </summary>

                {!canCompare && (
                  <p className="mt-1">
                    Only the English words can be compared here.
                  </p>
                )}

                <MarkedText
                  pieces={pieces}
                  lang={canCompare ? lang : 'en'}
                  wrong="It said"
                  right="The office changed it to"
                  small
                />
              </details>
            </li>
          )
        })}
      </ul>

      <p className="mt-3">
        <del>Crossed out</del> words are the old ones.{' '}
        <ins className="underline-offset-4">Underlined</ins> words
        replaced them.
      </p>
    </section>
  )
}
