// Retires the PK's Pool Care app. The notice is stored as evoheat-pks-pool-care-v2.
// Older caches in this app's namespace are deleted. Other apps are left alone.
const CACHE = "evoheat-pks-pool-care-v2";
const PREFIX = "evoheat-pks-pool-care-";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(["./", "index.html", "img/pks-pool-care-logo.jpg"]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
    const windows = await self.clients.matchAll({ type: "window" });
    await self.clients.claim();
    await self.registration.unregister();
    await Promise.all(windows.map((client) => client.navigate(client.url)));
  })());
});
