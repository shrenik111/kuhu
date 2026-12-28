import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { isRoomCode } from '../../../shared/src/attendance.ts'
import { loadLibrary } from '../../../shared/src/chirp.ts'
import { codesIn, readCode, showCode } from '../../../shared/src/code.ts'
import { api, ApiProblem } from '../api.ts'
import { useHere, useLoad } from '../hooks.tsx'
import { newsAbout, type CheckedNotice, type News } from '../news.ts'
import { seenNotices } from '../remember.ts'
import type { Levels } from '../sound/levels.ts'
import { hearFile, listen, NoMicrophone, passOn, type Listening } from '../sound/listen.ts'
import { Button } from '../ui/Button.tsx'
import { Field } from '../ui/Field.tsx'
import { EarIcon, FileIcon, NextIcon, StopIcon } from '../ui/Icons.tsx'
import { NoticeList } from '../ui/NoticeList.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'
import { OWN_TONES, SealDial } from '../ui/SealDial.tsx'
import { CheckedNotices } from './listen/CheckedNotices.tsx'
import { OwnQuestions } from './listen/OwnQuestions.tsx'

type Status =
  | { step: 'ready' }
  | { step: 'asking' }
  | { step: 'listening'; levels: Levels; slow: boolean }
  | { step: 'reading' }
  | { step: 'checking'; code: string }
  | { step: 'offline'; code: string }
  | { step: 'unknown'; code: string }
  | { step: 'no-microphone' }
  | { step: 'problem'; message: string }

function headline(status: Status): [title: string, more: string] {
  switch (status.step) {
    case 'ready':
      return ['Is this notice real?', 'Play its chirp near your phone. You will see what the office really wrote.']
    case 'asking':
      return ['Allow the microphone', 'We only listen for chirps. Nothing is recorded or sent anywhere.']
    case 'listening':
      return status.slow
        ? ['Nothing yet', 'Turn the sound up, hold the phones closer and play it again.']
        : ['Listening…', 'Play the chirp now.']
    case 'reading':
      return ['Reading the file…', 'Looking for a chirp in it.']
    case 'checking':
      return ['Heard it', 'Getting the original notice…']
    case 'offline':
      return ['Heard it, but you are offline', `We will look up ${showCode(status.code)} as soon as the internet is back.`]
    case 'unknown':
      return ['We can’t confirm this', 'We heard a chirp, but no office here has posted it. Ask the office before you act on it.']
    case 'no-microphone':
      return ['We can’t hear you', 'Allow the microphone in your browser’s settings for this site, or type the code below.']
    case 'problem':
      return ['That did not work', status.message]
  }
}

export function ListenPage() {
  const [status, setStatus] = useState<Status>({ step: 'ready' })
  const [tones, setTones] = useState(OWN_TONES)
  const listening = useRef<Listening>(null)
  const here = useHere()
  const navigate = useNavigate()

  const stop = () => {
    listening.current?.stop()
    listening.current = null
  }
  useEffect(() => {
    void loadLibrary()
    return stop
  }, [])

  async function start() {
    setStatus({ step: 'asking' })
    try {
      const started = await listen((code) => {
        if (!listening.current) return
        if (isRoomCode(code)) {
          // Not a notice: a teacher is taking attendance. That page goes on with our microphone.
          passOn(listening.current)
          listening.current = null
          return navigate('/here', { state: { code } })
        }
        stop()
        navigator.vibrate?.(40)
        void check(code)
      })
      // They may have left while the browser was still asking about the microphone.
      if (!here.current) return started.stop()
      listening.current = started
      setStatus({ step: 'listening', levels: started.levels, slow: false })
    } catch (error) {
      setStatus(error instanceof NoMicrophone ? { step: 'no-microphone' } : { step: 'problem', message: 'The microphone did not start. Please try again.' })
    }
  }

  async function check(code: string) {
    setStatus({ step: 'checking', code })
    try {
      const notice = await api.notice(code)
      // Let the dial turn into this notice's own seal before we show the page.
      setTones(notice.tones)
      setTimeout(() => {
        if (here.current) navigate(`/n/${code}`, { state: { notice } })
      }, 950)
    } catch (error) {
      const { status: answer, message } = error as ApiProblem
      if (answer === 0) setStatus({ step: 'offline', code })
      else if (answer === 404) setStatus({ step: 'unknown', code })
      else setStatus({ step: 'problem', message })
    }
  }

  async function openFile(file: File | undefined) {
    if (!file) return
    stop()
    setStatus({ step: 'reading' })
    try {
      const code = await hearFile(file)
      if (!code) setStatus({ step: 'problem', message: 'There is no chirp in that file. Check that you picked the right voice note.' })
      else if (isRoomCode(code)) setStatus({ step: 'problem', message: 'That chirp is from a class. Attendance never counts from a file, only live in the room.' })
      else await check(code)
    } catch {
      setStatus({ step: 'problem', message: 'We could not open that file. Play it out loud from another phone instead.' })
    }
  }

  // After a while with no chirp, give a tip. Much later, let the microphone rest.
  const isListening = status.step === 'listening'
  useEffect(() => {
    if (!isListening) return
    const tip = setTimeout(() => setStatus((now) => (now.step === 'listening' ? { ...now, slow: true } : now)), 15_000)
    const rest = setTimeout(() => {
      stop()
      setStatus({ step: 'ready' })
    }, 120_000)
    return () => {
      clearTimeout(tip)
      clearTimeout(rest)
    }
  }, [isListening])

  // Heard a chirp without internet? Look it up the moment we are back.
  const waitingFor = status.step === 'offline' ? status.code : null
  useEffect(() => {
    if (!waitingFor) return
    const again = () => void check(waitingFor)
    addEventListener('online', again)
    return () => removeEventListener('online', again)
  }, [waitingFor])

  const checked = useCheckedNotices()
  const [title, more] = headline(status)
  const busy = status.step === 'asking' || status.step === 'checking' || status.step === 'reading'

  return (
    <Screen title="Kuhu">
      <NewsStrip news={checked.filter((each) => each.news)} />
      <div className="mx-auto grid w-full max-w-[1240px] flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:content-center lg:gap-x-6 lg:pb-8">
        <div className="gutter min-h-[11.5rem] pt-1 lg:row-start-1 lg:min-h-0 lg:self-end" role="status">
          <h1 className="poster max-w-[9ch] text-[clamp(3.1rem,14.5vw,6.5rem)]">{title}</h1>
          <p className="mt-3 max-w-[36ch] text-[1.15rem] leading-snug">{more}</p>
        </div>

        <div className="relative -mx-[9vw] sm:mx-auto sm:w-[560px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:w-full lg:self-center">
          <SealDial tones={tones} levels={status.step === 'listening' ? status.levels : undefined} className="w-full" />
          <button
            type="button"
            onClick={() => {
              if (!isListening) return void start()
              stop()
              setStatus({ step: 'ready' })
            }}
            disabled={busy}
            className="absolute top-1/2 left-1/2 flex size-[25.5%] -translate-1/2 flex-col items-center justify-center rounded-full bg-koel text-paper transition-[transform,background-color] duration-150 hover:bg-ink active:scale-95 disabled:bg-ink"
          >
            {isListening ? <StopIcon className="size-[36%]" /> : <EarIcon className="size-[40%]" />}
            <span className="-mt-0.5 text-[1.05rem] font-bold lg:text-[1.25rem]">{isListening ? 'Stop' : busy ? 'Wait' : 'Listen'}</span>
          </button>
        </div>

        <OtherWays onFile={openFile} busy={busy} />
      </div>
      <Latest checked={checked} />
    </Screen>
  )
}

/** The notices that were checked on this phone, the way they are now. */
function useCheckedNotices(): CheckedNotice[] {
  const [seen] = useState(seenNotices)
  const { data: now } = useLoad(async () => (seen.length > 0 ? api.cards(seen.map((each) => each.code)) : []), 'checked')
  return seen.flatMap((each) => {
    const notice = now?.find((card) => card.code === each.code)
    return notice ? [{ notice, news: newsAbout(notice, each) }] : []
  })
}

const HAPPENED: Record<News, string> = { changed: 'has changed', withdrawn: 'was withdrawn', restored: 'counts again' }

/** Right at the top, because somebody may still go by the old words. */
function NewsStrip({ news: all }: { news: CheckedNotice[] }) {
  if (all.length === 0) return null
  const [{ notice, news }] = all
  const look = 'mb-4 bg-ink font-semibold text-paper hover:underline'
  const line = (
    <span className="gutter mx-auto flex min-h-12 max-w-[1240px] items-center gap-3 py-2.5 leading-snug">
      <span className="flex-1">
        {all.length === 1 ? `A notice you checked ${HAPPENED[news!]}: ${notice.title}` : `There is news about ${all.length} notices you checked`}
      </span>
      <NextIcon className="size-5" />
    </span>
  )
  return all.length === 1 ? (
    <Link to={`/n/${notice.code}`} className={look}>
      {line}
    </Link>
  ) : (
    <a href="#checked" className={look}>
      {line}
    </a>
  )
}

/** For when nobody can play the sound: a voice note on this same phone, or only the text or code. */
function OtherWays({ onFile, busy }: { onFile: (file: File | undefined) => void; busy: boolean }) {
  const [message, setMessage] = useState('')
  const [problem, setProblem] = useState<string>()
  const picker = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  function submit(event: FormEvent) {
    event.preventDefault()
    const words = message.trim()
    // Only a code, or only a link: open its notice at once.
    const code = readCode(words) ?? (/\s/.test(words) ? undefined : codesIn(words)[0]?.code)
    if (code) navigate(`/n/${code}`)
    else if (!words) setProblem('Paste the message first.')
    else if (words.length <= 10) setProblem('That code has a mistake in it. It has 8 letters and numbers, like K7QX-2MD5.')
    else navigate('/check', { state: { message: words } })
  }

  return (
    <div className="gutter relative -mt-[13vw] pb-8 sm:mt-4 lg:row-start-2 lg:mt-7 lg:pb-0">
      <Sheet className="grid max-w-[30rem] gap-5 p-5 max-lg:mx-auto">
        <div className="grid gap-2">
          <p className="leading-snug">
            <strong className="font-semibold">Is the voice note on this phone?</strong> A phone can’t listen to itself, so open the file here.
          </p>
          <Button look="plain" disabled={busy} onClick={() => picker.current?.click()}>
            <FileIcon /> Open the voice note
          </Button>
          <input
            ref={picker}
            type="file"
            accept="audio/*,.opus,.ogg,.m4a,.wav"
            className="hidden"
            onChange={(event) => {
              onFile(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </div>
        <form onSubmit={submit} className="grid gap-3 border-t-2 border-line pt-4">
          <Field
            long
            rows={2}
            label="Only have the text?"
            hint="Paste it here, or type the code. We compare it and forget it."
            problem={problem}
            value={message}
            onChange={(event) => {
              setMessage(event.target.value)
              setProblem(undefined)
            }}
            placeholder="Mid-semester exams start on…"
            maxLength={6000}
          />
          <Button type="submit">Check the message</Button>
        </form>
      </Sheet>
    </div>
  )
}

function Latest({ checked }: { checked: CheckedNotice[] }) {
  const { data: notices, problem } = useLoad(api.latest, 'latest')
  const { data: questions } = useLoad(api.ownQuestions, 'own questions')
  return (
    <section className="gutter bg-paper py-10">
      <div className="mx-auto max-w-[1200px]">
        {questions && questions.length > 0 && <OwnQuestions questions={questions} />}
        <div id="checked">{checked.length > 0 && <CheckedNotices notices={checked} />}</div>
        <h2 className="poster text-[2.3rem]">Latest notices</h2>
        {problem && <p className="mt-3">{problem.message}</p>}
        {notices && <NoticeList notices={notices} />}
      </div>
    </section>
  )
}
