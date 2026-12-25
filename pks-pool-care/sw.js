// Retires the PK's Pool Care app. The notice is stored as evoheat-pks-pool-care-v3.
// Older caches in this app's namespace are deleted. Other apps are left alone.
const CACHE = "evoheat-pks-pool-care-v3";
const PREFIX = "evoheat-pks-pool-care-";
const NOTICE = ["./","index.html","img/pks-pool-care-logo.jpg"];

self.addEventListener("install",(event)=>{
  event.waitUntil(caches.open(CACHE).then((cache)=>cache.addAll(NOTICE)).then(()=>self.skipWaiting()));
});

self.addEventListener("activate",(event)=>{
  event.waitUntil((async()=>{
    const keys = await caches.keys();
    await Promise.all(keys.filter((name)=>name.startsWith(PREFIX)&&name!==CACHE).map((name)=>caches.delete(name)));
    await self.clients.claim();
    const windows = await self.clients.matchAll({type:"window"});
    await Promise.all(windows.map((client)=>client.navigate(client.url)));
  })());
});

self.addEventListener("fetch",(event)=>{
  const request = event.request;
  if(request.method!=="GET") return;
  const url = new URL(request.url);
  if(url.origin!==self.location.origin) return;
  event.respondWith((async()=>{
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(request);
      if(fresh.ok) cache.put(request.mode==="navigate"?"index.html":request,fresh.clone());
      return fresh;
    } catch(error) {
      const hit = request.mode==="navigate" ? await cache.match("index.html") : await cache.match(request);
      if(hit) return hit;
      throw error;
    }
  })());
});
