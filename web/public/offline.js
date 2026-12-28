// Lets Kuhu open without internet, because a quiz runs in airplane mode. With internet it
// changes nothing: every file comes fresh from the server. Only when that fails, it takes the
// copy that the page saved before the quiz (see web/src/pages/quiz/keepForOffline.ts).

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (event) => {
  const { request } = event
  const { origin, pathname } = new URL(request.url)
  if (request.method !== 'GET' || origin !== location.origin || pathname.startsWith('/api/')) return
  event.respondWith(fetch(request).catch(() => savedCopy(request)))
})

async function savedCopy(request) {
  // Every page of Kuhu is the same file, and the address decides what it shows.
  const saved = await caches.match(request.mode === 'navigate' ? '/' : request, { ignoreVary: true })
  return saved ?? Response.error()
}
