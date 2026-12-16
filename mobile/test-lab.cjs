const {chromium}=require('playwright');
const fs=require('node:fs'), assert=require('node:assert/strict');
process.chdir(__dirname);
require('node:fs').mkdirSync('../output/mobile',{recursive:true});
const url='https://appassets.androidplatform.net/assets/index.html';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',acceptDownloads:true});
 p.setDefaultTimeout(6500);
 const errors=[];
 p.on('pageerror',err=>{console.error(err);errors.push(String(err))});
 p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text());errors.push(msg.text())}});
 await p.route('**/*',route=>route.request().url()===url?route.fulfill({path:'assets/index.html',contentType:'text/html; charset=utf-8'}):route.abort());
 const shot=async n=>p.screenshot({path:'build/lab-'+n+'.png',animations:'disabled'});
 const tap=async a=>p.locator('[data-action="'+a+'"]:visible').first().tap();
 const back=()=>p.evaluate(()=>window.goBack());
 const video=async()=>p.waitForFunction(()=>{let v=document.querySelector('#labVideo');return v&&!v.hidden&&v.readyState>=2&&v.duration>=20.9});
 const noOverflow=async()=>assert.ok(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#labBody,.labHead,.labCtrl,.labScene,.labOptions,.labGuess,.labInfo,.labChapters')].every(n=>n.scrollWidth<=n.clientWidth+1)));
 await p.goto(url);await shot('home');await tap('labHome');await shot('list');
 assert.equal(await p.locator('.labRow').count(),60);
 await p.fill('#labFind','死锁');await tap('labTopic:dead');await shot('dead');
 await tap('labPredict:0');await tap('labRun');await video();await shot('simulation');
 await tap('labPlay');await p.waitForFunction(()=>document.querySelector('video').currentTime>.45);await tap('labPlay');
 await tap('labNext');await p.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-7)<.1);
 await tap('labStep:2');await p.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-14)<.1);
 await shot('simulation2');await tap('labPrev');await noOverflow();
 await back();await back();await tap('labMode:exam');assert.equal(await p.locator('.labRow').count(),70);
 await tap('labOpen:v1k5q2');await shot('setup');await tap('labPredict:1');await tap('labRun');await video();
 console.log('Video properties',await p.evaluate(()=>{let v=document.querySelector('video');return [v.videoWidth,v.videoHeight,v.duration]}));
 await shot('video');await tap('labStep:1');await p.waitForFunction(()=>!document.querySelector('video').seeking);
 await shot('group');await tap('labStep:2');await p.waitForFunction(()=>!document.querySelector('video').seeking);
 await shot('having');
 assert.match(await p.locator('.labInfo h3').first().textContent(),/数据库原理/);
 const download=p.waitForEvent('download');await tap('labSave');await (await download).saveAs('../output/mobile/借阅次数实验.webm');
 await tap('labChange');assert.equal(await p.locator('[data-action="labVariant:1"]').getAttribute('aria-pressed'),'true');
 await tap('labRun');await video();assert.match(await p.locator('.labInfo h3').first().textContent(),/数据结构/);
 await tap('labHistory:v1k5q2');assert.equal(await p.locator('.labRow').count(),2);
 await p.reload();await p.waitForFunction(()=>document.getElementById('labTotal').textContent.includes('3'));await tap('labHistory');
 await shot('history');assert.equal(await p.locator('.labRow').count(),3);
 await p.locator('.labRow').nth(1).tap();await video();await back();
 assert.equal(await p.locator('.labRow').count(),3);
 await p.locator('.labDelete').first().tap();await p.locator('.labDelete').first().tap();await p.waitForFunction(()=>document.querySelectorAll('.labRow').length===2);
 await back();await tap('tab:paper');await tap('start:v:1');await tap('answer:A');await tap('labOpen:v1k1q1');await back();
 assert.equal(await p.locator('.option.wrong').count(),1);await back();await tap('size');await p.setViewportSize({width:320,height:600});
 await tap('tab:search');await tap('choose:0');await shot('quiz');
 const report=await p.evaluate(()=>{
   let bad=[],count=0;
   const click=(a)=>{let b=document.querySelector('[data-action="'+a+'"]');if(!b)throw Error(a);b.click()};
   for(const q of bank.questions){
    click('labOpen:'+q.id);
    for(let k of q.tags){
     if(q.tags.length>1)click('labSwitch:'+k);
     count++;
     const body=document.getElementById('labBody');
     if(!body.textContent.includes(bank.points[k].name)||body.scrollWidth>body.clientWidth+1||body.querySelectorAll('.labGuess button').length!==2||!body.querySelector('[data-action=labRun]'))bad.push([q.id,k])
    }
    window.goBack();click('next')
   }
   return {count,bad}
 });
 assert.deepEqual(report.bad,[]);console.log('345 questions and knowledge point entries',report);
 await tap('tab:home');await tap('labHistory');await p.locator('.labRow').first().tap();await video();await noOverflow();await shot('small');
 await back();await back();await tap('labHome');await tap('labTopic:null');await noOverflow();await shot('small-setup');
 await p.evaluate(()=>{window.StudyLab={run:()=>{throw Error('Unavailable')}};window.WebMMuxer=null});
 await tap('labRun');await p.waitForSelector('#labFallback:visible');await tap('labStep:2');await noOverflow();
 await p.reload();await p.waitForFunction(()=>document.getElementById('labTotal').textContent.includes('3'));await tap('labHistory');await p.locator('.labRow').first().tap();
 await p.waitForSelector('#labFallback:visible');await tap('labPlay');await p.waitForFunction(()=>+document.getElementById('labSeek').value>0);
 await p.setViewportSize({width:768,height:960});await noOverflow();await shot('wide');assert.deepEqual(errors,[]);
 console.log('Playback, export, history, variants, deletion, preservation and fallback passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
