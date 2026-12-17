// Offline cache for The Ladder only. Version is stamped by src/build.mjs.
const CACHE = "ladder-efc7be4abc";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./fonts/barlow-condensed-latin-600-normal.woff2", "./fonts/barlow-latin-400-normal.woff2", "./fonts/barlow-latin-600-normal.woff2"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("ladder-") && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const q = e.request; if (q.method !== "GET" || new URL(q.url).origin !== location.origin) return;
  if (q.mode === "navigate") return e.respondWith(fetch(q, { cache: "no-store" }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(x => x.put("./index.html", c))); } return r; }).catch(() => caches.match("./index.html")));
  e.respondWith(caches.match(q).then(h => h || fetch(q)));
});
