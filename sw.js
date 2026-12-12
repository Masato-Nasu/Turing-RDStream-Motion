const CACHE_NAME='turing-rdstream-motion-v0.3.10-pwa2-security';
const scope=new URL(self.registration.scope);
const root=scope.href;
const scripts=['style.css','boot.js','pwa.js','zip.js','app.js','worker.js','tables.js','transform.js','organic.js','core.js','motion-payload.js','apng.js','transport.js'];
const fixed=['manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png'];
const assets=[root,...scripts.map(x=>new URL(x+'?v=0.3.10',scope).href),...fixed.map(x=>new URL(x,scope).href)];
const allowed=new Set(assets);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE_NAME);
 for(const url of assets){
  const response=await fetch(new Request(url,{cache:'reload',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'}));
  if(!response.ok||response.redirected||((response.headers.get('content-type')||'').includes('text/html')!==(url===root)))throw Error('App asset unavailable');
  await cache.put(url,response);
 }
 // Do not interrupt an ongoing encoding or decoding operation.
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('turing-rdstream-motion-')&&key!==CACHE_NAME)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||request.headers.has('Authorization')||url.origin!==scope.origin)return;
 if(request.mode==='navigate'){
  if(url.pathname!==scope.pathname&&url.pathname!==new URL('index.html',scope).pathname)return;
  event.respondWith((async()=>{try{return await fetch(request,{cache:'no-store'})}catch{return (await (await caches.open(CACHE_NAME)).match(root))||Response.error()}})());return;
 }
 if(!allowed.has(url.href))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE_NAME);return (await cache.match(url.href))||fetch(request)})());
});
