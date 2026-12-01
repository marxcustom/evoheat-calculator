const CACHE = "evoheat-narellan-v2";
// This app only deletes caches from its own namespace, so it never removes another app's cache.
const PREFIX = "evoheat-narellan-";
const CORE = ["./", "index.html", "app.js", "app.css", "manifest.webmanifest"];
const STATIC = ["icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png", "img/force-ai.png", "img/active-heater.png", "img/narellan-logo.png", "img/pools/astoria.jpg", "img/pools/atlantis.jpg", "img/pools/bliss-6-png.avif", "img/pools/bliss-7-4x.png", "img/pools/bliss-8-4x.png", "img/pools/eden-1-1.png", "img/pools/eden-1.png", "img/pools/grandeur-jpg.webp", "img/pools/measurement-pool-range-image.png", "img/pools/nirvana-6-3.jpg", "img/pools/oasis.png", "img/pools/panama-jpg.webp", "img/pools/pinto-plus.png", "img/pools/pinto.png", "img/pools/serene-slimline-6.png", "img/pools/serene.png", "img/pools/symphony.jpg", "img/pools/wireframe-topside-bliss.png", "img/pools/wireframe-topside-eden-slimline.png", "img/pools/wireframe-topside-princess-spa-6.png", "img/pools/wireframe-topside-princess.png", "img/pools/wireframe-topside-rockpool-7.png", "img/pools/wireframe-topside-rockpool-9-1.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.concat(STATIC).map((u) =>
    fetch(new Request(u, { cache: "reload" })).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return c.put(u, r); })
  ))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  const ready = caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim());
  e.waitUntil(ready);
  ready.then(() => new Promise((r) => setTimeout(r, 50))).then(() => self.clients.matchAll({ type: "window" }))
    .then((cs) => Promise.all(cs.map((c) => c.navigate(c.url).catch(() => null))));
});
const scopePath = new URL(self.registration.scope).pathname;
const isCore = (req, url) => {
  if (req.mode === "navigate") return true;
  const rel = url.pathname.startsWith(scopePath) ? url.pathname.slice(scopePath.length) : url.pathname;
  return rel === "" || rel === "index.html" || rel === "app.js" || rel === "app.css" || rel === "manifest.webmanifest" || rel === "sw.js";
};
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (isCore(req, url)) {
    e.respondWith(fetch(req.url, { cache: "no-store" }).then((r) => {
      if (r.ok) { const cp = r.clone(); const key = req.mode === "navigate" ? "index.html" : url.pathname.slice(scopePath.length) || "./"; caches.open(CACHE).then((c) => c.put(key, cp)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html"))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; })));
});
