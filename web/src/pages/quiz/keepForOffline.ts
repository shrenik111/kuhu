import { loadLibrary } from '../../../../shared/src/chirp.ts'

const STORE = 'kuhu-quiz'

/**
 * Saves a copy of this website in the browser, so that a reload in airplane mode does not end the quiz.
 * Returns false when the browser does not allow it. The quiz works then too, but without a reload.
 */
export async function keepForOffline(): Promise<boolean> {
  try {
    await navigator.serviceWorker.register('/offline.js')
    await loadLibrary()
    // Everything this page has loaded so far...
    const loaded = performance.getEntriesByType('resource').map((file) => file.name)
    // ...and what the front page needs now. That is something else when a new version of Kuhu went live in the meantime.
    const page = await (await fetch('/')).text()
    const needed = Array.from(page.matchAll(/(?:src|href)="(\/[^"]+)"/g), ([, path]) => path)
    const files = [...loaded, ...needed, '/', '/mic-worklet.js'].map((file) => new URL(file, location.origin))
    const own = files.filter(({ origin, pathname }) => origin === location.origin && !pathname.startsWith('/api/'))
    // The copy from an older quiz may be out of date.
    await caches.delete(STORE)
    await (await caches.open(STORE)).addAll([...new Set(own.map((file) => file.href))])
    return true
  } catch {
    return false
  }
}
