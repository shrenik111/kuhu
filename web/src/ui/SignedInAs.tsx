import { useNavigate } from 'react-router'
import { useSession } from '../hooks.tsx'
import { Button } from './Button.tsx'

/** "Signed in as Meera V." with a way out. "next" is the page to show after that. */
export function SignedInAs({ next = '/sign-in' }: { next?: string }) {
  const { me, signOut } = useSession()
  const navigate = useNavigate()
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2">
      Signed in as {me?.name}.
      <Button
        look="quiet"
        onClick={async () => {
          await signOut()
          navigate(next)
        }}
      >
        Sign out
      </Button>
    </p>
  )
}
