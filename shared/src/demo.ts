// A made-up college with made-up people. Nothing here belongs to a real person.

import type { Role } from './types.ts'

export const COLLEGE = 'Koelwood College'

/** Shown on the sign-in page on purpose, so judges can try every role. */
export const DEMO_PASSWORD = 'koel-demo'

export interface DemoPerson {
  login: string
  name: string
  role: Role
  office: string | null
  /** What this account is for, in a few words. */
  can: string
}

export const DEMO_PEOPLE: DemoPerson[] = [
  { login: 'exam-clerk', name: 'Kavya R', role: 'writer', office: 'Exam Branch', can: 'Writes exam notices' },
  { login: 'exam-head', name: 'Suresh N', role: 'approver', office: 'Exam Branch', can: 'Approves exam notices' },
  { login: 'bus-clerk', name: 'Imran S', role: 'writer', office: 'Transport Office', can: 'Writes bus notices' },
  { login: 'bus-head', name: 'Lata M', role: 'approver', office: 'Transport Office', can: 'Approves bus notices' },
  { login: 'hostel-clerk', name: 'Joseph T', role: 'writer', office: 'Hostel Office', can: 'Writes hostel notices' },
  { login: 'hostel-head', name: 'Nandini K', role: 'approver', office: 'Hostel Office', can: 'Approves hostel notices' },
  { login: 'student', name: 'Arjun P', role: 'student', office: null, can: 'Checks notices' },
  { login: 'admin', name: 'Leela B', role: 'admin', office: null, can: 'Sees every office and fixes mistakes' },
]
