// Every question the website asks the server goes through here.

import type { Locked } from '../../shared/src/quiz.ts'
import type {
  AskedMessage,
  ClassCard,
  FindAnswer,
  HandIn,
  HereAnswer,
  LogLine,
  Me,
  NoticeCard,
  NoticeTexts,
  Office,
  OfficeNotice,
  OfficeQuestion,
  OwnQuiz,
  OwnRound,
  PublicNotice,
  Quiz,
  QuizDraft,
  QuizResult,
  QuizState,
  Round,
} from '../../shared/src/types.ts'

/** The server said no, or could not be reached. The message can be shown as it is. */
export class ApiProblem extends Error {
  /** 0 means there was no answer at all, so we are probably offline. */
  readonly status: number
  readonly field: string | undefined

  constructor(status: number, message: string, field?: string) {
    super(message)
    this.status = status
    this.field = field
  }
}

/** With "seconds", we give up when the server takes longer than that. */
async function ask<Answer>(method: string, path: string, body?: unknown, seconds?: number): Promise<Answer> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: seconds ? AbortSignal.timeout(seconds * 1000) : undefined,
    })
  } catch {
    throw new ApiProblem(0, 'There is no internet right now. Please try again in a moment.')
  }
  const answer = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiProblem(response.status, answer.message ?? 'Something went wrong. Please try again.', answer.field)
  }
  return answer as Answer
}

const office = (code: string, action: string) => `/office/notices/${code}/${action}`

export const api = {
  latest: () => ask<NoticeCard[]>('GET', '/notices'),
  /** How some notices are now. */
  cards: (codes: string[]) => ask<NoticeCard[]>('GET', `/notices?codes=${codes.join()}`),
  /** Which notice was this message copied from? The message is compared and then forgotten. */
  find: (message: string) => ask<FindAnswer>('POST', '/notices/find', { message }),
  notice: (code: string) => ask<PublicNotice>('GET', `/notices/${code}`),

  offices: () => ask<Office[]>('GET', '/offices'),
  /** Sends a message to an office. If somebody already did, this phone joins them. */
  askOffice: (message: string, office?: number) => ask<AskedMessage>('POST', '/questions', { message, office }),
  /** What this phone asked about lately, and what the offices said. */
  ownQuestions: () => ask<AskedMessage[]>('GET', '/questions'),

  me: () => ask<Me | null>('GET', '/session'),
  signIn: (login: string, password: string) => ask<Me>('POST', '/session', { login, password }),
  signOut: () => ask<object>('DELETE', '/session'),

  officeNotices: () => ask<OfficeNotice[]>('GET', '/office/notices'),
  /** requestId is made once per form, so sending the same form twice makes one notice. */
  write: (requestId: string, text: NoticeTexts, question?: number) =>
    ask<{ code: string }>('POST', '/office/notices', { requestId, text, question }),
  change: (code: string, text: NoticeTexts) => ask<object>('POST', office(code, 'change'), { text }),
  approve: (code: string, number: number) => ask<object>('POST', office(code, 'approve'), { number }),
  sendBack: (code: string, number: number, note: string) => ask<object>('POST', office(code, 'send-back'), { number, note }),
  withdraw: (code: string, reason: string) => ask<object>('POST', office(code, 'withdraw'), { reason }),
  restore: (code: string) => ask<object>('POST', office(code, 'restore'), {}),
  /** Only in the demo: deletes everything except the samples. */
  startFresh: () => ask<object>('POST', '/demo/fresh', {}),
  log: (code: string) => ask<LogLine[]>('GET', office(code, 'log')),

  officeQuestions: () => ask<OfficeQuestion[]>('GET', '/office/questions'),
  deny: (question: number) => ask<object>('POST', `/office/questions/${question}/deny`, {}),
  dismiss: (question: number) => ask<object>('POST', `/office/questions/${question}/dismiss`, {}),
  passToOffice: (question: number, office: number) => ask<object>('POST', `/office/questions/${question}/pass`, { office }),
  reopen: (question: number) => ask<object>('POST', `/office/questions/${question}/reopen`, {}),

  classes: () => ask<ClassCard[]>('GET', '/classes'),
  /** Starts a round of attendance, or finds the one that is already running. */
  startRound: (classId: number) => ask<{ id: number }>('POST', `/classes/${classId}/rounds`, {}),
  round: (id: number) => ask<Round>('GET', `/rounds/${id}`),
  /** The code for the next chirp. It works for a few seconds, and it is never shown on a screen. */
  nextChirp: (id: number) => ask<{ code: string; number: number }>('POST', `/rounds/${id}/chirp`, {}),
  stopRound: (id: number) => ask<Round>('POST', `/rounds/${id}/stop`, {}),
  playMore: (id: number) => ask<Round>('POST', `/rounds/${id}/more`, {}),
  saveHeads: (id: number, heads: number) => ask<Round>('POST', `/rounds/${id}/heads`, { heads }),
  mark: (id: number, student: number, present: boolean) => ask<Round>('POST', `/rounds/${id}/students/${student}`, { present }),
  /** A student's phone heard this chirp in class. */
  here: (code: string) => ask<HereAnswer>('POST', '/here', { code }),
  ownRounds: () => ask<OwnRound[]>('GET', '/here'),
  /** Says that this phone is listening now. The answer is the same as from ownRounds. */
  listening: () => ask<OwnRound[]>('POST', '/here/listening', {}),

  /** requestId is made once per form, so saving the same form twice makes one quiz. */
  makeQuiz: (classId: number, requestId: string, draft: QuizDraft) =>
    ask<{ id: number }>('POST', `/classes/${classId}/quizzes`, { requestId, ...draft }),
  quiz: (id: number) => ask<Quiz>('GET', `/quizzes/${id}`),
  deleteQuiz: (id: number) => ask<object>('DELETE', `/quizzes/${id}`),
  /** Starts the quiz. The answer has the code for the chirp. */
  openQuiz: (id: number) => ask<Quiz>('POST', `/quizzes/${id}/open`, {}),
  closeQuiz: (id: number) => ask<Quiz>('POST', `/quizzes/${id}/close`, {}),
  startAgain: (id: number, student: number) => ask<Quiz>('POST', `/quizzes/${id}/students/${student}/again`, {}),

  ownQuizzes: () => ask<OwnQuiz[]>('GET', '/quiz'),
  /** Gets the locked questions for this phone. */
  getReady: (id: number) => ask<{ ticket: string; locked: Locked }>('POST', `/quiz/${id}/ready`, {}),
  quizResult: (id: number) => ask<QuizResult>('GET', `/quiz/${id}/result`),
  /** Says that this phone has internet. "writing" means that its questions are open. */
  quizCall: (ticket: string, writing: boolean) => ask<{ state: QuizState }>('POST', '/quiz/call', { ticket, writing }, 5),
  handIn: (answers: HandIn) => ask<object>('POST', '/quiz/hand-in', answers),
}
