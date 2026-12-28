import type { OwnRound } from '../../../../shared/src/types.ts'
import { TickIcon } from '../../ui/Icons.tsx'
import { SignedInAs } from '../../ui/SignedInAs.tsx'
import { when } from '../../words.ts'

/** What the teacher's list says about this student, so a mistake is noticed on the same day. */
export function OwnRounds({ rounds }: { rounds: OwnRound[] | undefined }) {
  return (
    <section className="gutter bg-paper py-8">
      <div className="mx-auto max-w-[720px]">
        <h2 className="poster text-[2.1rem]">Your attendance</h2>
        <SignedInAs next="/here" />
        {rounds?.length === 0 && <p className="mt-2 text-ash">No teacher has taken attendance yet.</p>}
        {rounds && rounds.length > 0 && (
          <>
            <ul className="mt-3">
              {rounds.map((round) => (
                <li key={round.id} className="flex min-h-15 items-center gap-4 border-t-2 border-line py-2">
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="block font-semibold">{round.className}</span>
                    <span className="block text-[0.95rem] text-ash">{when(round.startedAt)}</span>
                  </span>
                  <Result round={round} />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.95rem] text-ash">Is something wrong here? Tell your teacher, who can change it.</p>
          </>
        )}
      </div>
    </section>
  )
}

function Result({ round }: { round: OwnRound }) {
  if (round.present) {
    return (
      <span className="flex items-center gap-1.5 font-semibold text-ink">
        <TickIcon className="size-5" /> Here
      </span>
    )
  }
  return round.open ? <span className="font-semibold">Running now</span> : <span className="font-semibold text-eye">Not here</span>
}
