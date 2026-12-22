/* ELF 2.0 service worker — scoped to /v2/ only. Network-first so fixes
   land immediately; cache is the offline fallback. Never touches classic ELF. */
var CACHE='elf2-v2.4.31';
var SHELL=['./','./index.html','./accessible.html','./design-preview.html',
 './design-tokens.css','./design-system.css','./components.css','./animations.css',
 './responsive.css','./accessibility.css','./theme.js','./navigation.js','./app.js',
 './phase2.css','./phase2.js','./guidance.js','./master.js','./violations-data.js','./favicon.svg','./manifest.webmanifest','./site-config.json','../app/brain.js'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(k){return k.indexOf('elf2-')===0&&k!==CACHE?caches.delete(k):null;}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(function(r){
    var copy=r.clone();
    caches.open(CACHE).then(function(c){c.put(e.request,copy);});
    return r;
  }).catch(function(){return caches.match(e.request,{ignoreSearch:true});}));
});
