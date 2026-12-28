/* Profession ELFs offline shell. Deletes ONLY profession-elf-* caches. */
var CACHE='profession-elf-v3';
var SHELL=['./','index.html','elf.html','original.html','style.css','data.js','app.js','accessible.html','accessible.txt','singularity-registry.json','database.html','database-original.html','db.js'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.filter(function(k){return k.indexOf('profession-elf-')===0&&k!==CACHE;}).map(function(k){return caches.delete(k);}));}));});
self.addEventListener('fetch',function(e){if(e.request.method!=='GET')return;if(new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(function(r){var copy=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy);});return r;}).catch(function(){return caches.match(e.request,{ignoreSearch:true});}));});
