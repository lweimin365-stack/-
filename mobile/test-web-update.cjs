// Optional arg: a Git revision of the four-course Pages branch, e.g. b5c61d1.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), http=require('node:http'), fs=require('node:fs');
const {execFileSync}=require('node:child_process');
process.chdir(__dirname);
const root='../output/iPhone/web/',rev=process.argv[2];
const old=name=>execFileSync('git',['show',rev+':'+name],{maxBuffer:24*1024*1024});
const prevHtml=rev?old('index.html'):Buffer.from('<meta charset="utf-8"><h1>数据库原理</h1><nav class="courses"><button>数据库</button><button>操作系统</button><button>单片机</button><button>计算机网络</button></nav><script>navigator.serviceWorker.register("./sw.js")</script>');
const prevWorker=rev?old('sw.js'):Buffer.from("self.addEventListener('install',e=>e.waitUntil(caches.open('study-ios-60709a8df4a925').then(box=>box.add('./index.html'))));self.addEventListener('activate',e=>e.waitUntil(clients.claim()));self.addEventListener('fetch',e=>{if(new URL(e.request.url).pathname==='/app/')e.respondWith(caches.match('./index.html'))})");
let current=false,fail=true,workers=0;
const server=http.createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname.slice('/app/'.length)||'index.html';
 if(!/^(?:index\.html|study-116\.html|sw\.js|app\.webmanifest|[\w-]+\.png|print\/(?:v\d+|iot-all)\.pdf)$/.test(path)){
  res.writeHead(404);return res.end()
 }
 if(fail&&path==='print/v35.pdf'){res.writeHead(503);return res.end()}
 if(path==='sw.js')workers++;
 const file=path==='study-116.html'?'index.html':path;
 const data=(!current&&path==='index.html')?prevHtml:(!current&&path==='sw.js')?prevWorker:fs.readFileSync(root+file);
 res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('html')?'text/html; charset=utf-8':file.endsWith('pdf')?'application/pdf':file.endsWith('png')?'image/png':'application/manifest+json','Cache-Control':'no-store'});res.end(data)
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const base='http://127.0.0.1:'+server.address().port+'/app/';
 const browser=await chromium.launch({channel:'msedge'});
 try{
  const c=await browser.newContext({viewport:{width:1463,height:842},locale:'zh-CN'});
  const p=await c.newPage();p.setDefaultTimeout(20000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.evaluate(()=>localStorage.setItem('study.test.keep','笔记'));
  await p.goto(base+'?course=iot&v=116');await p.waitForSelector('.courses');
  assert.equal(await p.locator('.courses button').count(),4);
  assert.equal(await p.locator('h1').first().innerText(),'数据库原理');
  console.log('Reproduced four-course cached home for ?course=iot');
  current=true;
  await p.goto(base+'study-116.html?course=iot');
  await p.waitForSelector('.iotPriority');assert.equal(await p.locator('.courses button').count(),5);
  assert.equal(await p.locator('h1').first().innerText(),'物联网通信技术');
  await p.waitForFunction(()=>document.getElementById('iPhoneStatus').innerText.includes('附件待补全'));
  assert.equal(await p.evaluate(()=>localStorage.getItem('study.test.keep')),'笔记');
  await c.setOffline(true);
  for(const entry of ['?course=iot','study-116.html?course=iot']){
   await p.goto(base+entry);
   await p.locator('.iotPriority [data-action="start:v:10"]').click();
   assert.match(await p.locator('h1').first().innerText(),/1\s*\/\s*40/);
  }
  console.log('Offline practice and new entry work even while v35.pdf returns 503');
  await p.locator('[data-action="back"]:visible').first().click();
  fail=false;await c.setOffline(false);
  await p.waitForFunction(()=>document.getElementById('iPhoneStatus').innerText.includes('离线题库已就绪'));
  await c.setOffline(true);
  assert.equal(await p.evaluate(async()=> (await fetch('./print/v35.pdf',{headers:{Range:'bytes=0-3'}})).text()),'%PDF');
  assert.equal(await p.evaluate(()=>localStorage.getItem('study.test.keep')),'笔记');
  assert.deepEqual(errors,[]);console.log('PDF retry, offline range and local storage passed. Worker requests',workers);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1}).finally(()=>server.close());
