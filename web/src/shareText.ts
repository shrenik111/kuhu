/** Opens the phone's share menu, for example to answer in a WhatsApp group. A laptop has no such menu, so there we copy the words. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'cancelled'> {
  if (!navigator.share) {
    await navigator.clipboard.writeText(text)
    return 'copied'
  }
  return navigator.share({ text }).then(
    () => 'shared',
    () => 'cancelled',
  )
}
