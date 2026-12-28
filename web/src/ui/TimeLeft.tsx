import { useEffect, useState } from 'react'

/** 125 seconds become 2:05. */
export const minutesOf = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** Counts down between two looks at the server. It follows the clock, because browsers slow a hidden page down. */
export function TimeLeft({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    const end = Date.now() + seconds * 1000
    const look = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)))
    look()
    const timer = setInterval(look, 500)
    return () => clearInterval(timer)
  }, [seconds])
  return <span className="tabular-nums">{minutesOf(left)}</span>
}
