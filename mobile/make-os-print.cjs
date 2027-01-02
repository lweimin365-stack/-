const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const mcu=process.argv.includes('--mcu');
const net=process.argv.includes('--net');
const iot=process.argv.includes('--iot');
const bank=JSON.parse(fs.readFileSync(iot?'build/iot-bank.json':mcu?'build/mcu-bank.json':net?'build/network-bank.json':'build/os-bank.json','utf8'));
const subject=iot?'物联网通信技术':mcu?'单片机原理与应用':net?'计算机网络':'操作系统';
const style=(iot?fs.readFileSync('iot.css','utf8')+'.iotTable th,.iotTable td{padding:3px}.sourceFigure img{max-height:175px}.iotMath{padding:3px}.kind{flex-wrap:wrap}.why{overflow-wrap:anywhere}.iotDiagram{max-height:145px}':'')+fs.readFileSync('print.css','utf8')+fs.readFileSync('os-print.css','utf8')+(mcu?fs.readFileSync('mcu-print.css','utf8'):'');
const digits='〇一二三四五六七八九十';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  fs.mkdirSync('assets/print',{recursive:true});
  let count=0;
  for(let v=1;v<bank.volumes.length;v++){
   const p=await browser.newPage({viewport:{width:794,height:1123}});
   const data=bank.questions.filter(q=>q.vols.includes(v));
   await p.emulateMedia({media:'print'});
   await p.setContent('<!DOCTYPE html><html lang="zh-CN"><meta charset="UTF-8"><title>'+subject+' · '+bank.volumes[v]+'背题本</title><style>'+style+'</style><body></body></html>');
   const res=await p.evaluate(async({data,groups,v,cn,kinds,subject,mcu})=>{
    const $=(tag,cls,html)=>{let n=document.createElement(tag);n.className=cls;n.innerHTML=html||'';return n};
    const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const pad=n=>String(n).padStart(2,'0'), units=[],seen=new Set();
    const holder=$('section','measure');document.body.append(holder);

    for(const [i,q] of data.entries()){
     const opt=q.choices.map((s,j)=>'<span><b>'+('ABCDEFGH'[j])+'</b>'+(q.choicesHtml?.[j]||esc(s))+'</span>').join('');
     let mark=q.ans&&!q.derived?'<strong class="answer">'+(q.k===2?(q.ans==='√'?'正确':'错误'):q.k===6?q.ans.split('').join('、'):q.ans)+'</strong>':'';
     let block=$('article','pair','<div class="left"><div class="kind"><b>'+pad(mcu?q.j:i+1)+'</b>'+(q.focus?q.originalNo:kinds[q.k]+' '+(mcu||q.id.startsWith('iot')?'':q.j))+'<span>'+(mcu?'第 '+q.c+' 章':esc(q.source))+'</span>'+'</div><div class="stem">'+esc(q.stem)+'</div>'+(q.figure||'')+(q.choices.length&&q.k!==2?'<div class="choices">'+opt+'</div>':'')+'</div><div class="right"><div class="target">'+mark+esc(q.title)+'</div><div class="why">'+q.ex+'</div></div>');
     if(q.id==='iot9q4')block.querySelector('.left').append(...block.querySelectorAll('.sourceFigure'));
     if(q.g){block.querySelector('.left').insertAdjacentHTML('beforeend',groups[q.g]);seen.add(q.g)}
     if(mcu&&q.k===4){
       // Keep the full program below the question and reasoning when it spans many lines.
       const pres=block.querySelectorAll('.why pre');
       if(pres[0].textContent.split('\n').length>28 || pres.length>1){
         const extra=$('div','wide program');
         for(const pre of pres){
           extra.append(pre.previousElementSibling,pre)
         }
         block.append(extra)
       }
     }
     if(q.id==='os3q1'){
       const code=block.querySelector('.sourceAnswer pre'),wide=$('div','wide');
       wide.append(code.previousElementSibling,code);block.append(wide)
     }
     if(q.id==='mcu166')block.classList.add('longProgram');
     const results=block.querySelector('.osResults');
     if(results){results.classList.add('wide');block.append(results)}
     if(block.querySelector('.osCharts')){
       block.classList.add('jobs');
       const why=block.querySelector('.why'),wide=$('div','wide'),charts=why.querySelector('.osCharts');
       let next=why.querySelector('.jobData');
       while(next){const tmp=next.nextElementSibling;wide.append(next);next=tmp}
       wide.insertBefore($('h4','','原讲义甘特图'),charts);
       charts.classList.add('originalCharts');
       block.append(wide)
     }
     const lead=block.querySelector('.lead');
     if(lead&&q.ans&&lead.firstChild.nodeType===3)lead.firstChild.nodeValue=lead.firstChild.nodeValue.replace(/^[ABCD√×][　\s]+/,'');
     let graph=block.querySelector('.graph');
     if(graph){block.append(graph);let caption=block.querySelector('.caption');if(caption)block.append(caption)}
     units.push(block)
    }
    holder.append(...units);await document.fonts.ready;await Promise.all([...holder.querySelectorAll('img')].map(im=>im.decode()));
    const heights=units.map(n=>n.getBoundingClientRect().height);
    const n=units.length,limit=953;
    // Minimize uneven page endings. Keep the first question with its common material.
    let cost=Array(n+1).fill(Infinity),next=[];cost[n]=0;
    for(let i=n-1;i>=0;i--){
     let h=0;
     for(let j=i;j<n;j++){
      h+=heights[j];
      if(h>limit)break;
      if(units[j].classList.contains('source'))continue;
      const val=cost[j+1]+(limit-h)**2+160000+(units[i].classList.contains('source')?0:1800);
      if(val<cost[i]){cost[i]=val;next[i]=j+1}
     }
    }
    if(!Number.isFinite(cost[0]))throw Error(JSON.stringify(data.map((q,i)=>[q.id,heights[i]]).filter(x=>x[1]>limit)));
    let sheets=[];
    for(let i=0;i<n;i=next[i])sheets.push(units.slice(i,next[i]));
    holder.remove();
    const used=[];
    sheets.forEach((items,index)=>{
     let sheet=$('section','sheet','<header><h1>'+subject+'<span>'+cn+'　/　背题本</span></h1><b>共 '+data.length+' 题</b></header><div class="cols"><b>题目与选项</b><b>参考答案与详解</b></div><main></main><footer><span>'+subject+'　·　期末复习</span><span>'+cn+'　　 '+pad(index+1)+' / '+pad(sheets.length)+'</span></footer>');
     document.body.append(sheet);
     const main=sheet.querySelector('main');main.append(...items);
     let space=sheet.querySelector('footer').getBoundingClientRect().top-main.getBoundingClientRect().bottom;
     if(space<4)throw Error('footer '+space);
     used.push(Math.round(space));
     if(items.length>1)main.style.rowGap=Math.min(16,(space-6)/(items.length-1))+'px'
    });
    for(let e of document.querySelectorAll('article,.left,.right,.graph,table,pre,td,th')){
     if(e.scrollWidth>e.clientWidth+2&&e.clientWidth)throw Error('wide '+e.className+e.textContent.slice(0,60)+' '+e.scrollWidth+'/'+e.clientWidth)
    }
    return {pages:sheets.length,questions:document.querySelectorAll('.pair').length,materials:seen.size,used}
   },{data,groups:bank.groups,v,cn:bank.volumes[v],kinds:bank.types,subject,mcu});
   assert.equal(res.questions,data.length);assert.equal(res.materials,data.filter(q=>q.g).length);count+=res.questions;
   console.log(v,res.pages,res.questions,res.used.join('/'));
   await p.pdf({path:'assets/print/v'+(v+(mcu?15:net?21:iot?25:10))+'.pdf',preferCSSPageSize:true,printBackground:true,tagged:false});
   await p.close()
  }
  assert.equal(count,iot?126:mcu?348:net?160:171);
  fs.mkdirSync('../output/pdf',{recursive:true});
  if(iot){
   for(let v=1;v<bank.volumes.length;v++)fs.copyFileSync('assets/print/v'+(25+v)+'.pdf','../output/pdf/'+bank.volumes[v]+'-背题本.pdf');
  }
  else if(mcu)fs.copyFileSync('assets/print/v21.pdf','../output/pdf/单片机原理与应用-174题背题本.pdf');
  else if(net)fs.copyFileSync('assets/print/v22.pdf','../output/pdf/计算机网络-80题背题本.pdf');
  else {fs.copyFileSync('assets/print/v14.pdf','../output/pdf/操作系统-52题背题本.pdf');fs.copyFileSync('assets/print/v15.pdf','../output/pdf/操作系统-计科期末复习大二下-58题背题本.pdf')}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
