const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
process.chdir(__dirname);
const flow={type:'flow',title:'握手途中丢包',goal:'给服务器发出连接请求，选择丢包或按时送达，观察双方状态。',
 nodes:['客户端 A','服务端 B'],states:[
 {title:'发起连接',note:'客户端发出 SYN，服务端收到后回复 SYN + ACK。试着改变这次回复的命运。',active:0,values:['等待回复','已发送回复'],actions:[{label:'正常送达',to:1},{label:'模拟丢包',to:2}]},
 {title:'连接已建立',note:'客户端收到回复后发回 ACK，服务端也收到了。',active:1,values:['ESTABLISHED','ESTABLISHED'],actions:[]},
 {title:'等待超时',note:'服务器还没收到最终确认。这里模拟服务器先超时。',active:1,values:['SYN-SENT','SYN-RCVD'],actions:[{label:'重传并完成握手',to:1}]}],
 quiz:{ask:'握手时，哪一种报文不占序号？',choices:['SYN','纯 ACK'],correct:1,why:'没有数据的纯确认不占序号。'}};
const meter={type:'meter',title:'带宽越高，发送越快吗？',goal:'把带宽翻一倍，再看同一个数据包需要多长时间才能送上链路。',
 inputs:[{label:'分组长度',unit:'B',min:100,max:2000,step:100,value:1000},{label:'带宽',unit:'Mbps',min:1,max:100,step:1,value:10}],
 outputs:[{label:'发送时延',unit:'ms',expr:['/',['*','x',8],['*','y',1000]],formula:'长度 × 8 ÷ (带宽 × 1000)'}],note:'带宽越大，发送同一组比特用时越短。传播时延不由带宽决定。',
 quiz:{ask:'分组长度不变，带宽翻倍，发送时延怎样变化？',choices:['减半','不变'],correct:0,why:'发送时延等于分组比特数除以带宽。'}};
const ctx=vm.createContext({subject:'计算机网络'});
for(const file of ['network-models','network-cards','interactive-model'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),ctx);
const {netModels:N,netExperiments:net,experimentModel:E}=ctx;
const local=net.local('switch','netq67');
for(const k of Object.keys(net.cards))assert.equal(E.validate(net.local(k),[k]).type,k);
assert.equal(N.switching(N.frames).events.map(e=>e.ports.join('')).join('/'),'234/1/124/2');
assert.equal(N.switching(['AB','B*']).last.ports.join(''),'134');
assert.equal(N.handshake(true,300,700,200).at(-1)[5],'seq 701 · ack 501');
assert.equal(N.receive([true,false,true],0).ack,2001);
assert.equal(N.receive([true,true,true],2000).free,3000);
assert.equal(N.route([]).paths.E,'ADE');assert.equal(N.route(['DE']).dist.E,7);
assert.equal(N.route(['DE','BE','CE']).paths.E,undefined);
assert.equal(N.subnet(5,31).lo,248);
for(const [n,mtu,offset] of [[3820,1500,370],[4000,1420,350],[1501,1501,0]])assert.equal(N.fragments(n,mtu).rows.at(-1).offset,offset);
for(const n of [100,500,510,3801,65535])for(const mtu of [500,501,1500,1501,2000]){
 const f=N.fragments(n,mtu);
 assert.equal(f.rows.reduce((a,b)=>a+b.bytes,0),n-20);
 assert.ok(f.rows.every(r=>r.total<=mtu&&(!r.mf||r.bytes%8===0)&&Number.isInteger(r.offset)));
}
assert.throws(()=>N.fragments(1000,0));
assert.throws(()=>E.calculate(['constructor',1,1],[]));
assert.throws(()=>E.calculate(['/',1,0],[]));
assert.throws(()=>E.calculate(['pow',10,999],[]));
assert.throws(()=>E.validate({...flow,states:[flow.states[0],flow.states[2],flow.states[2]]},['flow']));
assert.throws(()=>E.validate({...meter,outputs:[{...meter.outputs[0],expr:'this.alert()'}]},['meter']));
assert.equal(E.parse('json '+JSON.stringify(flow),['flow']).states.length,3);
assert.equal(E.calculate(E.validate(meter,['meter']).outputs[0].expr,[1000,10]),0.8);
console.log('PASS – local models and generated data validation');
async function browserTest(engine,web){
 const b=await engine.launch(web?{}:{channel:'msedge'}),name=web?'webkit':'edge',url='https://review.example.invalid/';
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[],reqs=[];let answer,hold=false;
  p.on('pageerror',e=>{console.error(e.message.slice(0,250));errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('service worker'))errors.push(m.text().slice(0,180))});
  p.setDefaultTimeout(4800);
  await p.route('**/*',async r=>{
   const a=r.request();
   if(a.url()===url)return r.fulfill({body:fs.readFileSync(web?'../output/iPhone/web/index.html':'assets/index.html'),contentType:'text/html; charset=utf-8'});
   if(a.url()===url+'app.webmanifest')return r.fulfill({body:'{}',contentType:'application/manifest+json'});
   if(a.url()==='https://example.invalid/v1/chat/completions'){
    if(a.method()==='OPTIONS')return r.fulfill({headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}});
    reqs.push(a.postDataJSON());
    if(hold)await new Promise(resolve=>setTimeout(resolve,350));
    return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{choices:[{message:{content:answer}}]}});
   }
   errors.push('unexpected '+a.url());return r.abort();
  });
  await p.addInitScript(web=>{
   if(!localStorage.getItem('study.subject'))localStorage.setItem('study.subject','net');
   if(web)return;
   window.sent=[];window.configured=false;
   window.StudyTutor={
    config:()=>JSON.stringify({saved:window.configured,address:'https://example.invalid/v1/chat/completions',model:'demo-model'}),
    submit:(id,str,key)=>{
     let cmd=JSON.parse(str);
     if(cmd.op==='save'){window.configured=true;setTimeout(()=>window.tutorDone(id,true,'已保存'),15);return true}
     if(key)throw Error('key sent in experiment request');window.sent.push(cmd);
     setTimeout(()=>window.tutorDone(id,true,window.answer),window.hold?350:15);return true;
    },cancel:id=>{window.cancelled=id}
   };
  },web);
  const tap=async(...args)=>{for(const a of args)await p.locator('[data-action="'+a+'"]:visible').first().click()};
  const back=()=>p.evaluate(()=>window.goBack());
  const shot=async id=>{await p.screenshot({path:'build/lx-'+name+'-'+id+'.png'})};
  const fit=async()=>{const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#labBody,.lxStage,.lxWrap,.lxCard,.lxMeta,.lxSend,.lxTable,.lxDiagram')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2).map(n=>[n.nodeName,n.className+'',n.scrollWidth,n.clientWidth]));assert.deepEqual(bad,[])};
  const see=s=>p.waitForSelector(s);const txt=s=>p.innerText(s);
  const mock=async (v,wait=false)=>{answer=typeof v==='string'?v:JSON.stringify(v);hold=wait;await p.evaluate(([answer,hold])=>Object.assign(window,{answer,hold})&&true,[answer,hold])};
  const generate=async v=>{await mock(v);await tap('lxGenerate');await see('#lxQuiz');await p.waitForFunction(()=>document.querySelector('#lxStamp').textContent.includes('已保存'));await fit()};
  const calls=async()=>web?reqs:await p.evaluate(()=>window.sent);
  await p.goto(url);await see('.lxEntry');await shot('home');await tap('lxOpen');await see('.lxShelf');await shot('setup');await back();
  await tap('tab:search');await p.fill('#find','67');await tap('choose:0');await p.fill('#scratch','private draft 123');await tap('reveal');await tap('labOpen:netq67');
  await tap('lxAct:send:AB');await fit();await shot('switch');assert.match(await txt('#lxVisual'),/泛洪至端口 2、3、4/);
  await tap('lxAct:send:BA');assert.match(await txt('#lxVisual'),/单播至端口 1/);await tap('lxUndo');assert.match(await txt('#lxVisual'),/泛洪/);
  await p.selectOption('[data-live="dst"]','*');await tap('lxAct:send:manual');assert.match(await txt('#lxVisual'),/广播至/);
  await tap('lxReset','lxKeep');await p.waitForFunction(()=>document.querySelector('#lxStamp').textContent.includes('已保存'));
  await back();assert.equal(await p.inputValue('#scratch'),'private draft 123');assert.ok(await p.locator('#solution').isVisible());
  await tap('lxOpen:netq67');await p.fill('#lxFocus','想比较已知单播和泛洪');await tap('filmConfig');
  await p.selectOption('#aiProvider','custom');await p.fill('#aiAddress','https://example.invalid/v1');await p.fill('#aiModel','demo-model');await p.fill('#aiKey','testonly');await tap('aiSave');
  await see('#lxFocus');assert.equal(await p.inputValue('#lxFocus'),'想比较已知单播和泛洪');
  await generate({...local,title:'观察回帧',params:{frames:['DB','BD']}});await tap('lxAct:send:DB');
  assert.match(await txt('#lxVisual'),/D → B/);
  const first=(await calls())[0];assert.equal(first.messages.length,2);
  assert.match(first.messages[1].content,/已知单播和泛洪/);assert.doesNotMatch(JSON.stringify(first),/private draft|testonly/);
  await back();await back();await back();await tap('tab:home','lxOpen');
  await p.selectOption('#lxSource','chapter4');await tap('lxMode:flow');await generate(flow);await shot('flow');
  await tap('lxAct:go:1');assert.match(await txt('#lxVisual'),/等待超时/);await tap('lxAct:go:0');assert.match(await txt('#lxVisual'),/连接已建立/);
  await tap('lxUndo','lxAnswer:0');assert.equal(await p.locator('.lxOption.bad').count(),1);await tap('lxAnswer:1');assert.equal(await p.locator('.lxOption.ok').count(),1);
  await tap('lxReset');assert.match(await txt('#lxVisual'),/发起连接/);await back();
  await p.selectOption('#lxSource','chapter1');await tap('lxMode:meter');await generate(meter);await shot('meter');
  await p.locator('[data-live=v1]').fill('20');assert.match(await txt('#lxVisual'),/0.4 ms/);await tap('lxUndo');assert.match(await txt('#lxVisual'),/0.8 ms/);
  await p.locator('.lxNumber').first().fill('1500');await p.locator('.lxNumber').first().blur();assert.match(await txt('#lxVisual'),/1.2 ms/);
  await p.locator('.lxNumber').first().fill('3001');await p.locator('.lxNumber').first().blur();assert.equal(await p.locator('.lxNumber').first().inputValue(),'1500');
  await back();await mock('invalid');await tap('lxGenerate');await see('.lxError');
  await mock(meter,true);await tap('lxGenerate','lxCancel');await p.waitForTimeout(430);assert.equal(await p.locator('#lxQuiz').count(),0);
  await generate({...meter,title:'<em>可重复的参数实验</em>'});assert.equal(await p.locator('.lxTitle em').count(),0);
  await back();await back();await tap('materials');await p.locator('.matPaste summary').click();
  await p.fill('#matPaste','TCP 协议是面向连接的传输协议。建立连接需要三次握手。网络层负责路由选择，数据链路层负责帧传输。');await tap('matAdd','matLocal');
  await see('.matCard');await tap('lxOpen:card-0');await generate(flow);
  assert.match((await calls()).at(-1).messages[1].content,/导入卡片/);
  await back();await back();await see('.matCard');
  await p.reload();await tap('labHistory');await see('.labRow');assert.equal(await p.locator('#labList .labRow').count(),6);
  await p.locator('#labList .labRow').nth(1).click();await see('#lxQuiz');assert.match(await txt('.lxTitle'),/<em>/);
  await back();await p.locator('#labList .labDelete').first().click();await p.locator('#labList .labDelete').first().click();
  await p.waitForFunction(()=>document.querySelectorAll('#labList .labRow').length===5);await back();
  await tap('labHome');await see('.lxShelf');
  for(const width of [320,768]){
   await p.setViewportSize({width,height:width===320?640:1000});
   for(const t of Object.keys(net.cards)){
    await tap('lxExample:'+t+':');await fit();
    if(t==='handshake'){
     await tap('lxAct:toggle','lxAct:step','lxAct:step');assert.match(await txt('#lxVisual'),/丢失/);await shot('tcp'+width);
     await tap('lxAct:step','lxAct:step','lxAct:step','lxAct:step');assert.match(await txt('#lxVisual'),/ack 501/);
    }
    if(t==='receive'){await tap('lxAct:recv:1','lxAct:recv:3');assert.match(await txt('#lxVisual'),/2001/);await tap('lxAct:recv:2','lxAct:read');assert.match(await txt('#lxVisual'),/3000 B/)}
    if(t==='route'){await tap('lxAct:link:DE');assert.match(await txt('#lxVisual'),/代价 7/);await shot('route'+width)}
    if(t==='fragment'){assert.match(await txt('.lxTable'),/370/);await p.locator('[data-live=mtu]').fill('500');assert.equal(await p.locator('.lxTable tbody tr').count(),8)}
    if(t==='subnet'){await p.locator('[data-live=bits]').fill('5');assert.match(await txt('#lxVisual'),/255.255.255.248/);await tap('lxAct:index:1');assert.match(await txt('#lxVisual'),/160.8/)}
    await fit();await back();
   }
  }
  await tap('netCalc');await p.selectOption('#netMode','2');await tap('netRun');assert.match(await txt('#netOut'),/3 片/);await back();await back();
  for(const id of ['os','mcu','db']){
   await tap('course:'+id);await p.waitForSelector('[data-action="course:'+id+'"].current');await tap('chapter:1','lxOpen:chapter1');
   await see('.lxIntro');assert.equal(await p.locator('.lxShelf').count(),0);
   assert.equal(await p.locator('#lxRecent .labRow').count(),0);
   await tap('filmConfig');await p.selectOption('#aiProvider','custom');await p.fill('#aiAddress','https://example.invalid/v1');
   await p.fill('#aiModel','demo-model');await p.fill('#aiKey','testonly');await tap('aiSave');await see('#lxFocus');
   await generate({...flow,title:id+' 课堂情境'});
   assert.equal(JSON.parse((await calls()).at(-1).messages[1].content).course,({os:'操作系统',mcu:'单片机原理与应用',db:'数据库原理'})[id]);
   await back();await back();await back();await tap('labHistory');await see('#labList .labRow');assert.equal(await p.locator('#labList .labRow').count(),1);
   await p.locator('#labList .labRow').first().click();await see('.lxTitle');assert.equal(await txt('.lxTitle'),id+' 课堂情境');
   await back();await back();
  }
  assert.deepEqual(errors,[]);console.log(name,'PASS – generation, recovery, offline replay, all six labs, navigation and isolation');
 }finally{await b.close()}
}
(async()=>{await browserTest(chromium,false);await browserTest(webkit,true)})().catch(e=>{console.error(String(e.stack).slice(0,1400));process.exitCode=1});
