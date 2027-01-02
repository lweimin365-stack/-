const {webkit,chromium,devices}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),crypto=require('node:crypto');
process.chdir(__dirname);
const folder='../output/iPhone/web/',html=fs.readFileSync(folder+'index.html','utf8'),native=JSON.parse(fs.readFileSync('build/iphone-offline.json','utf8')),body=fs.readFileSync('build/iphone-import.js','utf8');
const sha=new Function('Data',body.slice(body.indexOf('function sha256'),body.indexOf('async function alertBox'))+';return sha256')({fromString:s=>({getBytes:()=>Buffer.from(s),toBase64String:()=>Buffer.from(s).toString('base64')})});
assert.ok(body.includes(sha(fs.readFileSync('build/iphone-offline.json','utf8'))));console.log('import checksum verified');
const server=http.createServer((q,r)=>{
 const url=q.url.split('?')[0].slice(1)||'index.html';
 if(!/^(index\.html|sw\.js|app\.webmanifest|[\w-]+\.png|print\/(?:v\d+|iot-all)\.pdf)$/.test(url)){r.writeHead(404);r.end();return}
 r.writeHead(200,{'Content-Type':url.endsWith('.js')?'text/javascript':url.endsWith('html')?'text/html; charset=utf-8':url.endsWith('pdf')?'application/pdf':url.endsWith('png')?'image/png':'application/manifest+json'});r.end(fs.readFileSync(folder+url));
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port+'/';
 for(let engine of [webkit,chromium]){
 let web=engine===webkit;
 const browser=await engine.launch(web?{}:{channel:'msedge'});
 try{
 const context=await browser.newContext({...devices['iPhone 13'],deviceScaleFactor:1,locale:'zh-CN',acceptDownloads:true});
 const p=await context.newPage();p.setDefaultTimeout(8700);const errors=[];
 p.on('pageerror',e=>{console.log('JS:',e.message.slice(0,180));errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log('Console',m.text().slice(0,200))});
 const tap=async a=>p.locator(':is(#layout:not([inert]),#panel:not([hidden]),#aiLayer:not([hidden]),#labLayer:not([hidden]),#studySheet) [data-action="'+a+'"]:visible').first().click();
 const back=()=>p.evaluate(()=>window.goBack());
 const shot=s=>p.screenshot({path:'build/iphone-'+s+'.png'});
 const course=async(id,size)=>{await tap('course:'+id);await p.waitForFunction(n=>bank.questions.length===n,size)};
 await p.goto(url);await p.waitForSelector('.hero');await shot(web?'webkit':'edge');
 console.log(engine.name(),await p.innerText('#iPhoneStatus'));
 if(!web){
  await p.waitForFunction(()=>document.querySelector('#iPhoneStatus').textContent.includes('已就绪'),null,{timeout:60000});
  await p.reload();await context.setOffline(true);await p.reload();await p.waitForSelector('.hero');
  await course('os',110);await course('iot',126);await tap('tab:paper');await tap('start:v:1');assert.equal(await p.locator('[data-action^=multiChoice]').count(),6);await back();await back();await course('db',345);
  let sizes=await p.evaluate(async()=>Promise.all(Array.from({length:35},async(_,i)=>(await(await fetch('./print/v'+(i+1)+'.pdf')).blob()).size)));
  assert.ok(sizes.every(s=>s>100000));assert.ok(await p.evaluate(async()=>(await(await fetch('./print/iot-all.pdf')).blob()).size>1000000));await context.setOffline(false);console.log('offline DB/OS/IoT + 36 PDFs OK')
 }
 await tap('labHome');await tap('sqlOpen');await p.waitForFunction(()=>!document.querySelector('[data-action="sqlRun"]').disabled||document.querySelector('.sqlErr'));
 if(await p.locator('.sqlErr').count())throw Error(await p.innerText('#sqlOutput'));
 await p.fill('#sqlInput','SELECT 14*3 AS 验证;');await tap('sqlRun');await p.waitForFunction(()=>document.querySelector('#sqlOutput').textContent.includes('42'));if(web)await shot('sql');await back();await back();
 await tap('tab:paper');await tap('start:v:1');await tap('star');await back();await tap('tab:home');
 await course('os',110);await tap('tab:paper');await tap('recall:4');await tap('recMask');assert.equal(await p.locator('.recCover').count(),52);await back();
 await tap('start:k:4');await tap('labOpen:os4q1');await p.selectOption('#osMode','1');await tap('osRun');assert.match(await p.innerText('#osOut'),/平均周转 65/);await tap('osSave');
 await p.waitForSelector('#labToggle');await tap('labPlay');await p.waitForTimeout(420);await tap('labPlay');assert.ok(await p.evaluate(()=>+document.querySelector('#labSeek').value>0));await tap('labStep:1');await back();await back();
 await tap('film:os4q1');await tap('studioMode:deck');await tap('filmLocal');await tap('studioExport');await p.waitForSelector('.appleSheet a[download]');assert.match(await p.locator('.appleSheet a').getAttribute('download'),/pptx/);
 await p.locator('.closeApple').click();await p.reload();await tap('labHistory');await p.waitForSelector('.labRow');await back();
 await p.setViewportSize({width:320,height:650});await tap('tab:paper');await tap('start:v:4');
 let wide=await p.evaluate(()=>{
   let bad=[];for(let i=0;i<52;i++){
    document.querySelector('[data-action="reveal"]').click();
    if(document.documentElement.scrollWidth>innerWidth+2)bad.push(i+1);
    if(i!==51)document.querySelector('[data-action="next"]').click()
   }return bad
 });
 assert.deepEqual(wide,[]);await back();await tap('tab:home');await course('db',345);
 await p.setViewportSize({width:390,height:844});
 await p.evaluate(()=>{const original=window.fetch;window.fetch=async function(url,init){
  if(!String(url).startsWith('https://example.invalid/'))return original.apply(this,arguments);
  if(url!=='https://example.invalid/v1/chat/completions'||init.headers.Authorization!=='Bearer mock-only'||JSON.parse(init.body).model!=='test-model')throw Error('fixture');
  return new Response(JSON.stringify({choices:[{message:{content:'主码用来标识一行。\\n【标签】主码复习【速记】主码唯一标识元组。'}}]}),{headers:{'Content-Type':'application/json'}})
 }});
 await tap('api');await p.selectOption('#aiProvider','custom');await p.fill('#aiAddress','https://example.invalid/v1');await p.fill('#aiModel','test-model');await p.fill('#aiKey','mock-only');await tap('aiSave');await tap('tutor');await p.fill('#aiQuestion','主码？');await tap('aiSend');await p.waitForFunction(()=>document.querySelector('#aiLayer').textContent.includes('主码用来')||document.querySelector('.aiError'));
 assert.match(await p.innerText('#aiLayer'),/主码用来/);await back();
 assert.ok(!await p.evaluate(()=>JSON.stringify(localStorage).includes('mock-only')));
 console.log('bank, SQL, memories, simulation playback, PPT, AI mock and narrow layout passed');
 if(web){
  await p.route('http://10.0.0.9/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await p.goto('http://10.0.0.9/path/');await p.waitForSelector('.hero');await shot('lan');
  await tap('api');assert.equal(await p.locator('#aiKey').count(),0);await tap('phoneHelp');await shot('help');
  let state={values:{'study.subject':'os'},os:{notes:[],labs:[]},db:{notes:[],labs:[]}};
  const render=()=>native.page.replace('<!--PHONE_DATA-->',()=>'<meta name="study-phone" content="'+encodeURIComponent(JSON.stringify({state,cfg:{saved:false}}))+'">');
  const messages=()=>p.evaluate(()=>new Promise(resolve=>window.studyNext(s=>resolve(JSON.parse(s)))));
  await p.unroute('http://10.0.0.9/**');await p.route('http://10.0.0.9/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:render()}));
  await p.goto('http://10.0.0.9/native');await p.waitForSelector('.hero');await shot('native');
  await tap('tab:paper');await tap('start:v:4');await tap('answer:D');await back();await tap('tab:home');
  let events=await messages();state=JSON.parse(events.filter(x=>x.kind==='state').pop().data);
  assert.ok(JSON.parse(state.values['cn.studydeck.os.1']).record.os1q1);
  await p.reload();assert.match(await p.innerText('.hero'),/1 \/ 110/);
  await tap('tab:paper');await tap('recall:4');await tap('recOutput');await tap('recPdf');let print=await messages();assert.ok(print.some(x=>x.kind==='pdf'&&x.v===14));await back();await tap('tab:home');
  await tap('course:db');events=await messages();assert.ok(events.find(x=>x.kind==='reload'));
  console.log('LAN guide, native data bridge, state changes and PDF request passed')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
 }
})().catch(e=>{console.log(String(e.stack).slice(0,950));process.exitCode=1}).finally(()=>server.close());
