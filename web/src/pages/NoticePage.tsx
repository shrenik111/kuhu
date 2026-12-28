import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router'
import { readCode, showCode } from '../../../shared/src/code.ts'
import { LANGS, type Lang, type PublicNotice } from '../../../shared/src/types.ts'
import { api } from '../api.ts'
import { useLoad } from '../hooks.tsx'
import { rememberedLanguage, rememberLanguage, rememberNotice } from '../remember.ts'
import { Button, ButtonLink } from '../ui/Button.tsx'
import { EarIcon, PlayIcon } from '../ui/Icons.tsx'
import { Screen, Sheet } from '../ui/Screen.tsx'
import { Seal } from '../ui/Seal.tsx'
import { when } from '../words.ts'
import { EarlierVersions } from './notice/EarlierVersions.tsx'
import { LanguageSwitch } from './notice/LanguageSwitch.tsx'
import { Verdict } from './notice/Verdict.tsx'

/** What a student sees after hearing a chirp or typing a code. */
export function NoticePage() {
  const code = readCode(useParams().code ?? '')
  return code ? <CheckedNotice code={code} /> : <Mistyped />
}

function CheckedNotice({ code }: { code: string }) {
  // The Listen page has already fetched the notice, so we can show it at once and refresh it quietly.
  const passedOn = (useLocation().state as { notice?: PublicNotice } | null)?.notice
  const { data, problem, reload } = useLoad(() => api.notice(code), code)
  const notice = data ?? (passedOn?.code === code ? passedOn : undefined)
  const [chosen, setChosen] = useState(rememberedLanguage)

  // If this notice changes later, the front page will say so.
  useEffect(() => {
    if (notice) rememberNotice(notice)
  }, [notice])

  function choose(lang: Lang) {
    setChosen(lang)
    rememberLanguage(lang)
  }

  if (!notice && !problem) {
    return (
      <Screen title="Checking">
        <p className="gutter py-10 text-[1.2rem]" role="status">
          Getting the original notice…
        </p>
      </Screen>
    )
  }

  if (!notice) {
    const missing = problem!.status === 404
    return (
      <Screen title={missing ? 'Can’t confirm' : 'Try again'}>
        <Verdict
          kind="unknown"
          title={missing ? 'We can’t confirm this notice' : 'We could not check this'}
          more={missing ? 'No office here has posted a notice with this code. Ask the office before you act on it.' : problem!.message}
        />
        <div className="gutter mx-auto w-full max-w-[760px] py-6">
          {missing ? <ButtonLink to="/">Check another notice</ButtonLink> : <Button onClick={reload}>Try again</Button>}
        </div>
      </Screen>
    )
  }

  const lang = notice.text[chosen] ? chosen : 'en'
  const text = notice.text[lang] ?? notice.text.en
  const available = LANGS.filter((each) => notice.text[each])
  const withdrawn = notice.state === 'withdrawn'

  return (
    <Screen title={notice.text.en.title}>
      {notice.state === 'real' && (
        <Verdict kind="real" title="This notice is real" more={`${notice.office} posted it ${when(notice.approvedAt)}.`} />
      )}
      {notice.state === 'changed' && (
        <Verdict
          kind="real"
          title="This notice is real"
          more={`${notice.office} changed it ${when(notice.approvedAt)}. Older copies may say something else.`}
        />
      )}
      {withdrawn && (
        <Verdict kind="stop" title="This notice was withdrawn" more={`${notice.office} took it back. ${notice.withdrawReason}`} />
      )}

      <div className="gutter mx-auto w-full max-w-[760px] pb-12">
        <Sheet className="relative -mt-14 animate-rise p-5 pb-7 sm:p-8">
          <LanguageSwitch available={available} value={lang} onChange={choose} />
          <p className="flex flex-wrap justify-between gap-x-4 font-semibold text-ash">
            <span>{notice.office}</span>
            <span>{showCode(notice.code)}</span>
          </p>
          <div lang={lang} className={withdrawn ? 'text-ash line-through decoration-1' : ''}>
            {/* Hindi and Telugu letters are taller, so their lines need more room. */}
            <h2 className={`mt-4 text-[1.75rem] font-bold sm:text-[2.1rem] ${lang === 'en' ? 'leading-[1.15]' : 'leading-[1.4]'}`}>{text.title}</h2>
            <p className="mt-3 text-[1.1rem] whitespace-pre-line">{text.body}</p>
          </div>
          <div className="mt-5 -mr-1 flex justify-end sm:-mr-2">
            <div className={`-rotate-[9deg] ${withdrawn ? 'text-eye' : 'text-ink'}`}>
              <div className="animate-stamp [animation-delay:350ms]">
                <Seal code={notice.code} tones={notice.tones} office={withdrawn ? 'Withdrawn' : notice.office} className="size-44 sm:size-52" />
              </div>
            </div>
          </div>
        </Sheet>

        <EarlierVersions notice={notice} lang={lang} />

        <p className="mt-7 max-w-[56ch] text-[1.1rem]">
          <strong className="font-semibold">Does your message say something else?</strong> Trust this page. Anyone can edit a message, but these
          words only change when two people from the office agree.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink to={`/play/${notice.code}`}>
            <PlayIcon /> Play its chirp
          </ButtonLink>
          <ButtonLink to="/" look="plain">
            <EarIcon /> Check another
          </ButtonLink>
        </div>
      </div>
    </Screen>
  )
}

function Mistyped() {
  return (
    <Screen title="Check the code">
      <Verdict kind="unknown" title="That code has a mistake in it" more="Please look at it again. Codes have 8 letters and numbers, like K7QX-2MD5." />
      <div className="gutter mx-auto w-full max-w-[760px] py-6">
        <ButtonLink to="/">Type it again</ButtonLink>
      </div>
    </Screen>
  )
}
