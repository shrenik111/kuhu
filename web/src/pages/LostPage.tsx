import { ButtonLink } from '../ui/Button.tsx'
import { Screen } from '../ui/Screen.tsx'

export function LostPage() {
  return (
    <Screen title="Page not found">
      <div className="gutter mx-auto grid w-full max-w-[640px] gap-4 py-10">
        <h1 className="poster text-6xl">There is no page here</h1>
        <p className="text-[1.15rem]">The link may be old, or it may have a typing mistake.</p>
        <ButtonLink to="/" className="justify-self-start">
          Check a notice
        </ButtonLink>
      </div>
    </Screen>
  )
}
