import { useEffect, useRef, useState } from 'react'
import { EVERY_SECONDS, ROUND_SECONDS } from '../../../../shared/src/attendance.ts'
import type { Band } from '../../../../shared/src/chirp.ts'
import type { Round } from '../../../../shared/src/types.ts'
import { api, ApiProblem } from '../../api.ts'
import { useHere } from '../../hooks.tsx'
import { play, speakerIsAwake, type Playing } from '../../sound/play.ts'

export type SoundChoice = 'automatic' | Band

/** Phones listen, but none of them hears this many high chirps in a row: then we go over to normal ones. */
const DEAF_AFTER = 4

/** Plays a new chirp every few seconds, for as long as the round is open and this window plays. */
export function useChirps(round: Round | undefined, choice: SoundChoice) {
  const [on, setOn] = useState(speakerIsAwake)
  const [chirp, setChirp] = useState<{ number: number; band: Band }>()
  const [trouble, setTrouble] = useState<string>()
  const sound = useRef<Playing>(null)
  const here = useHere()

  // The newest values for the timer below, which must not start again whenever one of them changes.
  const newest = useRef({ round, choice })
  newest.current = { round, choice }
  const automatic = useRef<{ band: Band; unheard: number; lastHeard: number }>({ band: 'room', unheard: 0, lastHeard: 0 })

  /** High chirps first: few people notice them, and calls lose them. Normal ones reach every phone. */
  function pickBand(): Band {
    const { round, choice } = newest.current
    if (choice !== 'automatic') return choice
    const now = automatic.current
    const waiting = round!.students.some((student) => student.listening === 'now' && !student.present)
    now.unheard = waiting && round!.lastHeard === now.lastHeard ? now.unheard + 1 : 0
    now.lastHeard = round!.lastHeard
    if (now.unheard >= DEAF_AFTER || round!.secondsLeft < ROUND_SECONDS / 2) now.band = 'voice'
    return now.band
  }

  const id = round?.id
  const running = on && round !== undefined && round.secondsLeft > 0

  useEffect(() => {
    if (!running) return
    let stopped = false
    let refused = 0
    // React opens every page twice on a developer's laptop. This short wait keeps the first one quiet.
    let timer = setTimeout(next, 50)

    async function next() {
      const began = Date.now()
      let wait = EVERY_SECONDS * 1000
      try {
        const { code, number } = await api.nextChirp(id!)
        if (stopped) return
        const band = pickBand()
        setChirp({ number, band })
        sound.current = await play(code, { band, call: false })
        if (!here.current) return sound.current.stop()
        refused = 0
        setTrouble(undefined)
      } catch (error) {
        if (stopped) return
        if (!(error instanceof ApiProblem)) setTrouble('The sound did not play. Please check the speaker of this device.')
        else if (error.status === 410) return
        // Right after a reload the last chirp is too fresh. That is no other window, so we try again.
        else if (error.status === 409 && ++refused < 3) wait = 1500
        else {
          setTrouble(error.message)
          if (error.status >= 400 && error.status < 500) return setOn(false)
        }
      }
      if (!stopped) timer = setTimeout(next, Math.max(0, began + wait - Date.now()))
    }

    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [running, id])

  // Leaving the page stops the sound at once.
  useEffect(() => () => sound.current?.stop(), [])

  return {
    /** True while this window plays the chirps. */
    playing: running,
    chirp,
    trouble,
    start: () => {
      setTrouble(undefined)
      setOn(true)
    },
    stop: () => {
      sound.current?.stop()
      setOn(false)
    },
  }
}
