import { Component, type ReactNode } from 'react'
import { Koel } from './Koel.tsx'

/** When a page breaks because of a mistake in our code, people see this and not an empty screen. */
export class Rescue extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }

  static getDerivedStateFromError() {
    return { broken: true }
  }

  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main role="alert" className="gutter mx-auto max-w-[640px] py-12">
        <Koel className="size-12" />
        <h1 className="poster mt-3 text-[clamp(3rem,13vw,5rem)]">Something broke</h1>
        <p className="mt-3 text-[1.15rem] leading-snug">That was our mistake. Load the page again. Your answers in a quiz are saved on this phone.</p>
        <button type="button" onClick={() => location.reload()} className="mt-5 min-h-12 rounded-key bg-koel px-5 font-semibold text-paper hover:bg-ink">
          Load it again
        </button>
      </main>
    )
  }
}
