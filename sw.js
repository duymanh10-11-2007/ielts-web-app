/* sw.js — Network-first for HTML/JS/CSS/manifest, stale-while-revalidate for static assets.
   Contextual AI API is cross-origin and never enters this cache. Same-origin /api/* and /auth/* are bypassed. */
const CACHE_NAME = 'languagepark-pwa-16-contextual-ai';
const PRECACHE = [
  './',
  './index.html',
  './zh.html',
  './jp.html',
  './assets/css/styles.css',
  './assets/css/jp.css',
  './assets/css/ai-tutor.css',
  './assets/js/shared/neon-client.js',
  './assets/js/shared/ai-client.js',
  './assets/js/shared/ai-tutor.js',
  './assets/js/shared/course-switcher.js',
  './assets/js/shared/theme-sync.js',
  './assets/js/jp/jp-data.js',
  './assets/js/jp/jp-app.js',
  './manifest.webmanifest',
  './assets/icons/icon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/languagepark-share.png',
  './assets/icons/languagepark-share-v2.jpg',
  './assets/brand/logo-icon.svg',
  './assets/brand/logo-full.svg',
  './assets/brand/logo-full-light.svg',
  './assets/brand/app-icon.svg',
  './assets/brand/brand-colors.css'
];

function safeCachePut(cacheName, request, response) {
  if (!response || !response.ok || response.type === 'opaque') {
    return Promise.resolve();
  }
  const clone = response.clone();
  return caches
    .open(cacheName)
    .then((cache) => cache.put(request, clone))
    .catch(() => undefined);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => (key.startsWith('ieltspath-') || key.startsWith('languagepark-')) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/') || url.pathname.includes('/auth/')) return;

  const isCodeOrManifest =
    req.mode === 'navigate' ||
    req.destination === 'document' ||
    req.destination === 'script' ||
    req.destination === 'style' ||
    req.destination === 'manifest' ||
    /\.(html|js|css|webmanifest)$/i.test(url.pathname);

  if (isCodeOrManifest) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          event.waitUntil(safeCachePut(CACHE_NAME, req, res));
          return res;
        })
        .catch(() =>
          caches.match(req).then((hit) => {
            if (hit) return hit;
            if (req.mode === 'navigate') return caches.match('./index.html');
            return Response.error();
          })
        )
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const networkFetch = fetch(req)
        .then((res) => {
          event.waitUntil(safeCachePut(CACHE_NAME, req, res));
          return res;
        })
        .catch(() => hit || Response.error());

      return hit || networkFetch;
    })
  );
});