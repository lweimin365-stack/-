const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
process.chdir(__dirname);
const example=String.raw`### 奈氏准则
| 符号 | 表示什么 | 单位 |
| --- | --- | --- |
| \(C\) | 数据传输速率 | bit/s |
| \(2W\) | 每秒发送的码元数上限 | 波特 |
| \(\log_2 V\) | 每个码元携带的比特数 | bit/码元 |

把公式拆成两部分看。
\[
\underbrace{C}_{数据传输速率}
=
\underbrace{2W}_{每秒发送的码元数}
\times
\underbrace{\log_2 V}_{每个码元携带的比特数}
\]

**数据传输速率 = 每秒传输的码元数 × 每个码元携带的比特数。**

### 代入一个例子
1. 若带宽为 $W=3000\,\text{Hz}$，则每秒最多发送 $6000$ 个码元。
2. 若有 \(V=4\) 种状态，每个码元可携带 \(\log_2 4=2\) 比特。

$$C=2\times3000\times2=12000\ \mathrm{bit/s}$$
【标签】奈氏准则与码元速率【速记】每个码元携带 \(\log_2 V\) 比特。`;
const extra=String.raw`一半是 \(\frac{1}{2}\)，根号是 $\sqrt{x^2+1}$，乘法是 $2 \times 3$。

| 计算 | 结果 |
|----|----|
| \(|-2|\) | \(2\) |

\[\begin{aligned}A&=1\\ B&=2\end{aligned}\]
双转义 \\(\\log_2 V\\)
\[\frac{1}{\]
<img src=x onerror=alert(1)>
\(\href{https://example.invalid}{x}\)
`+'\n\x60a_b $1$\x60\n\x60\x60\x60sql\nSELECT \'$x$\'\n\x60\x60\x60';
async function check(engine,site){
 const browser=await engine.launch(engine===chromium?{channel:'msedge'}:{});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',serviceWorkers:'block'});
  const errors=[],traffic=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('service worker'))errors.push(m.text().slice(0,180))});
  const url='https://review.example.invalid/';
  const src=site?'../output/iPhone/web/index.html':'assets/index.html';
  await p.route('**/*',r=>{
   if(r.request().url()===url)return r.fulfill({body:fs.readFileSync(src),contentType:'text/html; charset=utf-8'});
   if(r.request().url()===url+'app.webmanifest')return r.fulfill({body:'{}',contentType:'application/manifest+json'});
   traffic.push(r.request().url());return r.abort()
  });
  await p.addInitScript(()=>{localStorage.setItem('study.subject','net')});
  p.setDefaultTimeout(6000);
  const tap=action=>p.locator('[data-action="'+action+'"]:visible').first().click();
  const back=()=>p.evaluate(()=>window.goBack());
  const bridge=()=>p.evaluate(()=>{
   window.calls=[];
   window.StudyTutor={
    config:()=>JSON.stringify({saved:true,address:'https://example.invalid/v1/chat/completions',model:'classroom'}),
    submit:(id,json)=>{calls.push({id,...JSON.parse(json)});return true},cancel:()=>{}
   }
  });
  const reply=async text=>{await p.evaluate(t=>window.tutorDone(calls[calls.length-1].id,true,t),text);await p.evaluate(()=>document.fonts.ready)};
  const fit=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#aiLayer,.aiFlow,.chatTurn,.aiAnswer,.aiReply,.aiComposer,.recActions')].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.className)),[]);
  await p.goto(url);await bridge();await tap('tab:paper');await tap('start:v:1');await tap('grid');await tap('skip:61');
  await p.fill('#scratch','私有草稿');await tap('aiSolve');
  await p.waitForSelector('.pending');
  const calls=await p.evaluate(()=>window.calls);
  assert.equal(calls.length,1);assert.equal(calls[0].op,'ask');
  assert.ok(calls[0].messages[1].content.includes(await p.evaluate(()=>bank.questions[61].stem)));
  assert.doesNotMatch(calls[0].messages[1].content,/私有草稿/);
  assert.equal(await p.inputValue('#aiQuestion'),'');
  await reply(example);
  assert.equal(await p.locator('.aiAnswer .mathBlock .katex').count(),2);
  assert.equal(await p.locator('.aiAnswer td .katex').count(),3);
  assert.equal(await p.locator('.turnSummary .katex').count(),1);
  assert.equal(await p.locator('.mathFallback').count(),0);
  assert.ok(await p.evaluate(()=>document.fonts.check('18px KaTeX_Main')));
  const prefix='build/chat-'+engine.name()+(site?'-web':'-app');
  for(let width of [320,390,1120]){
   await p.setViewportSize({width,height:width>700?820:844});
   if(width>700){await back();await tap('tutor')}
   await p.locator('.aiAnswer').first().evaluate(n=>{let f=document.getElementById('aiFlow');f.scrollTop+=n.getBoundingClientRect().top-f.getBoundingClientRect().top-10});
   await p.evaluate(()=>document.fonts.ready);
   await fit();await p.screenshot({path:prefix+'-'+width+'.png'})
  }
  await p.fill('#aiQuestion','我的追问还没写完');
  await tap('aiPrompt:0');await tap('aiSend');
  assert.equal(await p.inputValue('#aiQuestion'),'我的追问还没写完');
  await tap('aiPrompt:0');await reply(extra);
  assert.equal(await p.inputValue('#aiQuestion'),'我的追问还没写完');
  assert.equal(await p.locator('.aiAnswer').count(),2);
  const last=p.locator('.aiAnswer').last();
  assert.equal(await last.locator('td').count(),2);
  assert.equal(await last.locator('td .katex').count(),2);
  assert.equal(await last.locator('.chatPara').first().locator('.katex').count(),3);
  assert.ok(await last.locator('.katex').count()>=7);
  assert.equal(await last.locator('a,img,script').count(),0);
  assert.equal(await last.locator('pre').innerText(),"SELECT '$x$'");
  assert.equal(await last.locator('code').innerText(),'a_b $1$');
  assert.ok(await last.locator('.mathFallback').count()>=1);
  await fit();await back();await back();await tap('tab:home');
  await p.reload();await bridge();await p.waitForSelector('.recentNote');
  await tap('memories');await p.locator('.noteOpen').last().click();
  assert.equal(await p.locator('.aiAnswer').count(),2);
  assert.equal(await p.locator('.chatTurn').first().locator('.mathBlock .katex').count(),2);
  assert.equal(await p.evaluate(()=>calls.length),0);
  await back();await tap('tab:paper');await tap('recall:1');
  await p.setViewportSize({width:320,height:700});await fit();
  await tap('aiSolve:netq5');assert.equal(await p.evaluate(()=>calls.length),1);
  assert.ok(await p.evaluate(()=>calls[0].messages[1].content.includes(bank.questions[4].stem)));
  await back();
  assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
  console.log('PASS',engine.name(),src,'one-tap, drafts, math, code, offline history, recall, layouts');
 }finally{await browser.close()}
}
(async()=>{await check(chromium,false);await check(webkit,true)})().catch(e=>{console.error(e);process.exitCode=1})
