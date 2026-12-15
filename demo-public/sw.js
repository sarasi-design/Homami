// Homami demo: shows photos testers add during the demo. They live in this browser only (Cache Storage),
// under the same addresses the app uses for photos, so the app needs no changes. Everything else goes to the network.
const CACHE = 'homami-demo-photos'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  const photo = url.pathname.match(/^(.*\/)sb\/storage\/v1\/object\/(?:public|sign)\/(.+)$/)
  if (!photo) return
  const key = new URL(`${photo[1]}photo/${photo[2]}`, url.origin).href
  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(key)).then((hit) => hit || fetch(event.request)),
  )
})
