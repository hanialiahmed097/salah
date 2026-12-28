const V='salah-v1.1.2';
const CORE=['./','index.html','styles.css?v=1.1.1','fonts.css','app.js?v=1.1.2','styles.css','app.js','adhan.umd.min.js','manifest.webmanifest',
 'data/parts.json','data/surahs.json','data/duas.json','data/adhan.json','data/adhkar.json','icons/icon-192.png','icons/icon-512.png'];
const JUZ=Array.from({length:30},(_,i)=>`data/juz/${String(i+1).padStart(2,'0')}.json`);
const FONT=['fonts/sch-0.woff2','fonts/sch-1.woff2','fonts/sch-2.woff2'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.concat(JUZ).concat(FONT)).catch(()=>c.addAll(CORE))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{
    const copy=res.clone();
    if(res.ok&&new URL(req.url).origin===location.origin)caches.open(V).then(c=>c.put(req,copy));
    return res;
  }).catch(()=>caches.match('index.html'))));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window'}).then(cs=>{
    for(const c of cs){if('focus' in c)return c.focus();}
    if(clients.openWindow)return clients.openWindow('./');
  }));
});
