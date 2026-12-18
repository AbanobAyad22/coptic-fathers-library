const CACHE = "fathers-v4";
const OFFLINE_URLS = ["/", "/bible", "/fathers"];

self.addEventListener("install", (event) => {
  // Best effort: a failed page must not block installing the worker.
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.allSettled(OFFLINE_URLS.map((u) => cache.add(u)))),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first: pages are server-rendered and must stay fresh; the cache is only an offline fallback.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/")
  )
    return;
  const isHtml = (request.headers.get("accept") ?? "").includes("text/html");
  const isBibleData = url.pathname.startsWith("/_serverFn/");

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (
          response.ok &&
          (request.mode === "navigate" ||
            isHtml ||
            isBibleData ||
            /\.(css|js|svg|png|woff2?)$/.test(url.pathname))
        ) {
          const copy = response.clone();
          void caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then((hit) => hit ?? caches.match("/"))),
  );
});
