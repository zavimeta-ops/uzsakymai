/* Programėlė atsidaro ir be interneto: puslapis ir Firebase biblioteka laikomi telefone. Duomenys čia nesaugomi. */
const C='tapp-v3';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k!=C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET')return;
 if(u.origin==location.origin){e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{/* versijos patikros (?v=…) nelaikomos – kitaip kas 30 min. kauptųsi po naują kopiją */if(r.ok&&!u.search){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))}
 else if(u.hostname=='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/')){e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r})))}});
