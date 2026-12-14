// The build supplies a content hash and the complete local asset manifest.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(k => k.startsWith('pelican-') && k !== version).map(k => caches.delete(k)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const path = request.mode === 'navigate' ? 'index.html' : request.url
  event.respondWith(caches.open(version).then(async cache => await cache.match(path) ?? fetch(request)))
})
