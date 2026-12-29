/* Cache-first for versioned same-origin static assets; network-first for HTML/API.
   This avoids repeated radio activity for CSS/JS/images while keeping deployments fresh
   through the versioned asset URLs used by the site. */
const CACHE_NAME = "vnt-offline-shell-v11";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./offline-event-settings.json",
  "./activity-submit.js",
  "./activity-form-enhancements.js",
  "./activity-offline-queue.js",
  "./event-config.js",
  "./supabase-client.js",
  "./supabase-config.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("vnt-offline-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/functions/") || url.pathname.includes("/rest/v1/")) return;

  const isStaticAsset = /\\.(css|js|json|svg|woff2?|png|jpe?g|webp)$/i.test(url.pathname);

  if (isStaticAsset) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return Response.error();
      }
    })());
    return;
  }

  // Keep navigations and dynamic same-origin requests fresh, with offline fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(new Request(request, { cache: "no-cache" })).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        return (await caches.match("./index.html")) || (await caches.match("./")) || Response.error();
      })
    );
    return;
  }

  event.respondWith(
    fetch(request).catch(async () => (await caches.match(request)) || Response.error())
  );
});
