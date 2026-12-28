import { useState, type ChangeEvent, type FormEvent } from 'react'
import { LANGS, type Lang, type NoticeTexts } from '../../../../shared/src/types.ts'
import type { ApiProblem } from '../../api.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'

interface NoticeFormProps {
  /** The words to start from, when an old notice is being changed. */
  start?: NoticeTexts
  busy: boolean
  /** What the server said. problem.field tells which box to point at, such as "en.title". */
  problem?: ApiProblem
  onSend: (text: NoticeTexts) => void
}

/** The form for a notice. */
export function NoticeForm({ start, busy, problem, onSend }: NoticeFormProps) {
  const [texts, setTexts] = useState<NoticeTexts>(() => ({
    en: start?.en ?? { title: '', body: '' },
    ...(start?.hi ? { hi: start.hi } : {}),
    ...(start?.te ? { te: start.te } : {}),
  }))
  const [visible, setVisible] = useState<Lang[]>(() => [
    'en',
    ...LANGS.filter((lang) => lang !== 'en' && start?.[lang]),
  ])
  const [focusLang, setFocusLang] = useState<Lang | null>(null)

  function update(lang: Lang, key: 'title' | 'body', value: string) {
    setTexts((previous) => ({
      ...previous,
      [lang]: { ...(previous[lang] ?? { title: '', body: '' }), [key]: value },
    }))
  }

  function add(lang: Lang) {
    setVisible((previous) => [...previous, lang])
    setFocusLang(lang)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    onSend(texts)
  }

  const forgotten = (['hi', 'te'] as const).filter((lang) =>
    start?.[lang] &&
    (texts.en.title !== start.en.title || texts.en.body !== start.en.body) &&
    texts[lang]?.title === start[lang]?.title &&
    texts[lang]?.body === start[lang]?.body,
  )
  const names = forgotten.map((lang) => (lang === 'hi' ? 'Hindi' : 'Telugu'))

  return (
    <form onSubmit={submit} className="grid gap-5">
      {LANGS.filter((lang) => visible.includes(lang)).map((lang) => {
        const name = lang === 'en' ? 'English' : lang === 'hi' ? 'Hindi' : 'Telugu'
        const text = texts[lang] ?? { title: '', body: '' }
        const sectionClass = lang === 'en' ? 'grid gap-5' : 'grid gap-5 border-t-2 border-line pt-5'

        return (
          <div key={lang} className={sectionClass}>
            {(['title', 'body'] as const).map((key) => {
              const label = `${key === 'title' ? 'Title' : 'Notice'} in ${name}`
              const field = `${lang}.${key}`
              const limit = key === 'title' ? 120 : 2000

              return (
                <Field
                  key={key}
                  label={label}
                  hint={`${text[key].length} of ${limit} letters`}
                  problem={problem?.field === field ? problem.message : undefined}
                  lang={lang}
                  autoFocus={key === 'title' && focusLang === lang}
                  long={key === 'body'}
                  value={text[key]}
                  onChange={(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update(lang, key, event.target.value)}
                />
              )
            })}
            {lang !== 'en' && <p className="text-[0.95rem] text-ash">Leave both boxes empty to skip {name}.</p>}
          </div>
        )
      })}

      {!visible.includes('hi') || !visible.includes('te') ? (
        <div className="flex flex-wrap gap-2">
          {!visible.includes('hi') && <Button look="plain" type="button" onClick={() => add('hi')}>Add Hindi</Button>}
          {!visible.includes('te') && <Button look="plain" type="button" onClick={() => add('te')}>Add Telugu</Button>}
        </div>
      ) : null}

      {problem && <p role="alert" className="font-medium text-eye">{problem.message}</p>}
      {names.length > 0 && (
        <p role="status" className="rounded-key bg-mango-light p-4 font-medium">
          You changed the English words, but not the {names.join(' and ')} ones. Do they still say the same?
        </p>
      )}
      <Button type="submit" busy={busy}>Send for approval</Button>
    </form>
  )
}
