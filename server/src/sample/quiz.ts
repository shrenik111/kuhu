// One quiz for our made-up class, so that everybody can try it at once.

import type { QuizDraft } from '../../../shared/src/types.ts'

export const SAMPLE_QUIZ: QuizDraft = {
  title: 'Stacks and queues',
  minutes: 4,
  questions: [
    {
      text: 'You press Undo. Which structure gives back your last step first?',
      options: ['A stack', 'A queue', 'A sorted list', 'A hash table'],
      right: 0,
    },
    {
      text: 'Students wait at the mess counter, and the first one is served first. What is that?',
      options: ['A stack', 'A queue', 'A tree', 'A set'],
      right: 1,
    },
    {
      text: 'push(1), push(2), pop(), push(3), pop(). What is left on the stack?',
      options: ['1', '2', '3', 'Nothing'],
      right: 0,
    },
    {
      text: 'Which one do you need to check if every ( has its ) ?',
      options: ['A stack', 'A queue', 'Two queues', 'A heap'],
      right: 0,
    },
    {
      text: 'A queue in an array of 5 places holds 5 items. What does one more item cause?',
      options: ['Overflow', 'Underflow', 'A leak', 'A deadlock'],
      right: 0,
    },
  ],
}
