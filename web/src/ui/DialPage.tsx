import type { ReactNode } from 'react'
import type { Levels } from '../sound/levels.ts'
import { Screen } from './Screen.tsx'
import { OWN_TONES, SealDial } from './SealDial.tsx'

interface DialPageProps {
  name: string
  title: string
  more: string
  levels?: Levels
  /** What stands in the middle of the dial, such as an icon and a word. */
  middle: ReactNode
  /** With this, the middle is a button. */
  onPress?: () => void
  children?: ReactNode
}

/** A page that waits for something: what to do now in large words, next to the moving dial. */
export function DialPage({ name, title, more, levels, middle, onPress, children }: DialPageProps) {
  const circle =
    'absolute top-1/2 left-1/2 flex size-[25.5%] -translate-1/2 flex-col items-center justify-center rounded-full bg-koel text-[1.05rem] font-bold text-paper lg:text-[1.25rem]'
  return (
    <Screen title={name}>
      <div className="mx-auto grid w-full max-w-[1240px] flex-1 content-start lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:content-center lg:gap-x-6 lg:pb-8">
        <div className="gutter min-h-[11.5rem] pt-1 lg:min-h-0 lg:self-end" role="status">
          <h1 className="poster max-w-[10ch] text-[clamp(3.1rem,14.5vw,6.5rem)]">{title}</h1>
          <p className="mt-3 max-w-[36ch] text-[1.15rem] leading-snug">{more}</p>
        </div>
        <div className="relative -mx-[9vw] sm:mx-auto sm:w-[560px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:w-full lg:self-center">
          <SealDial tones={OWN_TONES} levels={levels} className="w-full" />
          {onPress ? (
            <button
              type="button"
              onClick={onPress}
              className={`${circle} transition-[transform,background-color] duration-150 hover:bg-ink active:scale-95`}
            >
              {middle}
            </button>
          ) : (
            <div className={circle}>{middle}</div>
          )}
        </div>
        <div className="gutter relative -mt-[9vw] grid gap-3 pb-8 sm:mt-4 lg:mt-6 lg:self-start lg:pb-0">{children}</div>
      </div>
    </Screen>
  )
}
