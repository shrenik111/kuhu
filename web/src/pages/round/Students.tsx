import { useState } from 'react'
import { NEEDED } from '../../../../shared/src/attendance.ts'
import type { Round, RoundStudent } from '../../../../shared/src/types.ts'
import { api, type ApiProblem } from '../../api.ts'
import { TickIcon } from '../../ui/Icons.tsx'
import { Sheet } from '../../ui/Screen.tsx'

interface StudentsProps {
  round: Round
  onChange: (round: Round) => void
}

/** Everybody on the class's list. After the chirps, the teacher can change every mark by hand. */
export function Students({ round, onChange }: StudentsProps) {
  const [trouble, setTrouble] = useState<string>()
  const open = round.secondsLeft > 0
  const odd = open ? [] : round.students.filter(whyLook)
  const others = round.students.filter((student) => !odd.includes(student))

  async function mark(student: RoundStudent) {
    setTrouble(undefined)
    try {
      onChange(await api.mark(round.id, student.id, !student.present))
    } catch (error) {
      setTrouble((error as ApiProblem).message)
    }
  }

  return (
    <Sheet className="p-4 sm:p-5">
      {trouble && (
        <p role="alert" className="mb-3 font-medium text-eye">
          {trouble}
        </p>
      )}
      {odd.length > 0 && (
        <>
          <h2 className="text-[1.25rem] font-bold">Look at these first</h2>
          <ul className="mt-2 mb-6">
            {odd.map((student) => (
              <StudentRow key={student.id} student={student} words={whyLook(student)!} onMark={mark} />
            ))}
          </ul>
        </>
      )}
      <h2 className="text-[1.25rem] font-bold">{odd.length > 0 ? 'Everybody else' : 'The class'}</h2>
      <ul className="mt-2 grid gap-x-8 xl:grid-cols-2">
        {others.map((student) => (
          <StudentRow key={student.id} student={student} words={describe(student, open)} onMark={open ? undefined : mark} />
        ))}
      </ul>
    </Sheet>
  )
}

/** Something about this student does not fit, and nobody has decided it by hand yet. */
function whyLook({ byHand, present, newPhone, heard, listening }: RoundStudent): string | undefined {
  if (byHand) return undefined
  if (present) return newPhone ? 'here, but not with their usual phone.' : undefined
  if (heard > 0) return `heard only ${heard} of ${NEEDED} chirps.`
  if (listening) return 'the phone listened, but heard nothing. Are they in the room?'
}

function describe({ byHand, present, heard, listening }: RoundStudent, open: boolean): string {
  if (byHand) return `marked ${present ? 'here' : 'away'} by ${byHand}`
  if (present) return 'here'
  if (heard > 0) return `heard ${heard} of ${NEEDED}`
  if (open) return listening === 'now' ? 'listening…' : 'not yet'
  return 'not here'
}

interface StudentRowProps {
  student: RoundStudent
  words: string
  /** Without this the row only shows how things are. */
  onMark?: (student: RoundStudent) => Promise<void>
}

function StudentRow({ student, words, onMark }: StudentRowProps) {
  const [busy, setBusy] = useState(false)
  const { name, roll, present } = student
  return (
    <li className="flex min-h-15 items-center gap-3 border-t-2 border-line py-1.5">
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-300 ${present ? 'bg-ink text-paper' : 'bg-koel/8'}`}
      >
        {present && <TickIcon className="size-5" />}
      </span>
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block font-semibold">{name}</span>
        <span className={`block text-[0.95rem] ${present ? 'text-ink' : 'text-ash'}`}>
          {roll}: {words}
        </span>
      </span>
      {onMark && (
        <button
          type="button"
          disabled={busy}
          aria-label={`Mark ${name} as ${present ? 'away' : 'here'}`}
          onClick={async () => {
            setBusy(true)
            await onMark(student)
            setBusy(false)
          }}
          className="min-h-11 shrink-0 rounded-key px-2.5 text-[0.95rem] font-semibold underline decoration-2 underline-offset-4 transition-colors hover:bg-koel/8 disabled:opacity-55"
        >
          {present ? 'Mark away' : 'Mark here'}
        </button>
      )}
    </li>
  )
}
