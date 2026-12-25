// offline copy of the app; recordings are streamed unless the reader saved them
const V='app-6432bc947c01',N=4,SHELL=["au/xb.mp3", "au/xj.mp3", "au/xl.mp3", "au/xm.mp3", "bersih.js", "bm.woff2", "contoh2.mp3", "coverD.webp", "frameD.webp", "h/0.woff2", "h/1.woff2", "h/2.woff2", "h/3.woff2", "h/4.woff2", "h/5.woff2", "h/6.woff2", "h/7.woff2", "h/8.woff2", "h/9.woff2", "headD.webp", "i180.png", "i192.png", "i512.png", "idx.json", "im512.png", "index.html", "khat.png", "manifest.webmanifest", "ornd.webp", "pembetulan-tafsir.html", "ring.webp", "sn.woff2", "tafsir-ms.json"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(async()=>{for(const k of await caches.keys())if(k.startsWith('app-')&&k!==V&&!await (await caches.open(k)).match('_n'))return self.skipWaiting();}).then(async()=>(await caches.open(V)).put('_n',new Response(''+N)))));   // copies older than the update bar move over at once; later ones wait for the reader
self.addEventListener('message',e=>{if(e.data==='guna')self.skipWaiting();});
async function beri(){const r=await fetch('versi.json',{cache:'no-store'}),d=await r.json();if(!(d.n>N))return;const c=await caches.open('beri'),k=await c.match('n');if(k&&+await k.text()>=d.n)return;
  await self.registration.showNotification('Mushaf Waqaf: versi '+d.v+' sudah ada',{body:(d.baharu?.[0]||'')+'\nTekan untuk kemas kini · Tap to update',icon:'i192.png',tag:'versi'});await c.put('n',new Response(''+d.n));}
self.addEventListener('periodicsync',e=>{if(e.tag==='versi')e.waitUntil(beri());});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(L=>L[0]?L[0].focus():self.clients.openWindow('./')));});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('app-')&&k!==V)await caches.delete(k);const h=await caches.open('halaman'),d=await h.match('_v');if(!d||await d.text()!=='1bbde3679363'){for(const r of await h.keys())await h.delete(r);await h.put('_v',new Response('1bbde3679363'));}await self.clients.claim();})()));
async function audio(rq){ // saved recording, cut to the asked range
  for(const q of 'bmlj'){if(!await caches.has('audio-'+q))continue;const r=await (await caches.open('audio-'+q)).match(rq.url);if(!r)continue;const b=await r.blob(),m=/bytes=(\d*)-(\d*)/.exec(rq.headers.get('range')||''),H={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Access-Control-Allow-Origin':'*'};
    if(!m)return new Response(b,{headers:{...H,'Content-Length':b.size}});let a=m[1]?+m[1]:b.size-+m[2],z=m[1]&&m[2]?Math.min(+m[2],b.size-1):b.size-1;return new Response(b.slice(a,z+1,'audio/mpeg'),{status:206,headers:{...H,'Content-Range':`bytes ${a}-${z}/${b.size}`,'Content-Length':z-a+1}});}
  return fetch(rq);
}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(u.host==='download.quranicaudio.com'){e.respondWith(audio(e.request));return;}
  if(u.origin!==location.origin||/\.apk$|\/versi\.json$/.test(u.pathname))return;
  if(e.request.headers.has('range')){e.respondWith((async()=>{const r=await caches.match(u.pathname);if(!r)return fetch(e.request);const b=await r.blob(),m=/bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range'))||[0,0,''],z=m[2]?Math.min(+m[2],b.size-1):b.size-1;return new Response(b.slice(+m[1],z+1),{status:206,headers:{'Content-Type':r.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${+m[1]}-${z}/${b.size}`,'Accept-Ranges':'bytes','Content-Length':z+1-m[1]}});})());return;}
  e.respondWith((async()=>{const p=e.request.mode==='navigate'?new URL('index.html',self.registration.scope).href:u.origin+u.pathname,h=await caches.match(p);if(h)return h;const r=await fetch(e.request);if(r.ok&&/\/(f|d|t)\/[^/]+$/.test(u.pathname)){const c=r.clone();caches.open('halaman').then(x=>x.put(p,c));}return r;})());
});
