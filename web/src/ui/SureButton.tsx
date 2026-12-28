import { useState, type ReactNode } from 'react'
import { Button } from './Button.tsx'

interface SureButtonProps {
  /** What we ask before we do it. Without a question, one press is enough. */
  question?: string
  /** The words on the button that really does it. */
  yes: string
  onYes: () => Promise<void> | void
  look?: 'main' | 'plain' | 'quiet' | 'light'
  className?: string
  children: ReactNode
}

/** A button that asks once more, because what it does cannot be taken back. */
export function SureButton({ question, yes, onYes, look = 'plain', className, children }: SureButtonProps) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)

  async function go() {
    setBusy(true)
    await onYes()
    setBusy(false)
    setAsking(false)
  }

  if (!asking) {
    return (
      <Button look={look} busy={busy} className={className} onClick={question ? () => setAsking(true) : go}>
        {children}
      </Button>
    )
  }
  return (
    <div role="group" aria-label={question} className="grid w-full max-w-[32rem] gap-3 rounded-key bg-eye-wash p-4 text-koel">
      <p className="leading-snug font-semibold">{question}</p>
      <div className="flex flex-wrap gap-2">
        <Button look="stop" busy={busy} onClick={go}>
          {yes}
        </Button>
        <Button look="plain" autoFocus onClick={() => setAsking(false)}>
          Not yet
        </Button>
      </div>
    </div>
  )
}
