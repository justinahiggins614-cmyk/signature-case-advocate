/* ELF offline: caches ELF shell only. Deletes ONLY elf-* caches (origin-safe). */
var CACHE='elf-v134';
var SHELL=['./','index.html','system.html','chat.js','cloud.js','trust.js','app/brain.js','how-to-use.txt','api.json','llms.txt','accessible.html','accessible.txt','style.css','app.js','secretary.js','recorder.js','tools.js','engine.js','violations.js','upgrade.js','v2spec.js','contacts.js','research.js','media.js','master10.js','originals.js','tracks.js','layers.js','ease.js','board.js','casefile.js','press.js','copilot.js','email.js','chatactions.js','levels18.js','simulations.js','routes.js','favicon.svg','manifest.webmanifest','ui.js','README.md','DESIGN-SPEC.md','professions/','professions/index.html','professions/elf.html','professions/style.css','professions/data.js','professions/app.js','professions/accessible.html','professions/accessible.txt'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(keys){
 return Promise.all(keys.filter(function(k){return k.indexOf('elf-')===0&&k!==CACHE;}).map(function(k){return caches.delete(k);}));}));});
self.addEventListener('message',function(e){if(e.data==='elf-skip-waiting')self.skipWaiting();});
self.addEventListener('fetch',function(e){if(e.request.method!=='GET')return;if(new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(function(r){var copy=r.clone();
  caches.open(CACHE).then(function(c){c.put(e.request,copy);});return r;
 }).catch(function(){return caches.match(e.request,{ignoreSearch:true});}));});
