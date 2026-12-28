import { useEffect, useState } from 'react'
import type { Locked } from '../../../../shared/src/quiz.ts'
import type { Answers, OpenQuestion } from '../../../../shared/src/types.ts'
import { read, write } from '../../remember.ts'

/** Everything this phone knows about its quiz. The browser keeps it, so a reload or an empty battery loses no answer. */
export interface Sheet {
  /** Whose quiz this is. We show it, because friends sometimes share a phone. */
  student: string
  title: string
  minutes: number
  /** Proves to our server whose answers these are. */
  ticket: string
  locked: Locked
  /** False when the browser could not save the website. Then nobody should reload the page. */
  kept: boolean
  /** The chosen option of every question, in the teacher's order. */
  answers: Answers
  /** What the chirp said, and when. The time starts at that moment. */
  code?: string
  typed?: boolean
  startedAt?: number
  /** This phone's own order, so that "take the second one for question three" does not help a neighbour. */
  order?: Order
  /** The questions were on the screen. From now on, the phone should not have internet. */
  seen?: boolean
  /** Milliseconds with internet, and away from this page, since then. */
  online: number
  away: number
  /** The last moment when this page was open. */
  lastOpen?: number
  finished?: boolean
}

interface Order {
  questions: number[]
  options: number[][]
}

export type ChangeSheet = (next: Partial<Sheet> | ((now: Sheet) => Partial<Sheet>)) => void

/** The sheet of one quiz on this phone, or null when there is none. */
export function useSheet(quizId: number) {
  const key = `kuhu-quiz-${quizId}`
  const [sheet, setSheet] = useState(() => read(key) as Sheet | null)

  // The quiz may be open in a second tab. All tabs work on the one sheet that is saved, so nobody can start again there.
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === key) setSheet(read(key) as Sheet | null)
    }
    // A tab in the background may sleep and miss the change.
    const back = () => setSheet((now) => (read(key) as Sheet | null) ?? now)
    addEventListener('storage', changed)
    document.addEventListener('visibilitychange', back)
    return () => {
      removeEventListener('storage', changed)
      document.removeEventListener('visibilitychange', back)
    }
  }, [key])

  function save(next: Sheet | null) {
    setSheet(next)
    write(key, next)
  }

  const change: ChangeSheet = (next) =>
    setSheet((shown) => {
      if (!shown) return shown
      const now = (read(key) as Sheet | null) ?? shown
      const fresh = { ...now, ...(typeof next === 'function' ? next(now) : next) }
      write(key, fresh)
      return fresh
    })

  return { sheet, save, change }
}

export function newOrder(questions: OpenQuestion[]): Order {
  return { questions: shuffled(questions.length), options: questions.map(({ options }) => shuffled(options.length)) }
}

/** The numbers from 0 to length - 1 in a random order. */
function shuffled(length: number): number[] {
  const numbers = Array.from({ length }, (_, place) => place)
  for (let last = length - 1; last > 0; last--) {
    const other = Math.floor(Math.random() * (last + 1))
    ;[numbers[last], numbers[other]] = [numbers[other], numbers[last]]
  }
  return numbers
}
