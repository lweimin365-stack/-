const {chromium}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
const url='https://appassets.androidplatform.net/assets/index.html';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',acceptDownloads:true});
 p.setDefaultTimeout(25000);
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
 await p.addInitScript(()=>{
  window.calls=[];
  window.StudyTutor={config:()=>JSON.stringify({saved:true,model:'mock-provider',address:'https://example.invalid/chat/completions'}),
   submit:(id,s)=>{calls.push(JSON.parse(s));setTimeout(()=>tutorDone(id,true,window.reply),15);return true},cancel:()=>{}}
 });
 await p.goto(url);await tap('studio');await tap('dirDemo');await p.waitForSelector('#dirFrame svg');await seek(3.9);
 assert.equal(await p.locator('#labSeek').getAttribute('max'),'25');
 await shot('track');await tap('labNext');await seek(14.6);await shot('loop');
 await tap('labNext');await tap('dirOption:1');await tap('labPlay');await seek(20);await shot('choice');
 assert.match(await p.innerText('#dirCaption'),/多等/);
 await tap('dirOption:0');await tap('labPlay');await seek(22);await shot('release');await small();
 async function download(a,f){
  const dl=p.waitForEvent('download',{timeout:85000});await tap(a);await (await dl).saveAs('build/'+f)
 }
 await download('labSave','train.webm');
 await tap('studioDeck');await tap('studioAt:2');await shot('deck');await download('studioExport','train.pptx');
 const z=await zip.loadAsync(fs.readFileSync('build/train.pptx'));assert.equal(z.file(/^ppt\/media\/.*png$/).length,3);
 await p.reload();await tap('filmRecords');await p.locator('.labRow').first().tap();await tap('dirRedo');await p.fill('#dirArt','水墨风，跟着车移动');await shot('prompt');
 await p.evaluate(()=>window.reply='<lesson><scene title="另一个构图" duration="5"><cue at="0">先看蓝线</cue><cue at="2">球到达终点</cue><svg viewBox="0 0 500 300"><path stroke="#11acca" d="M50 140 Q250 10 450 140" fill="none"/><circle r="30" fill="#554422"><animateMotion path="M50 140 Q250 10 450 140" dur="2s"/></circle><text x="12" y="250" font-size="22">原创构图</text></svg></scene></lesson>');
 await tap('filmGenerate');await p.waitForSelector('#dirFrame circle');
 const before=await p.getAttribute('#dirFrame circle','transform');await seek(2.5);
 assert.notEqual(before,await p.getAttribute('#dirFrame circle','transform'));assert.match(await p.innerText('#dirCaption'),/终点/);
 assert.equal(await p.evaluate(()=>calls[0].animation),true);assert.match(await p.evaluate(()=>calls[0].messages[1].content),/水墨风/);
 assert.equal(await p.evaluate(()=>calls.length),1);
 await p.setViewportSize({width:320,height:640});await small();await tap('dirRedo');await p.evaluate(()=>window.reply='<lesson><scene title="截断"');await tap('filmGenerate');await p.waitForSelector('#filmNotice details');
 assert.equal(await p.locator('#filmNotice svg').count(),0);
 assert.deepEqual(errors,[]);console.log('AI artwork, history, seeking, options, output, malformed response OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
