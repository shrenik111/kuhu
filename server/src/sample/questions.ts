// Sample questions from students, so that the office's page and the message check have something to show.
//
// To try it: paste the first message on the front page. The office has already said that it did not send it.

export interface SampleQuestion {
  office: string
  message: string
  /** How many phones asked. */
  people: number
  hoursAgo: number
  /** The login name of the person who said "we did not send this". Leave it out for an open question. */
  deniedBy?: string
}

export const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    office: 'Exam Branch',
    message: 'URGENT!! Hall tickets will be given only after paying a fine of ₹200 to your class representative. Today is the last day. Share in all groups.',
    people: 31,
    hoursAgo: 6,
    deniedBy: 'exam-clerk',
  },
  {
    office: 'Exam Branch',
    message: 'The first exam is cancelled because the question paper leaked. A new date comes next week. Forward this to everyone.',
    people: 23,
    hoursAgo: 1,
  },
  {
    office: 'Hostel Office',
    message: 'The hostel mess stays closed this Sunday. Everybody has to arrange their own food.',
    people: 8,
    hoursAgo: 27,
  },
]
