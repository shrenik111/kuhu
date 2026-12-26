import type { Piece } from '../../../../shared/src/compare.ts'
import type { Lang } from '../../../../shared/src/types.ts'

/** The notice's words, with the differences marked. Crossed out: the message. Highlighted: the office. */
export function MarkedText({ pieces, lang }: { pieces: Piece[]; lang: Lang }) {
  const [title, body] = splitTitle(pieces)
  return (
    <div lang={lang}>
      <h2 className={`mt-4 text-[1.5rem] font-bold sm:text-[1.8rem] ${lang === 'en' ? 'leading-[1.3]' : 'leading-[1.5]'}`}>{title.map(mark)}</h2>
      <p className="mt-3 text-[1.1rem] leading-[1.7] whitespace-pre-line">{body.map(mark)}</p>
    </div>
  )
}

function mark({ kind, text }: Piece, i: number) {
  const words = text.trim()
  if (kind === 'same' || !words) return <span key={i}>{text}</span>
  // Line breaks inside a changed part would tear the mark apart.
  const flat = words.replace(/\s*\n\s*/g, ' / ')
  return kind === 'wrong' ? (
    <span key={i}>
      <span className="sr-only">Your message says: </span>
      <del className="rounded-[4px] bg-eye-wash box-decoration-clone px-1 text-eye decoration-2">{flat}</del>{' '}
    </span>
  ) : (
    <span key={i}>
      <span className="sr-only">The office wrote: </span>
      <ins className="rounded-[4px] bg-ink-wash box-decoration-clone px-1 font-semibold text-ink decoration-2 underline-offset-4">{flat}</ins>
      {/\s$/.test(text) && ' '}
    </span>
  )
}

/** The first line of a notice is its title. A changed part can run across both. */
function splitTitle(pieces: Piece[]): [title: Piece[], body: Piece[]] {
  const at = pieces.findIndex((piece) => piece.kind !== 'wrong' && piece.text.includes('\n'))
  if (at === -1) return [pieces, []]
  const { kind, text } = pieces[at]
  const end = text.indexOf('\n')
  return [
    [...pieces.slice(0, at), { kind, text: text.slice(0, end) }],
    [{ kind, text: text.slice(end + 1) }, ...pieces.slice(at + 1)],
  ]
}
