// Every question the website asks the server goes through here.

import type { FindAnswer, LogLine, Me, NoticeCard, NoticeTexts, OfficeNotice, PublicNotice } from '../../shared/src/types.ts'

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

async function ask<Answer>(method: string, path: string, body?: unknown): Promise<Answer> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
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
  /** Which notice was this message copied from? The message is compared and then forgotten. */
  find: (message: string) => ask<FindAnswer>('POST', '/notices/find', { message }),
  notice: (code: string) => ask<PublicNotice>('GET', `/notices/${code}`),

  me: () => ask<Me | null>('GET', '/session'),
  signIn: (login: string, password: string) => ask<Me>('POST', '/session', { login, password }),
  signOut: () => ask<object>('DELETE', '/session'),

  officeNotices: () => ask<OfficeNotice[]>('GET', '/office/notices'),
  /** requestId is made once per form, so sending the same form twice makes one notice. */
  write: (requestId: string, text: NoticeTexts) => ask<{ code: string }>('POST', '/office/notices', { requestId, text }),
  change: (code: string, text: NoticeTexts) => ask<object>('POST', office(code, 'change'), { text }),
  approve: (code: string, number: number) => ask<object>('POST', office(code, 'approve'), { number }),
  sendBack: (code: string, number: number, note: string) => ask<object>('POST', office(code, 'send-back'), { number, note }),
  withdraw: (code: string, reason: string) => ask<object>('POST', office(code, 'withdraw'), { reason }),
  restore: (code: string) => ask<object>('POST', office(code, 'restore'), {}),
  log: (code: string) => ask<LogLine[]>('GET', office(code, 'log')),
}
