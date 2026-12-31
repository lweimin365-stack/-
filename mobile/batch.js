// Batch explanations share the normal per-question archive, never the user's
// draft, notes, or unrelated conversation. Only one request may be in flight.
var batch=null;
function batchLink(n){
 return '<div class="batchButtons">'+btn('aiAllSolve',aiIcon('Sparkles')+'<span>一键 AI 全解答<small>最多 '+n+' 次请求，可能计费</small></span>','batchLink')+btn('batchPreview','查看记录','batchPreview')+'</div>'
}
function solvedTurn(id,cfg){
 return archive.find(function(t){return t.source.id===id&&t.endpoint===cfg.address&&t.q===aiPrompts({kind:'quiz'},false)[0][1]})
}
function batchBack(){
 if(!batch)return false;
 batchStop();batch=null;modal.hidden=true;modal.innerHTML='';
 el('layout').removeAttribute('inert');
 return true
}
function batchStop(){
 var b=batch;
 if(!b)return;
 b.running=false;clearTimeout(b.timer);
 if(b.request){
  var id=b.request;b.request=0;
  try{window.StudyTutor.cancel(id)}catch(e){}
  b.note='已停止。已发出的请求仍可能计费。'
 }
}
function batchStatus(){
 var b=batch,done=b.results.size,total=b.list.length,left=total-done;
 el('batchCount').textContent=done+' / '+total;
 el('batchProgress').value=done;
 el('batchNote').textContent=b.note||(left?'已跳过 '+b.saved+' 道有逐题解答的题。':'本组已全部解答，可逐题展开查看。');
 var action=el('batchRun');
 action.disabled=!memReady||(!left&&b.cfg.saved);
 action.textContent=!b.cfg.saved?'先设置 API':b.running?'停止解答':!left?'已完成':(b.started?'继续解答':'开始解答')+' · '+left+' 题';
 action.className=b.running?'batchStop full':'primary full';
 el('batchCost').textContent=b.cfg.saved?'将向 '+b.cfg.address.split('/')[2]+'（'+b.cfg.model+'）逐题发送题目和参考答案，最多再请求 '+left+' 次，可能计费。不附上笔记、草稿或聊天记录。':'需要先配置 AI 接口。已保存的解答仍可查看。'
}
function batchRow(id){
 var b=batch,i=b.list.indexOf(id),q=B[id],t=b.results.get(id),n=el('batchRow'+i);
 n.classList.toggle('ready',!!t);
 n.innerHTML='<summary><span>'+(i+1)+'. '+esc(q.stem.slice(0,46))+(q.stem.length>46?'…':'')+'</span><small>'+(t?'看解答':b.request&&b.current===id?'解答中':'待解答')+'</small></summary>';
 if(t){
  var show=function(){
   if(!n.open||n.children.length>1)return;
   n.insertAdjacentHTML('beforeend','<div class="aiAnswer">'+aiFormat(t.a)+'</div>'+btn('batchRead:'+t.id,'打开本题问答','linkBtn'))
  };
  n.ontoggle=show;show()
 }else n.ontoggle=null
}
function batchOpen(start){
 if(batch||aiJob){toast('请先完成或停止当前解答');return}
 if(!memReady){toast('正在读取已保存的问答，请稍后再试');return}
 if(aiState&&aiState.inline)closeInline(false);
 if(aiState)return;
 ink.close();
 var list=(page.name==='quiz'?page.list:page.visible).slice(),cfg=aiConfig(),results=new Map();
 list.forEach(function(id){var t=solvedTurn(id,cfg);if(t)results.set(id,t)});
 batch={list:list,cfg:cfg,results:results,saved:results.size,running:false,started:false,request:0};
 modal.innerHTML='<div class="batchSheet" role="dialog" aria-modal="true" aria-label="一键 AI 全解答"><div class="line"><h3>一键 AI 全解答</h3>'+btn('batchClose',ic('close'),'','关闭并停止解答')+'</div>'+
 '<div class="batchHead"><b>'+esc(subject)+'</b><strong id="batchCount"></strong></div><progress id="batchProgress" max="'+list.length+'"></progress><p id="batchNote" role="status"></p><p id="batchCost" class="faint"></p>'+
 btn('batchRun','开始解答','primary full').replace('<button','<button id="batchRun"')+
 '<small>关闭会停止后续请求。已完成的解答保存在首页「记忆归纳」。</small><section class="batchList">'+list.map(function(id,i){return '<details id="batchRow'+i+'"></details>'}).join('')+'</section></div>';
 el('layout').setAttribute('inert','');modal.hidden=false;
 list.forEach(batchRow);batch.running=start&&cfg.saved&&results.size<list.length;batch.started=batch.running;batchStatus();modal.firstChild.scrollTop=0;
 if(batch.running)batchNext()
}
function batchNext(){
 var b=batch;
 if(!b||!b.running||b.request)return;
 var cfg=aiConfig();
 if(memIssue){batchStop();b.note='无法保存记录，已暂停。';batchStatus();return}
 if(!cfg.saved||cfg.address!==b.cfg.address||cfg.model!==b.cfg.model){batchStop();b.note='接口设置已变化，请关闭后重新打开。';batchStatus();return}
 var id=b.list.find(function(k){return !b.results.has(k)});
 if(!id){b.running=false;b.note='';batchStatus();return}
 var src=fromQuiz(B[id],'',''),ask=aiPrompts(src,false)[0][1],req=++aiId;
 b.current=id;b.request=req;b.ask=ask;b.source=src;
 b.note='正在解答第 '+(b.list.indexOf(id)+1)+' 题 · '+src.label;
 batchRow(id);batchStatus();
 var cmd={op:'ask',messages:[{role:'system',content:tutorPrompt()},{role:'user',content:'【学习材料】\n'+src.text+'\n【材料结束】\n\n学生提问\n'+ask}]};
 b.timer=setTimeout(function(){
  if(batch!==b||b.request!==req)return;
  batchStop();b.note='请求超时，已暂停。重试可能再次计费。';batchRow(id);batchStatus()
 },115000);
 var sent=false;
 try{sent=window.StudyTutor.submit(req,JSON.stringify(cmd),'')}catch(e){}
 if(!sent)batchReply(req,false,'无法提交，请检查接口或稍后继续。')
}
function batchReply(req,ok,text){
 var b=batch;
 if(!b||!b.request||b.request!==req)return false;
 clearTimeout(b.timer);b.request=0;
 var id=b.current;
 if(!ok||!String(text||'').trim()){
  b.running=false;b.note='第 '+(b.list.indexOf(id)+1)+' 题已暂停。'+(text||'接口没有返回内容。')
 }else{
  var turn=recordTurn({source:b.source,cfg:b.cfg,chat:{pairs:[]}},b.ask,text);
  b.results.set(id,turn);
  if(page.name==='recall'){
   var button=el('rec-'+id).querySelector('.recSolve');
   button.innerHTML=aiIcon('Sparkles')+'继续问答'
  }
  b.note='已完成 '+b.results.size+' 题。';
  if(memIssue){b.running=false;b.note='本机存储不可用，已暂停。请先保留本页解答。'}
  else if(b.results.size===b.list.length){b.running=false;b.note=''}
  else b.timer=setTimeout(batchNext,250)
 }
 batchRow(id);batchStatus();
 return true
}
function batchAction(op,arg){
 if(op==='aiAllSolve'||op==='batchPreview'){batchOpen(op==='aiAllSolve');return true}
 if(!batch)return false;
 if(op==='batchClose'){batchBack();return true}
 if(op==='batchRead'){
  var turn=archive.find(function(t){return t.id===+arg});
  batchBack();readMemory(turn);return true
 }
 if(op==='batchRun'){
  if(!batch.cfg.saved){batchBack();aiOpen(true);return true}
  if(batch.running){
   batchStop();batch.note='已暂停，已发出的请求仍可能计费。';batchRow(batch.current);batchStatus()
  }else{batch.started=true;batch.running=true;batchNext()}
 }
 return true
}
window.addEventListener('pagehide',function(){if(batch)batchBack()});
