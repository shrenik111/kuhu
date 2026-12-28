import { homeOf, useSession } from '../hooks.tsx'
import { ButtonLink } from './Button.tsx'
import { Screen } from './Screen.tsx'
import { SignedInAs } from './SignedInAs.tsx'

/** For somebody from an office, or a teacher, on a page that is made for students. "next" is the page to show after signing out. */
export function OnlyStudents({ name, title, next }: { name: string; title: string; next: string }) {
  const { me } = useSession()
  return (
    <Screen title={name}>
      <div className="gutter mx-auto w-full max-w-[860px] py-4 lg:py-10">
        <h1 className="poster text-[clamp(3rem,13vw,5rem)]">{title}</h1>
        <SignedInAs next={next} />
        {me && (
          <ButtonLink to={homeOf(me).to} className="mt-4">
            {homeOf(me).name}
          </ButtonLink>
        )}
      </div>
    </Screen>
  )
}
