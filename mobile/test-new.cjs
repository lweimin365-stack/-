const {chromium}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
const url='https://appassets.androidplatform.net/assets/index.html';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',acceptDownloads:true});
 p.setDefaultTimeout(5300);
 const errors=[];
 p.on('pageerror',err=>{console.error(err);errors.push(String(err))});
 p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text());errors.push(msg.text())}});
 await p.route('**/*',route=>route.request().url()===url?route.fulfill({path:'assets/index.html',contentType:'text/html; charset=utf-8'}):route.abort());
 await p.addInitScript(()=>{
  window.out=[];window.calls=[];window.mode='normal';window.saved=false;
  window.StudyPaper={output:(v,isPrint)=>out.push([v,isPrint])};
  window.StudyTutor={
   config:()=>JSON.stringify({saved:window.saved,address:'https://api.deepseek.com/chat/completions',model:'deepseek-v4-flash'}),
   submit:(id,s,key)=>{
    const cmd=JSON.parse(s);
    calls.push(cmd);
    if(cmd.op==='save')window.saved=true;
    const sample={slides:[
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
 const shot=n=>p.screenshot({path:'build/new-'+n+'.png',animations:'disabled'});
 const tap=a=>p.locator(':is(#layout:not([inert]),#panel:not([hidden]),#labLayer:not([hidden]),#studySheet,#aiLayer:not([hidden])) [data-action="'+a+'"]:visible').first().tap();
 const back=()=>p.evaluate(()=>window.goBack());
 const video=()=>p.waitForFunction(()=>{let v=document.querySelector('#labVideo');return v&&!v.hidden&&v.readyState>=2&&v.duration>=20.9});
 const width=()=>p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.recRow,.recRight,.recActions,#labBody,.labHead,.labCtrl,.labInfo,.labChapters,.sheetScroll,.labQuick,.wordBar,.filmRun')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.id||n.className));
 await p.goto(url);
 await tap('tab:paper');await shot('paper');await tap('recall:1');await shot('rec');assert.deepEqual(await width(),[]);
 await tap('recMask');await shot('masked');assert.equal(await p.locator('.recWhy').count(),0);
 await tap('recShow:v1k1q1');assert.equal(await p.locator('.recWhy').count(),1);
 await tap('recFlag:v1k1q1:again');await tap('recFilter:again');assert.equal(await p.locator('.recRow').count(),1);
 await tap('recFlag:v1k1q1:yes');assert.equal(await p.locator('.recRow').count(),0);
 await tap('recJump');await tap('recAt:v1k7q1');await tap('recMask');await shot('diagram');
 await tap('recOutput');await tap('recPdf');await tap('recOutput');await tap('recPrint');
 assert.deepEqual(await p.evaluate(()=>out),[[1,false],[1,true]]);
 await back();await tap('size');await p.setViewportSize({width:320,height:610});
 let count=0;
 for(let v=1;v<=10;v++){
  await tap('recall:'+v);assert.deepEqual(await width(),[]);
  count+=await p.locator('.recWhy').count();
  if(v===1)await shot('rec-small');await back()
 }
 assert.equal(count,345);
 await tap('size');await p.setViewportSize({width:390,height:844});await tap('start:v:1');await shot('quiz');
 await p.locator('.problem .inlineWord').last().tap();await shot('term');await back();
 await tap('answer:A');await tap('film:v1k1q1');await tap('filmConfig');await p.fill('#aiKey','mock_test');await tap('aiSave');await p.waitForSelector('#filmFocus');
 await p.fill('#filmFocus','一张表怎么看');await tap('filmStyle:1');await shot('setup');
 await tap('filmGenerate');await video();await shot('video');assert.deepEqual(await width(),[]);
 assert.equal(await p.locator('#labSeek').getAttribute('max'),'28');await tap('labStep:3');
 await p.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-21)<.1);
 assert.match(await p.evaluate(()=>calls.at(-1).messages[1].content),/一张表怎么看/);
 await back();await back();assert.equal(await p.locator('.option.wrong').count(),1);
 await tap('tutor');await p.fill('#aiQuestion','画个图');await tap('aiSend');await p.waitForSelector('.aiAnswer .diag');assert.equal(await p.locator('.aiAnswer table').count(),1);await shot('chat');await back();await back();await tap('tab:home');
 await tap('chapter:1');await tap('film:chapter1');await p.evaluate(()=>window.mode='wait');await tap('filmGenerate');await tap('filmStop');
 assert.ok(await p.evaluate(()=>window.cancelled));await p.evaluate(()=>window.mode='bad');
 await tap('filmGenerate');await p.waitForSelector('#filmNotice details');assert.equal(await p.locator('#filmNotice img').count(),0);
 await tap('filmLocal');await video();await shot('chapter');await tap('labStep:8');await p.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-56)<.1);
 const file=p.waitForEvent('download',{timeout:30000});await tap('labSave');await (await file).saveAs('build/lesson.webm');
 await p.reload();await tap('filmRecords');await p.waitForFunction(()=>document.querySelectorAll('.labRow').length===2);await shot('records');
 await p.locator('.labRow').last().tap();await video();await back();await back();
 await tap('size');await p.setViewportSize({width:320,height:610});
 const audit=await p.evaluate(()=>{
  function click(a){let n=document.querySelector('[data-action="'+a+'"]');if(!n)throw Error(a);n.click()}
  let missing=[],wide=[],terms=0;
  for(let i=1;i<=8;i++){click('chapter:'+i);click('film:chapter'+i);if(!document.querySelector('#filmFocus'))throw Error(i);window.goBack();window.goBack()}
  click('tab:search');click('choose:0');
  for(const q of bank.questions){
   let nodes=document.querySelectorAll('.inlineWord,.termTag');
   if(!nodes.length)missing.push([q.id,q.tags]);terms+=nodes.length;
   for(let node of nodes){node.click();if(!document.querySelector('.sheetScroll h2'))throw Error('term '+q.id);window.goBack()}
   click('film:'+q.id);
   let b=document.getElementById('labBody');if(b.scrollWidth>b.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1)wide.push(q.id);
   window.goBack();click('next')
  }
  return {missing,wide,terms}
 });
 console.log('recall',count,'film, terms, width',audit);
 assert.deepEqual(audit.missing,[]);assert.deepEqual(audit.wide,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
