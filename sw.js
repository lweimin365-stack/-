const NAME='study-ios-797374d909fe0e';
const BUILD='8855b947f302a820';
const FILES=["index.html","app.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png","print/v1.pdf","print/v2.pdf","print/v3.pdf","print/v4.pdf","print/v5.pdf","print/v6.pdf","print/v7.pdf","print/v8.pdf","print/v9.pdf","print/v10.pdf","print/v11.pdf","print/v12.pdf","print/v13.pdf","print/v14.pdf","print/v15.pdf","print/v16.pdf","print/v17.pdf","print/v18.pdf","print/v19.pdf","print/v20.pdf","print/v21.pdf","print/v22.pdf","print/v23.pdf","print/v24.pdf","print/v25.pdf","print/v26.pdf","print/v27.pdf","print/v28.pdf","print/v29.pdf","print/v30.pdf","print/v31.pdf","print/v32.pdf","print/v33.pdf","print/v34.pdf","print/v35.pdf","print/iot-all.pdf"];
const HASHES=["a12aee5936d4c8389d909931db4347bc3b425e9f6f8d06186e55b147998d9d48","4506c4c4f04a3d4cb1b78eb27f26e90e154bc3ab88cd176eb926c0862ae7a058","c359de7db9657c9745725e05e720d4ad428bb4a47b60acd3ff73596387a16980","4fdf8565330bcd678e3eb48052f73dfa6609765c245f389632ab59a16c96d091","dd5540c7b3016be69e6aff2650fdb411e9db839f96255252ce4f34b2d17ae6ac","826ddbaa4dc338bfcbf8bac7e66dc6d212e74fa0ab87342c7f5edb6f7631ab24","204076d484d54692eab3ce0ac07d00553b2771cf8b70d7531066ca15bf0cc2fb","ce1f82b085a1a21f300c03d932fbdf98a15ec96c8a1acb17c0fe8e472bd92e08","7229f34d3b73a76b1a1bf54d157d4c351c22bc9dea8d2b372d37f8107b08a169","c239160c89cdc45b793e27d77b3ef0f059f076043a55195bd56cda1e5ffff757","cb2daa091f706c2c763fd9a6ad1812ff3468a3105ba48d89ab0321b8dc182d6f","339c1f2ce89ad93e66c240904988b1a5798b30632729429adfcdcaa888520acd","6f44c206ccabcfe8136540b59be650db30943e2619d4f9a05b3d45c1a7f8f794","94c827ab5b3fecc35854fbda414a566f85f75487a2813898a6cb4512661882f2","7d83f6da058b14ede858c612b2394dcfa8dce7fa1e117060167d890621b7366b","98eb98dd8e8a0417589bad34ec5f4ed22a2ebd12bd1b3635b8f6c301d54f98f2","d91ce7a045b215ac5c23f179c9d342a9fd3b9f54273a2776b5a33c35b1a81ec1","d52a78c88cb5f2ee632a8448536aaf1774271d62c374ff4111471aa10bc8062c","e64b20c15802d6cfb859782661b276cc7185f201d2462d43fa6b3c55d3e3e486","a42bf7227da2062c2e8b00f505787f8738fe9500f6cae2239521441f06e6aab2","3fc1d2ace63c08a017f2055f179c89b7f880ac725b633acba066e9160386ad4c","1f678333337fabbf30503c39327529384a6ffc795c92b4714bc77fb0e268d6cb","86df0e05c93dbf3fbd488a2f52439dc1beaced767be1e35883fc02910685efec","c8e310746c4576c45b254f269deffc86271834065e0dd016531c10b0df42fa0f","b60e8e4b258946a894a401e1079cad40d1deb40fceeac78b26b8a2a8eedd06bb","d411a74e0759810a62545fb3130545ab30db7037f14fe17d755554c29fa5355d","166fa9aea17a24bb7b401f19c86cdbbbe54a20f900ff012f45ca7ed2d9ec1187","16e79032a603ee0a8c5f3bf4e5b14c86930e0332c8932703e98b10e2ccf15df5","83ba55f4f8cfe355fd06a3ac5b443312950bca2b6b0391b493e6e3e11d9695db","4b83df26ff6cbe103758a87724281e6a7a5cb9d5cd2fb99c142c466f1d4c7c85","7aa87c806db6d03691c41bdd27c459ee18b10f48071e1e464b3e751ba2be9108","3fca92dfc8f0263b3d972d28fb47a63d48511c9c013de7ab2afb9d3f4bcf80b3","a3141b40fcaeb04a71c655a50e1515ff1f8e15bf4fb0bb49a96934ea74eade6d","c403f7d06d8ebb2b54cab452ae5f2890de01191ee0d536f3cf10e5f0e3a89c34","3758c15fda1979997dcc3afa024db7b94a5b4e77218e882bd0f6e8a362a4f049","1e118e6178602e5f97d9ae62503bd6d650648cb014a14ba5fda6bf6cdc67274e","9bafcf440077b4df2e2bca27f32addcc01a661ad315a57f8fadce808878ff715","36aae6c7bc81050a0b897b78eaa1f61306480747085f75fcc5a2f130ec0b805e","34f98da1f97993ba38085867ec1e73edf60ea9ebf1cf367137772cc3f8775eb8","fc1fbf0bbb8df32fc943d10eb06c72e803bc11933655eb2093377971c2c169f9","022c7e3402f5817ee5e0bda50bd74ab65a513f7a3e50b7eda4fa0e6edb2f85a1"];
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
