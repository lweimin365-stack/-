const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const bank=JSON.parse(fs.readFileSync('assets/index.html','utf8').split('var bank=')[1].split(';</script>')[0]);
const style=fs.readFileSync('print.css','utf8');
const digits='〇一二三四五六七八九十';
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  fs.mkdirSync('assets/print',{recursive:true});
  let count=0;
  for(let v=1;v<=10;v++){
   const p=await browser.newPage({viewport:{width:794,height:1123}});
   const data=bank.questions.filter(q=>q.v===v);
   await p.emulateMedia({media:'print'});
   await p.setContent('<!DOCTYPE html><html lang="zh-CN"><meta charset="UTF-8"><title>数据库原理 · 卷'+digits[v]+'背题本</title><style>'+style+'</style><body></body></html>');
   const res=await p.evaluate(async({data,groups,v,cn})=>{
    const $=(tag,cls,html)=>{let n=document.createElement(tag);n.className=cls;n.innerHTML=html||'';return n};
    const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const pad=n=>('0'+n).slice(-2), units=[],seen=new Set();
    const holder=$('section','measure');document.body.append(holder);
    const kinds=['','单选','判断','简答','关系代数','SQL','规范化','数据库设计','事务与恢复'];
    for(const [i,q] of data.entries()){
     if(q.g&&!seen.has(q.g)){
      const g=$('article','source',groups[q.g]);
      g.querySelector('.ribbon')?.remove();
      let end=data.filter(x=>x.g===q.g).length+i;
      g.querySelector('h3').prepend($('span','ref','材料　'+pad(i+1)+' - '+pad(end)));
      units.push(g);seen.add(q.g)
     }
     const opt=q.choices.map((s,j)=>'<span><b>'+('ABCD'[j])+'</b>'+esc(s)+'</span>').join('');
     let mark=q.ans?'<strong class="answer">'+(q.k===2?(q.ans==='√'?'正确':'错误'):q.ans)+'</strong>':'';
     let block=$('article','pair','<div class="left"><div class="kind"><b>'+pad(i+1)+'</b>'+kinds[q.k]+'　'+q.label.split('　')[1]+'</div><div class="stem">'+esc(q.stem)+'</div>'+(q.k===1?'<div class="choices">'+opt+'</div>':'')+'</div><div class="right"><div class="target">'+mark+esc(q.title)+'</div><div class="why">'+q.ex+'</div></div>');
     const originalFigure=block.querySelector('.sourceFigure');
     if(originalFigure){
       block.querySelector('.graph')?.remove();
       block.querySelector('.caption')?.remove();
       originalFigure.classList.add('wide');
       block.append(originalFigure);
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
    if(!Number.isFinite(cost[0]))throw Error(JSON.stringify(heights));
    let sheets=[];
    for(let i=0;i<n;i=next[i])sheets.push(units.slice(i,next[i]));
    holder.remove();
    const used=[];
    sheets.forEach((items,index)=>{
     let sheet=$('section','sheet','<header><h1>数据库原理<span>试卷'+cn+'　/　背题本</span></h1><b>卷 '+pad(v)+'</b></header><div class="cols"><b>题目与选项</b><b>参考答案与详解</b></div><main></main><footer><span>数据库原理　·　期末复习</span><span>试卷'+cn+'　　 '+pad(index+1)+' / '+pad(sheets.length)+'</span></footer>');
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
   },{data,groups:bank.groups,v,cn:digits[v]});
   assert.equal(res.questions,data.length);assert.equal(res.materials,4);count+=res.questions;
   console.log(v,res.pages,res.questions,res.used.join('/'));
   await p.pdf({path:'assets/print/v'+v+'.pdf',preferCSSPageSize:true,printBackground:true,tagged:false});
   await p.close()
  }
  assert.equal(count,345)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
