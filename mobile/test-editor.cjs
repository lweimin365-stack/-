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

 const zip=require('jszip'),fs=require('node:fs');
 const tap=a=>p.locator('#labLayer:not([hidden]) [data-action="'+a+'"],#layout:not([inert]) [data-action="'+a+'"]').first().tap();
 const shot=name=>p.screenshot({path:'build/dir-'+name+'.png'});
 const back=()=>p.evaluate(()=>window.goBack());
 const seek=t=>p.evaluate(t=>{let s=document.querySelector('#labSeek');s.value=t;s.dispatchEvent(new Event('input'))},t);
 const small=async()=>assert.equal(await p.evaluate(()=>[...document.querySelectorAll('html,#labBody,.dirTheater,#dirOptions,.dirPoster,.labCtrl')].every(n=>n.scrollWidth<=n.clientWidth+1)),true);

 const ready=async()=>{await p.waitForFunction(()=>!document.querySelector('[data-action="sqlRun"]').disabled||document.querySelector('.sqlErr'));if(await p.locator('.sqlErr').count())throw Error(await p.innerText('#sqlOutput'))};
 const run=async code=>{
  if(code)await p.fill('#sqlInput',code);
  await tap('sqlRun');await p.waitForFunction(()=>!!document.querySelector('#sqlOutput').textContent&&!document.querySelector('[data-action="sqlRun"]').disabled);return p.innerText('#sqlOutput')
 };
 p.on('worker',w=>w.on('close',()=>{}));
 await p.goto(url);await tap('labHome');await tap('sqlOpen');await ready();
 assert.match(await run(),/王明/);assert.equal(await p.evaluate(()=>Array.from(document.querySelectorAll('.sqlKeys button')).every(n=>n.scrollWidth<=n.clientWidth+1)),true);await shot('sql');
 assert.match(await run('UPDATE 成绩 SET 分数=100 WHERE 学号=1; SELECT 姓名,分数 FROM 成绩 WHERE 分数>98;'),/100/);
 assert.match(await run('select 姓名 from 成绩 where 分数=100;'),/王明/);
 assert.match(await run('DELETE FROM 成绩; SELECT 不存在 FROM 成绩;'),/找不到字段/);await shot('bad');
 assert.match(await run('SELECT COUNT(*) AS 人数 FROM 成绩;'),/4/);
 assert.match(await run("CREATE TABLE 书(书名 TEXT); INSERT INTO 书 VALUES('数据库原理'); SELECT * FROM 书;"),/数据库原理/);
 await tap('sqlReset');await tap('sqlReset');await ready();
 assert.match(await run('SELECT * FROM 书'),/找不到这张表/);
 await p.fill('#sqlInput','SELECT 42 AS 值; SELECT x FROM xx;');await p.locator('#sqlInput').evaluate(el=>el.setSelectionRange(0,15));assert.match(await run(),/42/);
 await p.fill('#sqlInput','WITH RECURSIVE c(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM c) SELECT sum(i) FROM c;');await tap('sqlRun');await tap('sqlStop');await ready();assert.match(await run('SELECT 5*7 AS 积'),/35/);
 await back();await tap('simOpen:sql:');await p.fill('#simScore0','99');await tap('sqlOpen');await ready();assert.match(await run(),/99/);
 await back();await back();await tap('labMode:exam');await tap('labOpen:v1k5q2');await tap('sqlOpen');await ready();assert.match(await run(),/数据库原理/);
 await shot('exam');await p.setViewportSize({width:320,height:600});await small();await shot('compact');
 console.log('editor passed: persistence, atomic runs, errors, reset, cancel, selected text, live scores and exam tables');assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
