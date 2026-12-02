// Retires the SA Pool Building app. It does not cache anything and does not register itself again.
// evoheat-active-i-pro is a different app and is left alone.
const isRetired = (name) => name.startsWith("evoheat-active-") && !name.startsWith("evoheat-active-i-pro");

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(isRetired).map((key) => caches.delete(key)));
    const windows = await self.clients.matchAll({ type: "window" });
    await self.registration.unregister();
    await Promise.all(windows.map((client) => client.navigate(client.url)));
  })());
});
