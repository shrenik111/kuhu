import { useState } from 'react'
import type { Quiz, QuizStudent } from '../../../../shared/src/types.ts'
import { api, type ApiProblem } from '../../api.ts'
import { SureButton } from '../../ui/SureButton.tsx'
import { describe, whyLook } from './describe.ts'

interface QuizStudentsProps {
  quiz: Quiz
  onChange: (quiz: Quiz) => void
}

/** Everybody on the class's list. Those with something to look at come first. */
export function QuizStudents({ quiz, onChange }: QuizStudentsProps) {
  const [trouble, setTrouble] = useState<string>()
  const { state, questions } = quiz
  const odd = quiz.students.filter((student) => whyLook(student, state).length > 0)
  const others = quiz.students.filter((student) => !odd.includes(student))

  async function startAgain(student: QuizStudent) {
    setTrouble(undefined)
    try {
      onChange(await api.startAgain(quiz.id, student.id))
    } catch (error) {
      setTrouble((error as ApiProblem).message)
    }
  }

  const row = (student: QuizStudent) => {
    const reasons = whyLook(student, state)
    return (
      <li key={student.id} className="flex min-h-15 flex-wrap items-center gap-x-2 border-t-2 border-line py-1.5">
        <p className="min-w-0 flex-1 basis-40 leading-snug">
          <span className="block font-semibold">{student.name}</span>
          <span className={`block text-[0.95rem] ${reasons.length > 0 ? 'font-medium text-eye' : 'text-ash'}`}>
            {student.roll}: {reasons.length > 0 ? reasons.join(', ') : describe(student, state)}
          </span>
        </p>
        {state === 'closed' && student.score !== null && (
          <span className="poster text-[1.5rem]">
            {student.score}
            <span className="text-ash"> of {questions.length}</span>
          </span>
        )}
        {state !== 'closed' && student.phone !== 'none' && (
          <SureButton
            look="quiet"
            className="text-[0.95rem]"
            question={`${student.name} gets a new start, also on another phone. What they did so far no longer counts.`}
            yes="Start again"
            onYes={() => startAgain(student)}
          >
            Start again
          </SureButton>
        )}
      </li>
    )
  }

  return (
    <>
      {trouble && (
        <p role="alert" className="mb-3 font-medium text-eye">
          {trouble}
        </p>
      )}
      {odd.length > 0 && (
        <>
          <h2 className="text-[1.25rem] font-bold">Look at these first</h2>
          <ul className="mt-2 mb-6">{odd.map(row)}</ul>
        </>
      )}
      <h2 className="text-[1.25rem] font-bold">{odd.length > 0 ? 'Everybody else' : 'The class'}</h2>
      <ul className="mt-2 grid gap-x-8 xl:grid-cols-2">{others.map(row)}</ul>
    </>
  )
}
