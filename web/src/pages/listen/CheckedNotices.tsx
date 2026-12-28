import { Link } from 'react-router'
import type { CheckedNotice } from '../../news.ts'
import { SmallSeal } from '../../ui/Seal.tsx'
import { NextIcon } from '../../ui/Icons.tsx'

interface CheckedNoticesProps {
  /** Newest first. */
  notices: CheckedNotice[]
}

/** On the front page: the notices that were checked on this phone, and what happened to them since. */
export function CheckedNotices({ notices }: CheckedNoticesProps) {
  if (notices.length === 0) return null

  return (
    <div className="mb-10">
      <h2 className="poster text-[2.3rem]">
        Notices you checked
      </h2>

      <ul className="mt-3 grid gap-x-12 md:grid-cols-2">
        {notices.map(({ notice, news }) => {
          const withdrawn = notice.state === 'withdrawn'

          const message = news === 'changed'
            ? 'Changed since you checked'
            : news === 'withdrawn'
              ? 'Withdrawn since you checked'
              : news === 'restored'
                ? 'Valid again'
                : withdrawn
                  ? 'Withdrawn'
                  : 'Nothing new since you checked'

          return (
            <li key={notice.code} className="border-t-2 border-line">
              <Link
                to={`/n/${notice.code}`}
                className="group flex items-center gap-4 py-4"
              >
                <SmallSeal
                  tones={notice.tones}
                  className={`size-14 shrink-0 ${withdrawn ? 'text-eye' : 'text-ink'}`}
                />

                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-[1.15rem] leading-snug font-semibold group-hover:underline ${withdrawn ? 'line-through decoration-eye' : ''}`}
                  >
                    {notice.title}
                  </span>

                  {news ? (
                    <strong
                      className={`mt-0.5 block text-[0.95rem] font-semibold ${withdrawn ? 'text-eye' : 'text-ink'}`}
                    >
                      {message}
                    </strong>
                  ) : (
                    <span className="mt-0.5 block text-[0.95rem] text-ash">
                      {message}
                    </span>
                  )}
                </span>

                <NextIcon className="size-5 text-ash" />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}