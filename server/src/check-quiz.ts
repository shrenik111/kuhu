// Checks a quiz that a teacher typed, and answers that a phone sent.

import { QUIZ_MOST } from '../../shared/src/quiz.ts'
import type { Answers, HandIn, QuizDraft, QuizQuestion } from '../../shared/src/types.ts'
import { Problem } from './problem.ts'

type Unknown<T> = Partial<Record<keyof T, unknown>>

export function checkQuiz(input: unknown): QuizDraft {
  const { title: words, minutes, questions } = (input ?? {}) as Unknown<QuizDraft>
  const title = clean(words)
  if (title.length < 3) throw new Problem(400, 'Give the quiz a name.', 'title')
  if (title.length > QUIZ_MOST.title) throw new Problem(400, `Keep the name under ${QUIZ_MOST.title} letters.`, 'title')
  if (!isNumber(minutes, 1, QUIZ_MOST.minutes)) throw new Problem(400, `Choose between 1 and ${QUIZ_MOST.minutes} minutes.`, 'minutes')
  if (!Array.isArray(questions) || questions.length === 0) throw new Problem(400, 'Write at least one question.')
  if (questions.length > QUIZ_MOST.questions) throw new Problem(400, `A quiz has at most ${QUIZ_MOST.questions} questions.`)
  return { title, minutes, questions: questions.map(checkQuestion) }
}

function checkQuestion(input: Unknown<QuizQuestion> | null, place: number): QuizQuestion {
  // The page shows the problem right at this question.
  const wrong = (message: string) => new Problem(400, message, `question ${place}`)
  const text = clean(input?.text)
  if (text.length < 3) throw wrong('Write the question.')
  if (text.length > QUIZ_MOST.text) throw wrong(`Keep the question under ${QUIZ_MOST.text} letters.`)
  if (!Array.isArray(input?.options)) throw wrong('Write the answers to choose from.')

  // Empty boxes are left out. So the right answer can move to another place.
  const typed = input.options.slice(0, QUIZ_MOST.options).map(clean)
  const options = typed.filter((option) => option)
  if (options.length < 2) throw wrong('Write at least two answers to choose from.')
  if (options.some((option) => option.length > QUIZ_MOST.option)) throw wrong(`Keep every answer under ${QUIZ_MOST.option} letters.`)
  if (new Set(options).size < options.length) throw wrong('Two of these answers are the same.')
  const right = isNumber(input.right, 0, typed.length - 1) && typed[input.right] ? options.indexOf(typed[input.right]) : -1
  if (right < 0) throw wrong('Mark the right answer.')
  return { text, options, right }
}

const DAY = 24 * 3600

export function checkHandIn(input: unknown): HandIn {
  const { ticket, answers, typed, online, away } = (input ?? {}) as Unknown<HandIn>
  if (!Array.isArray(answers) || !answers.every((answer) => answer === null || isNumber(answer, 0, QUIZ_MOST.options - 1))) {
    throw new Problem(400, 'We could not read these answers.')
  }
  const seconds = (value: unknown) => (isNumber(value, 0, DAY) ? value : 0)
  return { ticket: checkTicket(ticket), answers: answers as Answers, typed: typed === true, online: seconds(online), away: seconds(away) }
}

export function checkTicket(input: unknown): string {
  if (typeof input !== 'string' || !/^[0-9a-f]{32}$/.test(input)) throw new Problem(400, 'Please open the quiz again.')
  return input
}

const clean = (input: unknown) => (typeof input === 'string' ? input.replace(/\r\n/g, '\n').trim() : '')

const isNumber = (value: unknown, least: number, most: number): value is number =>
  Number.isInteger(value) && (value as number) >= least && (value as number) <= most
