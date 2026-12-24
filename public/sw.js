const cacheName = "ukteu-v1";
const precache = ["/", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(precache)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== cacheName).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function cacheable(request, url) {
  return request.method === "GET"
    && url.origin === self.location.origin
    && url.pathname !== "/sw.js"
    && !url.pathname.startsWith("/api/")
    && !url.pathname.startsWith("/admin");
}

function put(request, response) {
  if (!response.ok) return;
  const copy = response.clone();
  caches.open(cacheName).then(cache => cache.put(request, copy));
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (!cacheable(request, url)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        put(request, response);
        return response;
      }).catch(() => caches.match(request).then(cached => cached || caches.match("/"))),
    );
    return;
  }

  event.respondWith(
    fetch(request).then(response => {
      put(request, response);
      return response;
    }).catch(() => caches.match(request).then(cached => cached || Response.error())),
  );
});
