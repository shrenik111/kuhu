import type { Quiz } from '../../../../shared/src/types.ts'
import { saveTable } from '../../saveFile.ts'
import { describe, whyLook } from './describe.ts'

/** Saves the scores as a table that Excel and Google Sheets can open. */
export function saveScores(quiz: Quiz) {
  saveTable(`${quiz.title}, ${quiz.className}`, [
    ['Roll number', 'Name', `Right answers of ${quiz.questions.length}`, 'What to look at'],
    ...quiz.students.map((student) => [
      student.roll,
      student.name,
      student.score === null ? '' : String(student.score),
      whyLook(student, quiz.state).join(', ') || (student.phone === 'done' ? '' : describe(student, quiz.state)),
    ]),
  ])
}
