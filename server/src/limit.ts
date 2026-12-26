// Stops one person from trying again and again, such as guessing a password.
// The counts live in memory, which is enough for one server.

import { Problem } from './problem.ts'

export function makeLimit(most: number, minutes: number, message: string) {
  const counts = new Map<string, { count: number; until: number }>()

  return {
    /** Counts one try. Throws once there have been too many. */
    count(key: string): void {
      const now = Date.now()
      if (counts.size > 10_000) for (const [old, entry] of counts) if (entry.until < now) counts.delete(old)
      const entry = counts.get(key)
      if (!entry || entry.until < now) counts.set(key, { count: 1, until: now + minutes * 60_000 })
      else if (entry.count >= most) throw new Problem(429, message)
      else entry.count++
    },
    forget(key: string): void {
      counts.delete(key)
    },
  }
}
