// Small helpers for dates and numbers.

const today = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })
const otherDay = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** "6:40 pm" for today, "26 Dec, 6:40 pm" for any other day. */
export function when(iso: string): string {
  const date = new Date(iso)
  return date.toDateString() === new Date().toDateString() ? `today, ${today.format(date)}` : otherDay.format(date)
}

/** "1 person asked" or "12 people asked". */
export const peopleAsked = (people: number) => (people === 1 ? '1 person asked' : `${people} people asked`)
