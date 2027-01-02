const {webkit,devices}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
process.chdir(__dirname);
const code=fs.readFileSync('build/iphone-import.js','utf8'),raw=fs.readFileSync('build/iphone-offline.json','utf8');
const file=new Map([['/picked',raw]]),key=new Map(),saves=[],errors=[];
const fm={documentsDirectory:()=>'/doc',joinPath:(x,y)=>x+'/'+y,fileExists:x=>file.has(x),readString:x=>file.get(x),createDirectory:x=>file.set(x,true),writeString:(x,y)=>file.set(x,y),remove:x=>file.delete(x),move:(x,y)=>{file.set(y,file.get(x));file.delete(x)}};
const api={FileManager:{local:()=>fm},Keychain:{contains:k=>key.has(k),get:k=>key.get(k),set:(x,y)=>key.set(x,y),remove:x=>key.delete(x)},Script:{complete:()=>{}},DocumentPicker:{open:async()=>['/picked'],exportData:async(data,name)=>{saves.push({data,name});return [name]}},Data:{fromString:s=>({getBytes:()=>Buffer.from(s),toBase64String:()=>Buffer.from(s).toString('base64')}),fromBase64String:s=>Buffer.from(s,'base64')},Alert:class{addAction(){}addCancelAction(){}async presentAlert(){if(this.title!=='导入五科题库'){console.error(this.title,this.message);errors.push(this.title)}return 0}},Request:class{constructor(address){this.address=address}async loadString(){assert.equal(this.address,'https://example.invalid/v1/chat/completions');assert.equal(this.headers.Authorization,'Bearer testonly');this.response={statusCode:200};return JSON.stringify({choices:[{message:{content:'虚拟内存例题。'}}]})}}};
(async()=>{
 const b=await webkit.launch();
 try{
  const p=await b.newPage({...devices['iPhone 13'],deviceScaleFactor:1});
  p.setDefaultTimeout(6000);p.on('pageerror',e=>{console.error(String(e).slice(0,80));errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))});
  let stop;
  api.WebView=class{
    async loadHTML(html){await p.goto('about:blank');await p.setContent(html,{waitUntil:'load'})}
    async present(){return new Promise(resolve=>stop=resolve)}
    async evaluateJavaScript(js,cb){if(cb)return p.evaluate('new Promise(completion=>{'+js+'})');return p.evaluate(js)}
  };
  let launch=()=>new AsyncFunction(...Object.keys(api),code)(...Object.values(api));
  let run=launch();
  const tap=async a=>p.locator(':is(#layout:not([inert]),#panel:not([hidden]),#aiLayer:not([hidden]),#labLayer:not([hidden])) [data-action="'+a+'"]:visible').first().click();
  const back=()=>p.evaluate(()=>window.goBack());
  await p.waitForSelector('.hero');await tap('labHome');await tap('sqlOpen');await p.waitForFunction(()=>document.querySelector('.sqlErr')||!document.querySelector('[data-action="sqlRun"]').disabled);
  if(await p.locator('.sqlErr').count())throw Error(await p.innerText('#sqlOutput'));
  await tap('sqlRun');await p.waitForFunction(()=>document.querySelector('#sqlOutput').textContent.includes('王明'));await back();await back();
  await tap('course:os');await p.waitForSelector('.osCourse .hero');await tap('tab:paper');await tap('start:v:4');await tap('answer:D');await back();await tap('recall:4');await tap('recOutput');await tap('recPdf');await p.waitForTimeout(250);
  assert.equal(saves[0].data.subarray(0,4).toString(),'%PDF');assert.equal(saves[0].name,'操作系统-全题库复习（原有52题）-背题本.pdf');await back();await tap('tab:home');
  await tap('api');await p.selectOption('#aiProvider','custom');await p.fill('#aiAddress','https://example.invalid/v1');await p.fill('#aiModel','simulated');await p.fill('#aiKey','testonly');await tap('aiSave');await tap('tutor');await p.fill('#aiQuestion','什么是虚拟内存？');await tap('aiSend');await p.waitForSelector('.aiAnswer');assert.match(await p.innerText('#aiLayer'),/虚拟内存例题/);
  await tap('nbClip:'+await p.locator('.chatTurn').first().getAttribute('id').then(s=>s.slice(5)));
  await p.fill('#nbText','离线容器中的课堂笔记');await p.locator('.nbDone').click();await back();
  await tap('labHome');await tap('labTopic:page');await tap('osRun');await tap('osSave');await p.waitForSelector('#labToggle');await back();await back();await back();
  await tap('studio');await tap('film:chapter1');await tap('studioMode:deck');await tap('filmLocal');await tap('studioExport');
  for(let i=0;i<30&&saves.length<2;i++)await p.waitForTimeout(150);
  assert.equal(saves[1].data.subarray(0,2).toString(),'PK');console.log('simulated iPhone exports',saves.map(v=>v.data.length));
  stop();await run;assert.equal(errors.length,0);await p.goto('about:blank');
  run=launch();await p.waitForSelector('.osCourse .hero');assert.match(await p.innerText('.hero'),/1 \/ 110/);assert.match(await p.innerText('#homeNotes'),/虚拟内存/);
  await tap('tab:notebook');assert.equal(await p.locator('.nbCard').count(),1);
  await tap('nbRead:0');assert.match(await p.innerText('#nbPreview'),/离线容器中的课堂笔记/);
  await p.locator('.nbExcerpt summary').click();assert.match(await p.innerText('.nbQuote'),/虚拟内存例题/);await back();
  await tap('nbExport');for(let i=0;i<25&&saves.length<3;i++)await p.waitForTimeout(120);
  assert.match(saves[2].data.toString(),/离线容器中的课堂笔记/);await tap('tab:home');
  await tap('labHistory');await p.waitForSelector('.labRow');assert.equal(await p.locator('.labRow').count(),1);
  stop();await run;assert.equal(errors.length,0);
  console.log('simulated native container PASS including full first import, switching, reload, storage, mock model, PDF, PPTX, SQL')
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,710));process.exitCode=1})
