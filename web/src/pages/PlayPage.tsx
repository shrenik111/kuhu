import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { readCode, showCode } from '../../../shared/src/code.ts'
import { api } from '../api.ts'
import { useHere, useLoad } from '../hooks.tsx'
import { play, shareSound, type Playing } from '../sound/play.ts'
import { Button, ButtonLink } from '../ui/Button.tsx'
import { PlayIcon, ShareIcon, StopIcon } from '../ui/Icons.tsx'
import { QrCode } from '../ui/QrCode.tsx'
import { Screen } from '../ui/Screen.tsx'
import { SealDial } from '../ui/SealDial.tsx'
import { Verdict } from './notice/Verdict.tsx'

/**
 * One play is easy to miss. Noise can hide it, and some people are still opening Kuhu.
 * In our simulation, three plays reached 80% of phones where one play reached 47%.
 */
const TIMES = 3

/** Plays a notice's chirp. Made to look good on a phone and on a hall's projector. */
export function PlayPage() {
  const code = readCode(useParams().code ?? '') ?? ''
  const { data: notice, problem } = useLoad(() => api.notice(code), code)
  const [starting, setStarting] = useState(false)
  const [playing, setPlaying] = useState<Playing>()
  const [trouble, setTrouble] = useState<string>()
  const here = useHere()
  // Leaving the page stops the sound.
  useEffect(() => () => playing?.stop(), [playing])

  if (problem) {
    return (
      <Screen title="Play a chirp">
        <Verdict kind="unknown" title="There is nothing to play" more={problem.message} />
        <div className="gutter py-6">
          <ButtonLink to="/">Go to the front page</ButtonLink>
        </div>
      </Screen>
    )
  }

  async function start() {
    setTrouble(undefined)
    setStarting(true)
    try {
      const sound = await play(code, { times: TIMES })
      if (!here.current) return sound.stop()
      setPlaying(sound)
      // Stop works a moment later. Otherwise a double tap would end the sound at once.
      setTimeout(() => setStarting(false), 600)
      await sound.finished
    } catch {
      setStarting(false)
      setTrouble('The sound did not play. Check that your phone is not on silent, then try again.')
    }
    setPlaying(undefined)
  }

  return (
    <Screen title="Play a chirp">
      <div className="mx-auto grid w-full max-w-[1240px] flex-1 content-start lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:content-center lg:gap-x-6">
        <div className="relative -mx-[9vw] sm:mx-auto sm:w-[520px] lg:order-2 lg:w-full lg:self-center">
          {notice && <SealDial tones={notice.tones} levels={playing?.levels} className="w-full" />}
          <button
            type="button"
            onClick={playing ? playing.stop : start}
            disabled={!notice || starting}
            className="absolute top-1/2 left-1/2 flex size-[25.5%] -translate-1/2 flex-col items-center justify-center rounded-full bg-koel text-paper transition-[transform,background-color] duration-150 hover:bg-ink active:scale-95 disabled:bg-ink"
          >
            {playing ? <StopIcon className="size-[36%]" /> : <PlayIcon className="size-[42%]" />}
            <span className="-mt-0.5 text-[1.05rem] font-bold lg:text-[1.25rem]">{playing ? 'Stop' : 'Play'}</span>
          </button>
        </div>

        <div className="gutter -mt-4 self-center pb-10 lg:mt-0">
          <p className="font-semibold">{notice?.office}</p>
          <h1 className="poster mt-1 text-[clamp(2.4rem,10vw,4.8rem)]">{notice?.text.en.title}</h1>
          <p className="mt-4 max-w-[40ch] text-[1.15rem] leading-snug">
            Open Kuhu on another phone, tap Listen, and hold it near this one. The chirp plays three times. No microphone? Type this code.
          </p>
          <p className="poster mt-4 text-[clamp(2.6rem,11vw,4.2rem)] text-ink">{showCode(code)}</p>
          <Button look="plain" className="mt-5" disabled={!notice} onClick={() => shareSound(code, notice!.text.en.title)}>
            <ShareIcon /> Send the sound
          </Button>
          {trouble && (
            <p role="alert" className="mt-4 font-semibold">
              {trouble}
            </p>
          )}
          <div className="mt-7 flex items-center gap-4">
            <QrCode path="/" className="size-28 lg:size-36" />
            <p className="max-w-[24ch] leading-snug">
              <strong className="font-semibold">Kuhu is not open yet?</strong> Scan this with the camera, then tap Listen.
            </p>
          </div>
        </div>
      </div>
    </Screen>
  )
}
