// Personal notes have their own per-subject store. They never enter the tutor prompt.
var nbEntries=new Map(),nbUnsaved=new Set(),nbDB=null,nbLoaded=false,nbFailed=false,nbEdit=null,nbRows=[];
var nbTags=['重点','易错','待问'],nbLayer=document.createElement('div');
nbLayer.id='nbLayer';nbLayer.hidden=true;document.body.appendChild(nbLayer);

function nbHome(){
 return btn('nbHome',aiIcon('NotebookTabs')+'<span>我的笔记</span><i id="nbCount">'+(nbEntries.size||'')+'</i>','nbHome','我的笔记')
}
function nbLink(id){
 return btn('nbOpen:'+id,nbLinkText(nbEntries.has(id)),'nbLink'+(nbEntries.has(id)?' written':''),nbEntries.has(id)?'查看笔记':'记笔记')
}
function nbLinkText(saved){return aiIcon(saved?'BookMarked':'PencilLine')+'<span>'+(saved?'已记':'记笔记')+'</span>'}
function nbClipLink(turn){
 return btn('nbClip:'+turn.id,aiIcon('PencilLine')+'摘到笔记','nbClip')
}
function nbRefresh(){
 practiceNotes();
 if(el('nbCount'))el('nbCount').textContent=nbEntries.size||'';
 document.querySelectorAll('.nbLink').forEach(function(b){
  var saved=nbEntries.has(b.getAttribute('data-action').slice(7));
  if(saved===b.classList.contains('written'))return;
  b.classList.toggle('written',saved);b.innerHTML=nbLinkText(saved);b.setAttribute('aria-label',saved?'查看笔记':'记笔记')
 });
 if(page.name==='notebook'&&el('nbRows'))nbList()
}
var nbReady=new Promise(function(done){
 function ready(rows,failed){
  rows.forEach(function(n){n.links=n.links||[];n.drawings=n.drawings||[];nbEntries.set(n.id,n)});
  nbLoaded=true;nbFailed=!!failed;done();nbRefresh()
 }
 if(matNative()){ready(iState[courseId].notebook||[]);return}
 function fail(){ready([],true)}
 try{
  var req=indexedDB.open('cn.studydeck.notebook.'+courseId,1);
  req.onupgradeneeded=function(){req.result.createObjectStore('notes',{keyPath:'id'})};
  req.onerror=fail;
  req.onsuccess=function(){
   nbDB=req.result;
   var read=nbDB.transaction('notes').objectStore('notes').getAll();
   read.onerror=fail;read.onsuccess=function(){ready(read.result)}
  }
 }catch(e){fail()}
});
function nbStore(n,remove,changed){
 if(matNative()){
  iState[courseId].notebook=Array.from(nbEntries.values());iWrite();return Promise.resolve()
 }
 return new Promise(function(ok,no){
  if(!nbDB||nbFailed)return no();
  var tx=nbDB.transaction('notes','readwrite'),store=tx.objectStore('notes');
  tx.oncomplete=ok;tx.onabort=no;
  if(changed)changed.forEach(function(x){store.put(x)});
  if(remove)store.delete(n.id);else store.put(n)
 })
}
function nbHas(n){return !!(n.title.trim()||n.body.trim()||n.clips.length||n.drawings.length||n.links.length)}
function nbStatus(msg,error){
 var badge=el('nbStatus');if(!badge)return;
 badge.textContent=msg;badge.classList.toggle('failed',!!error)
}
function nbCommit(){
 var e=nbEdit,n=e.note,keep=nbHas(n),rev=++e.rev;
 e.warned=false;
 if(!keep&&!nbEntries.has(n.id)&&!e.error&&!e.writing){nbStatus('自动保存');return}
 n.time=Date.now();
 if(keep)nbEntries.set(n.id,n);else nbEntries.delete(n.id);
 e.writing=true;nbStatus('正在保存…');
 nbLayer.querySelector('[data-action="nbDelete"]').hidden=!keep;nbLayer.querySelector('[data-action="nbExportOne"]').disabled=!keep;
 e.pending=nbStore(n,!keep,e.changed).then(function(){
  if(rev!==e.rev)return;
  e.changed.clear();nbUnsaved.delete(n.id);e.error=false;e.writing=false;
  if(nbEdit===e)nbStatus(keep?'已保存到本机':'空白未保存')
 },function(){
  if(rev!==e.rev)return;
  nbUnsaved.add(n.id);e.error=true;e.writing=false;
  if(nbEdit===e)nbStatus('保存失败，请导出',true)
 })
}
function nbChapters(selected){
 return chTitles.slice(1).map(function(name,i){
  return '<option value="'+(i+1)+'" '+(+selected===i+1?'selected':'')+'>第 '+(i+1)+' 章 · '+esc(name)+'</option>'
 }).join('')
}
function nbSnippet(text){
 var lines=text.trim().replace(/^ *#{1,4} +/gm,'').replace(/^ *[-+*] +/gm,'').split(/\n+/);
 var snippet=lines[0],i=1;
 while(i<lines.length&&snippet.length+lines[i].length<43)snippet+='　'+lines[i++];
 return aiFormat(snippet.slice(0,240),true)+(i<lines.length||snippet.length>240?'…':'')
}
function nbView(){
 header('我的笔记',false,btn('nbExport',aiIcon('Download')+'导出','nbExport','导出筛选到的笔记'));nav('notebook');
 return '<section class="nbLibrary"><div class="nbBanner"><div><small>'+esc(subject)+'</small><h2 id="nbTotal"></h2></div>'+btn('nbNew',aiIcon('PencilLine')+'新建笔记','nbNew')+'</div>'+
 nbScopeBar()+'<label class="nbSearch">'+aiIcon('Search')+'<input id="nbSearch" type="search" placeholder="搜索笔记、原题或 AI 摘录" aria-label="搜索笔记" value="'+esc(page.query||'')+'"></label>'+
 '<div class="nbFilters">'+['全部'].concat(nbTags).map(function(t,i){return btn('nbFilter:'+i,t,(page.tag||0)===i?'active':'')}).join('')+
 '<select id="nbChapter" aria-label="筛选章节"><option value="">全部章节</option>'+nbChapters(page.ch)+'<option value="0" '+(page.ch==='0'?'selected':'')+'>未分章</option></select></div>'+
 '<div id="nbRows"></div><p class="footText">笔记保存在本机，换设备前请导出留存。</p></section>'
}
function nbTitle(n){return n.title.trim()||n.hint||compactText(n.body,28)||(n.clips[0]&&n.clips[0].title)||'随手记'}
function nbOrigin(n){
 return (n.ch?'第 '+n.ch+' 章 · ':'')+(nbScope(n)==='paper'?volumeName(+n.id.slice(2))+' · ':nbScope(n)==='question'?'单题 · ':'')+n.label
}
function nbChip(t){return '<span class="nbTag nbTag'+nbTags.indexOf(t)+'">'+esc(t)+'</span>'}
function nbSource(n){
 if(n.id.startsWith('v-'))return '打开本卷';
 if(n.id.startsWith('q-')&&B[n.id.slice(2)])return '查看原题';
 if(n.id.startsWith('c-')&&chTitles[n.ch])return '打开章节';
 if(n.id.startsWith('p-')&&points[n.id.slice(2)])return '查看考点';
 if(n.id.startsWith('m-')&&nbMaterial(n.id))return '查看原卡';
 return ''
}
function nbList(){
 var query=(page.query||'').trim().toLowerCase();
 nbRows=Array.from(nbEntries.values()).filter(function(n){
  if(page.scope&&page.scope!=='all'&&(page.scope==='linked'?!n.links.length:nbScope(n)!==page.scope))return false;
  if(page.tag&&n.tags.indexOf(nbTags[page.tag-1])<0)return false;
  if(page.ch&&String(n.ch)!==page.ch)return false;
  return !query||[nbTitle(n),n.body,nbOrigin(n),chTitles[n.ch],n.context,n.tags.join(' '),n.clips.map(function(x){return [x.title,x.q,x.a].join(' ')}).join(' ')].join(' ').toLowerCase().indexOf(query)!==-1
 }).sort(function(a,b){return b.time-a.time});
 el('nbTotal').textContent=nbLoaded?(nbRows.length===nbEntries.size?'共 '+nbRows.length+' 篇笔记':'找到 '+nbRows.length+' / '+nbEntries.size+' 篇'):'正在读取…';
 document.querySelector('[data-action="nbExport"]').disabled=!nbRows.length;
 var cards=nbRows.map(function(n,i){
  var go=nbSource(n),sample=n.body.trim()||(n.clips[0]&&n.clips[0].brief)||n.context;
  return '<article class="nbCard">'+btn('nbRead:'+i,'<span class="nbMeta"><span>'+esc(nbOrigin(n))+'</span><time>'+noteDate(n)+'</time></span><strong>'+esc(nbTitle(n))+'</strong>'+
   (sample?'<span class="nbSample">'+nbSnippet(sample)+'</span>':''),'nbCardBody')+
   '<div class="nbCardBar">'+n.tags.map(nbChip).join('')+(n.drawings.length?'<span class="nbClipCount">'+n.drawings.length+' 份圈画</span>':'')+(n.links.length?'<span class="nbClipCount">'+n.links.length+' 篇关联</span>':'')+(n.clips.length?'<span class="nbClipCount">'+aiIcon('Quote')+n.clips.length+' 条摘录</span>':'')+
   (go?btn('nbSource:'+i,go+ic('right'),'nbJump'):btn('nbRead:'+i,'打开笔记'+ic('right'),'nbJump'))+'</div></article>'
 }).join('');
 el('nbRows').innerHTML=(nbFailed||nbUnsaved.size?'<p class="topnote">有笔记未能保存，请及时导出。</p>':'')+
 (cards||(!nbLoaded?'':'<div class="nbEmpty">'+aiIcon('NotebookTabs')+(nbEntries.size?'<h3>没有匹配的笔记</h3>'+btn('nbReset','清除筛选','linkBtn'):'<h3>记下第一篇笔记</h3><p>从题目或章节里点「记笔记」，这里就能跳回原题。也可以直接新建一篇，记下老师划的重点。</p>')+'</div>'))
}
function nbMaterial(id){
 var parts=id.split('-'),pack=matPacks.find(function(p){return p.id===parts[1]});
 return pack&&pack.cards[+parts[2]]?{pack:pack,card:pack.cards[+parts[2]],index:+parts[2]}:null
}
function nbJump(n){
 var id=n.id.slice(2),m;
 if(n.id.startsWith('v-'))goto({name:'recall',v:+id,filter:'all',mask:false,opened:{}});
 if(n.id.startsWith('q-')&&B[id])openQuiz([id],0);
 if(n.id.startsWith('c-'))goto({name:'chapter',n:n.ch});
 if(n.id.startsWith('p-'))pointPanel(id);
 if(n.id.startsWith('m-')&&(m=nbMaterial(n.id))){
  matDraft.pack=m.pack;matDraft.filter='all';matDraft.notice='';goto({name:'materials'});
  el('mc'+m.index).scrollIntoView();window.scrollBy(0,-78)
 }
}
function nbBlank(id,turn){
 var n={id:id,time:Date.now(),title:'',hint:'',ch:0,label:'随手记',context:'',body:'',tags:[],clips:[],links:[],drawings:[]},key=id.slice(2);
 if(id.startsWith('q-')&&B[key]){
  var q=B[key];n.label=q.label;n.ch=q.c;n.hint=q.tags.map(function(k){return points[k].name}).join(' · ')||q.label;
  n.context=[q.stem].concat(q.choices.map(function(x,i){return (q.k===2?'√×':'ABCDEFGH')[i]+'　'+x})).join('\n')
 }else if(id.startsWith('v-')){
  n.label='整卷笔记';n.hint=volumeName(+key)+' · 整卷笔记';n.context=volumeName(+key)+' · '+getIds('v',+key).length+' 题'
 }else if(id.startsWith('s-')){
  n.label='整科笔记';n.hint=subject+' · 整科笔记'
 }else if(id.startsWith('c-')){
  n.ch=+key;n.label='章节笔记';n.hint=chTitles[n.ch]
 }else if(id.startsWith('p-')&&points[key]){
  var p=points[key];n.ch=p.ch;n.label='知识点';n.hint=p.name;n.context=p.body
 }else if(id.startsWith('m-')&&nbMaterial(id)){
  var m=nbMaterial(id);n.label='复习卡 · '+m.pack.title;n.hint=m.card.name;n.context=m.card.body;
  if(m.card.key&&points[m.card.key])n.ch=points[m.card.key].ch
 }else if(id.startsWith('n-')&&page.name==='notebook'){
  n.ch=+page.ch||0;if(page.tag)n.tags=[nbTags[page.tag-1]]
 }else if(turn){
  n.label='AI 答疑';n.hint=turn.title;
  if(turn.point&&points[turn.point])n.ch=points[turn.point].ch
 }
 return n
}
function nbTurnId(t){
 var id=t.source.id;
 if(t.source.kind==='quiz'&&B[id])return 'q-'+id;
 if(/^chapter\d+$/.test(id)&&chTitles[+id.slice(7)])return 'c-'+id.slice(7);
 if(id.startsWith('material-')&&nbMaterial('m-'+id.slice(9)))return 'm-'+id.slice(9);
 return 'a-'+t.id
}
function nbContext(n){
 if(n.id.startsWith('n-'))return '<label class="nbPlain nbBind">'+aiIcon('NotebookTabs')+'随手记<select id="nbBind" aria-label="笔记所属章节"><option value="0">选择章节（可选）</option>'+nbChapters(n.ch)+'</select></label>';
 var name=nbOrigin(n);
 return n.context?'<details class="nbContext"><summary>'+aiIcon('BookOpenText')+'<span>'+esc(name)+'</span>'+aiIcon('ChevronDown')+'</summary><p>'+esc(n.context)+'</p></details>':
 '<div class="nbContext nbPlain">'+aiIcon('NotebookTabs')+esc(name)+'</div>'
}
function nbClips(){
 el('nbClips').innerHTML=nbEdit.note.clips.map(function(c,i){
  return '<details class="nbExcerpt"><summary>'+aiIcon('Quote')+'<span>AI 摘录 · '+esc(c.title)+'</span>'+aiIcon('ChevronDown')+'</summary><div class="nbQuote"><p>'+esc(c.q)+'</p><div class="aiAnswer">'+aiFormat(c.a)+'</div>'+btn('nbUnclip:'+i,'移除此摘录','nbDanger')+'</div></details>'
 }).join('')
}
function nbTagsBar(){
 el('nbTags').innerHTML=nbTags.map(function(t,i){
  var on=nbEdit.note.tags.indexOf(t)!==-1;
  return '<button type="button" class="nbTag'+i+'" aria-pressed="'+on+'" data-action="nbTag:'+i+'">'+(on?aiIcon('Check'):'')+t+'</button>'
 }).join('')
}
function nbOpen(id,turn,preview){
 if(nbEdit)return;
 var n=nbEntries.get(id)||nbBlank(id,turn),added=false;
 if(turn&&!n.clips.some(function(c){return c.id===turn.id})){
  n.clips.unshift({id:turn.id,title:turn.title,q:turn.q,a:turn.a,brief:turn.brief});added=true
 }
 var draft=id.startsWith('q-')&&progress.draft[id.slice(2)],last=document.activeElement;
 var behind=[el('layout'),el('studySheet'),aiLayer,labLayer].filter(function(x){return x&&!x.hidden&&!x.hasAttribute('inert')});
 behind.forEach(function(x){x.setAttribute('inert','')});
 nbEdit={changed:new Set(),note:n,isNew:!nbEntries.has(id),rev:0,error:nbUnsaved.has(id),trigger:last,behind:behind,scroll:window.scrollY,draft:draft,preview:false};
 document.body.classList.add('nbActive');
 nbLayer.hidden=false;
 nbLayer.innerHTML='<section class="nbSheet" role="dialog" aria-modal="true" aria-label="编辑笔记"><div class="nbHead">'+
 btn('nbDone',aiIcon('ChevronLeft'),'nbClose','返回')+'<div><b>'+esc(subject)+'</b><small id="nbStatus" role="status">'+(nbHas(n)?'已保存到本机':'自动保存')+'</small></div>'+
 btn('nbPreview','预览','nbSwitch')+btn('nbDone','完成','nbDone')+'</div>'+
 '<div class="nbPaper">'+nbContext(n)+'<input id="nbTitle" class="nbTitle" aria-label="笔记标题" maxlength="100" type="text" placeholder="'+esc(n.hint||'笔记标题')+'" value="'+esc(n.title)+'">'+
 '<div id="nbTags"></div><div id="nbClips"></div><div id="nbDrawings"></div>'+
 '<div id="nbWrite"><div class="nbFormat">'+btn('nbInsert:heading','标题')+btn('nbInsert:list','列表')+btn('nbInsert:bold','加粗')+btn('nbInsert:math',aiIcon('Sigma')+'公式')+
 (draft?btn('nbInsert:draft','插入草稿'):'')+'</div>'+
 '<textarea id="nbText" rows="7" aria-label="笔记正文" placeholder="写下你的理解、解题步骤，或还没想通的地方…">'+esc(n.body)+'</textarea></div>'+
 '<div id="nbPreview" class="aiAnswer" hidden></div>'+
 '<div class="nbTools"><span id="nbLength">'+n.body.length+' 字</span>'+btn('nbExportOne',aiIcon('Download')+'导出')+btn('nbDelete',aiIcon('Trash2')+'删除','nbDanger')+'</div>'+
 '<div id="nbLinks"></div></div></section>';
 nbTagsBar();nbClips();nbDrawings();nbConnections();
 nbLayer.querySelector('[data-action="nbDelete"]').hidden=!nbHas(n);nbLayer.querySelector('[data-action="nbExportOne"]').disabled=!nbHas(n);
 if(added||nbEdit.error)nbCommit();
 if(nbFailed)nbStatus('仅本次有效，请导出',true);
 if(turn&&!nbFailed)toast(added?'已摘入笔记，展开可看完整回答':'这条回答已在笔记中');
 if(preview)nbToggle();
 var first=preview||turn?nbLayer.querySelector('.nbClose'):el('nbText');
 first.focus({preventScroll:true})
}
function nbToggle(){
 var e=nbEdit;e.preview=!e.preview;
 el('nbWrite').hidden=e.preview;el('nbPreview').hidden=!e.preview;
 el('nbTitle').readOnly=e.preview;
 el('nbPreview').innerHTML=e.preview?(aiFormat(e.note.body)||(!e.note.clips.length&&!e.note.drawings.length?'<p>还没有正文</p>':'')):'';
 nbLayer.querySelector('.nbSwitch').textContent=e.preview?'编辑':'预览';
 if(!e.preview)el('nbText').focus({preventScroll:true})
}
function nbClose(){
 var e=nbEdit;
 if(e.isNew&&nbEntries.has(e.note.id)&&page.name==='notebook'){
  if(page.scope&&page.scope!=='all'&&page.scope!==nbScope(e.note)){page.scope='all';document.querySelectorAll('.nbScopes button').forEach(function(x,i){x.classList.toggle('active',!i)})}
  page.query='';el('nbSearch').value='';
  if(page.ch&&+page.ch!==e.note.ch){page.ch='';el('nbChapter').value=''}
  if(page.tag&&!e.note.tags.includes(nbTags[page.tag-1])){
   page.tag=0;document.querySelectorAll('.nbFilters button').forEach(function(x,i){x.classList.toggle('active',i===0)})
  }
  e.scroll=0
 }
 nbEdit=null;nbLayer.hidden=true;nbLayer.innerHTML='';
 document.body.classList.remove('nbActive');
 e.behind.forEach(function(x){x.removeAttribute('inert')});
 nbRefresh();
 if(e.trigger&&e.trigger.isConnected)try{e.trigger.focus({preventScroll:true})}catch(err){}
 window.scrollTo(0,e.scroll)
}
function nbBack(){
 var e=nbEdit;if(!e)return false;
 if(e.writing){e.pending.then(function(){if(nbEdit===e&&!e.writing)nbBack()});return true}
 if(e.error&&!e.warned){e.warned=true;toast('未能保存，请先导出。再次返回将保留在本次会话中。');return true}
 nbClose();return true
}
function nbInsert(kind){
 var field=el('nbText'),start=field.selectionStart,end=field.selectionEnd,s=field.value.slice(start,end);
 var prefix=start&&field.value[start-1]!=='\n'?'\n':'';
 var pair={heading:[prefix+'### ','小标题',''],list:[prefix+'- ','要点',''],bold:['**','重点','**'],math:['\\(','x^2','\\)'],draft:[prefix,nbEdit.draft,'']}[kind];
 if(!pair)return;
 var value=kind==='draft'?pair[1]:s||pair[1],text=pair[0]+value+pair[2];
 field.focus();field.setRangeText(text,start,end,'end');
 if(kind!=='draft')field.setSelectionRange(start+pair[0].length,start+pair[0].length+value.length);
 field.dispatchEvent(new Event('input',{bubbles:true}))
}
function nbExport(rows){
 if(!rows.length)return;
 var text=subject+' · 我的笔记\n\n'+rows.map(function(n){
  return ['# '+nbTitle(n),nbOrigin(n)+'　'+n.tags.join(' · '),n.context,n.body,nbExtraText(n)].concat(n.clips.map(function(c){return '## AI 摘录 · '+c.title+'\n\n'+c.q+'\n\n'+c.a})).filter(Boolean).join('\n\n')
 }).join('\n\n--------------------------------\n\n');
 if(window.StudyLab&&window.StudyLab.exportNotes){
  if(!window.StudyLab.exportNotes(text))toast('未能导出，请缩小筛选范围后重试。')
 }else if(typeof iSave==='function')iSave(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}),subject+'-学习笔记.txt');
 else toast('当前环境无法导出，请复制正文留存。')
}
function notebookAction(a,b){
 var op=a[0],arg=a[1],e=nbEdit,n=e&&e.note;
 if(!op.startsWith('nb'))return !!e;
 if(nbRelationAction(op,arg,b))return true;
 if(op==='nbHome')goto({name:'notebook'});
 if(op==='nbNew'||op==='nbOpen'||op==='nbClip'||op==='nbRead'){
  var turn=op==='nbClip'?archive.find(function(t){return t.id===+arg}):null;
  if(op==='nbClip'&&!turn)return true;
  var id=turn?nbTurnId(turn):op==='nbRead'?nbRows[+arg].id:op==='nbNew'?'n-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8):arg;
  if(nbLoaded)nbOpen(id,turn,op==='nbRead');else nbReady.then(function(){if(b.isConnected)nbOpen(id,turn,false)})
 }
 if(op==='nbSource')nbJump(nbRows[+arg]);
 if(op==='nbFilter'){page.tag=+arg;document.querySelectorAll('.nbFilters button').forEach(function(x){x.classList.toggle('active',x===b)});nbList()}
 if(op==='nbReset'){page.scope='all';page.tag=0;page.ch='';page.query='';draw(0)}
 if(op==='nbExport')nbExport(nbRows);
 if(!e)return true;
 if(op==='nbDone')nbBack();
 if(op==='nbPreview')nbToggle();
 if(op==='nbExportOne')nbExport([n]);
 if(op==='nbInsert')nbInsert(arg);
 if(op==='nbTag'){
  var t=nbTags[+arg],i=n.tags.indexOf(t);
  if(i===-1)n.tags.push(t);else n.tags.splice(i,1);
  nbTagsBar();nbCommit()
 }
 if(op==='nbUnclip')aiConfirm(b,function(){n.clips.splice(+arg,1);nbClips();nbCommit()});
 if(op==='nbDelete')aiConfirm(b,function(){
  var edits=new Set(e.changed),savedLinks=new Map();
  n.links.forEach(function(id){var o=nbEntries.get(id);if(o){savedLinks.set(o,o.links);o.links=o.links.filter(function(k){return k!==n.id});edits.add(o)}});
  nbEntries.delete(n.id);e.rev++;b.disabled=true;
  nbLayer.querySelector('.nbSheet').setAttribute('inert','');
  e.writing=true;e.pending=nbStore(n,true,edits).then(function(){nbUnsaved.delete(n.id);nbClose();toast('笔记已删除')},function(){
   savedLinks.forEach(function(links,o){o.links=links});nbEntries.set(n.id,n);b.disabled=false;e.writing=false;
   nbLayer.querySelector('.nbSheet').removeAttribute('inert');nbStatus('删除失败，请重试',true)
  })
 });
 return true
}
document.addEventListener('input',function(event){
 var x=event.target;
 if(x.id==='nbSearch'){page.query=x.value;nbList()}
 if(nbEdit&&(x.id==='nbTitle'||x.id==='nbText')){
  nbEdit.note[x.id==='nbTitle'?'title':'body']=x.value;
  el('nbLength').textContent=nbEdit.note.body.length+' 字';nbCommit()
 }
});
document.addEventListener('change',function(event){
 if(event.target.id==='nbChapter'){page.ch=event.target.value;nbList()}
 if(event.target.id==='nbBind'&&nbEdit){nbEdit.note.ch=+event.target.value;nbCommit()}
});
document.addEventListener('keydown',function(event){
 if(nbEdit&&!event.isComposing&&event.key==='Escape'&&!(typeof iModal!=='undefined'&&iModal)){event.preventDefault();event.stopImmediatePropagation();nbBack()}
});
nbLayer.addEventListener('click',function(event){if(event.target===nbLayer)nbBack()});
