const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--no-proxy-server']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},acceptDownloads:true});p.on('pageerror',e=>console.log(e.message.slice(0,180)));p.setDefaultTimeout(7000);
 await p.goto(process.argv[2]);await p.waitForSelector('.hero');console.log(await p.innerText('#iPhoneStatus'));
 await p.locator('.iphoneLink').click();let [dl]=await Promise.all([p.waitForEvent('download'),p.locator('.appleSheet a[download]').click()]);assert.deepEqual(fs.readFileSync(await dl.path()),fs.readFileSync('output/iPhone/期末刷题-iPhone离线包.zip'));await p.locator('.closeApple').click();
 const tap=async a=>p.locator(':is(#layout:not([inert]),#labLayer:not([hidden])) [data-action="'+a+'"]:visible').first().click();
 await tap('course:os');await p.waitForSelector('.osCourse .hero');await tap('labHome');await tap('labTopic:ratio');await tap('osRun');await tap('osSave');await p.waitForSelector('#labToggle');await p.locator('[data-action="labSave"]').first().click();
 await p.waitForSelector('.appleSheet a[download]',{timeout:22000});
 const video=await p.evaluate(async()=>{let a=document.querySelector('.appleSheet a[download]');return await new Promise((ok,fail)=>{let v=document.createElement('video');v.onloadedmetadata=()=>ok([a.download,v.videoWidth*v.videoHeight]);v.onerror=()=>fail(Error('No exported stream'));v.src=a.href})});
 console.log('Recording',video);assert.ok(video[1]>8000)
 }finally{await b.close()}
})().catch(e=>{console.log(e.message.slice(0,330));process.exitCode=1});
