import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { LIVES_SECONDS, NEEDED, isRoomCode } from '../../../shared/src/attendance.ts'
import { loadLibrary } from '../../../shared/src/chirp.ts'
import { DEMO_PASSWORD, DEMO_PEOPLE } from '../../../shared/src/demo.ts'
import { tonesOf } from '../../../shared/src/tones.ts'
import type { OwnRound } from '../../../shared/src/types.ts'
import { api, type ApiProblem } from '../api.ts'
import { homeOf, useHere, useSession } from '../hooks.tsx'
import type { Levels } from '../sound/levels.ts'
import { listen, NoMicrophone, takeOver, type Listening } from '../sound/listen.ts'
import { ButtonLink } from '../ui/Button.tsx'
import { DemoPeople } from '../ui/DemoPeople.tsx'
import { EarIcon, StopIcon } from '../ui/Icons.tsx'
import { Koel } from '../ui/Koel.tsx'
import { Screen } from '../ui/Screen.tsx'
import { OWN_TONES, SealDial } from '../ui/SealDial.tsx'
import { SignedInAs } from '../ui/SignedInAs.tsx'
import { Counted } from './here/Counted.tsx'
import { OwnRounds } from './here/OwnRounds.tsx'

/** Attendance on a student's phone. It only counts chirps that the microphone hears right now. */
export function HerePage() {
  const { me } = useSession()
  const here = useHere()
  // The front page may have left the microphone on for a student. It must not stay on for others, or when they leave.
  const others = me !== undefined && me !== null && me.role !== 'student'
  useEffect(() => {
    if (others) takeOver()?.stop()
    return () => void setTimeout(() => here.current || takeOver()?.stop())
  }, [others])

  if (me === undefined) return <Screen title="Attendance">{null}</Screen>
  if (me === null) return <WhoAreYou />
  if (me.role === 'student') return <StudentPage key={me.id} />
  return (
    <Screen title="Attendance">
      <Words title="Only students are counted">
        <SignedInAs next="/here" />
        <ButtonLink to={homeOf(me).to} className="mt-4">
          {homeOf(me).name}
        </ButtonLink>
      </Words>
    </Screen>
  )
}

function Words({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="gutter mx-auto w-full max-w-[860px] py-4 lg:py-10">
      <h1 className="poster text-[clamp(3rem,13vw,5rem)]">{title}</h1>
      {children}
    </div>
  )
}

const STUDENTS = DEMO_PEOPLE.filter((person) => person.role === 'student')

function WhoAreYou() {
  const { signIn } = useSession()
  const cameFromChirp = useLocation().state?.code !== undefined
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()

  async function pick(login: string) {
    setBusy(true)
    setProblem(undefined)
    try {
      await signIn(login, DEMO_PASSWORD)
    } catch (error) {
      setProblem((error as ApiProblem).message)
      setBusy(false)
    }
  }

  return (
    <Screen title="Attendance">
      <Words title="Who are you?">
        <p className="mt-3 max-w-[44ch] text-[1.15rem] leading-snug">
          {cameFromChirp && 'That chirp is from a class: a teacher is taking attendance. '}
          Kuhu has to know whom to count. This is a demo, so tap any of these made-up students, a different one on every phone.
        </p>
        {problem && (
          <p role="alert" className="mt-4 font-semibold">
            {problem}
          </p>
        )}
        <div className="mt-5">
          <DemoPeople people={STUDENTS} busy={busy} onPick={(person) => pick(person.login)} />
        </div>
        <p className="mt-5">
          Or{' '}
          <Link to="/sign-in" className="font-semibold underline decoration-2 underline-offset-4 hover:decoration-ink">
            sign in with a login and a password
          </Link>
          . Students stay signed in for the whole semester.
        </p>
      </Words>
    </Screen>
  )
}

type Status =
  | { step: 'ready' }
  | { step: 'asking' }
  | { step: 'listening'; levels: Levels; slow: boolean }
  | { step: 'no-microphone' }
  | { step: 'problem'; message: string }

function headline(status: Status, heard: number, running: boolean): [title: string, more: string] {
  switch (status.step) {
    case 'ready':
      return running
        ? ['Your class has started', 'Tap the button and hold your phone up. It has to hear three chirps.']
        : ['Are you in class?', 'Tap the button when your teacher takes attendance. Your phone has to hear three chirps.']
    case 'asking':
      return ['Allow the microphone', 'We only listen for chirps. Your voice is never saved or sent.']
    case 'listening':
      if (heard === 1) return ['Heard one', 'Only two more. Keep your phone up.']
      if (heard === 2) return ['Heard two', 'Only one more. Keep your phone up.']
      if (!running) return ['Waiting for your teacher', 'Leave this page open. The chirps have not started yet.']
      return status.slow
        ? ['No chirp yet', 'Keep your hand off the microphone and hold the phone higher. If it still hears nothing, tell your teacher.']
        : ['Listening…', 'Hold your phone up.']
    case 'no-microphone':
      return ['We can’t hear you', 'Allow the microphone in your browser’s settings for this site. Or ask your teacher to mark you by hand.']
    case 'problem':
      return ['That did not work', status.message]
  }
}

/** A phone tells the server this often that it is listening. */
const TELL_EVERY = 6000
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

function StudentPage() {
  const [status, setStatus] = useState<Status>({ step: 'ready' })
  const [heard, setHeard] = useState(0)
  /** A small problem that does not stop us, such as slow internet. */
  const [note, setNote] = useState<string>()
  const [counted, setCounted] = useState<{ className: string; tones: string }>()
  const [rounds, setRounds] = useState<OwnRound[]>()
  const listening = useRef<Listening>(null)
  const sent = useRef(new Set<string>())
  const firstCode: string | undefined = useLocation().state?.code
  const here = useHere()
  const { signOut } = useSession()

  const stop = () => {
    listening.current?.stop()
    listening.current = null
  }

  useEffect(() => {
    void loadLibrary()
    const passed = takeOver()
    if (passed) {
      begin(passed)
      if (firstCode) void send(firstCode)
    }
    // Waiting a moment, because React opens every page twice on a developer's laptop.
    return () => void setTimeout(() => here.current || stop())
  }, [])

  async function start() {
    setNote(undefined)
    setHeard(0)
    setStatus({ step: 'asking' })
    try {
      const started = await listen(() => {})
      // They may have left while the browser was still asking about the microphone.
      if (!here.current) return started.stop()
      begin(started)
    } catch (error) {
      setStatus(error instanceof NoMicrophone ? { step: 'no-microphone' } : { step: 'problem', message: 'The microphone did not start. Please try again.' })
    }
  }

  function begin(started: Listening) {
    listening.current = started
    started.onCode = (code) => void send(code)
    setStatus({ step: 'listening', levels: started.levels, slow: false })
  }

  /** Reports a chirp. Without internet it tries again, but only as long as the chirp still counts. */
  async function send(code: string) {
    if (!isRoomCode(code) || sent.current.has(code)) return
    sent.current.add(code)
    const until = Date.now() + (LIVES_SECONDS - 2) * 1000
    while (listening.current) {
      try {
        const answer = await api.here(code)
        if (!listening.current) return
        navigator.vibrate?.(40)
        setNote(undefined)
        setHeard(answer.heard)
        if (answer.present) {
          stop()
          const tones = await tonesOf(code)
          navigator.vibrate?.([60, 60, 120])
          setCounted({ className: answer.className, tones })
          api.ownRounds().then(setRounds, () => {})
        }
        return
      } catch (error) {
        if (!listening.current) return
        const { status, message } = error as ApiProblem
        if (status === 0 && Date.now() < until) {
          setNote('We heard a chirp, but there is no internet. Trying again…')
          await pause(700)
          continue
        }
        if (status === 401) return void signOut()
        // They took a while to say who they are. The next chirp comes soon.
        if (status === 410 && code === firstCode) return
        if (status === 403 || status === 409) {
          stop()
          return setStatus({ step: 'problem', message })
        }
        return setNote(status === 0 ? 'No internet, so this chirp did not count. We keep listening for the next one.' : message)
      }
    }
  }

  const isListening = status.step === 'listening'
  const running = rounds?.some((round) => round.open) ?? false

  // Asks which of our classes has attendance now. While we listen, this also tells the teacher that we do.
  useEffect(() => {
    if (counted) return
    let current = true
    const ask = () =>
      (isListening ? api.listening() : api.ownRounds()).then((answer) => {
        if (!current) return
        setRounds(answer)
        // Counted on an earlier visit, or marked by the teacher.
        const already = answer.find((round) => round.open && round.present)
        if (!already) return
        stop()
        setCounted({ className: already.className, tones: OWN_TONES })
      }, () => {})
    void ask()
    const timer = setInterval(ask, isListening ? TELL_EVERY : TELL_EVERY * 3)
    return () => {
      current = false
      clearInterval(timer)
    }
  }, [isListening, counted])

  // Attendance is running and we hear nothing: give a tip. After five minutes, let the microphone rest.
  useEffect(() => {
    if (!isListening || !running || heard > 0) return
    const tip = setTimeout(() => setStatus((now) => (now.step === 'listening' ? { ...now, slow: true } : now)), 14_000)
    return () => clearTimeout(tip)
  }, [isListening, running, heard])
  useEffect(() => {
    if (!isListening) return
    const rest = setTimeout(() => {
      stop()
      setStatus({ step: 'ready' })
    }, 5 * 60_000)
    return () => clearTimeout(rest)
  }, [isListening])

  if (counted) {
    return (
      <Screen title="You’re counted">
        <Counted {...counted} />
        <OwnRounds rounds={rounds} />
      </Screen>
    )
  }

  const [title, more] = headline(status, heard, running)
  return (
    <Screen title="Attendance">
      <div className="mx-auto grid w-full max-w-[1240px] flex-1 content-start lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:content-center lg:gap-x-6 lg:pb-8">
        <div className="gutter min-h-[13.5rem] pt-1 lg:min-h-0 lg:self-center" role="status">
          <h1 className="poster max-w-[10ch] text-[clamp(3.1rem,14.5vw,6.5rem)]">{title}</h1>
          <p className="mt-3 max-w-[36ch] text-[1.15rem] leading-snug">{more}</p>
          {note && <p className="mt-2 max-w-[36ch] font-semibold">{note}</p>}
          {isListening && <Birds heard={heard} />}
        </div>

        <div className="relative -mx-[9vw] sm:mx-auto sm:w-[560px] lg:w-full">
          <SealDial tones={OWN_TONES} levels={isListening ? status.levels : undefined} className="w-full" />
          <button
            type="button"
            disabled={status.step === 'asking'}
            onClick={() => {
              if (!isListening) return void start()
              stop()
              setStatus({ step: 'ready' })
            }}
            className="absolute top-1/2 left-1/2 flex size-[25.5%] -translate-1/2 flex-col items-center justify-center rounded-full bg-koel text-paper transition-[transform,background-color] duration-150 hover:bg-ink active:scale-95 disabled:bg-ink"
          >
            {isListening ? <StopIcon className="size-[36%]" /> : <EarIcon className="size-[40%]" />}
            <span className="-mt-0.5 text-[1.05rem] font-bold lg:text-[1.25rem]">
              {isListening ? 'Stop' : status.step === 'asking' ? 'Wait' : 'I’m here'}
            </span>
          </button>
        </div>
      </div>
      <OwnRounds rounds={rounds} />
    </Screen>
  )
}

/** One bird for every chirp we need. A bird turns violet when its chirp is heard. */
function Birds({ heard }: { heard: number }) {
  return (
    <p className="mt-3 flex gap-1.5" role="img" aria-label={`${heard} of ${NEEDED} chirps heard`}>
      {Array.from({ length: NEEDED }, (_, i) => (
        // The key changes when the bird is heard, so that it lands again like a stamp.
        <span key={`${i}${i < heard}`} className={i < heard ? 'animate-stamp text-ink' : 'text-koel/20'}>
          <Koel className="size-12" />
        </span>
      ))}
    </p>
  )
}
