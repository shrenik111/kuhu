// Our own small icons, all drawn on a 24 x 24 grid with the same line.

import type { ReactNode } from 'react'

function icon(shape: ReactNode) {
  return function Icon({ className = 'size-6' }: { className?: string }) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`shrink-0 ${className}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {shape}
      </svg>
    )
  }
}

export const EarIcon = icon(
  <path d="M7 9.500a5.500 5.500 0 1 1 9.300 4c-1.500 1.500-2.300 2.300-2.300 4a3 3 0 0 1-5.600 1.500M10 9.500a2.500 2.500 0 0 1 5 0c0 1.800-2 2-2 4" />,
)
export const StopIcon = icon(<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor" />)
export const PlayIcon = icon(<path d="M8 5.500v13l10.500-6.500z" fill="currentColor" />)
export const FileIcon = icon(<path d="M13.500 3.500H6.500v17h11v-13zM13.500 3.500v4h4M10 13v4M14 12v5M12 11v7" />)
export const KeysIcon = icon(<path d="M3.500 7h17v10h-17zM7 10.500h.01M10.300 10.500h.01M13.700 10.500h.01M17 10.500h.01M8.500 13.800h7" />)
export const TickIcon = icon(<path d="M4.500 12.500 10 18 19.500 6.5" />)
export const WarnIcon = icon(<path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.200v.01" />)
export const BackIcon = icon(<path d="M14.500 5 8 12l6.500 7" />)
export const NextIcon = icon(<path d="M9.500 5 16 12l-6.500 7" />)
export const ShareIcon = icon(<path d="M12 15V4M7.500 8 12 3.500 16.500 8M5 13v7h14v-7" />)
export const PenIcon = icon(<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z" />)
export const PeopleIcon = icon(<path d="M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c.4-3.400 3-5.500 6.500-5.500s6.100 2.100 6.500 5.500M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2 .8 3.200 2.500 3.500 5" />)
export const SaveIcon = icon(<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 16v4h14v-4" />)
export const PlaneIcon = icon(<path d="M12 3c1 0 1.600 1.100 1.600 2.600V9.500l7 4.200v2.100l-7-2v4l2.200 1.700v1.500L12 20l-3.800 1v-1.500l2.200-1.700v-4l-7 2v-2.100l7-4.200V5.600C10.400 4.100 11 3 12 3z" />)
export const QuizIcon = icon(<path d="M5 3.500h14v17H5zM8.500 8.500l1.200 1.200 2-2.400M14.500 8.800h1.500M8.500 14.800l1.200 1.200 2-2.400M14.500 15.100h1.500" />)
export const PlusIcon = icon(<path d="M12 5v14M5 12h14" />)
