import { NEEDED } from '../../../../shared/src/attendance.ts'
import type { Round, RoundStudent } from '../../../../shared/src/types.ts'
import { saveFile } from '../../saveFile.ts'

/** Saves the marks as a table that Excel and Google Sheets can open. */
export function saveList(round: Round) {
  const rows = [
    ['Roll number', 'Name', 'Here', 'How'],
    ...round.students.map((student) => [student.roll, student.name, student.present ? 'yes' : 'no', how(student)]),
  ]
  const table = rows.map((row) => row.map(cell).join(',')).join('\r\n')
  const day = new Date(round.startedAt).toLocaleDateString('en-CA')
  // The first character tells Excel to read Hindi and Telugu names correctly.
  saveFile(new File(['\uFEFF', table], `${round.className} ${day}.csv`, { type: 'text/csv' }))
}

function how({ byHand, heard, listening }: RoundStudent): string {
  if (byHand) return `by hand, ${byHand}`
  if (heard > 0) return `phone heard ${Math.min(heard, NEEDED)} of ${NEEDED} chirps`
  return listening ? 'phone heard no chirp' : ''
}

/** Puts a text in quotes. Excel would run a text that starts with = + - or @, so we put a ' in front of it. */
function cell(text: string): string {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}
