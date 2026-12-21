const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium,webkit}=require('playwright');
process.chdir(__dirname);
const bank=JSON.parse(fs.readFileSync('build/mcu-bank.json')),B=Object.fromEntries(bank.questions.map(q=>[q.id,q])),points=bank.points,simStep=(name,code,table,note)=>({name,code,table,note});
const {mcuConfig,mcuEvaluate}=new Function('B','points','simStep',fs.readFileSync('mcu-lab.js','utf8')+';return {mcuConfig,mcuEvaluate}')(B,points,simStep);
for(const q of bank.questions){
 const k=q.tags[0],cfg=mcuConfig(k,q.id);
 for(let mode=0;mode<Math.max(1,cfg.modes.length);mode++){
  let r=mcuEvaluate({k,cfg,d:{code:cfg.code,mode}});
  assert.ok(r.summary&&r.steps.length>0&&r.steps.every(s=>s.note&&s.table.length>=2));
  if(!mode&&q.j>=151)console.log(q.j,r.summary)
 }
}
(async()=>{
 for(const engine of [chromium,webkit]){
 const browser=await engine.launch(engine===chromium?{channel:'msedge'}:{});
 try{
 const p=await browser.newPage({viewport:{width:375,height:812},isMobile:true,locale:'zh-CN',serviceWorkers:'block'}),url='https://study.invalid/-/',errors=[];
 p.setDefaultTimeout(18000);
 p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message.slice(0,200))});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))});
 await p.route('**/*',r=>r.request().url().startsWith(url)?r.fulfill({path:'../output/iPhone/web/index.html',contentType:'text/html; charset=utf-8'}):r.abort());
 const tap=async a=>p.locator(':is(#layout:not([inert]),#panel:not([hidden]),#aiLayer:not([hidden]),#labLayer:not([hidden]),#studySheet) [data-action="'+a+'"]:visible').first().click();
 const back=()=>p.evaluate(()=>window.goBack());
 const shot=s=>p.screenshot({path:'build/mcu-'+s+'.png'});
 await p.goto(url+'?course=mcu');await p.waitForSelector('.mcuCourse .hero');assert.match(await p.innerText('.hero'),/174/);await shot('home');
 await tap('tab:paper');await tap('start:v:6');
 const issues=await p.evaluate(()=>{
  let bad=[];
  for(const q of bank.questions){
   let a=document.querySelector('[data-action="reveal"]');a.click();
   if(document.documentElement.scrollWidth>innerWidth+2||!document.querySelector('#solution').innerText.trim()||!document.querySelector('.pointButton')||!document.querySelector('.inlineWord,.termTag'))bad.push(q.id);
   if(q.j!==174)document.querySelector('[data-action="next"]').click()
  }return bad
 });assert.deepEqual(issues,[]);
 await back();await tap('recall:6');assert.equal(await p.locator('.recRow').count(),174);
 assert.match(await p.innerText('#rec-mcu153 .recLeft'),/count\+\+/);
 await tap('recMask');assert.equal(await p.locator('.recCover').count(),174);await tap('recJump');await tap('recAt:mcu169');await tap('recShow:mcu169');assert.match(await p.innerText('#rec-mcu169 .recWhy'),/_crol_/);
 await back();await tap('tab:search');await p.fill('#find','153');await tap('choose:0');await tap('labOpen:mcu153');await tap('osRun');
 assert.equal(await p.locator('.mcuRead .lit').count(),35);await shot('lights');
 await p.fill('#osCode','P1=0xFE;\nP1=_crol_(P1,1);');await tap('osRun');assert.match(await p.innerText('#osOut'),/FDH/);await tap('osSave');await p.waitForSelector('#labToggle');await back();await back();
 await tap('film:mcu153');await tap('studioMode:deck');await tap('filmLocal');await tap('studioExport');await p.waitForSelector('.appleSheet a[download]');await p.locator('.closeApple').click();await p.reload();
 await tap('materials');await shot('import');
 async function upload(f){
  const before=await p.locator('.matSrc').count();
  await p.setInputFiles('#matFiles',f);
  await p.waitForFunction(()=>document.querySelector('#panel').hidden&&document.querySelector('#matStatus').textContent.length>0);
  console.log(engine.name(),await p.innerText('#matStatus'));
  assert.ok(await p.locator('.matSrc').count()>before)
 }
 if(process.env.STUDY_DOC)await upload(process.env.STUDY_DOC);
 if(fs.existsSync('build/chapter2.pptx'))await upload('build/chapter2.pptx');
 await upload('assets/print/v18.pdf');
 assert.ok(await p.locator('[data-src]').evaluateAll(nodes=>nodes.some(n=>n.value.includes('8255A'))));
 await tap('matClear');await tap('matClearYes');
 await upload({name:'测试.txt',mimeType:'text/plain',buffer:Buffer.from('1. 定时器周期是多少？\n参考答案：12 MHz 时一个机器周期 1 μs。\n2. 重点　中断与定时器\n<script>throw 1</script>')});
 await tap('matLocal');await p.waitForSelector('.matCard');await tap('matKnow:0');await shot('card');
 await p.reload();await tap('materials');await tap('matView:0');assert.match(await p.innerText('.matHeading'),/已掌握 1/);await tap('matExport');await p.waitForSelector('.appleSheet a[download]');await p.locator('.closeApple').click();await tap('matReturn');
 await upload('build/mcu-lights.png');
 await p.evaluate(()=>{window.StudyTutor={config:()=>JSON.stringify({saved:true,address:'https://example.invalid/chat/completions',model:'test'}),submit:(id,json)=>{
  const cmd=JSON.parse(json);let body=cmd.messages[1].content;
  if(cmd.vision&&!body[1].image_url.url.startsWith('data:image/jpeg;base64,'))throw Error('image');
  setTimeout(()=>window.tutorDone(id,true,cmd.vision?'重点：低电平亮。':JSON.stringify({cards:[{name:'低电平',source:1,q:'怎样点亮？',a:'写 0',body:'低电平亮',star:true,tip:'注意接法'}]})),5);return true
 }}});
 await tap('matOCR');await tap('matSend:ocr');await p.waitForFunction(()=>document.querySelector('#matStatus').textContent.includes('识别完成'));
 await tap('matAI');await tap('matSend:ai');await p.waitForSelector('.matCard');assert.match(await p.innerText('.matCard'),/低电平/);await tap('matAsk:0');await p.waitForSelector('#aiQuestion');await back();await tap('matDelete');await tap('matDeleteYes');await p.waitForSelector('#matFiles');
 await back();await tap('course:os');await p.waitForSelector('.osCourse .hero');await tap('materials');assert.equal(await p.locator('#matShelf .row').count(),0);
 assert.deepEqual(errors,[]);console.log(engine.name(),'PASS')
 }finally{await browser.close()}
 }
})().catch(err=>{console.error(err);process.exitCode=1});
