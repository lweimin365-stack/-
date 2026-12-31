// Shared views for generated cards and the offline network examples.
var expUI=(function(){
 'use strict';
 function svg(h,inner,alt){
  return '<svg class="lxDiagram" viewBox="0 0 340 '+h+'" role="img" aria-label="'+esc(alt)+'">'+inner+'</svg>';
 }
 function text(x,y,label,size,color){
  return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="600" text-anchor="middle" fill="'+(color||'#f2fff9')+'">'+esc(label)+'</text>';
 }
 function stats(rows){
  return '<div class="lxStats">'+rows.map(r=>'<div><small>'+esc(r[0])+'</small><b>'+esc(r[1])+'</b></div>').join('')+'</div>';
 }
 function control(op,label,secondary,disabled){
  var html=btn('lxAct:'+op,esc(label),secondary?'secondary':'primary');
  return disabled?html.replace('<button ','<button disabled '):html;
 }
 function format(x){
  if(!x)return '0';
  return Math.abs(x)<.0001||Math.abs(x)>1e8?x.toExponential(3):String(+x.toFixed(6));
 }
 function slider(key,label,min,max,step,value,unit){
  return '<div class="lxSlider"><span>'+esc(label)+'<strong><input class="lxNumber" type="number" inputmode="decimal" aria-label="'+esc(label)+'数值" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"> '+esc(unit)+'</strong></span>'+
   '<input type="range" data-live="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" aria-label="'+esc(label)+'"></div>';
 }
 function flow(m,d){
  var s=m.states[d.at],n=m.nodes.length,w=288/(n-1),a=s.active;
  var rail='<path d="M26 30 H314" stroke="#6a9c97" stroke-width="2"/>';
  if(d.prev!==undefined&&d.prev!==a)rail+='<path d="M'+(26+w*d.prev)+' 30 H'+(26+w*a)+'" stroke="#74efc5" stroke-width="4" class="lxSignal"/>';
  var items='';
  m.nodes.forEach(function(node,i){
   var x=26+i*w,on=i===a;
   rail+='<circle cx="'+x+'" cy="30" r="'+(on?20:16)+'" stroke="'+(on?'#fce7b1':'#86c6b4')+'" fill="'+(on?'#ffda91':'#204d49')+'"/>'+text(x,36,i+1,16,on?'#113e36':'#edfef2');
   items+='<div'+(on?' class="lxNow"':'')+'><span>'+(i+1)+'</span><b>'+esc(node)+'</b><strong>'+esc(s.values[i])+'</strong></div>';
  });
  var end=!s.actions.length;
  return {stage:svg(60,rail,'当前节点 '+m.nodes[a])+'<div class="lxNodes">'+items+'</div>',
   title:(end?'实验结论':'步骤 '+(d.count+1))+' · '+s.title,note:s.note,
   controls:end?btn('lxReset',aiIcon('RotateCcw')+'换条路线再试','secondary'):s.actions.map((a,i)=>control('go:'+i,a.label,i!==0)).join('')};
 }
 function meter(m,d){
  var values=m.inputs.map((v,i)=>d['v'+i]),k=d.axis,axis=m.inputs[k],out=m.outputs[0];
  var controls=m.inputs.map((v,i)=>slider('v'+i,v.label,v.min,v.max,v.step,values[i],v.unit)).join('');
  var vals=m.outputs.map(o=>{
   try{return format(experimentModel.calculate(o.expr,values))+' '+o.unit}catch(e){return '无有效值'}
  });
  var results=stats(m.outputs.map((o,i)=>[o.label,vals[i]])),plot='',data=[],tick=Math.floor((axis.max-axis.min)/axis.step+1e-8);
  var read=function(v){
   var sample=values.slice();sample[k]=v;
   try{return experimentModel.calculate(out.expr,sample)}catch(e){return null}
  };
  var current=read(values[k]);
  for(var i=0;i<=Math.min(60,tick);i++){
   var t=Math.round(i*tick/Math.min(60,tick));
   data.push([t/tick,read(axis.min+t*axis.step)]);
  }
  var valid=data.map(p=>p[1]).filter(v=>v!==null);
  if(current!==null)valid.push(current);
  if(valid.length){
   var lo=Math.min.apply(null,valid),hi=Math.max.apply(null,valid);
   var Y=v=>hi===lo?62:108-90*(v-lo)/(hi-lo),X=f=>14+312*f;
   var path=data.map((p,i)=>p[1]===null?'':(i&&data[i-1][1]!==null?'L':'M')+X(p[0])+' '+Y(p[1])).join(' ');
   var dx=X((values[k]-axis.min)/(axis.step*tick));
   var dot=current===null?'':'<path d="M'+dx+' 10V110" stroke="#ffda91" stroke-dasharray="3 4"/><circle cx="'+dx+'" cy="'+Y(current)+'" r="5.5" fill="#ffda91" stroke="#143f3a" stroke-width="2"/>';
   plot=svg(142,'<path d="M14 18H326 M14 63H326 M14 108H326" stroke="#42726d" stroke-dasharray="2 4"/>'+
    '<path d="'+path+'" fill="none" stroke="#75f0ca" stroke-width="3" stroke-linejoin="round"/>'+dot+
    text(37,131,format(axis.min),11)+text(170,131,clipWords(axis.label,10)+' →',13)+text(303,131,format(axis.min+tick*axis.step),11),
    out.label+' 随 '+axis.label+' 的变化');
  }
  return {stage:'<div class="lxPlotTitle">'+esc(out.label)+' 随 '+esc(axis.label)+' 的变化</div>'+plot+results,
   title:'调节参数，比较结果',note:m.note,controls:controls,
   table:'<div class="lxFormulas">'+m.outputs.map(o=>'<p><b>'+esc(o.label)+'</b> = '+esc(o.formula)+'</p>').join('')+'</div>'};
 }
 return {svg:svg,text:text,stats:stats,slider:slider,control:control,flow:flow,meter:meter};
})();

var liveLab=(function(){
 'use strict';
 var job=null,net=netExperiments,model=experimentModel;
 function home(){
  return btn('lxOpen', '<span class="lxLogo">'+aiIcon('FlaskConical')+'</span><span><b>AI 模拟实验</b><small>'+
   (isNetwork?'按题生成实验，另有 6 张离线模拟卡':'选一章或一道题，动手试出规律')+'</small></span>'+aiIcon('ChevronRight'),'lxEntry');
 }
 function link(id){
  return btn('lxOpen:'+id,aiIcon('Sparkles')+'AI 模拟实验','lxLink');
 }
 function source(id){
  if(id&&id.startsWith('card-')){
   var index=+id.slice(5),pack=matDraft.pack,c=pack.cards[index];
   return {id:'import-'+pack.id+'-'+index,label:'导入卡片 '+(index+1),name:c.name,kind:'material',tags:c.key&&points[c.key]?[c.key]:[],
    text:[c.name,c.body,c.q,c.a,c.tip].filter(Boolean).join('\n')};
  }
  if(id&&id.startsWith('topic-')){
   var k=id.slice(6),pt=points[k];
   return {id:id,label:'第 '+pt.ch+' 章 · 考点',name:pt.name,tags:[k],text:[pt.name,pt.body,pt.example,pt.tip].join('\n')};
  }
  return filmSource(id);
 }
 function open(id){
  var s=source(id||(progress.last&&B[progress.last.id]?progress.last.id:'chapter1'));
  labGo({view:'lxSetup',src:s,qid:B[s.id]?s.id:'',pick:!id,mode:'auto',focus:''});
 }
 function matched(p){
  if(!isNetwork)return '';
  if(p.qid)return net.match(p.qid);
  if(p.src.id.startsWith('topic-'))return net.match('',p.src.tags[0]);
 }
 function types(p){
  var t=matched(p);
  return p.mode==='auto'?(t?[t]:['flow','meter']):[p.mode];
 }
 function localButton(t,id){
  var card=net.cards[t];
  return btn('lxExample:'+t+':'+(id||''),
   '<span><b>'+esc(card.title)+'</b><small>原题 '+card.ids.join('、')+'</small></span>'+aiIcon('ChevronRight'),'lxExample');
 }
 function shelf(term){
  if(!isNetwork)return '';
  var buttons=Object.keys(net.cards).filter(t=>{
   var c=net.cards[t];
   return [t,c.title,c.goal,c.ids.join(' '),points[c.key].name].join(' ').toLowerCase().includes(term||'');
  }).map(t=>localButton(t)).join('');
  return buttons?'<h3 class="lxSub">计网模拟卡 <small>离线可用</small></h3><div class="lxShelf">'+buttons+'</div>':'';
 }
 function refresh(){
  var area=el('lxRecent'),p=labPage;
  if(!area||!p||p.view!=='lxSetup')return;
  var entries=labRows.filter(r=>r.live&&(p.pick||r.source===p.src.id)).slice(0,6);
  area.innerHTML=entries.length?'<h3 class="lxSub">已生成的实验 <small>点开重做，不再调用模型</small></h3>'+entries.map(r=>
   '<div class="labItem">'+btn('labReplay:'+r.id,'<span>'+esc(r.title)+'<small>'+esc(r.label)+' · '+labDate(r.time).slice(0,16)+(labTemp[r.id]?' · 临时':'')+'</small></span>'+aiIcon('ChevronRight'),'labRow')+aiTool('labDelete:'+r.id,'Trash2','删除实验','labDelete')+'</div>').join(''):'';
 }
 function setup(p){
  var s=p.src,cfg=aiConfig(),t=matched(p),label=B[s.id]?'本题题干、选项、材料和解析':s.kind==='material'?'当前这张复习卡的文字':s.id.startsWith('topic-')?'这个考点的文字':'本章讲义';
  var pick=p.pick?'<label class="lxPick">选择学习内容<select class="field" id="lxSource">'+
   (progress.last&&B[progress.last.id]?'<option value="'+esc(progress.last.id)+'"'+(s.id===progress.last.id?' selected':'')+'>上次练习 · '+esc(B[progress.last.id].label)+'</option>':'')+
   Object.keys(bank.chapters).map(n=>'<option value="chapter'+n+'"'+(s.id==='chapter'+n?' selected':'')+'>第 '+n+' 章 · '+esc(chTitles[n])+'</option>').join('')+'</select></label>':'';
  var mode=[['auto','自动选择'],['flow','流程推演'],['meter','调节参数']];
  el('labBody').innerHTML='<div class="lxWrap">'+
   '<div class="lxIntro"><small>'+aiIcon('Sparkles')+esc(subject)+' · '+esc(s.label)+'</small><h2>'+esc(clipWords(s.name,76))+'</h2>'+
   '<details><summary>查看将发送的材料</summary><div class="lxSource">'+esc(s.text.slice(0,12000))+'</div></details></div>'+
   pick+'<h3 class="lxSub">实验方式</h3><div class="lxMode">'+mode.map(a=>btn('lxMode:'+a[0],a[1],p.mode===a[0]?'on':'')).join('')+'</div>'+
   '<p class="lxHint">'+(p.mode==='auto'?(t?'按这道题的条件生成模拟卡，关键数值由本机计算。':'AI 根据学习内容选择操作步骤或参数滑块。'):p.mode==='flow'?'自己决定下一步，比较不同操作带来的结果。':'拖动滑块，看数值和曲线如何变化。')+'</p>'+
   '<label class="lxPick" for="lxFocus">想试什么？<small>可留空</small></label>'+
   '<textarea class="field" id="lxFocus" rows="2" maxlength="300" placeholder="'+esc(isNetwork?(t==='handshake'?'例如，第二次握手的回复丢了会怎样？':'例如，换一组条件，比较前后的结果。'):isOS?'例如，换调度算法会改变哪个作业的等待时间？':isMCU?'例如，把晶振频率调高一倍会怎样？':'例如，让两个事务按不同顺序申请同一把锁。')+'">'+esc(p.focus)+'</textarea>'+
   (p.error?'<p role="alert" class="lxError">'+esc(p.error)+'</p>':'')+
   (cfg.saved?'<div class="lxProvider"><span>'+esc(cfg.model)+' · '+esc((cfg.address||'').split('/')[2]||'')+'</span>'+btn('filmConfig','更换','labLink')+'</div>'+
   btn('lxGenerate',aiIcon('Sparkles')+(p.error?'重新生成实验':'生成实验'),'primary full'):
   btn('filmConfig',aiIcon('Settings2')+'设置 AI 接口','primary full'))+
   '<p class="lxHint">生成时发送'+label+(s.text.length>12000?'（前 12000 字）':'')+'和上方要求，调用一次模型，可能计费。生成的卡片单独保存在本机。</p>'+
   '<div id="lxRecent"></div>'+(t?'<h3 class="lxSub">先试原题 <small>离线可用</small></h3>'+localButton(t,p.qid):p.pick?shelf(''):'')+'</div>';
  el('lxFocus').oninput=function(){p.focus=this.value};
  if(p.pick)el('lxSource').onchange=function(){
   p.src=source(this.value);p.qid=B[p.src.id]?p.src.id:'';p.error='';labDraw();
  };
  refresh();
 }
 function busy(p){
  var link=labLayer.querySelector('.labHead .labLink');if(link)link.hidden=true;
  el('labBody').innerHTML='<div class="labBusy">'+aiIcon('Sparkles')+'<h3>正在设计实验</h3><p>'+esc(clipWords(p.src.name,50))+'</p>'+
   '<p>正在准备可操作的条件和自测题…</p>'+btn('lxCancel','停止生成','subtle full')+'</div>';
 }
 function error(p,msg){
  p.error=msg;labDraw();
  var node=el('labBody').querySelector('.lxError');if(node)node.scrollIntoView({block:'center'});
 }
 function cancel(){
  if(!job)return false;
  var old=job;job=null;clearTimeout(old.timer);
  try{window.StudyTutor.cancel(old.id)}catch(e){}
  if(labPage===old.p)error(old.p,'已停止等待。已经发出的请求可能计费。');
  return true;
 }
 function generate(p){
  if(job)return;
  if(aiJob||filmJob||matJob||labJob)return error(p,'请等当前任务结束后再试。');
  var cfg=aiConfig(),s=p.src,allowed=types(p);
  if(!cfg.saved){setup(p);return}
  var cmd={op:'ask',messages:[{role:'system',content:model.prompt(allowed)},
   {role:'user',content:JSON.stringify({course:subject,source:s.label,material:s.text.slice(0,12000),focus:p.focus.trim()||'紧扣学习材料，设计一项可重复的动手实验。'})}]};
  var id=++aiId;
  job={id:id,p:p,allowed:allowed,model:cfg.model};
  busy(p);
  job.timer=setTimeout(function(){
   if(job&&job.id===id){cancel();error(p,'等待模型超时。可缩小实验范围后重试，已发出的请求可能计费。')}
  },115000);
  var sent=false;
  try{sent=window.StudyTutor.submit(id,JSON.stringify(cmd),'')}catch(e){}
  if(!sent&&job&&job.id===id){clearTimeout(job.timer);job=null;error(p,'请求未提交，请检查接口设置或稍后重试。')}
 }
 function reply(id,ok,text){
  if(!job||job.id!==id)return false;
  var j=job,p=j.p;clearTimeout(j.timer);job=null;
  if(labPage!==p)return true;
  if(!ok){error(p,clipWords(text,240));return true}
  try{
   var m=model.parse(text,j.allowed);
   p.error='';run(m,p.src,j.model);
  }catch(e){
   error(p,'未能生成可操作的实验。'+clipWords(e.message,96)+'。可换一种实验方式再试。');
  }
  return true;
 }
 function initial(m){
  if(m.type==='flow')return {at:0,count:0};
  if(m.type==='meter'){
   var d={axis:0};m.inputs.forEach((v,i)=>d['v'+i]=v.value);return d;
  }
  return net.start(m);
 }
 function run(m,s,provider,record,replace){
  var p={view:'lxRun',m:m,src:s,model:provider||'',qid:B[s.id]?s.id:'',k:s.tags&&s.tags[0]||pointKeys[0],r:record,d:initial(m),undo:[],answer:-1};
  labGo(p,replace);
  if(provider&&!record)keep(p);
 }
 async function keep(p){
  if(p.r||p.saving)return;
  p.saving=true;
  var t=Date.now(),r={id:t.toString(36)+'-'+Math.random().toString(36).slice(2),time:t,source:p.src.id,
   qid:p.qid,k:p.k,sim:isNetwork?'network':'interactive',live:1,model:p.model,settings:{},title:p.m.title,
   label:p.src.label,mode:p.model?'AI 模拟实验':'离线模拟实验',summary:(p.model?'AI 模拟 · ':'模拟卡 · ')+p.src.label,card:p.m};
  await labReady;
  labRows.unshift(r);p.r=r;
  try{await labStore('records','put',r)}catch(e){labTemp[r.id]=true}
  p.saving=false;labCount();
  if(labPage===p)stamp(p);
 }
 function stamp(p){
  if(!el('lxStamp'))return;
  el('lxStamp').innerHTML=p.r?(labTemp[p.r.id]?'存储不可用，仅在本次打开期间保留':'已保存到实验记录，可离线重做'):p.model?'正在保存…':btn('lxKeep',aiIcon('Save')+'保存实验卡','labLink');
 }
 function replay(r){
  try{
   var allowed=['meter','flow'].concat(isNetwork?Object.keys(net.cards):[]);
   var m=model.validate(r.card,allowed),s={id:r.source,label:r.label,tags:[r.k]};
   run(m,s,r.model,r);
  }catch(e){toast('这条实验记录不完整，请重新生成。')}
 }
 function quiz(p){
  var q=p.m.quiz,chosen=p.answer,ok=chosen===q.correct;
  el('lxQuiz').innerHTML='<div class="lxEyebrow">'+aiIcon('Lightbulb')+'随堂自测</div><b>'+esc(q.ask)+'</b>'+
   q.choices.map((v,i)=>btn('lxAnswer:'+i,'<span>'+('ABCD'[i])+'</span>'+esc(v),'lxOption'+(chosen===i?(ok?' ok':' bad'):''))).join('')+
   (chosen<0?'':'<p role="status" class="'+(ok?'ok':'bad')+'">'+(ok?'答对了。':'再想一想。')+esc(q.why)+'</p>');
 }
 function draw(p){
  if(p.view==='lxSetup'){setup(p);return}
  var id=p.src.id,canOpen=B[id]||/^chapter\d+$/.test(id)||id.startsWith('topic-');
  var material=canOpen?source(id):null;
  el('labBody').innerHTML='<div class="lxWrap"><div class="lxMeta"><span>'+aiIcon(p.model?'Sparkles':'FlaskConical')+
   esc(p.model?'AI 生成':'离线模拟')+' · '+esc(p.src.label)+'</span>'+btn('lxReset',aiIcon('RotateCcw')+'重置','labLink')+'</div>'+
   '<h2 class="lxTitle">'+esc(p.m.title)+'</h2><p class="lxGoal">'+esc(p.m.goal)+'</p>'+
   '<section class="lxCard" id="lxMain"><div id="lxVisual"></div><div id="lxControls"></div><div id="lxData"></div></section>'+
   '<div class="lxMeta">'+btn('lxUndo',aiIcon('StepBack')+'上一步','labLink')+'<span id="lxStamp"></span></div>'+
   '<section id="lxQuiz"></section>'+
   (material?'<details><summary>对照'+esc(p.src.label)+'的材料</summary><div class="lxSource">'+esc(material.text.slice(0,12000))+'</div></details>':'')+
   (canOpen?btn('lxOpen:'+id,aiIcon('Sparkles')+'用 AI 换个条件','secondary full'):'')+
   (p.model?'<p class="lxHint">'+esc(p.model)+' 设计的实验，条件、公式和自测答案请对照教材核实。</p>':'')+'</div>';
  paint(p);quiz(p);stamp(p);
  var root=el('lxMain');
  root.oninput=function(e){
   var n=e.target,key=n.dataset.live;if(!key||n.type!=='range')return;
   if(!p.sliding){remember(p);p.sliding=key}
   p.d[key]=+n.value;
   if(key==='bits')p.d.index=0;
   if(p.m.type==='meter')p.d.axis=+key.slice(1);
   n.parentNode.querySelector('.lxNumber').value=n.value;
   paint(p,true);
  };
  root.onchange=function(e){
   var n=e.target,key=n.dataset.live;p.sliding='';
   if(n.classList.contains('lxNumber')){
    var slider=n.closest('.lxSlider').querySelector('[type="range"]');
    if(!n.value||!n.validity.valid){
     n.value=slider.value;toast('请输入 '+slider.min+'～'+slider.max+' 之间的值，步长 '+slider.step);return;
    }
    slider.value=n.value;slider.dispatchEvent(new Event('input',{bubbles:true}));p.sliding='';return;
   }
   if(key==='src'||key==='dst'){p.d[key]=n.value;paint(p)}
  };
 }
 function paint(p,dragging){
  var m=p.m,d=p.d,v=m.type==='flow'?expUI.flow(m,d):m.type==='meter'?expUI.meter(m,d):net.render(m,d);
  el('lxVisual').innerHTML='<div class="lxStage">'+v.stage+'</div><div class="lxExplain" aria-live="polite"><b>'+esc(v.title)+'</b><p>'+esc(v.note)+'</p></div>';
  if(!dragging)el('lxControls').innerHTML=v.controls;
  el('lxData').innerHTML=v.table||'';
  labLayer.querySelector('[data-action="lxUndo"]').disabled=!p.undo.length;
 }
 function remember(p){
  p.undo.push(JSON.stringify(p.d));if(p.undo.length>40)p.undo.shift();
 }
 function local(t,id,replace){
  var card=net.cards[t],s=source(id||'netq'+card.ids[0]);run(net.local(t,id),s,'',null,replace);
 }
 function act(a){
  var op=a[0],v=a[1],p=labPage;
  if(op==='labReplay'){
   var r=labRows.find(x=>x.id===v&&x.live);
   if(!r)return false;
   replay(r);return true;
  }
  if(!op.startsWith('lx'))return false;
  if(op==='lxOpen')open(v);
  else if(op==='lxExample')local(v,a[2]);
  else if(op==='lxMode'){p.mode=v;p.error='';setup(p)}
  else if(op==='lxGenerate')generate(p);
  else if(op==='lxCancel')cancel();
  else if(op==='lxKeep')keep(p);
  else if(op==='lxAnswer'){p.answer=+v;quiz(p)}
  else if(op==='lxReset'){p.d=initial(p.m);p.undo=[];p.sliding='';p.answer=-1;paint(p);quiz(p)}
  else if(op==='lxUndo'&&p.undo.length){p.d=JSON.parse(p.undo.pop());p.sliding='';paint(p)}
  else if(op==='lxAct'){
   remember(p);var d=p.d;
   if(v==='go'){
    var s=p.m.states[d.at];d.prev=s.active;d.at=s.actions[+a[2]].to;d.count++;
   }else net.action(p.m,d,a);
   paint(p);
  }
  return true;
 }
 return {home:home,link:link,shelf:shelf,local:local,draw:draw,act:act,reply:reply,cancel:cancel,refresh:refresh};
})();
