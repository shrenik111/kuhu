import { useState } from 'react'
import type { AskedMessage } from '../../../../shared/src/types.ts'
import { shareText } from '../../shareText.ts'
import { Button } from '../../ui/Button.tsx'
import { ShareIcon } from '../../ui/Icons.tsx'
import { Sheet } from '../../ui/Screen.tsx'
import { when } from '../../words.ts'

/** A rumour starts in a group, so the answer has to go back there: the message, stamped by the office, ready to share. */
export function DeniedMessage({ asked }: { asked: AskedMessage }) {
  const [copied, setCopied] = useState(false)

  async function tell() {
    const start = asked.message.length > 160 ? `${asked.message.slice(0, 160)}…` : asked.message
    const answer = `${asked.office} did not send this message: “${start}”\nThey said so ${when(asked.answeredAt!)}. Check any message at ${location.origin}`
    setCopied((await shareText(answer).catch(() => 'cancelled')) === 'copied')
  }

  return (
    <Sheet className="relative -mt-14 animate-rise p-5 pb-7 sm:p-8">
      <p className="text-[1.1rem] break-words whitespace-pre-line text-ash">{asked.message}</p>
      <div className="mt-2 flex justify-end">
        <div className="-rotate-[7deg]">
          <p className="poster animate-stamp rounded-[6px] border-[5px] border-eye px-3.5 py-1 text-[2.1rem] text-eye [animation-delay:350ms]">Not from us</p>
        </div>
      </div>
      <Button className="mt-6 w-full sm:w-auto" onClick={tell}>
        <ShareIcon /> Tell the group
      </Button>
      <p role="status" className="mt-2 font-medium empty:hidden">
        {copied && 'Copied. Paste it into the group.'}
      </p>
    </Sheet>
  )
}
