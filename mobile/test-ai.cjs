const {chromium}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
const url='https://appassets.androidplatform.net/assets/index.html';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'zh-CN'});
 p.setDefaultTimeout(9000);
 const errors=[];
 p.on('pageerror',err=>errors.push(String(err)));
 p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await p.route('**/*',route=>route.request().url()===url?route.fulfill({path:'assets/index.html',contentType:'text/html; charset=utf-8'}):route.abort());
 await p.addInitScript(()=>{
    var cfg={saved:false};window.calls=[];window.mode='ok';
    window.StudyTutor={
      config:()=>JSON.stringify(cfg),
      submit:(id,s,key)=>{
        let j=JSON.parse(s);
        if(j.op==='save')cfg={saved:true,address:j.address,model:j.model};
        if(j.op==='forget')cfg={saved:false};
        calls.push({id,cmd:j,hasKey:!!key});
        const fail=window.mode==='fail';
        if(window.mode!=='wait')setTimeout(()=>window.tutorDone(id,!fail,fail?'连接失败':j.op==='ask'?'**模式**记录全校共用的表结构。\n\n你选的外模式只对应一部分用户看到的数据。比如，老师只看本班同学的成绩。\n\x60\x60\x60sql\nSELECT Sno FROM S;\n\x60\x60\x60\n<示例>':'设置已保存'),5);
        return true;
      },
      cancel:id=>{window.cancelled=id}
    }
 });
 await p.goto(url);await p.waitForSelector('.hero');
 const el=a=>p.locator(':is(#layout:not([inert]),#panel:not([hidden]),#aiLayer:not([hidden])) [data-action="'+a+'"]:visible').first();
 const tap=async a=>{await el(a).tap();if(/^ai(Save|Send|Test|Forget)$/.test(a))await p.waitForFunction(()=>window.mode==='wait'||!document.querySelector('#aiLayer button[disabled]'))};
 const shot=name=>p.screenshot({path:'build/'+name+'.png'}), back=()=>p.evaluate(()=>window.goBack());
 const type=(id,t)=>p.locator('#'+id).fill(t);
 const last=()=>p.evaluate(()=>window.calls[window.calls.length-1]);
 const hist=()=>p.locator('.aiAnswer').count();
 const overflow=()=>p.evaluate(()=>[...document.querySelectorAll('.aiFlow,#aiLayer,.aiTop,.aiComposer')].some(n=>n.scrollWidth>n.clientWidth+2));
 await tap('tab:paper');await tap('start:v:1');await tap('answer:A');await shot('ai-quiz');
 await tap('tutor');await shot('ai-new');await tap('aiPrompt:1');assert.equal(await last(),undefined);
 await shot('ai-settings');await tap('aiSave');assert.match(await p.locator('#aiNotice').textContent(),/Key/);
 await type('aiKey','sample_value_for_test');await tap('aiTest');
 assert.equal((await last()).cmd.op,'test');assert.equal((await last()).cmd.messages,undefined);
 await tap('aiSave');await p.locator('.aiAnswer').waitFor();assert.equal(await p.locator('#aiQuestion').inputValue(),'');assert.match((await last()).cmd.messages[1].content,/选了 A/);
 assert.equal(await hist(),1);assert.match((await last()).cmd.messages[1].content,/题库标准选项 B/);
 assert.equal((await last()).hasKey,false);assert.equal(await p.locator('#aiThread pre').count(),1);
 assert.equal(await p.locator('#aiThread 示例').count(),0);
 await shot('ai-response');
 await type('aiQuestion','能换个例子吗？');await tap('aiSend');assert.equal((await last()).cmd.messages.length,4);
 await back();assert.equal(await p.locator('#solution').isVisible(),true);assert.equal(await p.locator('.wrong').count(),1);
 await tap('next');await tap('tutor');assert.equal(await hist(),0);await back();
 await tap('prev');await tap('tutor');assert.equal(await hist(),2);
 await p.evaluate(()=>window.mode='fail');await type('aiQuestion','再讲一遍');await tap('aiSend');assert.match(await p.locator('#aiNotice').textContent(),/失败/);
 assert.equal(await p.locator('#aiQuestion').inputValue(),'再讲一遍');
 await p.evaluate(()=>window.mode='wait');await tap('aiSend');await tap('aiSend');
 await p.evaluate(()=>window.tutorDone(window.cancelled,true,'late response'));assert.equal(await hist(),2);assert.equal(await p.locator('#aiQuestion').inputValue(),'再讲一遍');
 await p.evaluate(()=>window.mode='ok');await tap('aiSend');assert.equal(await hist(),3);
 await tap('aiClear');await tap('aiClear');assert.equal(await hist(),0);
 await back();await tap('grid');await tap('skip:22');
 await type('scratch','我的草稿内容');await tap('tutor');await tap('aiPrompt:0');await p.locator('.aiAnswer').waitFor();
 assert.match((await last()).cmd.messages[1].content,/RNAME/);assert.match((await last()).cmd.messages[1].content,/张伟/);assert.doesNotMatch((await last()).cmd.messages[1].content,/我的草稿内容/);
 await p.locator('#aiAttach').check();await type('aiQuestion','检查我的答案');await tap('aiSend');
 assert.match((await last()).cmd.messages[1].content,/我的草稿内容/);
 await tap('api');await p.locator('#aiProvider').selectOption('custom');
 await type('aiKey','temporary-test-value');await type('aiAddress','https://example.org/v1');assert.equal(await p.locator('#aiKey').inputValue(),'');await type('aiModel','custom-model');await tap('aiTest');
 assert.match(await p.locator('#aiNotice').textContent(),/填写/);await type('aiKey','sample_value_for_test');await tap('aiSave');
 await p.locator('#aiQuestion').waitFor();assert.equal(await hist(),0);assert.equal((await last()).cmd.address,'https://example.org/v1/chat/completions');
 await back();await back();await tap('tab:home');await tap('chapter:1');await tap('tutor');assert.match(await p.locator('#aiMaterials').textContent(),/成绩/);
 await back();await back();await tap('extra:words');await type('lookup','候选码');await p.locator('.askTerm:visible').first().tap();
 assert.match(await p.locator('#aiMaterials').textContent(),/候选码/);
 await back();await back();await tap('size');await p.setViewportSize({width:320,height:640});
 await tap('tutor');assert.equal(await overflow(),false);await shot('ai-small');
 await tap('api');assert.equal(await overflow(),false);await tap('aiForget');await tap('aiForget');await p.locator('#aiKey').waitFor();
 assert.equal(await p.evaluate(()=>JSON.parse(StudyTutor.config()).saved),false);
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(localStorage)),/sample_value_for_test/);
 assert.deepEqual(errors,[]);console.log('AI mock OK: settings, test call, context, notes, follow-up, error, retry, stop, clear, service change, term, chapter, narrow screen.');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
