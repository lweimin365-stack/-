const NAME='study-ios-0144519c92565f';
const FILES=["index.html","app.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png","print/v1.pdf","print/v2.pdf","print/v3.pdf","print/v4.pdf","print/v5.pdf","print/v6.pdf","print/v7.pdf","print/v8.pdf","print/v9.pdf","print/v10.pdf","print/v11.pdf","print/v12.pdf","print/v13.pdf","print/v14.pdf","print/v15.pdf","print/v16.pdf","print/v17.pdf","print/v18.pdf","print/v19.pdf","print/v20.pdf","print/v21.pdf","print/v22.pdf","print/v23.pdf","print/v24.pdf","print/v25.pdf","print/v26.pdf","print/v27.pdf","print/v28.pdf","print/v29.pdf","print/v30.pdf","print/v31.pdf","print/v32.pdf","print/v33.pdf","print/v34.pdf","print/v35.pdf","print/iot-all.pdf"];
const urls=FILES.map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const box=await caches.open(NAME);
 try{await box.addAll(urls.map(url=>new Request(url,{cache:'reload'})));await self.skipWaiting()}
 catch(error){await caches.delete(NAME);throw error}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('study-ios-')&&key!==NAME)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const u=new URL(req.url);if(u.origin!==location.origin)return;
 u.hash='';u.search='';
 const key=u.href===self.registration.scope?urls[0]:u.href;
 if(!urls.includes(key))return;
 e.respondWith((async()=>{
  const box=await caches.open(NAME),hit=await box.match(key);
  if(!hit)return fetch(req);
  const range=req.headers.get('range');
  if(!range)return hit;
  const match=/^bytes=(\d+)-(\d*)$/i.exec(range);
  if(!match)return hit;
  const data=await hit.arrayBuffer(),start=Number(match[1]),end=match[2]?Math.min(data.byteLength-1,Number(match[2])):data.byteLength-1;
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.byteLength}});
  return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+data.byteLength,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Type':hit.headers.get('Content-Type')||'application/pdf'}})
 })())
});
