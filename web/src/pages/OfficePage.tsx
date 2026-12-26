import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import type { OfficeNotice } from '../../../shared/src/types.ts'
import { api, type ApiProblem } from '../api.ts'
import { useLoad, useSession } from '../hooks.tsx'
import { Button, ButtonLink } from '../ui/Button.tsx'
import { PenIcon, PlayIcon, TickIcon } from '../ui/Icons.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'
import { SmallSeal } from '../ui/Seal.tsx'
import { when } from '../words.ts'

/** An office's desk: what is waiting, what is live and what was taken back. */
export function OfficePage() {
  const { me, signOut } = useSession()
  const navigate = useNavigate()
  const { data: notices, problem, reload } = useLoad(api.officeNotices, `office ${me?.id}`)
  const [said, setSaid] = useState<string>()

  if (me === undefined) return <Screen title="Office">{null}</Screen>
  if (!me || me.role === 'student') return <Navigate to="/sign-in" replace />

  const groups: [title: string, notices: OfficeNotice[]][] = [
    ['Waiting for approval', (notices ?? []).filter((notice) => notice.latest.state === 'waiting')],
    ['Sent back', (notices ?? []).filter((notice) => notice.latest.state === 'sent_back')],
    ['Live', (notices ?? []).filter((notice) => notice.latest.state === 'approved' && notice.state !== 'withdrawn')],
    ['Withdrawn', (notices ?? []).filter((notice) => notice.latest.state === 'approved' && notice.state === 'withdrawn')],
  ]

  return (
    <Screen title={me.office ?? 'All offices'}>
      <div className="gutter mx-auto w-full max-w-[860px] py-4 lg:py-10">
        <h1 className="poster text-[clamp(3rem,13vw,5rem)]">{me.office ?? 'All offices'}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-2">
          Signed in as {me.name}.
          <Button
            look="quiet"
            onClick={async () => {
              await signOut()
              navigate('/sign-in')
            }}
          >
            Sign out
          </Button>
        </p>
        {me.role !== 'admin' && (
          <ButtonLink to="/office/write" className="mt-4">
            <PenIcon /> Write a notice
          </ButtonLink>
        )}

        <p role="status" className="mt-6 font-semibold empty:hidden">
          {said ?? problem?.message}
        </p>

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
                      onDone={(message) => {
                        setSaid(message)
                        reload()
                      }}
                    />
                  ))}
                </ul>
              </section>
            ),
        )}
      </div>
    </Screen>
  )
}

interface NoticeRowProps {
  notice: OfficeNotice
  canApprove: boolean
  onDone: (message: string) => void
}

function NoticeRow({ notice, canApprove, onDone }: NoticeRowProps) {
  const [busy, setBusy] = useState(false)
  const { latest } = notice
  const waiting = latest.state === 'waiting'

  async function approve() {
    setBusy(true)
    try {
      await api.approve(notice.code, latest.number)
      onDone(`Approved. Students can see “${latest.text.en.title}” now.`)
    } catch (error) {
      onDone((error as ApiProblem).message)
    }
    setBusy(false)
  }

  return (
    <li>
      <Sheet className="p-4 sm:p-5">
        <div className="flex gap-4">
          <SmallSeal
            tones={notice.tones}
            className={`size-14 shrink-0 ${waiting ? 'text-line' : notice.state === 'withdrawn' ? 'text-eye' : 'text-ink'}`}
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-[1.2rem] leading-snug font-bold">{latest.text.en.title}</h3>
            <p className="text-[0.95rem] text-ash">
              {latest.writtenBy} wrote this {when(latest.createdAt)}
              {latest.number > 1 && `, version ${latest.number}`}
            </p>
            {waiting && <p className="mt-2 whitespace-pre-line">{latest.text.en.body}</p>}
            {latest.note && <p className="mt-2 font-medium text-eye">Sent back: {latest.note}</p>}
            {notice.withdrawReason && <p className="mt-2 font-medium text-eye">{notice.withdrawReason}</p>}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 empty:hidden">
          {waiting && canApprove && !latest.mine && (
            <Button busy={busy} onClick={approve}>
              <TickIcon /> Approve
            </Button>
          )}
          {waiting && (latest.mine || !canApprove) && <p className="font-medium text-ash">Someone else in your office has to approve this.</p>}
          {notice.state && notice.state !== 'withdrawn' && (
            <ButtonLink to={`/play/${notice.code}`} look={waiting ? 'plain' : 'main'}>
              <PlayIcon /> Play its chirp
            </ButtonLink>
          )}
          {!waiting && notice.state !== 'withdrawn' && (
            <ButtonLink to={`/office/change/${notice.code}`} look="plain">
              <PenIcon /> Change the words
            </ButtonLink>
          )}
        </div>
      </Sheet>
    </li>
  )
}
