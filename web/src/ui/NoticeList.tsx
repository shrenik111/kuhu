import { Link } from 'react-router'
import type { NoticeCard } from '../../../shared/src/types.ts'
import { when } from '../words.ts'
import { NextIcon } from './Icons.tsx'
import { SmallSeal } from './Seal.tsx'

/** Notices as rows, each with its own seal. Tapping one opens it. */
export function NoticeList({ notices }: { notices: NoticeCard[] }) {
  return (
    <ul className="mt-3 grid gap-x-12 md:grid-cols-2">
      {notices.map((notice) => (
        <li key={notice.code} className="border-t-2 border-line">
          <Link to={`/n/${notice.code}`} className="group flex items-center gap-4 py-4">
            <SmallSeal tones={notice.tones} className={`size-14 shrink-0 ${notice.state === 'withdrawn' ? 'text-eye' : 'text-ink'}`} />
            <span className="min-w-0 flex-1">
              <span className={`block text-[1.15rem] leading-snug font-semibold group-hover:underline ${notice.state === 'withdrawn' ? 'line-through decoration-eye' : ''}`}>
                {notice.title}
              </span>
              <span className="mt-0.5 block text-[0.95rem] text-ash">
                {notice.office}, {when(notice.approvedAt)}
                {notice.state === 'changed' && <strong className="font-semibold text-ink"> (changed)</strong>}
                {notice.state === 'withdrawn' && <strong className="font-semibold text-eye"> (withdrawn)</strong>}
              </span>
            </span>
            <NextIcon className="size-5 text-ash" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
