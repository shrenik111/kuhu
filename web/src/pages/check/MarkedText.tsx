import type { Piece } from '../../../../shared/src/compare.ts'
import type { Lang } from '../../../../shared/src/types.ts'

interface MarkedTextProps {
  pieces: Piece[]
  lang: Lang
  /** Screen readers can't show a crossed-out line. They say these words before a mark instead. */
  wrong?: string
  right?: string
  /** For a notice inside a list, under a heading of its own. */
  small?: boolean
}

/** The words of a notice, with the differences marked. Wrong or old words are crossed out, the right ones underlined. */
export function MarkedText({ pieces, lang, wrong = 'Your message says', right = 'The office wrote', small = false }: MarkedTextProps) {
  const [title, body] = splitTitle(pieces)
  const Title = small ? 'h3' : 'h2'
  const mark = (piece: Piece, i: number) => <Mark key={i} piece={piece} before={piece.kind === 'wrong' ? wrong : right} />
  return (
    <div lang={lang}>
      <Title className={`font-bold ${small ? 'mt-2 text-[1.2rem]' : 'mt-4 text-[1.5rem] sm:text-[1.8rem]'} ${lang === 'en' ? 'leading-[1.3]' : 'leading-[1.5]'}`}>
        {title.map(mark)}
      </Title>
      <p className={`leading-[1.7] whitespace-pre-line ${small ? 'mt-1.5' : 'mt-3 text-[1.1rem]'}`}>{body.map(mark)}</p>
    </div>
  )
}

function Mark({ piece: { kind, text }, before }: { piece: Piece; before: string }) {
  const words = text.trim()
  if (kind === 'same' || !words) return <span>{text}</span>
  // Line breaks inside a changed part would tear the mark apart.
  const flat = words.replace(/\s*\n\s*/g, ' / ')
  return kind === 'wrong' ? (
    <span>
      {/^\s/.test(text) && ' '}
      <span className="sr-only">{before}: </span>
      <del className="rounded-[4px] bg-eye-wash box-decoration-clone px-1 text-eye decoration-2">{flat}</del>{' '}
    </span>
  ) : (
    <span>
      <span className="sr-only">{before}: </span>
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
