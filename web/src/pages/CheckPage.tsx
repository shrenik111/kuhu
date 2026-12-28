import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { checkMessage, type MessageState } from '../../../shared/src/compare.ts'
import { showCode } from '../../../shared/src/code.ts'
import type { AskedMessage, Lang, NothingFound, PublicNotice } from '../../../shared/src/types.ts'
import { api } from '../api.ts'
import { useLoad } from '../hooks.tsx'
import { rememberNotice } from '../remember.ts'
import { Button, ButtonLink } from '../ui/Button.tsx'
import { NoticeList } from '../ui/NoticeList.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'
import { peopleAsked, when } from '../words.ts'
import { AskOffice } from './check/AskOffice.tsx'
import { DeniedMessage } from './check/DeniedMessage.tsx'
import { MarkedText } from './check/MarkedText.tsx'
import { Verdict } from './notice/Verdict.tsx'

/** For a student who got a message but no chirp: compares it with what the offices wrote. */
export function CheckPage() {
  // The message travels in the browser's history, never in the address, because it can be private.
  const message = (useLocation().state as { message?: string } | null)?.message
  return message ? <CheckedMessage message={message} /> : <Navigate to="/" replace />
}

function CheckedMessage({ message }: { message: string }) {
  const { data: answer, problem, reload } = useLoad(() => api.find(message), message)

  if (problem) {
    return (
      <Screen title="Try again">
        <Verdict kind="unknown" title="We could not check this" more={problem.message} />
        <div className="gutter mx-auto w-full max-w-[760px] py-6">
          <Button onClick={reload}>Try again</Button>
        </div>
      </Screen>
    )
  }
  if (!answer) {
    return (
      <Screen title="Checking">
        <p className="gutter py-10 text-[1.2rem]" role="status">
          Comparing it with every notice…
        </p>
      </Screen>
    )
  }
  return answer.notice ? <Found message={message} notice={answer.notice} lang={answer.lang} /> : <NotFound message={message} answer={answer} />
}

function verdict(state: MessageState, partial: boolean, { office, approvedAt }: PublicNotice): Parameters<typeof Verdict>[0] {
  switch (state) {
    case 'same':
      return {
        kind: 'real',
        title: 'This message is real',
        more: `${office} posted it ${when(approvedAt)}. ${partial ? 'Your message has only a part of it, so read the rest too.' : 'Every word matches.'}`,
      }
    case 'old':
      return { kind: 'stop', title: 'This message is out of date', more: `It was right once. ${office} changed the notice ${when(approvedAt)}.` }
    case 'changed':
      return { kind: 'stop', title: 'Someone changed this message', more: `It is not what ${office} wrote. The differences are marked below.` }
    case 'added':
      return { kind: 'stop', title: 'Someone added to this message', more: `Part of it comes from ${office}, and part of it does not.` }
    case 'other':
      return { kind: 'stop', title: 'This code is from another notice', more: `The code is real, but ${office} did not write that message. Its real notice is below.` }
    case 'about':
      return { kind: 'real', title: 'We found the notice', more: `Your message is too short to compare. This is what ${office} wrote.` }
  }
}

function Found({ message, notice, lang }: { message: string; notice: PublicNotice; lang: Lang }) {
  const { state, pieces, added, partial, brief } = checkMessage(message, notice, lang, location.origin)
  const text = notice.text[lang] ?? notice.text.en
  const withdrawn = notice.state === 'withdrawn'
  const marked = !brief && (state === 'changed' || state === 'old')

  // If this notice changes later, the front page will say so.
  useEffect(() => rememberNotice(notice), [notice])

  return (
    <Screen title="Your message">
      {withdrawn ? (
        <Verdict kind="stop" title="This notice was withdrawn" more={`${notice.office} took it back. ${notice.withdrawReason}`} />
      ) : (
        <Verdict {...verdict(state, partial, notice)} />
      )}
      <div className="gutter mx-auto w-full max-w-[760px] pb-12">
        <Sheet className="relative -mt-14 animate-rise p-5 pb-7 sm:p-8">
          {added.length > 0 && (
            <div className="mb-6 rounded-key bg-eye-wash p-4">
              <p className="font-semibold text-eye">{brief ? 'The notice has no such number' : 'This is not in the notice'}</p>
              {added.map((words) => (
                <div key={words} className="mt-1">
                  <p className="whitespace-pre-line">{words}</p>
                  {/* People sometimes forward two notices in one message. Then the rest is real too. */}
                  {words.split(/\s+/).length >= 5 && (
                    <Link to="/check" state={{ message: words }} className="inline-block py-2.5 font-semibold underline decoration-2 underline-offset-4">
                      Another notice? Check this part too
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="flex flex-wrap justify-between gap-x-4 font-semibold text-ash">
            <span>{notice.office}</span>
            <span>{showCode(notice.code)}</span>
          </p>
          {marked && (
            <p className="mt-2 text-[0.95rem] text-ash">
              <del className="text-eye decoration-2">Crossed out</del>: your message. <ins className="font-semibold text-ink decoration-2 underline-offset-4">Underlined</ins>: what the
              office wrote.
            </p>
          )}
          <MarkedText pieces={marked ? pieces : [{ kind: 'same', text: `${text.title}\n${text.body}` }]} lang={notice.text[lang] ? lang : 'en'} />
        </Sheet>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink to={`/n/${notice.code}`}>Open the real notice</ButtonLink>
          <ButtonLink to="/" look="plain">
            Check another
          </ButtonLink>
        </div>
      </div>
    </Screen>
  )
}

/** What we say about a message that no office has posted. It changes when an office answers. */
function unknown(asked: AskedMessage | null): Parameters<typeof Verdict>[0] {
  switch (asked?.state) {
    case 'denied':
      return {
        kind: 'stop',
        title: 'The office did not send this',
        more: `${asked.office} said so ${when(asked.answeredAt!)}. Do not act on it.`,
      }
    case 'posted':
      // Not violet: the notice is real, but the message may say the opposite of it.
      return {
        kind: 'unknown',
        title: 'Read the office’s answer',
        more: `${asked.office} posted a notice about this message. Only the notice counts.`,
      }
    case 'waiting':
      return {
        kind: 'unknown',
        title: 'We can’t confirm this yet',
        more: `${peopleAsked(asked.people)} ${asked.office} about it. Wait for the answer before you act on this message.`,
      }
    case 'dismissed':
      return {
        kind: 'unknown',
        title: 'We can’t confirm this',
        more: `${asked.office} closed the question without an answer. If it matters to you, ask in person.`,
      }
    default:
      return {
        kind: 'unknown',
        title: 'We can’t confirm this',
        more: 'No office here has posted anything like it. That does not prove it is fake, so ask the office before you act on it.',
      }
  }
}

/** While a student waits for an answer, we look for it this often. */
const LOOK_EVERY = 5000

function NotFound({ message, answer }: { message: string; answer: NothingFound }) {
  const [asked, setAsked] = useState(answer.asked)
  const { data: offices } = useLoad(api.offices, 'offices')
  const verdict = unknown(asked)
  const waiting = asked?.state === 'waiting'
  const waitsFor = waiting && asked.mine ? asked.id : undefined

  // Somebody in the office may answer while this page is open. Then it changes by itself.
  useEffect(() => {
    if (!waitsFor) return
    const timer = setInterval(() => {
      if (document.hidden) return
      api.ownQuestions().then(
        (own) => setAsked((now) => own.find((each) => each.id === waitsFor) ?? now),
        () => {},
      )
    }, LOOK_EVERY)
    return () => clearInterval(timer)
  }, [waitsFor])

  return (
    <Screen title={verdict.title}>
      <Verdict {...verdict} />
      <div className="gutter mx-auto grid w-full max-w-[760px] gap-4 pb-12">
        {asked?.state === 'denied' && <DeniedMessage asked={asked} />}
        {asked?.notice ? (
          <Sheet className="relative -mt-14 animate-rise p-5 sm:p-8 [&_ul]:md:grid-cols-1">
            <h2 className="text-[1.35rem] font-bold">What the office wrote</h2>
            <NoticeList notices={[asked.notice]} />
          </Sheet>
        ) : (
          offices &&
          (!asked || waiting) && (
            <Sheet className="relative -mt-14 animate-rise p-5 empty:hidden sm:p-8">
              <AskOffice offices={offices} asked={asked} onAsk={async (office) => setAsked(await api.askOffice(message, office))} />
            </Sheet>
          )
        )}
        {answer.close.length > 0 && !asked?.answeredAt && (
          <Sheet className="relative p-5 sm:p-8 [&_ul]:md:grid-cols-1">
            <h2 className="text-[1.35rem] font-bold">Did you mean one of these?</h2>
            <NoticeList notices={answer.close} />
          </Sheet>
        )}
        <ButtonLink to="/" look={asked?.state === 'denied' ? 'plain' : 'main'} className="mt-2 justify-self-start">
          Check another
        </ButtonLink>
      </div>
    </Screen>
  )
}
