// Small helpers for dates.

const today = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })
const otherDay = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** "6:40 pm" for today, "26 Dec, 6:40 pm" for any other day. */
export function when(iso: string): string {
  const date = new Date(iso)
  return date.toDateString() === new Date().toDateString() ? `today, ${today.format(date)}` : otherDay.format(date)
}
