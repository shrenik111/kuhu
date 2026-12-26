import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import type { NoticeTexts } from '../../../shared/src/types.ts'
import { api, type ApiProblem } from '../api.ts'
import { useLoad, useSession } from '../hooks.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'
import { NoticeForm } from './office/NoticeForm.tsx'

/** Writing a new notice, or changing the words of an old one. */
export function WritePage() {
  const { me } = useSession()
  const { code } = useParams()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<ApiProblem>()
  // One id for this form. If the internet is slow and Send is pressed twice, it still makes one notice.
  const [requestId] = useState(() => crypto.randomUUID())
  const { data: old } = useLoad(
    async () => (code ? (await api.officeNotices()).find((notice) => notice.code === code)?.latest.text : undefined),
    `change ${code}`,
  )

  if (me === null) return <Navigate to="/sign-in" replace />

  async function send(text: NoticeTexts) {
    setBusy(true)
    setProblem(undefined)
    try {
      if (code) await api.change(code, text)
      else await api.write(requestId, text)
      navigate('/office')
    } catch (error) {
      setProblem(error as ApiProblem)
      setBusy(false)
    }
  }

  return (
    <Screen title={code ? 'Change a notice' : 'Write a notice'}>
      <div className="gutter mx-auto w-full max-w-[760px] py-4 lg:py-10">
        <h1 className="poster text-[clamp(3rem,13vw,5rem)]">{code ? 'Change the words' : 'Write a notice'}</h1>
        <p className="mt-3 max-w-[46ch] text-[1.15rem] leading-snug">
          Someone else in your office reads it next. Students see it only after they approve it.
        </p>
        <Sheet className="mt-6 p-5 sm:p-8">
          {(!code || old) && <NoticeForm start={old} busy={busy} problem={problem} onSend={send} />}
        </Sheet>
      </div>
    </Screen>
  )
}
