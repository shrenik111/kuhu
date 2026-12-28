import type { DemoPerson } from '../../../shared/src/demo.ts'
import { NextIcon } from './Icons.tsx'

interface DemoPeopleProps {
  people: DemoPerson[]
  busy: boolean
  onPick: (person: DemoPerson) => void
}

/** The sample people of our made-up college. One tap signs in as one of them. */
export function DemoPeople({ people, busy, onPick }: DemoPeopleProps) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {people.map((person) => (
        <li key={person.login}>
          <button
            type="button"
            disabled={busy}
            onClick={() => onPick(person)}
            className="flex min-h-16 w-full items-center gap-3 rounded-key bg-mango-light px-4 py-2.5 text-left transition-colors hover:bg-paper"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{person.name}</span>
              <span className="block text-[0.95rem] leading-snug">{person.can}</span>
            </span>
            <NextIcon className="size-5" />
          </button>
        </li>
      ))}
    </ul>
  )
}
