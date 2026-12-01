// Nexora bookshelf service worker — v2 (icons replaced with the Nexora hexagon logo, Dec 1, 2026).
// Navigation requests (the bookshelf page) are network-first so edits made
// from the admin page show up promptly; static assets are cache-first so the
// shelf still opens offline once visited.
const CACHE = 'nexora-v2';
const CORE = [
  '/',
 '/index.html',
 '/manifest.webmanifest',
 '/icon-192.png',
 '/icon-512.png',
 '/icon-512-maskable.png',
 '/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  const isPage = event.request.mode === 'navigate' ||
    url.pathname === '/' || url.pathname.endsWith('index.html') || url.pathname.endsWith('admin.html');

  if (isPage) {
    // Network first, fall back to cache when offline.
    event.respondWith(
      fetch(event.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return res;
      }).catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache first for static assets, refreshing the cache in the background.
  event.respondWith(
    caches.match(event.request).then((hit) => {
      if (hit) return hit;
      return fetch(event.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return res;
      });
    })
  );
});
