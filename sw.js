// Bulletproof Service Worker (v7):
// - Never intercepts cross-origin NOAA / Open-Meteo / NWS API calls
// - Network-first for app shell so updates arrive immediately when online
// - Uses { ignoreSearch: true } and guaranteed Response fallback so iOS Safari
//   never hits an undefined Response network error.
const CACHE_NAME = "troughline-melbeach-v11";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./data.js",
  "./engine.js",
  "./rig_svg.js",
  "./scanner.js",
  "./app.js",
  "./manifest.json"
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
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  // Let cross-origin live telemetry APIs go straight through browser fetch()
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      try {
        const netRes = await fetch(event.request);
        if (netRes && netRes.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(event.request, netRes.clone());
        }
        return netRes;
      } catch (_) {
        const cached =
          (await caches.match(event.request)) ||
          (await caches.match(event.request, { ignoreSearch: true })) ||
          (event.request.mode === "navigate" ? await caches.match("./index.html", { ignoreSearch: true }) : null);
        if (cached) return cached;
        return new Response("Offline — please reconnect once to cache TroughLine.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })()
  );
});
