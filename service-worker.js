// Makes the site work offline. vite.config.js fills in the two values below at build time.
const VERSION = "__VERSION__";
const FILES = "__FILES__";

// Other sites on the same github.io address share this storage, so only touch our own.
const PREFIX = "sempoa-";
const CACHE = PREFIX + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;

  if (request.mode === "navigate") {
    // Online visitors always get the newest page.
    event.respondWith(fetch(request.url, { cache: "no-cache" }).catch(() => caches.match("./", { cacheName: CACHE })));
  } else {
    event.respondWith(caches.match(request, { cacheName: CACHE }).then((saved) => saved ?? fetch(request)));
  }
});
