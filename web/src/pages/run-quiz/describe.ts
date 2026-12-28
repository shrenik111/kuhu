import { AWAY_SECONDS } from '../../../../shared/src/quiz.ts'
import type { QuizState, QuizStudent } from '../../../../shared/src/types.ts'

/** "12 seconds" or "3 minutes". */
const long = (seconds: number) => (seconds < 100 ? `${seconds} ${seconds === 1 ? 'second' : 'seconds'}` : `${Math.round(seconds / 60)} minutes`)

/**
 * What the teacher should look at. We only say what happened: a phone can find a known Wi-Fi by itself.
 * If it was cheating is for the teacher to decide.
 */
export function whyLook(student: QuizStudent, state: QuizState): string[] {
  const { phone, caught, online, away, typed, again, late, inRoom } = student
  if (state === 'ready' || phone === 'none') return []
  const reasons: string[] = []
  if (online > 0) reasons.push(`online for ${long(online)}`)
  else if (caught) reasons.push(phone === 'online' ? 'online right now' : 'went online')
  if (away >= AWAY_SECONDS) reasons.push(`left the page for ${long(away)}`)
  if (again) reasons.push('got the questions twice')
  if (late > 0) reasons.push(`handed in ${late} ${late === 1 ? 'minute' : 'minutes'} late`)
  // A typed code is no problem when attendance has seen the student in the room.
  if (typed && !inRoom) reasons.push('typed the code')
  if (inRoom === false) reasons.push('attendance did not count them')
  if (state === 'closed' && phone !== 'done') reasons.push('never handed in')
  return reasons
}

/** What a student's phone does now. */
export function describe({ phone, caught }: QuizStudent, state: QuizState): string {
  if (phone === 'done') return 'handed in'
  if (state === 'closed') return phone === 'none' ? 'did not take part' : 'never handed in'
  if (phone === 'none') return 'does not have the quiz yet'
  if (phone === 'online') return caught ? 'online right now' : 'still online, so the questions stay locked'
  return state === 'ready' ? 'offline and ready' : 'offline'
}
