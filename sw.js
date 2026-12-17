/* ELF offline mode: caches the app shell so the site opens without a connection.
   Case data stays on-device (localStorage/export); nothing is sent anywhere. */
var CACHE='elf-v4';
var SHELL=['./','index.html','system.html','chat.js','how-to-use.txt','accessible.html','style.css','app.js','secretary.js','recorder.js','tools.js','engine.js','violations.js','ui.js','README.md','DESIGN-SPEC.md'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(keys){
 return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));}));});
self.addEventListener('fetch',function(e){if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).then(function(r){var copy=r.clone();
  caches.open(CACHE).then(function(c){c.put(e.request,copy);});return r;
 }).catch(function(){return caches.match(e.request,{ignoreSearch:true});}));});
