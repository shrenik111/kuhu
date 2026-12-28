import { StampPage } from '../../ui/StampPage.tsx'
import { when } from '../../words.ts'

/** Attendance has counted this student. */
export function Counted({ className, tones }: { className: string; tones: string }) {
  return (
    <StampPage title="You’re counted" name={className} tones={tones}>
      <p className="text-[1.25rem] font-semibold">{className}</p>
      <p className="mt-1">Counted {when(new Date().toISOString())}. You can put your phone away.</p>
    </StampPage>
  )
}
