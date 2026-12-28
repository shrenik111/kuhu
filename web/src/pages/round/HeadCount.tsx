import { useState, type FormEvent } from 'react'
import type { Round } from '../../../../shared/src/types.ts'
import { api, type ApiProblem } from '../../api.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { TickIcon, WarnIcon } from '../../ui/Icons.tsx'
import { Sheet } from '../../ui/Screen.tsx'

interface HeadCountProps {
  round: Round
  /** How many students have a mark now. */
  marks: number
  onChange: (round: Round) => void
}

/** Somebody can carry a friend's phone, but not a friend's head. So the teacher counts heads, and we compare. */
export function HeadCount({ round, marks, onChange }: HeadCountProps) {
  const [text, setText] = useState(round.heads === null ? '' : String(round.heads))
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return setProblem('Write how many people you counted.')
    setBusy(true)
    try {
      onChange(await api.saveHeads(round.id, Number(text)))
    } catch (error) {
      setProblem((error as ApiProblem).message)
    }
    setBusy(false)
  }

  return (
    <Sheet className="p-4 sm:p-5">
      <form onSubmit={save} className="flex flex-wrap items-start gap-3">
        <Field
          className="min-w-0 flex-1 basis-56"
          label="How many people are in the room?"
          hint="Count heads. We compare them with the marks."
          inputMode="numeric"
          value={text}
          problem={problem}
          onChange={(event) => {
            setText(event.target.value.replace(/\D/g, '').slice(0, 4))
            setProblem(undefined)
          }}
        />
        <Button type="submit" look="plain" busy={busy} className="min-h-13 self-end">
          Compare
        </Button>
      </form>
      {round.heads !== null && <Comparison heads={round.heads} marks={marks} />}
    </Sheet>
  )
}

function Comparison({ heads, marks }: { heads: number; marks: number }) {
  const same = heads === marks
  const Icon = same ? TickIcon : WarnIcon
  return (
    <p role="status" className={`mt-3 flex gap-2 font-semibold ${same ? 'text-ink' : 'text-eye'}`}>
      <Icon />
      {same && `It matches: ${count(heads, 'person', 'people')}, ${count(marks, 'mark', 'marks')}.`}
      {heads > marks && `${count(heads - marks, 'person has', 'people have')} no mark yet. Mark them by hand, or play more chirps.`}
      {heads < marks && `${count(marks - heads, 'mark', 'marks')} too many. A phone may be here without its owner, so call the names.`}
    </p>
  )
}

const count = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`
