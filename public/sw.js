const CACHE_NAME = 'pivdenne-komfort-v4';
const APP_ROOT = new URL('./', self.registration.scope);
const SHELL_URLS = [
  '',
  'index.html',
  'manifest.json',
  'app-icon.svg',
  'app-icon-180.png',
  'app-icon-192.png',
  'app-icon-512.png',
].map(
  (path) => new URL(path, APP_ROOT).href
);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('pivdenne-komfort-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    requestUrl.origin !== self.location.origin ||
    !requestUrl.href.startsWith(APP_ROOT.href) ||
    requestUrl.pathname.includes('/api/')
  ) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      const fresh = fetch(event.request).then((response) => {
        if (response.ok) cache.put(event.request, response.clone());
        return response;
      });
      return cached || fresh.catch(() => cached || Response.error());
    })
  );
});
