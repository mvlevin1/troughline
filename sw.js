// Service worker providing network-first fresh updates when online + instant
// cached shell fallback when offline on remote Melbourne Beach walkovers.
const CACHE_NAME = "troughline-melbeach-v6";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./styles.css?v=6",
  "./data.js?v=6",
  "./engine.js?v=6",
  "./rig_svg.js?v=6",
  "./scanner.js?v=6",
  "./app.js?v=6",
  "./manifest.json?v=6"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  // Network-first (2.5s timeout) so code updates appear on first open, falling back to cache offline.
  event.respondWith(
    new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          caches.match(event.request).then((cached) => {
            if (cached && !settled) {
              settled = true;
              resolve(cached);
            }
          });
        }
      }, 2500);

      fetch(event.request)
        .then((res) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
            resolve(res);
          }
        })
        .catch(() => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(caches.match(event.request));
          }
        });
    })
  );
});
