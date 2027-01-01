const name='techplace-v318-1'
const files=['./','./index.html','./storage.js','./mania.js','./mania.css','./sections.webp', './parcel317.webp','./day315.webp','./gears.webp','./devices.webp','./icon.png','./apple-touch-icon.png','./icon192.png','./icon512.png','./app.webmanifest']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(name)
 for(const path of files){
  const res=await fetch(path,{cache:'reload'})
  if(!res.ok||res.redirected)throw Error('Falha em '+path)
  await cache.put(path,res)
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('techplace-v')&&key!==name)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return
 e.respondWith(caches.open(name).then(async cache=>(await cache.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
