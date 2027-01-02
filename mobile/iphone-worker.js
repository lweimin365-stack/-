const NAME='study-ios-/*VERSION*/';
const BUILD='/*BUILD*/';
const FILES=/*FILES*/;
const HASHES=/*HASHES*/;
const scope=self.registration.scope;
const urls=FILES.map(f=>new URL(f,scope).href);
const fullEntry=new URL('study-116.html',scope).href;

async function matches(res,i){
 if(!res||res.status!==200)return false;
 const digest=await crypto.subtle.digest('SHA-256',await res.clone().arrayBuffer());
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===HASHES[i]
}
async function download(box,i){
 const url=new URL(urls[i]);
 url.searchParams.set('build',HASHES[i].slice(0,16));
 const response=await fetch(url,{cache:'reload'});
 if(!await matches(response,i))throw new Error('Unexpected file '+FILES[i]);
 await box.put(urls[i],response)
}
// A print file being unavailable must never leave a learner on an older course list.
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const box=await caches.open(NAME);
 await download(box,0);
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));

let preparing;
async function prepare(){
 const box=await caches.open(NAME);
 const old=[];
 for(const key of await caches.keys()){
  if(key===NAME||!/^study-ios-[a-f0-9]{14}$/.test(key))continue;
  const prior=await caches.open(key);
  if(await prior.match(urls[0]))old.push([key,prior])
 }
 const have=new Set((await box.keys()).map(k=>k.url));
 const queue=urls.map((u,i)=>i).filter(i=>i>0&&!have.has(urls[i]));
 let missing=0;
 async function fill(){
  while(queue.length){
   const i=queue.shift();
   try{
    let reused=false;
    for(const [,prior] of old){
     const response=await prior.match(urls[i]);
     if(await matches(response,i)){await box.put(urls[i],response);reused=true;break}
    }
    if(!reused)await download(box,i)
   }catch(_){missing++}
  }
 }
 await Promise.all(Array.from({length:4},fill));
 // An old worker finishing a long download must never remove a newer cache.
 if(!missing&&!self.registration.installing&&!self.registration.waiting){
  const keys=await caches.keys();
  for(const [key] of old)if(keys.indexOf(key)<keys.indexOf(NAME))await caches.delete(key)
 }
 return missing
}
self.addEventListener('message',e=>{
 if(e.data!=='study:prepare'||!e.source)return;
 e.waitUntil((async()=>{
  const report=state=>e.source.postMessage({type:'study:cache',build:BUILD,state});
  report('preparing');
  if(!preparing)preparing=prepare().finally(()=>{preparing=null});
  try{report(await preparing?'partial':'ready')}catch(_){report('partial')}
 })())
});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const u=new URL(req.url);if(u.origin!==location.origin)return;
 u.hash='';u.search='';
 const key=u.href===scope||u.href===fullEntry?urls[0]:u.href;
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
