const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
async function run(engine){
 const web=engine===webkit,url='https://exam.invalid/index.html';
 const browser=await engine.launch(web?{headless:true}:{headless:true,channel:'msedge'});
 try{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:810},serviceWorkers:'block',locale:'zh-CN'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5200);
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({path:web?'../output/iPhone/web/index.html':'assets/index.html',contentType:'text/html; charset=utf-8'}):r.abort());
  await p.addInitScript(()=>localStorage.setItem('study.subject','net'));
  const tap=a=>p.locator('[data-action="'+a+'"]:visible').first().click();
  const path=sel=>p.locator(sel+' .inkGlass path');
  const cdp=web?null:await p.context().newCDPSession(p);
  async function mark(selector,style='pen'){
   const area=p.locator(selector+' .inkGlass').first();
   await area.evaluate(n=>n.parentElement.scrollIntoView({block:'center'}));
   const r=await area.boundingBox();
   const xy=(u,v)=>({x:r.x+u*r.width,y:r.y+Math.min(80,r.height)*v});
   const pt=[xy(.12,.43),xy(.24,.73),xy(.48,.18)];
   if(cdp&&style==='touch'){
    for(let i=0;i<4;i++)await cdp.send('Input.dispatchTouchEvent',{type:['touchStart','touchMove','touchMove','touchEnd'][i],touchPoints:i===3?[]:[pt[i]]})
   }else if(cdp){
    for(let i=0;i<4;i++)await cdp.send('Input.dispatchMouseEvent',{type:['mousePressed','mouseMoved','mouseMoved','mouseReleased'][i],...pt[Math.min(i,2)],button:'left',buttons:i===3?0:1,pointerType:'pen',force:.6});
   }else{
    await p.mouse.move(pt[0].x,pt[0].y);await p.mouse.down();
    for(const t of pt.slice(1))await p.mouse.move(t.x,t.y,{steps:7});
    await p.mouse.up()
   }
  }
  const quiz=async()=>{await tap('tab:paper');await tap('start:v:1')};
  const shot=key=>p.screenshot({path:'build/'+engine.name()+'-ink-'+key+'.png'});
  await p.goto(url);await quiz();await tap('ink:netq1');await mark('.problem');
  assert.equal(await path('.problem').count(),1);assert.equal(await p.locator('#solution').isVisible(),false);
  await tap('ink:high');await mark('.option','touch');assert.equal(await path('.option').count(),1);
  assert.equal(await p.locator('#solution').isVisible(),false);
  await tap('ink:undo');assert.equal(await path('.option').count(),0);
  await tap('ink:redo');assert.equal(await path('.option').count(),1);
  await tap('ink:erase');await mark('.option');assert.equal(await path('.option').count(),0);
  await tap('ink:undo');await tap('ink:pad');await mark('.inkPaper');await shot('quiz');
  await tap('ink:done');await tap('answer:D');await p.waitForSelector('#solution:visible');await tap('ink:netq1');await mark('#solution .sourceAnswer');await tap('ink:done');
  await p.reload();await tap('tab:paper');await tap('recall:1');
  const row='#rec-netq1';
  await p.waitForSelector(row+' .inkGlass path',{state:'attached'});
  assert.equal(await path(row).count(),4);assert.equal(await path('#rec-netq2').count(),0);
  await tap('recOriginal');assert.equal(await p.locator('.recWhy .studyNotes:visible').count(),0);
  await tap('ink:netq1');await mark(row+' .sourceAnswer');await tap('ink:done');
  assert.equal(await path(row).count(),5);
  await p.evaluate(()=>{window.calls=[];window.StudyTutor={config:()=>JSON.stringify({saved:true,address:'https://mock.invalid/v1/chat/completions',model:'demo'}),submit:(id,json)=>{calls.push({id,...JSON.parse(json)});return true},cancel:()=>{}}});
  const reply=async()=>p.evaluate(()=>tutorDone(calls[calls.length-1].id,true,'**为什么选择运输层？**\n\n它负责进程之间的通信。\\(2^3=8\\)\n【标签】进程通信【速记】运输层负责端到端通信。'));
  await tap('aiSolve:netq1');await p.waitForSelector(row+' #aiLayer.inPaper .pending');
  assert.equal(await p.locator('#layout[inert]').count(),0);
  assert.equal(await p.evaluate(()=>calls.length),1);
  assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(calls)),/inkGlass|手写草稿/);
  await reply();await p.fill('#aiQuestion','再讲一个例子');await tap('aiSend');
  await p.waitForFunction(()=>calls.length===2);await reply();
  assert.equal(await p.locator(row+' .chatTurn').count(),2);
  assert.equal(await p.locator(row+' .aiAnswer .katex').count(),2);
  await p.locator('.aiComposer').evaluate(n=>n.scrollIntoView({block:'center'}));
  await p.locator('#aiLayer').evaluate(n=>window.scrollBy(0,n.getBoundingClientRect().top-122));
  await shot('answer');
  await tap('recFlag:netq1:yes');assert.equal(await p.locator(row+' .chatTurn').count(),2);
  await tap('aiBack');assert.equal(await p.locator(row+' #aiLayer').count(),0);
  await tap('aiSolve:netq1');assert.equal(await p.evaluate(()=>calls.length),2);
  await tap('aiSolve:netq2');assert.equal(await p.evaluate(()=>calls.length),3);await reply();
  assert.equal(await p.locator('#rec-netq2 .chatTurn').count(),1);
  await tap('aiBack');await tap('recMask');assert.equal(await p.locator(row+' .sourceAnswer').count(),0);
  await tap('recShow:netq1');assert.equal(await path(row).count(),5);
  await tap('ink:netq1');await tap('ink:clear');await tap('ink:clear');assert.equal(await path(row).count(),0);
  await tap('ink:undo');assert.equal(await path(row).count(),5);await tap('ink:done');
  assert.deepEqual(errors,[]);
  console.log(engine.name(),'PASS pen, highlighter, erase, undo, reload, recall, AI follow-up, switch, clear, masking');
 }finally{await browser.close()}
}
(async()=>{await run(chromium);await run(webkit)})().catch(e=>{console.error(e);process.exitCode=1});
