const CACHE = 'sunshine-kashi-v1'
const BASE = '/sunshine-kashi-travels/'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll([BASE, `${BASE}index.html`, `${BASE}admin.html`, `${BASE}manifest.webmanifest`, `${BASE}icon.svg`]),
    ),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
    ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request).then((cached) => cached || caches.match(`${BASE}index.html`))),
  )
})
