// Offline: bewaart de app op het apparaat. Verhoog VERSIE na elke update op GitHub (niet verplicht: online haalt de app altijd de nieuwste bestanden).
const VERSIE='ski-app-v3',RUN='ski-app-extern';
const KERN=['./','index.html','app.js','inhoud.js','ski3d.js','skier-mesh.js','houding.js','video.js','spoor-data.js','spoor.js','three.min.js','manifest.webmanifest','icon-192.png','icon-512.png'];
const EXTERN=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSIE).then(c=>c.addAll(KERN)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==VERSIE&&n!==RUN).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url);
 if(u.origin===location.origin){
  // eigen bestanden: eerst internet (dan altijd de nieuwste versie), na 4 seconden of zonder internet de bewaarde versie
  e.respondWith((async()=>{const c=await caches.open(VERSIE),net=fetch(q).then(r=>{if(r.ok)c.put(q,r.clone());return r});
   try{return await Promise.race([net,new Promise((_,f)=>setTimeout(f,4000))])}catch(x){const m=await c.match(q,{ignoreSearch:true})||(q.mode==='navigate'?await c.match('./'):null);return m||net}})());return}
 if(EXTERN.includes(u.hostname))e.respondWith((async()=>{const c=await caches.open(RUN),m=await c.match(q);if(m)return m;const r=await fetch(q);if(r.ok||r.type==='opaque')c.put(q,r.clone());return r})())});
