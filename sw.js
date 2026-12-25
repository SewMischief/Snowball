const C='snowball-v35',F=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','three.min.js','camera-controls.module.min.js','link.js','backup.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('snowball-')&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
const put=(q,res)=>{if(res&&res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(q,cp))}return res};
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;
 // Pages: try the network first so new versions show up, fall back to the cache offline.
 if(q.mode==='navigate'){e.respondWith(fetch(q).then(r=>put(q,r)).catch(()=>caches.match(q).then(r=>r||caches.match('index.html'))));return}
 e.respondWith(caches.match(q).then(r=>r||fetch(q).then(res=>put(q,res))))});
