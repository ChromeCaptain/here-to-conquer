// Neue Fassung zuerst aus dem Netz, ohne Internet aus dem Zwischenspeicher
const C='htc-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!='GET'||u.origin!=location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(C),still=/\/(img|fonts|lib)\//.test(u.pathname)&&await c.match(e.request);
    if(still)return still;
    try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}
    catch(x){return await c.match(e.request)||Response.error()}
  })());
});
