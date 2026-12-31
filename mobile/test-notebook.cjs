const {chromium,webkit}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const url='https://review.example.invalid/';
const note=String.raw`### 读题先找两个量
- 带宽 W 用 Hz，别忘了把 kHz 换算成 Hz。
- 每个码元有 V 种状态，可以携带 \(\log_2 V\) 比特。

**无噪声信道**的速率上限
\[C=2W\log_2 V\]`;
async function test(engine,web){
 const browser=await engine.launch(web?{}:{channel:'msedge'});
 try{
  const errors=[],requests=[];
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',serviceWorkers:'block'});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('service worker'))errors.push(m.text().slice(0,140))});
  await p.route('**/*',r=>{
   if(r.request().url()===url)return r.fulfill({body:fs.readFileSync(web?'../output/iPhone/web/index.html':'assets/index.html'),contentType:'text/html; charset=utf-8'});
   if(r.request().url()===url+'app.webmanifest')return r.fulfill({body:'{}',contentType:'application/manifest+json'});
   requests.push(r.request().url());return r.abort()
  });
  await p.addInitScript(()=>{
   if(!localStorage.getItem('study.subject'))localStorage.setItem('study.subject','net');
   window.StudyLab={exportNotes:t=>{window.exported=t;return true}}
  });
  const hit=s=>p.locator(s+':visible').first().click();
  const tap=async(...actions)=>{for(const a of actions)await hit('[data-action="'+a+'"]')};
  const back=()=>p.evaluate(()=>window.goBack());
  const done=async()=>{await hit('.nbDone');await p.waitForSelector('#nbLayer',{state:'hidden'})};
  const shot=name=>p.screenshot({path:'build/notebook-'+engine.name()+'-'+name+'.png'});
  const fit=async()=>assert.deepEqual(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#top,#bottom,#nbLayer,.nbSheet,.nbPaper,.nbCard,.nbRec,.recRow,.nbFilters,.matTools')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>x.id||x.className||x.nodeName)),[]);
  const count=async n=>assert.equal(await p.locator('.nbCard').count(),n);
  const write=async(title,body,tag)=>{
   await p.fill('#nbTitle',title);await p.fill('#nbText',body);await tap('nbTag:'+tag);await done()
  };
  await p.goto(url);await tap('tab:notebook','nbNew');await done();
  await p.waitForSelector('.nbEmpty');await count(0);
  await tap('nbNew');await p.selectOption('#nbBind','4');await write('考前再过一遍','为什么拥塞控制和流量控制不能混为一谈？',2);
  await tap('tab:home','chapter:1','nbOpen:c-1');await write('分层模型怎么记','从上到下记住应用层、运输层、网络层、数据链路层和物理层。',0);await back();
  await tap('tab:paper','start:v:1','grid','skip:61');
  await p.fill('#scratch','先把单位换成 Hz');await tap('reveal','nbOpen:q-netq62','nbInsert:draft');
  assert.equal(await p.inputValue('#nbText'),'先把单位换成 Hz');
  await tap('nbInsert:math');assert.match(await p.inputValue('#nbText'),/x\^2/);
  await p.fill('#nbTitle','奈氏准则与码元速率');await p.fill('#nbText',note);await tap('nbTag:1','nbTag:0');await fit();
  await tap('nbPreview');assert.equal(await p.locator('#nbPreview .katex').count(),2);await done();
  assert.ok(await p.locator('#solution').isVisible());assert.equal(await p.inputValue('#scratch'),'先把单位换成 Hz');
  await p.evaluate(()=>{
   window.cmds=[];
   window.StudyTutor={config:()=>JSON.stringify({saved:true,address:'https://example.invalid/v1/chat/completions',model:'mock'}),submit:(id,json)=>{cmds.push({id,...JSON.parse(json)});return true},cancel:()=>{}}
  });
  await tap('aiSolve');await p.waitForSelector('.pending');
  assert.doesNotMatch(JSON.stringify(await p.evaluate(()=>cmds)),/读题先找两个量/);
  await p.evaluate(()=>window.tutorDone(cmds[0].id,true,'举个例子，若 V 为 4，每个码元就可以携带 2 个比特。\n【标签】每个码元能带几位【速记】四种状态对应两位二进制数。'));
  await hit('.nbClip');await p.waitForSelector('.nbExcerpt');assert.equal(await p.inputValue('#nbText'),note);
  await p.waitForSelector('#toast',{state:'hidden'});await tap('nbPreview');await p.evaluate(()=>document.fonts.ready);await shot('read');await tap('nbPreview');await shot('edit');await done();
  await hit('.nbClip');assert.equal(await p.locator('.nbExcerpt').count(),1);await done();
  await tap('aiClear','aiClear');await back();await back();await tap('recall:1','nbOpen:q-netq62');
  assert.equal(await p.inputValue('#nbText'),note);await back();
  await p.setViewportSize({width:320,height:720});await fit();await back();await tap('tab:home');
  await p.reload();await tap('nbHome');await p.waitForSelector('.nbCard');
  await count(3);await fit();await shot('small');
  assert.doesNotMatch(await p.innerText('#nbRows'),/###/);await p.selectOption('#nbChapter','4');await count(1);await p.selectOption('#nbChapter','');
  await p.setViewportSize({width:390,height:844});await fit();await shot('list');
  await p.setViewportSize({width:1120,height:810});await fit();await shot('tablet');
  await p.setViewportSize({width:390,height:844});await tap('nbFilter:2');await count(1);
  await p.selectOption('#nbChapter','2');await count(0);
  await tap('nbReset');await p.fill('#nbSearch','举个例子');await count(1);
  if(web)await p.evaluate(()=>{delete window.StudyLab;const original=URL.createObjectURL;URL.createObjectURL=function(b){window.noteFile=b;return original(b)}});
  await tap('nbExport');
  if(web){
   const txt=await p.evaluate(()=>window.noteFile.text());
   assert.match(txt,/读题先找两个量/);assert.doesNotMatch(txt,/考前再过/);await hit('.closeApple')
  }else{
   const txt=await p.evaluate(()=>window.exported);assert.match(txt,/读题先找两个量/);assert.match(txt,/举个例子/);assert.doesNotMatch(txt,/考前再过/)
  }
  await tap('nbSource:0');await p.waitForSelector('[data-action="nbOpen:q-netq62"]');await back();
  assert.equal(await p.inputValue('#nbSearch'),'举个例子');
  await tap('nbRead:0');await hit('.nbExcerpt summary');assert.match(await p.innerText('.nbQuote'),/每个码元/);
  await tap('nbUnclip:0','nbUnclip:0');await done();await tap('nbReset');
  await p.fill('#nbSearch','奈氏准则与码元速率');await tap('nbRead:0','nbDelete');assert.equal(await p.locator('#nbLayer:visible').count(),1);
  await tap('nbDelete');await p.waitForSelector('#nbLayer',{state:'hidden'});await tap('nbReset');await count(2);
  await tap('tab:home','course:os');await p.waitForSelector('.osCourse .hero');await tap('tab:notebook');await p.waitForSelector('.nbEmpty');
  await tap('nbNew');await p.fill('#nbText','<img src=x onerror=alert(1)>');await tap('nbPreview');assert.equal(await p.locator('#nbPreview img').count(),0);await done();
  await tap('tab:home','course:net');await p.waitForSelector('html:not(.osCourse) .hero');await tap('tab:notebook');await p.waitForSelector('.nbCard');await count(2);
  await tap('tab:home','catalog');await hit('.pointRow');await hit('.nbPoint .nbLink');await p.fill('#nbText','知识点备注');await done();await back();await back();
  await tap('materials');await hit('.matPaste summary');await p.fill('#matPaste','计算机网络的分层模型有五层。应用层包含 HTTP 协议。传输层 TCP 面向连接，提供可靠传输。网络层负责路由选择，数据链路层负责帧传输。');await tap('matAdd','matLocal');
  await p.waitForSelector('.matCard');await hit('.matCard .nbLink');await p.fill('#nbText','课堂笔记');await done();await fit();
  await tap('tab:notebook');await p.fill('#nbSearch','课堂笔记');await tap('nbSource:0');await p.waitForSelector('.matCard');
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log('PASS',engine.name(),'editor / auto-save / course isolation / recall / AI clips / search / tags / delete / exports / sources / responsive layout')
 }finally{await browser.close()}
}
(async()=>{await test(chromium,false);await test(webkit,true)})().catch(e=>{console.error(e);process.exitCode=1})
