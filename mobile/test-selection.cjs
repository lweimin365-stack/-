const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
async function run(engine){
 const web=engine===webkit,url='https://exam.invalid/index.html';
 const browser=await engine.launch(web?{}:{channel:'msedge'});
 const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:740,height:1050},serviceWorkers:'block',locale:'zh-CN'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.setDefaultTimeout(5500);
 await p.route('**/*',r=>r.request().url()===url?r.fulfill({path:web?'../output/iPhone/web/index.html':'assets/index.html',contentType:'text/html; charset=utf-8'}):r.abort());
 const tap=async(...actions)=>{for(const a of actions)await p.locator('[data-action="'+a+'"]:visible').first().click()};
 const shot=name=>p.screenshot({path:'build/115-'+engine.name()+'-'+name+'.png'});
 const done=async()=>{await tap('nbDone');await p.waitForSelector('#nbLayer',{state:'hidden'})};
 const fit=async()=>assert.deepEqual(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.pickSheet,.pickBody,.pickItem,.pickBar,.nbCreate,.nbPair,.nbPaper,.prefsCard,.inkPalette')].filter(n=>n.scrollWidth>n.clientWidth+3&&n.clientWidth).map(n=>n.className||n.tagName)),[]);
 const mock=()=>p.evaluate(()=>{
  window.calls=[];window.StudyTutor={config:()=>JSON.stringify({saved:true,address:'https://mock.invalid/chat/completions',model:'test'}),submit:(id,json)=>{calls.push({id,...JSON.parse(json)});return true},cancel:()=>{}};
  window.StudyLab={exportNotes:t=>{window.exported=t;return true}}
 });
 const answer=(msg,ok=true)=>p.evaluate(([msg,ok])=>tutorDone(calls.at(-1).id,ok,msg),[msg,ok]);
 const id='v6k1q5',row='#rec-'+id;
 try{
  await p.goto(url);await mock();await p.waitForSelector('#petDock');await tap('petSettings');await p.fill('#petName','豆豆');
  await p.selectOption('#petSize','44');await p.selectOption('#petSide','true');await p.uncheck('#petAutoSpeak');await p.uncheck('#petAutoSend');
  await shot('prefs');await tap('petPrefsSave');
  await p.reload();await mock();await p.waitForSelector('#petDock.petLeft');
  assert.match(await p.getAttribute('.petAvatar','aria-label'),/豆豆/);
  await tap('tab:paper','recall:6');assert.match(await p.innerText(row+' .recLeft'),/EXISTS/);
  await tap('aiSolve:'+id);await p.waitForSelector('.pending');await tap('pickOpen');
  assert.match(await p.innerText('.pickSheet'),/IS NULL/);
  assert.ok(await p.locator('.pickGroup').filter({hasText:'补充讲解'}).locator('label').count()>=2);
  await shot('pick');await fit();
  await p.locator('.pickItem').filter({hasText:'IS NULL'}).click();
  await p.locator('.pickItem').filter({hasText:'判断子查询结果是否为空'}).first().click();
  assert.match(await p.innerText('#pickCount'),/2/);
  await tap('pickUse');await answer('子查询返回一行就为真。返回空集时为假。');
  assert.equal(await p.locator('.pickTags button').count(),2);await shot('compose');
  await tap('pickOpen');await p.locator('.pickItem').filter({hasText:'返回空集时为假'}).click();await tap('pickStore');
  assert.match(await p.inputValue('#nbText'),/IS NULL/);assert.doesNotMatch(await p.inputValue('#nbText'),/子查询返回一行就为真/);
  await done();await tap('aiSend');
  let sent=await p.evaluate(()=>calls.at(-1).messages.at(-1).content);
  assert.match(sent,/请结合本题/);assert.match(sent,/我圈选的原文/);assert.match(sent,/IS NULL/);assert.match(sent,/返回空集时为假/);assert.doesNotMatch(sent,/哪怕该行某列为空/);
  await answer('模拟失败',false);assert.equal(await p.locator('.pickTags button').count(),3);
  await tap('pickDrop:1');await p.fill('#aiQuestion','哪里不同？');await tap('aiSend');await answer('看返回的行数。');
  assert.equal(await p.locator('.pickTags button').count(),0);
  assert.match(await p.evaluate(()=>calls.at(-1).messages.at(-1).content),/哪里不同/);
  await tap('pickOpen','pickPaint');
  const first=p.locator('.pickGroup').nth(1).locator('.pickItem');
  const a=await first.first().boundingBox(),b=await first.nth(2).boundingBox();
  await p.mouse.move(a.x+60,a.y+24);await p.mouse.down();await p.mouse.move(b.x+60,b.y+24,{steps:15});await p.mouse.up();
  assert.equal(await p.locator('.pickItem input:checked').count(),3);
  await tap('pickPaint','pickNone');
  await p.locator('.pickPhrase').filter({hasText:'IS NULL'}).first().evaluate(n=>{
   const range=document.createRange(),start=n.textContent.indexOf('IS NULL');
   range.setStart(n.firstChild,start);range.setEnd(n.firstChild,start+7);
   window.getSelection().removeAllRanges();window.getSelection().addRange(range)
  });
  await tap('pickPhrase','pickAsk');await p.waitForSelector('.pending');
  assert.match(await p.evaluate(()=>calls.at(-1).messages.at(-1).content),/【补充讲解】IS NULL$/);
  await answer('可以用 \\(x^2\\) 做个例子。');
  await tap('pickOpen');assert.ok(await p.locator('.pickFormula .katex').count());
  await tap('pickGroup:0','pickUse','aiBack','aiSolve:v6k1q6');await p.waitForSelector('.pending');
  assert.equal(await p.locator('.pickTags button').count(),0);
  await answer('另一题。');await tap('aiBack','ink:'+id);
  const glass=p.locator(row+' .studyNotes .inkGlass');await glass.evaluate(n=>n.scrollIntoView({block:'center'}));
  const area=await glass.boundingBox();await p.mouse.move(area.x+8,area.y+area.height*.55);await p.mouse.down();
  await p.mouse.move(area.x+area.width*.85,area.y+area.height*.55,{steps:14});await p.mouse.up();
  await tap('ink:note');await p.waitForSelector('.nbSketch img');await p.locator('.nbSketch img').evaluate(n=>n.decode());
  assert.match(await p.inputValue('#nbText'),/手写圈画/);await shot('sketch');await done();
  await tap('ink:note');assert.equal(await p.locator('.nbSketch').count(),1);await done();
  await tap('ink:done','aiSolve:'+id,'pickOpen');assert.match(await p.innerText('.pickBody'),/手写圈画/);
  await tap('pickBack','aiBack','nbOpen:v-6');await p.fill('#nbText','卷六的错题整理');await tap('nbConnect');await done();
  await tap('back','tab:notebook','nbOpen:s-db');await p.fill('#nbText','整科重点总览');await tap('nbConnect','nbGroup');
  assert.match(await p.evaluate(()=>exported),/卷六的错题整理/);assert.match(await p.evaluate(()=>exported),/IS NULL/);
  await done();await p.reload();await mock();await tap('tab:notebook');await p.waitForSelector('.nbCard');
  await tap('nbScope:linked');assert.equal(await p.locator('.nbCard').count(),3);
  await tap('nbScope:question','nbRead:0');await p.locator('.nbSketch img').evaluate(n=>n.decode());await done();
  await tap('nbScope:paper');assert.equal(await p.locator('.nbCard').count(),1);
  await p.setViewportSize({width:320,height:690});await fit();await shot('scopes');
  await tap('nbSource:0','aiSolve:'+id,'pickOpen');await fit();await shot('small');await tap('pickBack','aiBack','back','tab:paper','start:v:6');
  await p.evaluate(()=>{window.StudyVoice={listen:id=>window.lid=id,speak:()=>window.didSpeak=true,quiet:()=>{},status:()=>1}});
  await tap('petOpen','petMic');await p.evaluate(()=>petVoiceResult(lid,true,'这是听写的问题'));
  assert.equal(await p.inputValue('#aiQuestion'),'这是听写的问题');assert.equal(await p.evaluate(()=>calls.length),0);
  await tap('aiSend');await answer('不会自动朗读');assert.equal(await p.evaluate(()=>!!window.didSpeak),false);
  await tap('aiBack','tutor','pickOpen');await fit();await tap('pickBack','aiBack');
  assert.deepEqual(errors,[]);console.log(engine.name(),'PASS inline and quiz excerpts, brush, persistence, voice preferences, notebook graph and ink capture')
 }catch(e){await shot('error');throw e}finally{await browser.close()}
}
(async()=>{for(const engine of [chromium,webkit])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
