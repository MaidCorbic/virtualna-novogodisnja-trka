/* Network-first shell: never flash stale CSS/JS after a refresh. */
const CACHE_NAME = "vnt-offline-shell-v4";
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

  const isStaticAsset = /\.(css|js|json|svg|woff2?|png|jpe?g|webp)$/i.test(url.pathname);

  // HTML and static assets use the network first. A cached copy is used only
  // when the network is unavailable, and query strings remain part of the key.
  if (request.mode === "navigate" || isStaticAsset) {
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
        if (request.mode === "navigate") {
          return (await caches.match("./index.html")) || (await caches.match("./"));
        }
        return Response.error();
      })
    );
    return;
  }

  // Other same-origin GET requests retain normal network-first behaviour too.
  event.respondWith(
    fetch(request).catch(async () => (await caches.match(request)) || Response.error())
  );
});
