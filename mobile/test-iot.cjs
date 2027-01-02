const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
const url='https://iot.invalid/index.html';

async function run(engine){
 const browser=await engine.launch(engine===webkit?{}:{channel:'msedge'});
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},locale:'zh-CN'});
  page.setDefaultTimeout(15000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('study.subject','iot'));
  await page.route('**/*',r=>r.request().url()===url?r.fulfill({path:'assets/index.html',contentType:'text/html; charset=utf-8'}):r.abort());
  const tap=async a=>page.locator('[data-action="'+a+'"]:visible').first().click();
  await page.goto(url);await page.waitForSelector('.hero');
  assert.equal(await page.locator('h1').first().textContent(),'物联网通信技术');
  assert.equal(await page.locator('.hero small').textContent(),'学习进度　0 / 126 题');
  const audit=await page.evaluate(()=>({n:bank.questions.length,chapters:Object.keys(bank.chapters).length,volumes:bank.volumes.length-1,originals:bank.originals.map(x=>x.pages),kinds:[1,2,3,4,5,6,7].map(k=>bank.questions.filter(q=>q.k===k).length)}));
  assert.equal(audit.n,126);assert.equal(audit.chapters,6);assert.equal(audit.volumes,10);assert.deepEqual(audit.originals,[8,7,12,4,5,4,7,2,4]);
  assert.deepEqual(audit.kinds,[45,9,17,13,4,23,15]);

  await page.screenshot({path:'build/iot-'+engine.name()+'.png'});
  await tap('recall:10');
  assert.equal(await page.locator('.recRow').count(),40);
  assert.equal(await page.locator('.recRow .iotTable').count(),15);
  assert.equal(await page.locator('.recRow .iotMath').count(),12);
  assert.equal(await page.locator('.recRow .iotDiagram').count(),4);
  assert.equal(await page.locator('.recRow .iotSources').count(),0);
  await tap('recMask');assert.equal(await page.locator('.recCover').count(),40);await tap('back');
  await page.locator('.iotPriority summary').click();await tap('focusChapter:7');
  assert.match(await page.locator('h1').first().textContent(),/1 \/ 7/);
  await tap('next');await tap('reveal');
  assert.equal(await page.locator('#solution .iotMath').count(),5);
  assert.match(await page.locator('#solution').textContent(),/292.96875/);
  await tap('back');await tap('start:v:10');await tap('next');await tap('answer:C');
  assert.equal(await page.locator('.option.correct').count(),1);
  await tap('back');await tap('tab:paper');
  await tap('start:v:6');await tap('next');await tap('next');await tap('answer:√');
  assert.equal(await page.locator('.option.correct').count(),1);assert.match(await page.locator('#solution').textContent(),/正确答案：A/);
  await tap('back');await tap('start:v:5');await tap('grid');await tap('skip:9');
  assert.match(await page.locator('.option').first().textContent(),/Psignal \/ Pnoise/);
  await tap('back');await tap('start:v:1');
  assert.equal(await page.locator('[data-action^="multiChoice:"]').count(),6);
  await tap('multiChoice:A');await tap('multiChoice:B');await tap('multiChoice:C');await tap('multiChoice:D');await tap('multiChoice:F');await tap('multiSubmit');
  assert.equal(await page.locator('#status').textContent(),'选择正确，看看理由。');
  assert.equal(await page.locator('.option.correct').count(),5);
  await tap('iotPdf:1:1');await page.waitForFunction(()=>document.querySelector('#iotPdfState')?.textContent.includes('复习题一.pdf'));
  await page.waitForFunction(()=>document.querySelector('#iotPdfCanvas')?.width>0);
  assert.match(await page.locator('.iotPdfHead').textContent(),/第 1 \/ 8 页/);
  await tap('iotPdfMove:2');await page.waitForFunction(()=>document.querySelector('.iotPdfHead').textContent.includes('第 2 / 8 页'));
  assert.ok(await page.locator('#iotPdfCanvas').evaluate(c=>c.width>0&&c.height>0));
  await page.evaluate(()=>window.goBack());assert.equal(await page.locator('[data-action^=multiChoice]').count(),6);

  assert.equal(await page.locator('.option.correct').count(),5);
  await tap('back');await tap('tab:search');await page.selectOption('#vol','5');await page.fill('#find','蜂窝移动通信组网');
  assert.match(await page.locator('#listHits').textContent(),/找到 1 道题/);await tap('choose:0');
  assert.match(await page.locator('#scratch').getAttribute('aria-label'),/本题草稿/);
  assert.equal(await page.locator('.option').count(),0);
  assert.equal(await page.evaluate(()=>bank.questions.find(q=>q.id===JSON.parse(localStorage.getItem('cn.studydeck.iot.1')).last.id).k),3);
  await tap('iotPdf:5:5');await page.waitForFunction(()=>document.querySelector('#iotPdfState')?.textContent.includes('第 5 页'));
  await page.waitForFunction(()=>document.querySelector('#iotPdfCanvas')?.width>0);
  await page.evaluate(()=>window.goBack());assert.match(await page.locator('#solution').textContent(),/正六边形/);

  await page.setViewportSize({width:320,height:680});
  assert.deepEqual(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.courses,.iotSources')].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.className)),[]);
  assert.deepEqual(errors,[]);
  console.log(engine.name(),'IoT bank, multi-choice, answer scan, PDF page navigation and 320px layout passed',audit.kinds);
 }finally{await browser.close()}
}

(async()=>{await run(chromium);await run(webkit)})().catch(e=>{console.error(e);process.exitCode=1});
