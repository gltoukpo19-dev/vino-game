/* VINO Game – service worker (PWA).
 * Mise en cache du shell et des ressources statiques.
 * Les appels API (/api/*) et l'espace administrateur (/admin) ne sont JAMAIS mis en cache :
 * les données de jeu restent toujours synchronisées avec le serveur. */
const CACHE = "vino-game-v1";
const SHELL = ["/", "/rejoindre", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;

  const cacheable =
    req.destination === "document" ||
    req.destination === "style" ||
    req.destination === "script" ||
    req.destination === "image" ||
    url.pathname.startsWith("/_next/static") ||
    url.pathname.startsWith("/icons");

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && cacheable) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("/"))),
  );
});
