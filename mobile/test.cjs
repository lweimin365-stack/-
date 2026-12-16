const {chromium}=require('playwright');
const path=require('path'), fs=require('fs'), assert=require('node:assert/strict');
process.chdir(__dirname);
const url='https://appassets.androidplatform.net/assets/index.html';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'zh-CN'});
 p.setDefaultTimeout(4000);
 const errors=[];
 p.on('pageerror',err=>errors.push(String(err)));
 p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await p.route('**/*',route=>route.request().url()===url?route.fulfill({path:'assets/index.html',contentType:'text/html; charset=utf-8'}):route.abort());
 await p.goto(url);
 const el=a=>p.locator('[data-action="'+a+'"]').first(), tap=a=>el(a).tap(), shot=name=>p.screenshot({path:'build/'+name+'.png'}), back=()=>p.evaluate(()=>window.goBack());
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('cn.studydeck.db.1')));
 await shot('home');
 assert.equal(await p.locator('h1').textContent(),'数据库原理');
 await tap('extra:words');await p.locator('#lookup').fill('候选码');await shot('dict');
 assert.equal(await p.locator('.words tr:visible').count()>0,true);
 await p.locator('#lookup').fill('XYZxyz999');assert.equal(await p.locator('.article:visible').count(),0);
 await p.locator('#lookup').fill('');assert.match(await p.locator('#dictCount').textContent(),/36 组/);await back();
 await tap('chapter:1');await shot('lesson');await tap('start:c:1');
 await back();assert.equal(await p.locator('h1').textContent(),'第 1 章');
 await back();await tap('tab:paper');await tap('start:v:1');await shot('quiz');
 await tap('answer:A');await tap('star');await shot('marked');
 assert.equal((await saved()).wrong.v1k1q1,1);assert.equal((await saved()).marked.v1k1q1,1);
 await tap('grid');await back();assert.equal(await p.locator('#panel').isVisible(),false);
 await tap('grid');await tap('skip:19');await p.locator('details>summary').tap();await shot('table');
 assert.equal(await p.locator('.material').isVisible(),true);
 await p.locator('details>summary').tap();await p.locator('#scratch').fill('测试草稿 < > & SELECT 1');
 await tap('reveal');await tap('grade:yes');await tap('next');await tap('prev');
 await p.reload();await tap('resume');assert.equal(await p.locator('#scratch').inputValue(),'测试草稿 < > & SELECT 1');
 assert.equal((await saved()).last.pos,19);await back();await tap('tab:review');
 assert.match(await p.locator('.stat').textContent(),/1错题1收藏2已练习/);
 await tap('mode:marked');await tap('choose:0');await tap('answer:B');assert.equal((await saved()).wrong.v1k1q1,undefined);
 await tap('retry');assert.equal(await p.locator('#solution').isVisible(),false);
 await tap('star');await back();assert.equal((await saved()).marked.v1k1q1,undefined);
 await tap('tab:search');await p.locator('#kind').selectOption('5');await p.locator('#vol').selectOption('9');
 assert.match(await p.locator('#listHits').textContent(),/找到 4 道题/);
 await p.locator('#find').fill('select');assert.match(await p.locator('#listHits').textContent(),/找到 [1-4] 道题/);
 await tap('choose:0');await back();assert.equal(await p.locator('#find').inputValue(),'select');
 await tap('tab:paper');await tap('start:k:7');await tap('reveal');await shot('er');
 assert.equal(await p.locator('.graph svg').isVisible(),true);
 await back();await tap('tab:home');await tap('size');
 await p.setViewportSize({width:320,height:640});
 await shot('small');
 console.log('Navigation, marking, correction, resume, saved drafts, search filters and review passed');
 const stats=await p.evaluate(()=>{
  function doIt(act){const b=document.querySelector('[data-action="'+act+'"]');if(!b||b.disabled)throw Error('Missing button '+act);b.click()}
  const report={questions:0,objective:0,subjective:0,groups:0,er:0,lesson:0,extras:0,wide:[],tables:0};
  function width(name){if(document.documentElement.scrollWidth>window.innerWidth+1)report.wide.push(name)}
  for(let i=1;i<=8;i++){
    doIt('chapter:'+i);if(!document.querySelector('.article').textContent.includes('本章知识点'))throw Error('chapter '+i);width('chapter'+i);report.lesson++;window.goBack();
  }
  for(let i of ['words','check','route']){doIt('extra:'+i);width(i);report.extras++;window.goBack()}
  doIt('tab:search');doIt('choose:0');
  let seen=new Set();
  for(let q of bank.questions){
    if(document.querySelector('.problem').textContent!==q.stem||seen.has(q.id))throw Error('Bad question '+q.id);
    seen.add(q.id);
    if(q.g){
      const node=document.querySelector('details');node.open=true;
      if(!node.querySelector('.material').innerText.trim())throw Error('Missing material '+q.id);
      report.groups++;
    }
    if(q.ans){doIt('answer:'+q.ans);if(!document.querySelector('.option.correct')||!document.querySelector('#status.ok'))throw Error('Bad answer '+q.id);report.objective++}
    else{doIt('reveal');doIt('grade:yes');report.subjective++}
    if(document.querySelector('#solution').hidden||!document.querySelector('#solution').innerText.trim()||!q.ex)throw Error('Empty solution '+q.id);
    for(let graph of document.querySelectorAll('.graph svg')){
      if(!graph.viewBox.baseVal.width || !graph.getBoundingClientRect().height)throw Error('Bad ER '+q.id);report.er++;
    }
    for(let table of document.querySelectorAll('table')){
      if(!table.closest('.tablewrap'))throw Error('Unwrapped table '+q.id);
      report.tables++;
    }
    width(q.id);report.questions++;doIt('next');
  }
  if(!document.querySelector('#content').textContent.includes('已练 345 / 345 题'))throw Error('Completion check');
  return report;
 });
 console.log(stats);console.log('errors',errors);assert.equal(stats.questions,345);assert.equal(stats.er,10);assert.deepEqual(stats.wide,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
