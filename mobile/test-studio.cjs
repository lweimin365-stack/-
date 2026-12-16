const {chromium}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
const url='https://appassets.androidplatform.net/assets/index.html';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',acceptDownloads:true});
 p.setDefaultTimeout(30000);
 const errors=[];
 p.on('pageerror',err=>{console.error(err);errors.push(String(err))});
 p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text());errors.push(msg.text())}});
 await p.route('**/*',route=>route.request().url()===url?route.fulfill({path:'assets/index.html',contentType:'text/html; charset=utf-8'}):route.abort());
 await p.addInitScript(()=>{
  window.out=[];window.calls=[];window.mode='normal';window.saved=true;
  window.StudyPaper={output:(v,isPrint)=>out.push([v,isPrint])};
  window.StudyTutor={
   config:()=>JSON.stringify({saved:window.saved,address:'https://api.deepseek.com/chat/completions',model:'deepseek-v4-flash'}),
   submit:(id,s,key)=>{
    const cmd=JSON.parse(s);
    calls.push(cmd);
    if(cmd.op==='save')window.saved=true;
    const sample={slides:[
     {title:'80 分能不能留下？',kind:'filter',op:'>=',limit:80,rows:[['小雨','92'],['小林','75'],['阿宁','80'],['小周','59']],note:'使用大于等于时，80 分也符合条件。'},
     {title:'谁在看这张表？',kind:'compare',rows:[['学生','只看个人成绩'],['教务处','管理全校数据'],['数据库','安排文件存放']],note:'同一张成绩表，三种人关心的事情不同。看清题目描述的是哪一层。'},
     {title:'三级模式',kind:'flow',rows:[['外模式','个人看到的部分'],['模式','全校的逻辑结构'],['内模式','数据的物理存放']],note:'模式规定全校的数据如何组织。'},
     {title:'一张表',kind:'table',rows:[['学号','分数'],['01','90'],['02','86']],note:'表头里的学号和分数描述逻辑结构。'},
     {title:'判断依据',kind:'compare',rows:[['题干','一张二维表'],['答案','模式']],note:'题目问一张表对应哪一层，答案是模式。'}
    ]};
    let text=cmd.op==='save'?'设置已保存':cmd.messages[0].content.includes('slides')?JSON.stringify(sample):'试试看。\n【流程图】读题：找条件；推演：看范围；结论：模式\n|学号|姓名|\n|---|---|\n|1|小雨|\n【标签】模式【速记】模式描述逻辑结构。';
    if(mode==='bad')text='没有返回分镜 <img src="aaa">';
    if(mode!=='wait')setTimeout(()=>window.tutorDone(id,true,text),20);return true
   },cancel:id=>window.cancelled=id
  }
 });
 const shot=n=>p.screenshot({path:'build/studio-'+n+'.png',animations:'disabled'});
 const tap=a=>p.locator(':is(#layout:not([inert]),#panel:not([hidden]),#labLayer:not([hidden]),#studySheet,#aiLayer:not([hidden])) [data-action="'+a+'"]:visible').first().tap();
 const back=()=>p.evaluate(()=>window.goBack());
 const video=()=>p.waitForFunction(()=>{let v=document.querySelector('#labVideo');return v&&!v.hidden&&v.readyState>=2&&v.duration>=20.9});
 const width=()=>p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.recRow,.recRight,.recActions,#labBody,.labHead,.labCtrl,.labInfo,.labChapters,.sheetScroll,.labQuick,.wordBar,.filmRun')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.id||n.className));
 await p.goto(url);

 const fs=require('node:fs'),zip=require('jszip');
 const output=async name=>{
  const dl=p.waitForEvent('download');await tap('studioExport');
  const f=await dl;await f.saveAs('build/'+name+'.pptx');
  const z=await zip.loadAsync(fs.readFileSync('build/'+name+'.pptx'));
  const slides=z.file(/^ppt\/slides\/slide\d+.xml$/);
  console.log('slides',name,slides.length);
  assert.equal(z.file(/^ppt\/notesSlides\/notesSlide\d+.xml$/).length,slides.length);
  assert.match(await slides[1].async('string'),/<a:tbl>/);
 };
 const check=async()=>{assert.deepEqual(await width(),[]);assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.deckPreview,.simPane,.simLinks,.simVerdict,.simPins,.simStep,.simTurn,.deckList,.studioHome')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>x.className)),[])};
 await tap('studio');await shot('home');await tap('film:chapter2');await tap('studioMode:deck');await shot('setup');await tap('filmLocal');await p.waitForSelector('.deckCover');await shot('cover');await output('chapter2');
 await tap('studioAt:2');await shot('filter');await check();await tap('studioWatch');await tap('labStep:1');await tap('labPlay');
 await p.waitForFunction(()=>Number(document.getElementById('labSeek').value)>7.32);
 await tap('labPlay');await shot('move');
 const pixels=await p.evaluate(()=>{
  const c=document.querySelector('#labCanvas'),ctx=c.getContext('2d'),input=document.querySelector('#labSeek');
  return [7,7.95].map(t=>{input.value=t;input.dispatchEvent(new Event('input'));return [...ctx.getImageData(204,303,1,1).data]})
 });
 assert.notDeepEqual(pixels[0],pixels[1]);
 await tap('simOpen:sql:');await p.waitForSelector('#simLimit');await back();
 const videoFile=p.waitForEvent('download');await tap('labSave');await (await videoFile).saveAs('build/chapter2.webm');
 await tap('studioDeck');await back();await back();
 await p.fill('#studioQuery','三级模式');await tap('film:v1k1q1');await tap('studioMode:deck');await tap('filmGenerate');await p.waitForSelector('.deckCover');
 await tap('studioAt:1');assert.match(await p.locator('.deckPreview').innerText(),/保留/);await output('sample');
 await tap('studioWatch');await tap('labPlay');await p.waitForFunction(()=>+document.getElementById('labSeek').value>1.3);await tap('labPlay');
 const clip=p.waitForEvent('download');await tap('labSave');await (await clip).saveAs('build/studio.webm');
 assert.equal(await p.evaluate(()=>calls.length),1);
 await p.reload();await tap('filmRecords');await p.waitForFunction(()=>document.querySelectorAll('.deckQuick').length===2);await p.locator('.deckQuick').first().tap();
 await p.evaluate(()=>{window.StudyLab={exportDeck:s=>{window.zipStart=s.slice(0,3);return true}}});await tap('studioExport');await p.waitForFunction(()=>window.zipStart==='UEs');
 await back();await back();await tap('labHome');await shot('lab');await tap('simOpen:sql:');await shot('sql');await check();
 const verdict=()=>p.locator('.simVerdict').innerText();
 assert.match(await verdict(),/2 个班/);await tap('simGroup:1');assert.match(await verdict(),/1 个班/);await tap('simOp');assert.match(await verdict(),/0 个班/);
 await p.fill('#simScore1','80');assert.match(await verdict(),/1 个班/);
 await p.locator('#simLimit').fill('65');assert.match(await verdict(),/2 个班/);
 await tap('simStep:1');await shot('intermediate');await tap('simSave');await video();await check();
 await tap('simRetry');assert.equal(await p.inputValue('#simLimit'),'65');assert.equal(await p.inputValue('#simScore1'),'80');
 await back();await back();await back();await tap('simOpen:key:');await shot('key');assert.match(await verdict(),/A 是候选码/);
 await tap('simAttr:1');assert.match(await verdict(),/不是候选码/);await tap('simRule:1');assert.match(await verdict(),/不是超码/);await tap('simStep:1');await check();
 await back();await tap('simOpen:lock:');await tap('simTake:T1:A');await tap('simTake:T2:B');await tap('simTake:T1:B');await tap('simTake:T2:A');
 await shot('lock');assert.match(await p.locator('.graph').innerText(),/发生死锁/);await tap('simTake:T1:undo');assert.match(await p.locator('.graph').innerText(),/没有等待/);
 await tap('simUndo');assert.match(await p.locator('.graph').innerText(),/发生死锁/);await tap('simSave');await video();assert.equal(await p.locator('#labSeek').getAttribute('max'),'35');
 await tap('labStep:4');await p.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-28)<.1);await shot('replay');
 await p.reload();await tap('labHistory');await p.waitForFunction(()=>document.querySelectorAll('.labRow').length===2);await p.locator('.labRow').first().tap();await video();await tap('simRetry');
 assert.match(await p.locator('.graph').innerText(),/发生死锁/);await back();await back();await back();await tap('size');
 await p.setViewportSize({width:320,height:600});await tap('labHome');
 for(const type of ['sql','key','lock']){await tap('simOpen:'+type+':');await check();await shot('small-'+type);await back()}
 await back();await tap('filmRecords');await p.locator('.deckQuick').first().tap();await tap('studioAt:1');await check();await shot('small-deck');
 assert.deepEqual(errors,[]);console.log('All studio checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
