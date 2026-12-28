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
  { login: 'admin', name: 'Leela B', role: 'admin', office: null, can: 'Sees every office and fixes mistakes' },
  { login: 'teacher', name: 'Meera V', role: 'teacher', office: null, can: 'Takes attendance in class' },
  ...['Arjun P', 'Diya K', 'Farhan A', 'Ishita B', 'Karthik R', 'Lakshmi N', 'Manoj T', 'Neha S', 'Omkar D', 'Priya J', 'Rahul G', 'Sana M'].map(
    (name, i): DemoPerson => ({ login: i === 0 ? 'student' : `student-${i + 1}`, name, role: 'student', office: null, can: `Student, ${rollNumber(i)}` }),
  ),
]

/** The one class of our made-up college. All sample students are in it. */
export const DEMO_CLASS = { name: 'Data Structures, second year', teacher: 'teacher' }

/** 24CS01, 24CS02 and so on. */
export function rollNumber(place: number): string {
  return `24CS${String(place + 1).padStart(2, '0')}`
}
