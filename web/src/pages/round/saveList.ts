import { NEEDED } from '../../../../shared/src/attendance.ts'
import type { Round, RoundStudent } from '../../../../shared/src/types.ts'
import { saveTable } from '../../saveFile.ts'

/** Saves the marks as a table that Excel and Google Sheets can open. */
export function saveList(round: Round) {
  const rows = [
    ['Roll number', 'Name', 'Here', 'How'],
    ...round.students.map((student) => [student.roll, student.name, student.present ? 'yes' : 'no', how(student)]),
  ]
  saveTable(`${round.className} ${new Date(round.startedAt).toLocaleDateString('en-CA')}`, rows)
}

function how({ byHand, heard, listening }: RoundStudent): string {
  if (byHand) return `by hand, ${byHand}`
  if (heard > 0) return `phone heard ${Math.min(heard, NEEDED)} of ${NEEDED} chirps`
  return listening ? 'phone heard no chirp' : ''
}
