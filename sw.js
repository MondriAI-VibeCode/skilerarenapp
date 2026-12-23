// Offline: bewaart de app op het apparaat. Verhoog VERSIE na elke update op GitHub (niet verplicht: online haalt de app altijd de nieuwste bestanden).
const VERSIE='ski-app-v5',RUN='ski-app-extern';
const KERN=['./','index.html','app.js','inhoud.js','ski3d.js','skier-mesh.js','houding.js','video.js','spoor-data.js','spoor.js','three.min.js','manifest.webmanifest','icon-192.png','icon-512.png'];
const EXTERN=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSIE).then(c=>c.addAll(KERN)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==VERSIE&&n!==RUN).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url);
 if(u.origin===location.origin){
  // eigen bestanden: eerst internet. Traag internet: alleen precies dezelfde versie uit de opslag, anders wachten.
  // Een oudere versie alleen zonder internet, zodat oude en nieuwe bestanden nooit door elkaar lopen.
  e.respondWith((async()=>{const c=await caches.open(VERSIE),net=fetch(q).then(r=>{if(r.ok)c.put(q,r.clone());return r}),
   oud=async()=>await c.match(q,{ignoreSearch:true})||(q.mode==='navigate'?await c.match('./'):null);
   try{return await Promise.race([net,new Promise((_,f)=>setTimeout(()=>f('traag'),6000))])}
   catch(x){if(x==='traag'){const m=await c.match(q);if(m&&q.mode!=='navigate')return m;try{return await net}catch(y){}}return await oud()||Response.error()}})());return}
 if(EXTERN.includes(u.hostname))e.respondWith((async()=>{const c=await caches.open(RUN),m=await c.match(q);if(m)return m;const r=await fetch(q);if(r.ok||r.type==='opaque')c.put(q,r.clone());return r})())});
