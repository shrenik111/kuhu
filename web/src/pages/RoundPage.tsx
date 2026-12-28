import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { NEEDED, REOPEN_HOURS } from '../../../shared/src/attendance.ts'
import type { Round, RoundStudent } from '../../../shared/src/types.ts'
import { api, type ApiProblem } from '../api.ts'
import { useSession } from '../hooks.tsx'
import { wakeSpeaker } from '../sound/play.ts'
import { Button, ButtonLink } from '../ui/Button.tsx'
import { ClassDial, type Slot } from '../ui/ClassDial.tsx'
import { PlayIcon, SaveIcon, StopIcon } from '../ui/Icons.tsx'
import { QrCode } from '../ui/QrCode.tsx'
import { Screen } from '../ui/Screen.tsx'
import { TimeLeft } from '../ui/TimeLeft.tsx'
import { useWatch } from '../useWatch.ts'
import { when } from '../words.ts'
import { Verdict } from './notice/Verdict.tsx'
import { HeadCount } from './round/HeadCount.tsx'
import { saveList } from './round/saveList.ts'
import { SoundHelp } from './round/SoundHelp.tsx'
import { Students } from './round/Students.tsx'
import { useChirps, type SoundChoice } from './round/useChirps.ts'

/** A dot of ink when the phone listens, a little more for every chirp it hears, and full when the student is counted. */
const slotOf = ({ id, roll, present, byHand, heard, listening }: RoundStudent): Slot => ({
  id,
  label: roll.slice(-2),
  filled: present ? 1 : byHand ? 0 : Math.min(heard, NEEDED - 1) / NEEDED,
  dot: !byHand && listening === 'now',
})

/** One round of attendance, made for a classroom's projector: this laptop chirps, and the class fills up. */
export function RoundPage() {
  const id = Number(useParams().id)
  const { me } = useSession()
  const { data: round, problem, change, lookAgain } = useWatch(() => api.round(id), `round ${id}`, { over: ({ secondsLeft }) => secondsLeft === 0 })
  const [choice, setChoice] = useState<SoundChoice>('automatic')
  const chirps = useChirps(round, choice)
  const [refused, setRefused] = useState<string>()

  const marks = round?.students.filter((student) => student.present).length ?? 0
  const everybody = round !== undefined && marks === round.students.length
  const open = round !== undefined && round.secondsLeft > 0

  // When the last student is counted, there is no reason to go on.
  const done = everybody && chirps.playing
  useEffect(() => {
    if (done) void stop()
  }, [done])

  async function act(step: () => Promise<Round>) {
    setRefused(undefined)
    try {
      change(await step())
    } catch (error) {
      setRefused((error as ApiProblem).message)
    }
  }

  async function stop() {
    chirps.stop()
    await act(() => api.stopRound(id))
  }

  /** Plays in this window. A closed round is opened again first. */
  async function start() {
    void wakeSpeaker()
    if (!open) await act(() => api.playMore(id))
    chirps.start()
    lookAgain()
  }

  if (me === null) return <Navigate to="/sign-in" replace />
  if (!round) {
    return (
      <Screen title="Attendance">
        {problem && (
          <>
            <Verdict kind="unknown" title="There is nothing here" more={problem.message} />
            <div className="gutter py-6">
              <ButtonLink to="/classes">Go to your classes</ButtonLink>
            </div>
          </>
        )}
      </Screen>
    )
  }

  const canReopen = Date.now() - Date.parse(round.startedAt) < REOPEN_HOURS * 3600_000
  const trouble = refused ?? chirps.trouble ?? problem?.message

  return (
    <Screen title={`Attendance, ${round.className}`}>
      <div className="mx-auto grid w-full max-w-[1240px] flex-1 content-start gap-y-5 pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-x-4 lg:pt-4">
        <ClassDial
          slots={round.students.map(slotOf)}
          count={marks}
          chirp={chirps.playing ? chirps.chirp?.number : undefined}
          className="mx-auto w-[min(90vw,30rem)] lg:sticky lg:top-6 lg:ml-5 lg:w-[calc(100%-1.25rem)] lg:self-start"
        />

        <div className="gutter grid min-w-0 content-start gap-5">
          <div>
            <p className="font-semibold">
              {round.className}, {when(round.startedAt)}
            </p>
            <div role="status">
              {chirps.playing ? (
                <>
                  <h1 className="poster mt-1 text-[clamp(2.7rem,11vw,4.6rem)]">Open Kuhu and tap Listen</h1>
                  <div className="mt-3 flex items-center gap-4 sm:gap-6">
                    <QrCode path="/here" className="size-32 lg:size-44" />
                    <div className="min-w-0">
                      <p className="text-[clamp(1.05rem,4.2vw,1.9rem)] leading-tight font-bold wrap-anywhere text-ink">{location.host}</p>
                      <p className="mt-2 text-[1.15rem] leading-snug">Hold your phone up. It has to hear {NEEDED} chirps.</p>
                    </div>
                  </div>
                </>
              ) : (
                <h1 className="poster mt-1 text-[clamp(2.7rem,11vw,4.6rem)]">
                  {open ? 'Attendance is running' : everybody ? 'Everybody is here' : `${marks} of ${round.students.length} here`}
                </h1>
              )}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
              {chirps.playing ? (
                <>
                  <Button onClick={stop}>
                    <StopIcon /> Stop
                  </Button>
                  <span>
                    Stops by itself in{' '}
                    <strong className="font-semibold">
                      <TimeLeft seconds={round.secondsLeft} />
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  {(open || canReopen) && (
                    <Button onClick={start}>
                      <PlayIcon /> {open ? 'Play the chirps here' : 'Play more chirps'}
                    </Button>
                  )}
                  {open ? (
                    <Button look="plain" onClick={stop}>
                      <StopIcon /> Stop
                    </Button>
                  ) : (
                    <Button look="plain" onClick={() => saveList(round)}>
                      <SaveIcon /> Save the list
                    </Button>
                  )}
                </>
              )}
            </div>
            {trouble && (
              <p role="alert" className="mt-4 font-semibold">
                {trouble}
              </p>
            )}
          </div>

          {!open && <HeadCount round={round} marks={marks} onChange={change} />}
          <Students round={round} onChange={change} />
          {open && <SoundHelp choice={choice} onChoose={setChoice} now={chirps.chirp?.band} />}
        </div>
      </div>
    </Screen>
  )
}
