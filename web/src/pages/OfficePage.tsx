import { useState } from 'react'
import { Navigate } from 'react-router'
import { OFFICE_SHOWN, type OfficeNotice } from '../../../shared/src/types.ts'
import { api, type ApiProblem } from '../api.ts'
import { homeOf, useLoad, useSession } from '../hooks.tsx'
import { Button, ButtonLink } from '../ui/Button.tsx'
import { PenIcon, PeopleIcon, PlayIcon, TickIcon } from '../ui/Icons.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'
import { SmallSeal } from '../ui/Seal.tsx'
import { SignedInAs } from '../ui/SignedInAs.tsx'
import { when } from '../words.ts'
import { AskReason } from './office/AskReason.tsx'
import { FreshStart } from './office/FreshStart.tsx'
import { Questions } from './office/Questions.tsx'
import { WordsToCheck } from './office/WordsToCheck.tsx'

/** An office's desk: what is waiting, what is live and what was taken back. */
export function OfficePage() {
  const { me } = useSession()
  const { data: notices, problem, reload } = useLoad(api.officeNotices, `office ${me?.id}`)
  const [said, setSaid] = useState<string>()
  /** Goes up when the demo starts fresh. The questions load again when their key is new. */
  const [starts, setStarts] = useState(0)

  if (me === undefined) return <Screen title="Office">{null}</Screen>
  if (!me) return <Navigate to="/sign-in" replace />
  if (homeOf(me).to !== '/office') return <Navigate to={homeOf(me).to} replace />

  /** The message is at the top, and the button they pressed may be far below. */
  function say(message: string) {
    setSaid(message)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const withdrawn = (notices ?? []).filter((notice) => notice.state === 'withdrawn')
  const others = (notices ?? []).filter((notice) => notice.state !== 'withdrawn')
  const groups: [title: string, notices: OfficeNotice[]][] = [
    ['Waiting for approval', others.filter((notice) => notice.latest.state === 'waiting')],
    ['Sent back', others.filter((notice) => notice.latest.state === 'sent_back')],
    ['Live', others.filter((notice) => notice.latest.state === 'approved')],
    ['Withdrawn', withdrawn],
  ]

  return (
    <Screen title={me.office ?? 'All offices'}>
      <div className="gutter mx-auto w-full max-w-[860px] py-4 lg:py-10">
        <h1 className="poster text-[clamp(3rem,13vw,5rem)]">{me.office ?? 'All offices'}</h1>
        <SignedInAs />
        {me.role === 'admin' ? (
          <ButtonLink to="/classes" look="plain" className="mt-4">
            <PeopleIcon /> All classes
          </ButtonLink>
        ) : (
          <ButtonLink to="/office/write" className="mt-4">
            <PenIcon /> Write a notice
          </ButtonLink>
        )}

        <p role="status" className="mt-6 font-semibold empty:hidden">
          {said ?? problem?.message}
        </p>

        <Questions key={starts} isAdmin={me.role === 'admin'} onSaid={say} />
        {groups.map(
          ([title, list]) =>
            list.length > 0 && (
              <section key={title} className="mt-8">
                <h2 className="text-[1.35rem] font-bold">
                  {title} ({list.length})
                </h2>
                <ul className="mt-3 grid gap-3">
                  {list.map((notice) => (
                    <NoticeRow
                      key={notice.code}
                      notice={notice}
                      canApprove={me.role === 'approver' || me.role === 'admin'}
                      isAdmin={me.role === 'admin'}
                      onDone={(message) => {
                        say(message)
                        reload()
                      }}
                    />
                  ))}
                </ul>
              </section>
            ),
        )}
        {notices?.length === OFFICE_SHOWN && <p className="mt-8 font-semibold">Only the newest {OFFICE_SHOWN} notices are listed here.</p>}
        {me.role === 'admin' && (
          <FreshStart
            onDone={(message) => {
              say(message)
              reload()
              setStarts(starts + 1)
            }}
          />
        )}
      </div>
    </Screen>
  )
}

interface NoticeRowProps {
  notice: OfficeNotice
  canApprove: boolean
  isAdmin: boolean
  /** Shows a message at the top and loads the list again. */
  onDone: (message: string) => void
}

function NoticeRow({ notice, canApprove, isAdmin, onDone }: NoticeRowProps) {
  const [busy, setBusy] = useState(false)
  const { code, latest } = notice
  const withdrawn = notice.state === 'withdrawn'
  const waiting = latest.state === 'waiting' && !withdrawn
  const live = notice.state !== null && !withdrawn
  // A change may still wait when a notice is taken back. Students never saw those words.
  const { title } = ((withdrawn && notice.live) || latest.text).en
  const decides = waiting && canApprove && !latest.mine

  /** For a button without a question: whatever happens is said at the top. */
  async function press(work: () => Promise<unknown>, message: string) {
    setBusy(true)
    await work().then(
      () => onDone(message),
      (problem: ApiProblem) => onDone(problem.message),
    )
    setBusy(false)
  }

  /** For a button that asks for a reason: a problem with the reason stays at its box. */
  async function send(work: () => Promise<unknown>, message: string) {
    try {
      await work()
      onDone(message)
    } catch (error) {
      const problem = error as ApiProblem
      // Somebody else was faster, so this list is out of date.
      if (problem.status !== 409) throw problem
      onDone(problem.message)
    }
  }

  return (
    <li>
      <Sheet className="p-4 sm:p-5">
        <div className="flex gap-4">
          <SmallSeal
            tones={notice.tones}
            className={`size-14 shrink-0 ${withdrawn ? 'text-eye' : waiting ? 'text-line' : 'text-ink'}`}
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-[1.2rem] leading-snug font-bold">{title}</h3>
            {!withdrawn && (
              <p className="text-[0.95rem] text-ash">
                {latest.writtenBy} wrote this {when(latest.createdAt)}
                {latest.number > 1 && `, version ${latest.number}`}
              </p>
            )}
            {!withdrawn && latest.note && <p className="mt-2 font-medium text-eye">Sent back: {latest.note}</p>}
            {notice.withdrawReason && <p className="mt-2 font-medium text-eye">{notice.withdrawReason}</p>}
          </div>
        </div>
        {waiting && <WordsToCheck text={latest.text} live={notice.live} />}

        <div className="mt-4 flex flex-wrap gap-2 empty:hidden">
          {decides && (
            <Button busy={busy} onClick={() => press(() => api.approve(code, latest.number), `Approved. Students can see “${title}” now.`)}>
              <TickIcon /> Approve
            </Button>
          )}
          {decides && (
            <AskReason
              button="Send back"
              question="What needs to change?"
              hint={`${latest.writtenBy} will read this.`}
              onSend={(note) => send(() => api.sendBack(code, latest.number, note), `Sent back to ${latest.writtenBy}.`)}
            />
          )}
          {waiting && !decides && <p className="font-medium text-ash">Someone else in your office has to approve this.</p>}
          {live && (
            <ButtonLink to={`/play/${code}`} look={waiting ? 'plain' : 'main'}>
              <PlayIcon /> Play its chirp
            </ButtonLink>
          )}
          {!waiting && !withdrawn && (
            <ButtonLink to={`/office/change/${code}`} look="plain">
              <PenIcon /> Change the words
            </ButtonLink>
          )}
          {live && canApprove && (
            <AskReason
              button="Withdraw"
              question="Why do you take it back?"
              hint="Students who check this notice will see your reason."
              onSend={(reason) => send(() => api.withdraw(code, reason), 'Withdrawn. Students see your reason now.')}
            />
          )}
          {withdrawn && isAdmin && (
            <Button look="plain" busy={busy} onClick={() => press(() => api.restore(code), 'It is back. Students see it as real again.')}>
              Put it back
            </Button>
          )}
          {withdrawn && !isAdmin && <p className="font-medium text-ash">Taken back by mistake? The admin can put it back.</p>}
        </div>
      </Sheet>
    </li>
  )
}
