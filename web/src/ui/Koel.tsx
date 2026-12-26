/** Our koel, singing. It takes the colour of the words around it. */
export function KoelShape({ eye = 'var(--color-eye)' }: { eye?: string }) {
  return (
    <>
      <path
        fill="currentColor"
        d="M5 58 C13 50 19 43 22 35 C24 24 31 15 41 14 C46 13.500 50 16 52 19 L62 12.500 L56 22.500 L63 26 L53 27.500 C53 38 46 47 35 49 C28 50 21 52 15 58 L12 55 Z"
      />
      <circle cx="44.5" cy="21" r="2.6" fill={eye} />
    </>
  )
}

export function Koel({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 68 68" className={className} aria-hidden="true">
      <KoelShape />
    </svg>
  )
}
