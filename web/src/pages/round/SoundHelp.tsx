import type { Band } from '../../../../shared/src/chirp.ts'
import type { SoundChoice } from './useChirps.ts'

const CHOICES: [choice: SoundChoice, name: string][] = [
  ['automatic', 'Automatic'],
  ['room', 'High'],
  ['voice', 'Normal'],
]

interface SoundHelpProps {
  choice: SoundChoice
  onChoose: (choice: SoundChoice) => void
  /** The kind of chirp that played last. */
  now: Band | undefined
}

/** What a teacher can do when phones do not hear the chirps. */
export function SoundHelp({ choice, onChoose, now }: SoundHelpProps) {
  return (
    <details className="rounded-key bg-mango-light px-4 py-1">
      <summary className="min-h-11 py-2.5 font-semibold">Some phones hear nothing?</summary>
      <ul className="grid list-disc gap-1 pl-5">
        <li>Turn this device up to full volume, or connect the room’s speakers.</li>
        <li>Ask everybody to hold the phone up, out of bags and pockets.</li>
        <li>Still nothing? Press Stop, and mark the student by hand in the list.</li>
      </ul>
      <fieldset className="mt-4 mb-3">
        <legend className="font-semibold">Which chirp?</legend>
        <p className="text-[0.95rem]">
          Automatic starts with high chirps, which few people notice. When phones miss them, it goes over to normal ones.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {CHOICES.map(([value, name]) => (
            <button
              key={value}
              type="button"
              aria-pressed={choice === value}
              onClick={() => onChoose(value)}
              className={`min-h-11 rounded-key px-4 font-semibold transition-colors ${choice === value ? 'bg-ink text-paper' : 'bg-koel/8 hover:bg-koel/15'}`}
            >
              {name}
              {value === 'automatic' && choice === value && now && (now === 'room' ? ' (high now)' : ' (normal now)')}
            </button>
          ))}
        </div>
      </fieldset>
    </details>
  )
}
