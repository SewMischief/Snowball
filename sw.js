const C='snowball-v81',F=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','three.min.js','camera-controls.module.min.js','link.js','backup.js'];
// GitHub lets browsers keep files for 10 minutes, so a new version asks for fresh ones.
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('snowball-')&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
const put=(q,res)=>{if(res&&res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(q,cp))}return res};
// Wi-Fi that is connected but passes nothing along (a car, a hotel) never answers and never fails: after 4 seconds the saved game opens
const page=async q=>{const net=fetch(q.url,{cache:'no-cache',redirect:'manual'}).then(r=>put(q,r)),kept=()=>caches.match(q).then(r=>r||caches.match('index.html'));net.catch(()=>{});
 try{return await Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))])}catch(e){return await kept()||net}};
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||q.url.endsWith('/sw.js'))return; // sw.js is how the game asks which version is newest, so it always comes from the internet
 // Pages: try the network first so new versions show up, fall back to the cache offline.
 if(q.mode==='navigate'){e.respondWith(page(q));return}
 e.respondWith(caches.match(q).then(r=>r||fetch(q).then(res=>put(q,res))))});
