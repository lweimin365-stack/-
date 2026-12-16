const {chromium}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
const url='https://appassets.androidplatform.net/assets/index.html';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'zh-CN'});
 p.setDefaultTimeout(3500);
 const errors=[];
 p.on('pageerror',err=>errors.push(String(err)));
 p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await p.route('**/*',route=>route.request().url()===url?route.fulfill({path:'assets/index.html',contentType:'text/html; charset=utf-8'}):route.abort());
 await p.addInitScript(()=>{
   window.calls=[];
   window.StudyTutor={
     config:()=>JSON.stringify({saved:true,address:'https://api.deepseek.com/chat/completions',model:'deepseek-v4-flash'}),
     submit:(id,s)=>{
       calls.push(JSON.parse(s));
       setTimeout(()=>window.tutorDone(id,true,window.response),30);
       return true
     },cancel:()=>{}
   }
 });
 const shot=async n=>p.screenshot({path:'build/'+n+'.png',animations:'disabled'});
 const tap=async a=>p.locator(':is(#studySheet,#layout:not([inert]),#aiLayer:not([hidden])) [data-action="'+a+'"]:visible').first().tap();
 const back=()=>p.evaluate(()=>window.goBack());
 const send=async(q,a)=>{
   await p.evaluate(r=>{window.response=r},a);
   await p.fill('#aiQuestion',q);
   const count=await p.locator('.turnTab').count();await tap('aiSend');
   await p.waitForFunction(n=>document.querySelectorAll('.turnTab').length===n,count+1)
 };
 const noOverflow=async()=>assert.equal(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#aiLayer,.aiFlow,.sheetScroll,.pointRow,.chatTurn,.noteRow')].every(n=>n.scrollWidth<=n.clientWidth+2)),true);
 await p.goto(url);await p.waitForSelector('#homeNotes');await tap('catalog');
 assert.equal(await p.locator('.pointRow').count(),60);await shot('catalog');
 await p.fill('#pointFind','闭包');await tap('point:close');await shot('sheet');await back();await back();
 await tap('tab:paper');await tap('start:v:1');await tap('answer:A');await tap('point:arch');
 await p.locator('#studySheet .sheetActions .primary').tap();await back();
 assert.equal(await p.locator('.option.wrong').count(),1);
 await tap('tutor');await tap('point:arch');await back();
 await send('一张表为什么对应模式？','全校共用的学生表里有学号、姓名、班级。这些列怎么定，属于**模式**。看表时先问，这是谁眼里的数据？\n【标签】表和模式的关系【速记】模式规定全体数据的逻辑结构，学生表的列和约束都属于它。');
 await send('那外模式是什么？','**外模式**描述一类用户能看到或需要看到的那部分数据。\n\n教务处保存全校学生的成绩，老师打开系统只看到自己班的成绩单。这张专门给老师看的成绩单，就是理解外模式的例子。\n【标签】外模式的例子【速记】外模式只描述一部分用户所关心的数据，一个数据库可以有多个外模式。');
 await send('内模式和外模式怎么记？','记住两个问题就好。\n\n**谁能看到哪些数据？**\n老师只能看到本班成绩，这是外模式。\n\n**数据实际存在哪儿？**\n成绩记录存在哪个文件、用什么索引查找，由内模式描述。\n【标签】外模式与内模式【速记】外模式看用户眼中的数据，内模式看数据的物理存放方式。');
 await shot('turns');await noOverflow();
 assert.equal(await p.locator('.turnSummary').count(),3);
 await p.locator('.turnTab').first().tap();assert.equal(await p.locator('.turnTab').first().getAttribute('aria-pressed'),'true');
 assert.equal(await p.locator('.aiAnswer').first().textContent().then(t=>t.includes('【标签】')),false);
 await tap('allTurns');await shot('all-turns');await p.locator('#studySheet .pointQ').nth(1).tap();
 assert.equal(await p.locator('.turnTab').nth(1).getAttribute('aria-pressed'),'true');
 await p.locator('.topPoint').tap();await back();
 await p.locator('#aiFlow').evaluate(n=>n.scrollTop=0);
 await p.waitForFunction(()=>document.querySelector('.turnTab').getAttribute('aria-pressed')==='true');
 await p.locator('#aiFlow').evaluate(n=>n.scrollTop=n.scrollHeight);
 await p.waitForFunction(()=>document.querySelector('.turnTab:last-child').getAttribute('aria-pressed')==='true');
 await back();await back();await tap('tab:home');
 await p.waitForFunction(()=>document.querySelector('#homeNotes').innerText.includes('3 条'));await shot('mem-home');
 await p.reload();
 await p.waitForFunction(()=>document.querySelector('#homeNotes').innerText.includes('3 条'));await tap('memories');await shot('mem-list');
 assert.equal(await p.locator('.memoGroup').count(),1);assert.equal(await p.locator('.noteRow').count(),3);
 await p.fill('#memFind','两个问题');assert.equal(await p.locator('.noteRow').count(),1);await p.fill('#memFind','');
 await p.locator('.noteOpen').nth(1).tap();
 assert.equal(await p.locator('.turnTab').nth(1).getAttribute('aria-pressed'),'true');
 assert.equal(await p.locator('.turnTab').count(),3);
 await send('继续举例','一个学生只能看自己的成绩。');
 assert.equal(await p.evaluate(()=>calls[0].messages.length),8);
 await back();await tap('order:time');
 assert.equal(await p.locator('.noteRow').count(),4);
 await p.locator('.noteRow .aiTool').first().tap();await p.locator('.noteRow .aiTool').first().tap();
 await p.waitForFunction(()=>document.querySelectorAll('.noteRow').length===3);
 await back();await tap('size');await p.setViewportSize({width:320,height:600});await tap('memories');await noOverflow();
 await p.locator('.noteOpen').first().tap();await noOverflow();await shot('turn-small');
 await back();await back();
 await tap('tab:search');await tap('choose:0');
 const audit=await p.evaluate(()=>{
   const report={tags:0,questions:0,bad:[]};
   for(let q of bank.questions){
     const tags=[...document.querySelectorAll('#content .pointButton')];
     report.questions++;
     if(tags.length!==q.tags.length||!tags.length)report.bad.push(q.id);
     for(let b of tags){
       b.click();const box=document.getElementById('studySheet');
       if(!box||!box.textContent.includes('举个例子')||box.scrollWidth>innerWidth+1||box.querySelector('.sheetScroll').scrollWidth>box.clientWidth+1)report.bad.push(q.id);
       report.tags++;window.goBack()
     }
     document.querySelector('[data-action=next]').click()
   }
   return report
 });
 assert.deepEqual(audit.bad,[]);assert.equal(audit.questions,345);assert.deepEqual(errors,[]);
 console.log('All study tests passed',audit);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
