import { PlaneIcon, WarnIcon } from '../../ui/Icons.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { minutesOf } from '../../ui/TimeLeft.tsx'
import type { Sheet } from './sheet.ts'

/** The questions are open, but the phone has internet. So we hide them. */
export function WrongWay({ sheet, secondsLeft }: { sheet: Sheet; secondsLeft: number }) {
  const Icon = sheet.seen ? WarnIcon : PlaneIcon
  return (
    <Screen title={sheet.seen ? 'You are online' : sheet.title}>
      <section role="alert" className={`gutter flex flex-1 flex-col justify-center py-10 text-paper ${sheet.seen ? 'bg-eye' : 'bg-koel'}`}>
        <div className="mx-auto w-full max-w-[720px]">
          <Icon className="size-14" />
          <h1 className="poster mt-3 max-w-[10ch] text-[clamp(3.4rem,16vw,6rem)]">{sheet.seen ? 'You are online' : 'Now turn on airplane mode'}</h1>
          <p className="mt-4 max-w-[38ch] text-[1.2rem] leading-snug">
            {sheet.seen
              ? 'The questions are hidden, and your teacher sees this. Turn on airplane mode to go on. If Wi-Fi comes back by itself, switch it off too.'
              : 'Your phone heard the chirp. The questions open as soon as it is offline.'}
          </p>
          <p className="mt-6 text-[1.2rem]">Your time is running</p>
          <p className="poster text-[3.2rem] tabular-nums">{minutesOf(secondsLeft)}</p>
        </div>
      </section>
    </Screen>
  )
}
