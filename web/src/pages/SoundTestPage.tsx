import { useEffect, useRef, useState } from 'react'
import { useHere } from '../hooks.tsx'
import type { Band } from '../../../shared/src/chirp.ts'
import { withCheck } from '../../../shared/src/code.ts'
import { listen, type Listening } from '../sound/listen.ts'
import { play } from '../sound/play.ts'
import { Button } from '../ui/Button.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'

/** Ten known codes. One phone plays them, the other counts how many it heard. */
const TEST_CODES = Array.from({ length: 10 }, (_, i) => withCheck(`TEST0${i}`))
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** For our team: measures how well two real phones hear each other. */
export function SoundTestPage() {
  const [band, setBand] = useState<Band>('voice')
  const [playing, setPlaying] = useState<number>()
  const [heard, setHeard] = useState<Set<string>>()
  const [problem, setProblem] = useState<string>()
  const listening = useRef<Listening>(null)
  const here = useHere()
  useEffect(() => () => listening.current?.stop(), [])

  async function playTen() {
    for (const [i, code] of TEST_CODES.entries()) {
      if (!here.current) return
      setPlaying(i + 1)
      await (await play(code, { band })).finished
      await wait(900)
    }
    setPlaying(undefined)
  }

  async function startCounting() {
    setProblem(undefined)
    setHeard(new Set())
    listening.current?.stop()
    try {
      const started = await listen((code) => {
        if (TEST_CODES.includes(code)) setHeard((before) => new Set(before).add(code))
      })
      if (!here.current) return started.stop()
      listening.current = started
    } catch {
      setHeard(undefined)
      setProblem('The microphone did not start. Allow it for this site and try again.')
    }
  }

  return (
    <Screen title="Sound test">
      <div className="gutter mx-auto grid w-full max-w-[760px] gap-6 py-4 lg:py-10">
        <div>
          <h1 className="poster text-[clamp(3rem,13vw,5rem)]">Sound test</h1>
          <p className="mt-3 max-w-[46ch] text-[1.15rem] leading-snug">
            Open this page on two phones. Tap “Start counting” on one, then “Play ten chirps” on the other.
          </p>
        </div>

        <Sheet className="grid gap-4 p-5">
          <h2 className="text-[1.35rem] font-bold">This phone listens</h2>
          <Button look={heard ? 'plain' : 'main'} onClick={startCounting}>
            {heard ? 'Start again from zero' : 'Start counting'}
          </Button>
          {problem && (
            <p role="alert" className="font-medium text-eye">
              {problem}
            </p>
          )}
          {heard && (
            <div role="status">
              <p className="poster text-6xl text-ink">{heard.size} of 10 heard</p>
              <ol className="mt-3 grid grid-cols-10 gap-1.5">
                {TEST_CODES.map((code, i) => (
                  <li key={code} className={`grid aspect-square place-items-center rounded-full font-bold ${heard.has(code) ? 'bg-ink text-paper' : 'bg-ink-wash text-ash'}`}>
                    {i + 1}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </Sheet>

        <Sheet className="grid gap-4 p-5">
          <h2 className="text-[1.35rem] font-bold">This phone plays</h2>
          <fieldset className="grid gap-2">
            <legend className="mb-1 font-semibold">Which sound?</legend>
            {(
              [
                ['voice', 'The normal chirp. You can hear it.'],
                ['room', 'The high chirp. You may hear nothing.'],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex min-h-11 items-center gap-3">
                <input type="radio" name="band" className="size-5 accent-ink" checked={band === value} onChange={() => setBand(value)} />
                {label}
              </label>
            ))}
          </fieldset>
          <Button onClick={playTen} disabled={playing !== undefined}>
            {playing ? `Playing ${playing} of 10` : 'Play ten chirps'}
          </Button>
          <p className="text-ash">Turn the volume all the way up. On an iPhone, switch silent mode off.</p>
        </Sheet>
      </div>
    </Screen>
  )
}
