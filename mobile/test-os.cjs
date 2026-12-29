const {chromium}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
const url='https://appassets.androidplatform.net/assets/index.html';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',acceptDownloads:true});
 p.setDefaultTimeout(8000);
 const errors=[];
 p.on('pageerror',err=>{console.error(err);errors.push(String(err))});
 p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text());errors.push(msg.text())}});
 await p.route('**/*',route=>route.request().url()===url?route.fulfill({path:'assets/index.html',contentType:'text/html; charset=utf-8'}):route.abort());


 const fs=require('node:fs'),zip=require('jszip');
 await p.addInitScript(()=>{
  window.exportsList=[];window.StudyPaper={output:(...a)=>exportsList.push(a)};
  window.calls=[];
  window.StudyTutor={config:()=>JSON.stringify({saved:true,model:'sim',address:'https://example.invalid'}),submit:(id,json)=>{
    calls.push(JSON.parse(json));
    setTimeout(()=>window.tutorDone(id,true,'响应比等于等待时间除以服务时间再加一。\n【标签】响应比的计算步骤【速记】等待 60 分钟、服务 60 分钟，响应比就是 2。'),25);return true
  },cancel:()=>{}}
 });
 const el=a=>p.locator(':is(#layout:not([inert]),#panel:not([hidden]),#labLayer:not([hidden]),#aiLayer:not([hidden]),#studySheet) [data-action="'+a+'"]:visible').first();
 const tap=async a=>{await el(a).click({timeout:4500})};
 const back=()=>p.evaluate(()=>window.goBack());
 const shot=name=>p.screenshot({path:'build/os-'+name+'.png'});
 const start=async os=>{await tap('course:'+(os?'os':'db'));await p.waitForFunction(os=>bank.questions.length===(os?110:345),os)};
 await p.goto(url);
 await tap('tab:paper');await tap('start:v:1');await tap('star');await back();await tap('tab:home');
 const db=await p.evaluate(()=>localStorage.getItem('cn.studydeck.db.1'));
 await start(true);await shot('home');
 console.log('switched');
 assert.equal(await p.locator('h1').innerText(),'操作系统');
 assert.match(await p.locator('.hero').innerText(),/0 \/ 110/);
 await tap('extra:words');await p.fill('#lookup','快表');assert.ok(await p.locator('.words tr:visible').count());await back();
 await tap('chapter:2');await tap('point:schedule');await tap('dismissPoint');await tap('labTopic:turn');await tap('osRun');await back();await back();
 await tap('tab:search');
 for(const [i,n] of [23,19,19,52,58].entries()){
  await p.selectOption('#vol',String(i+1));assert.match(await p.locator('#listHits .tops').innerText(),new RegExp(n+' 道'))
 }
 await tap('tab:paper');await shot('paper');
 for(const [i,n] of [23,19,19,52,58].entries()){
  await tap('recall:'+(i+1));assert.equal(await p.locator('.recRow').count(),n);
  await tap('recMask');assert.equal(await p.locator('.recCover').count(),n);
  await p.locator('.recCover').first().click();assert.equal(await p.locator('.recCover').count(),n-1);
  await tap('recOutput');await tap('recPdf');await back()
 }
 assert.deepEqual(await p.evaluate(()=>exportsList),[11,12,13,14,15].map(i=>[i,false]));
 console.log('paper checks passed');
 await tap('start:v:4');await p.setViewportSize({width:320,height:740});
 const bad=await p.evaluate(()=>{
  const issues=[],click=a=>{let e=document.querySelector('[data-action="'+a+'"]');if(!e)throw Error(a);e.click()};
  for(let i=0;i<52;i++){
   const q=bank.questions[i];
   if(!document.querySelector('.inlineWord,.termTag'))issues.push(q.id+' term');
   if(!document.querySelector('[data-action="film:'+q.id+'"]')||!document.querySelector('[data-action="point:'+q.tags[0]+'"]'))issues.push(q.id+' links');
   if(i===0)click('answer:'+(q.ans==='A'?'B':'A'));else click('reveal');
   if(!document.querySelector('#solution .osGuide')||!document.getElementById('solution').textContent.includes(q.guide))issues.push(q.id+' guide');
   if(document.documentElement.scrollWidth>innerWidth+1)issues.push(q.id+' width');
   click('labOpen:'+q.id);click('osRun');
   if(!document.querySelector('#osOut strong'))issues.push(q.id+' lab');
   if(document.getElementById('labBody').scrollWidth>document.getElementById('labBody').clientWidth+1)issues.push(q.id+' labWidth');
   window.goBack();
   if(i<51)click('next')
  }
  return issues
 });
 console.log('all questions',bad);assert.deepEqual(bad,[]);
 await back();await tap('tab:home');await tap('labHome');assert.equal(await p.locator('#labList .labItem').count(),29);
 await tap('labMode:exam');assert.equal(await p.locator('#labList .labItem').count(),110);
 const run=async(mode,pat)=>{if(mode!==null)await p.selectOption('#osMode',String(mode));await tap('osRun');assert.match(await p.locator('#osOut').innerText(),pat)};
 const samples={os4q1:[/85/,/65/,/80/],os4q2:[/13/,/12\.2/,null,/14\.4/],os4q3:[/09EBH/,/1DEBH/],os4q4:[/27EBH/,/0BEBH/,/13EBH/],os4q5:[/1ECAH/,null,/26CAH/,/0ACAH/],os4q6:[/130\.4/,/288\.4/],os4q7:[/280\.78/,/520\.78/]};
 for(let [id,checks] of Object.entries(samples)){
  await tap('labOpen:'+id);
  for(let i=0;i<checks.length;i++)if(checks[i])await run(i,checks[i]);
  if(id==='os4q2'){await tap('osZero');await run(0,/平均周转 15/);await run(1,/平均周转 8\.4/);await run(3,/平均周转 14/);await shot('jobs')}
  if(id==='os4q3'){await p.fill('#osCode','FFFFF');await run(null,/十六/)}
  await back()
 }
 await tap('labOpen:os1q7');await run(null,/不安全/);await p.fill('#osCode','5\n4 2\n3 1\n1 0');await run(null,/安全序列 P1/);await back();
 await tap('labOpen:os3q1');await p.fill('#osCode','empty=1 full=0\nP(empty)\nP(full) V(empty)');await run(null,/仍在等待/);
 await tap('osSave');await el('simRetry').waitFor({timeout:22000});await p.reload();await tap('labHistory');await p.locator('[data-action^="labReplay:"]').first().click();await tap('simRetry');await run(null,/仍在等待/);await back();await back();await back();
 console.log('simulation checks passed');
 await p.setViewportSize({width:390,height:844});await tap('tab:paper');await tap('start:k:4');await shot('quiz');
 await p.locator('.inlineWord,.termTag').first().click();await tap('dismissPoint');
 await p.fill('#scratch','先比较已到达的作业');await tap('tutor');await p.fill('#aiQuestion','响应比怎么计算？');await tap('aiSend');
 await p.waitForFunction(()=>document.querySelector('#aiLayer').textContent.includes('响应比等于'));
 assert.match(await p.evaluate(()=>JSON.stringify(calls)),/操作系统/);
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(calls)),/data:image|数据库原理/);
 await back();
 await tap('film:os4q1');await tap('studioMode:deck');await tap('filmLocal');await el('studioExport').waitFor();
 const [download]=await Promise.all([p.waitForEvent('download'),tap('studioExport')]);
 const ppt=await zip.loadAsync(fs.readFileSync(await download.path()));assert.match(await ppt.file('ppt/slides/slide1.xml').async('string'),/操作系统/);
 assert.match(await p.locator('.deckList').innerText(),/HRRN/);
 await tap('studioWatch');await el('labPlay').waitFor({timeout:23000});
 assert.equal(await p.locator('#musicLevel,#voiceLevel').count(),2);
 await tap('labStep:1');await shot('playback');
 await p.reload();await p.waitForFunction(()=>document.querySelector('#homeNotes').innerText.includes('响应比'));
 await start(false);assert.equal(await p.evaluate(()=>localStorage.getItem('cn.studydeck.db.1')),db);
 assert.doesNotMatch(await p.locator('#homeNotes').innerText(),/响应比/);
 await start(true);await tap('tab:review');assert.match(await p.locator('#content').innerText(),/单选题/);
 assert.deepEqual(errors,[]);console.log('PASS OS study, labs, memorization, mock Q&A, PPT and isolation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
