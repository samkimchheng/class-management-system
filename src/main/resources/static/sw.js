// CMS Progressive Web App Service Worker (v11 - Inline MoEYS Emblem + Network-First Assets)
const CACHE_NAME = 'cms-pwa-v11';
const STATIC_ASSETS = [
  '/icons/icon-192.png?v=20261124r',
  '/icons/icon-512.png?v=20261124r',
  '/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for manifest, JS, CSS, and MoEYS emblem so updates reach phones/desktops immediately
  if (
    url.pathname === '/manifest.json' ||
    url.pathname === '/js/pwa-install.js' ||
    url.pathname === '/js/moeys-logo.js' ||
    url.pathname === '/images/moeys-logo.png' ||
    url.pathname === '/css/style.css'
  ) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // Cache-first for static PWA icons
  if (url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }))
    );
  }
});
