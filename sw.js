const CACHE_NAME = 'thenightcrawler-drills-20261201-111350';

const LOCAL_ASSETS = [
  './',
  'index.html',
  'app.js',
  'style.css',
  'manifest.json',
  'training_data.json',
  'icon-192.png',
  'icon-512.png',
  'stockfish/stockfish-18-lite-single.js',
  'stockfish/stockfish-18-lite-single.wasm',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(LOCAL_ASSETS))
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // API requests: pass through, never cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // CDN resources (never change): cache-first
  if (url.origin !== self.location.origin) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // Local assets: network-first (always fresh from server, cache fallback for offline)
  event.respondWith(
    fetch(event.request).then((response) => {
      if (response.ok) {
        const clone = response.clone();
        // chess-coach: one cache entry per file, ignoring ?t=<time>
        caches.open(CACHE_NAME).then((cache) => cache.put(url.origin + url.pathname, clone));
      }
      return response;
    }).catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k.startsWith('thenightcrawler-drills-')).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});
