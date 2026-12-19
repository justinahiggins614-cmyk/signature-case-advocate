/* ELF app offline: network-first so the phone always gets the newest ELF when online; cache is only the offline fallback. Deletes ONLY app-* caches (origin-safe). */
const C='app-v6-network-first';
const SHELL=['index.html','manifest.webmanifest','icon.svg','brain.js','../cloud.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.indexOf('app-')===0&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;if(new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy));return r;})
 .catch(()=>caches.match(e.request,{ignoreSearch:true})));});
