var points=bank.points,pointKeys=Object.keys(points),byPoint={},archive=[],memoryDb=null,memReady=false,memIssue=false;
pointKeys.forEach(function(k){byPoint[k]=[]});
Q.forEach(function(q){q.tags.forEach(function(k){byPoint[k].push(q.id);q.search+=' '+points[k].name.toLowerCase()})});
function pointButtons(q){
 return '<div class="pointBar">'+q.tags.map(function(k){return btn('point:'+k,aiIcon('Tags')+esc(points[k].name)+aiIcon('ChevronRight'),'pointButton')}).join('')+'</div>'
}
function homeNotes(){
 var recent=archive[0],n=archive.length;
 return '<section id="homeNotes"><div class="notesHead">'+btn('memories',aiIcon('NotebookTabs')+'记忆归纳'+(n?'<small>'+n+' 条</small>':'')+aiIcon('ChevronRight'),'openNotes')+
 btn('catalog',aiIcon('LibraryBig')+'知识点索引','openCatalog')+'</div>'+
 (recent?btn('readnote:'+recent.id,'<span class="memoMeta">'+esc(recent.topic)+' · '+esc(recent.title)+'</span><span class="memoBrief">'+aiFormat(recent.brief,true)+'</span>','recentNote'):
 '<p class="mutedNotes">'+(!memReady?'正在读取本机记录…':memIssue?'本机存储不可用':'还没有问答记录')+'</p>')+'</section>'
}
function refreshMemory(){
 if(!aiState&&page.name==='home'&&el('homeNotes'))el('homeNotes').outerHTML=homeNotes();
 if(!aiState&&page.name==='memories'&&el('memList'))renderMemories()
}
function localError(){
 memIssue=true;memReady=true;refreshMemory();
 if(aiState)aiNote('本机记录保存失败，本次对话暂时保留在内存中。',true);
 else toast('本机问答存储不可用');
 aiResumeAsk()
}
function startArchive(){
 try{
  var job=indexedDB.open('database.study.memories'+courseSuffix,1);
  job.onupgradeneeded=function(){job.result.createObjectStore('turns',{keyPath:'id'})};
  job.onerror=localError;job.onblocked=localError;
  job.onsuccess=function(){
   memoryDb=job.result;
   var tx=memoryDb.transaction('turns','readonly'),read=tx.objectStore('turns').openCursor(null,'prev'),all=[];
   read.onsuccess=function(){
     var cur=read.result;if(cur){all.push(cur.value);cur.continue()}
   };
   tx.onabort=localError;
   tx.oncomplete=function(){archive=all;memReady=true;memIssue=false;refreshMemory();if(aiState&&!aiState.settings&&!aiJob){aiState.chat.pairs=notesFor(aiState.source,aiState.cfg);aiChat()}}
  }
 }catch(e){localError()}
}
function persistTurns(add,remove){
 try{
   var tx=memoryDb.transaction('turns','readwrite'),store=tx.objectStore('turns');
   tx.onabort=localError;
   if(add)store.put(add);
   remove.forEach(function(id){store.delete(id)});
   tx.oncomplete=function(){memIssue=false;refreshMemory()}
 }catch(e){localError()}
}
function notesFor(s,cfg){
 return archive.filter(function(n){return n.source.id===s.id&&n.endpoint===cfg.address}).reverse()
}
function compactText(s,max){s=String(s||'').replace(/[\x60*#>_]+/g,' ').replace(/\s+/g,' ').trim();return s.length>max?s.slice(0,max)+'…':s}
function makeTurn(st,question,answer){
 var s=st.source,meta=answer.match(/(?:^|\n)\s*【标签】\s*([^\n]{1,100}?)\s*【速记】\s*([^\n]{1,320})\s*$/);
 var body=meta?answer.slice(0,meta.index).trim():answer;
 if(!body){meta=null;body=answer}
 var tag=meta?meta[1]:question.replace(/^(请问|请你|请|帮我|我想问|我想知道)/,'');
 var fallback=body.replace(/\x60\x60\x60[\s\S]*?\x60\x60\x60/g,'').replace(/([。！？])/g,'$1\n').split(/\n/).filter(function(s){return s.trim().length>=9})[0]||body;
 if(!meta){
   var presets=aiPrompts(s,false).concat(aiPrompts(s,true));
   presets.some(function(p){if(p[1]!==question)return false;tag=(s.tags&&s.tags.length?points[s.tags[0]].name+' · ':'')+p[0];return true})
 }
 var title=compactText(tag,14)||'本轮提问',brief=(meta?meta[2]:fallback).replace(/\*\*|#/g,'').replace(/\s+/g,' ').trim().slice(0,140);
 var key=s.tags&&s.tags[0];
 if(!key){
   var line=(title+' '+question.slice(0,80)).toLowerCase();
   var matches=[['close','闭包'],['key','候选码|主码|主键'],['bcnf','bcnf'],['normal','范式|3nf|2nf'],['filter','having|where'],['group','分组|group by'],['join','自然连接'],['sub','嵌套|exists'],['view','视图'],['idx','索引'],['dead','死锁'],['er','e-r|实体联系图'],['level','封锁协议'],['log','日志'],['arch','三级模式|外模式|内模式'],['fd','函数依赖'],['sql','sql']];
   if(!isDB)matches=pointKeys.map(function(k){return [k,bank.aliases[k].toLowerCase()]});
   matches.some(function(m){if(new RegExp(m[1]).test(line)){key=m[0];return true}})
 }
 var topic=key?points[key].name:s.kind==='free'?'自由提问':s.name;
 var source={id:s.id,name:s.name,label:s.label,kind:s.kind,tags:s.tags||[],choice:s.choice||'',text:s.kind==='quiz'?'':s.text};
 var now=Date.now();
 return {id:Math.max(now,(archive.length?archive[0].id:0)+1),time:now,source:source,endpoint:st.cfg.address,topic:topic,point:key||'',q:question,a:body,title:title,brief:brief}
}
function recordTurn(st,ask,text){
 var turn=makeTurn(st,ask,text);
 archive.unshift(turn);st.chat.pairs.push(turn);persistTurns(turn,[]);
 return turn
}
function forgetTurns(pairs){
 var ids=pairs.map(function(n){return n.id});
 function keep(n){return ids.indexOf(n.id)===-1}
 archive=archive.filter(keep);
 Object.keys(aiChats).forEach(function(k){aiChats[k].pairs=aiChats[k].pairs.filter(keep)});
 if(aiState)aiState.chat.pairs=aiState.chat.pairs.filter(keep);
 persistTurns(null,ids)
}
function noteDate(n){
 var d=new Date(n.time);
 function pad(x){return x<10?'0'+x:x}
 return (d.getMonth()+1)+'月'+d.getDate()+'日 '+pad(d.getHours())+':'+pad(d.getMinutes())
}
function noteRow(n){
 return '<div class="noteRow">'+btn('readnote:'+n.id,'<small>'+esc(n.source.label)+' · '+noteDate(n)+'</small><b>'+esc(n.title)+'</b><span>'+aiFormat(n.brief,true)+'</span>','noteOpen')+
 aiTool('removeNote:'+n.id,'Trash2','删除这条记忆')+'</div>'
}
function memories(){
 header('记忆归纳',false,aiTool('catalog','LibraryBig','知识点索引'));nav('home');
 return '<div class="studySearch">'+aiIcon('Search')+'<input type="search" id="memFind" value="'+esc(page.query||'')+'" placeholder="查知识点、提问或回答" aria-label="搜索记忆"></div>'+
 '<div class="memoTabs">'+btn('order:topic','按知识点',page.recent?'':'active')+btn('order:time','最近问答',page.recent?'active':'')+'</div><div id="memList"></div>'
}
function renderMemories(){
 var term=el('memFind').value.trim().toLowerCase();page.query=el('memFind').value;
 var groups=Object.create(null),order=[],rows=archive.filter(function(n){
  return !term||[n.topic,n.title,n.brief,n.q,n.a,n.source.label,n.source.name].join(' ').toLowerCase().indexOf(term)!==-1
 });
 rows.forEach(function(n){if(!groups[n.topic]){groups[n.topic]=[];order.push(n.topic)}groups[n.topic].push(n)});
 if(!rows.length){
   el('memList').innerHTML='<div class="studyEmpty">'+aiIcon('NotebookTabs')+'<h3>'+(!memReady?'正在读取…':term?'没有找到相关记录':'还没有问答记录')+'</h3>'+(term?btn('clearFilter','清除搜索','secondary'):btn('tutor',aiIcon('Sparkles')+'问 AI','primary'))+'</div>';return
 }
 el('memList').innerHTML='<div class="memoCount">'+order.length+' 个主题 · '+rows.length+' 条记忆</div>'+
 (page.recent?rows.map(noteRow).join(''):order.map(function(t,i){
   var g=groups[t],k=g[0].point;
   return '<details class="memoGroup" '+((page.expanded?!!page.expanded[t]:i===0)||term?'open':'')+'><summary><b>'+esc(t)+'</b><small>'+g.length+' 条</small>'+aiIcon('ChevronDown')+'</summary>'+
    (k?btn('point:'+k,aiIcon('BookOpenText')+'考点归纳 · '+byPoint[k].length+' 道题'+aiIcon('ChevronRight'),'memoPoint'):'')+g.map(noteRow).join('')+'</details>'
 }).join(''))
}
function catalog(){
 header('知识点索引',false,aiTool('memories','NotebookTabs','记忆归纳'));nav('home');
 return '<div class="studySearch">'+aiIcon('Search')+'<input type="search" id="pointFind" value="'+esc(page.query||'')+'" placeholder="搜索 '+pointKeys.length+' 个知识点" aria-label="搜索知识点"></div><div id="pointList"></div>'
}
function renderPoints(){
 var v=el('pointFind').value.trim().toLowerCase(),out='';page.query=el('pointFind').value;
 for(var c=1;c<chTitles.length;c++){
  var list=pointKeys.filter(function(k){var p=points[k];return p.ch===c&&(!v||[p.name,p.body,p.example,p.tip].join(' ').toLowerCase().indexOf(v)!==-1)});
  if(!list.length)continue;
  out+=line(c+' · '+chTitles[c],list.length+' 个考点')+'<div class="pointList">'+list.map(function(k){
   var a=byPoint[k],wrong=a.filter(function(id){return progress.wrong[id]}).length;
   return btn('point:'+k,'<span>'+esc(points[k].name)+'</span>'+(wrong?'<em>错 '+wrong+'</em>':'')+'<small>'+a.length+' 题</small>'+aiIcon('ChevronRight'),'pointRow')
  }).join('')+'</div>'
 }
 el('pointList').innerHTML=out||'<div class="studyEmpty">没有匹配的知识点</div>'
}
function pointPanel(k){
 var p=points[k],ids=byPoint[k];
 var current=aiState&&aiState.source.kind==='quiz'?aiState.source.id:page.name==='quiz'?question().id:'',onQuiz=!!current;
 var other=ids.filter(function(id){return id!==current});
 var items=other.map(function(id){var q=B[id];return btn('pointQ:'+k+':'+id,'<small>'+esc(q.label)+'</small><span>'+esc(q.stem)+'</span>','pointQ')}).join('');
 var layer=document.createElement('div');layer.id='studySheet';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');
 layer.innerHTML='<section><div class="sheetHead"><span>'+aiIcon('BookOpenText')+'第 '+p.ch+' 章 · '+chTitles[p.ch]+'</span>'+aiTool('dismissPoint','X','关闭知识点')+'</div>'+
 '<div class="sheetScroll"><div class="nbPoint"><h2>'+esc(p.name)+'</h2>'+nbLink('p-'+k)+'</div><p>'+esc(p.body)+'</p><h3>'+aiIcon('Lightbulb')+'举个例子</h3><p>'+esc(p.example)+'</p><h3 class="trap">'+aiIcon('CircleAlert')+'容易出错的地方</h3><p>'+esc(p.tip)+'</p>'+
 (items?'<h3>'+aiIcon('ListChecks')+(onQuiz?'其他同类题':'相关题目')+' · '+other.length+'</h3>'+items:'')+'</div><div class="sheetActions">'+
 (onQuiz?btn('askPoint:'+k,aiIcon('Sparkles')+'发给 AI 讲解','subtle'):'')+
 (other.length?btn('pointQ:'+k+':'+other[0],'练习 '+other.length+' 题'+aiIcon('ArrowRight'),'primary'):btn('dismissPoint','返回本题','primary'))+'</div></section>';
 document.body.appendChild(layer);document.body.classList.add('readingPoint');
 layer.addEventListener('click',function(e){if(e.target===layer)closePoint()})
}
function closePoint(){
 var sheet=el('studySheet');if(!sheet)return false;
 sheet.parentNode.removeChild(sheet);document.body.classList.remove('readingPoint');return true
}
function readMemory(n){
 if(!n)return;
 if(n.endpoint!==aiConfig().address){
   goto({name:'readSaved',note:n});return
 }
 var s=n.source;
 if(s.kind==='quiz')s=fromQuiz(B[s.id],s.choice,'');
 aiOpen(false,undefined,s,n.id)
}
function readSaved(){
 var n=page.note;header('问答原文',false);nav('home');
 return '<div class="memDetail"><small>'+esc(n.topic)+' · '+noteDate(n)+'</small><h2>'+esc(n.title)+'</h2><div class="aiMine">'+aiFormat(n.q,true)+'</div><div class="aiAnswer">'+aiFormat(n.a)+'</div>'+nbClipLink(n)+'</div>'
}
function studyAction(a,b){
 var op=a[0],arg=a[1],n;
 if(op==='dismissPoint'){closePoint();return true}
 if(op==='point'){pointPanel(arg);return true}
 if(op==='pointQ'){
   closePoint();
   var keep=aiState&&aiState.source.kind==='quiz'?aiState.source.id:page.name==='quiz'?question().id:null;
   if(aiState)tutorBack();
   var list=byPoint[arg].filter(function(id){return id!==keep});
   if(page.name==='quiz')page.returnState={shown:shown,choice:choice,open:!!content.querySelector('details[open]'),status:el('status').textContent,cls:el('status').className,stamp:el('stamp').textContent};
   openQuiz(list,list.indexOf(a[2]));return true
 }
 if(op==='askPoint'){
   closePoint();if(!aiState)aiOpen(false);
   aiQuickAsk(['考点讲解','这道题是怎么用到“'+points[arg].name+'”的？请用一个小例子讲清楚。']);
   return true
 }
 if(aiState)return false;
 if(op==='memories'||op==='catalog'){goto({name:op});return true}
 if(op==='clearFilter'){el('memFind').value='';renderMemories();return true}
 if(op==='order'){page.recent=arg==='time';draw(0);return true}
 if(op==='readnote'||op==='removeNote'){
   n=archive.filter(function(t){return t.id===+arg})[0];
   if(op==='readnote')readMemory(n);
   else if(n)aiConfirm(b,function(){forgetTurns([n]);renderMemories()});
   return true
 }
 return false
}
function restoreStudy(){
 if(page.name==='memories')renderMemories();
 if(page.name==='catalog')renderPoints();
 if(page.name==='quiz'&&page.returnState){
   var s=page.returnState;delete page.returnState;
   if(content.querySelector('details'))content.querySelector('details').open=s.open;
   choice=s.choice;
   if(s.shown){el('status').textContent=s.status;el('status').className=s.cls;el('stamp').textContent=s.stamp;reveal()}
 }
}
document.addEventListener('input',function(e){
 if(e.target.id==='memFind'){page.expanded=null;renderMemories()}
 if(e.target.id==='pointFind')renderPoints()
});
document.addEventListener('toggle',function(e){
 if(page.name==='memories'&&e.target.classList.contains('memoGroup')&&el('memList')&&el('memList').contains(e.target)){
   page.expanded=Object.create(null);
   content.querySelectorAll('.memoGroup[open] summary b').forEach(function(n){page.expanded[n.textContent]=true})
 }
},true);
startArchive();
