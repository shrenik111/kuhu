import { api, type ApiProblem } from '../../api.ts'
import { SureButton } from '../../ui/SureButton.tsx'

/** Everybody can sign in to our demo, so things pile up. Here the admin puts the samples back. */
export function FreshStart({ onDone }: { onDone: (message: string) => void }) {
  const start = () =>
    api.startFresh().then(
      () => onDone('The demo is fresh again. Only the samples are left.'),
      (problem: ApiProblem) => onDone(problem.message),
    )

  return (
    <section className="mt-12">
      <h2 className="text-[1.35rem] font-bold">Only in this demo</h2>
      <p className="mt-1 mb-4 max-w-[52ch] leading-snug">
        Everybody can sign in here and try things, so they pile up. You can put back the samples that Kuhu started with.
      </p>
      <SureButton
        question="This deletes every notice, question, attendance and quiz that is not a sample. Nobody can bring them back."
        yes="Delete them"
        onYes={start}
      >
        Start the demo fresh
      </SureButton>
    </section>
  )
}
