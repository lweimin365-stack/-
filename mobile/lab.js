var experiments=/*LABS*/;
var labLayer=document.createElement('section'),labStack=[],labPage=null,labPlayer=null;
labLayer.id='labLayer';labLayer.hidden=true;labLayer.setAttribute('role','dialog');
labLayer.setAttribute('aria-modal','true');labLayer.setAttribute('aria-label',labTitle);
document.body.appendChild(labLayer);
var labDb,labRows=[],labTemp={},labJob=null,labStorage=true;
var labReady=new Promise(function(resolve){
 function fail(){labStorage=false;resolve()}
 try{
  var req=indexedDB.open('cn.studydeck.experiments'+courseSuffix,1);
  req.onupgradeneeded=function(){req.result.createObjectStore('records',{keyPath:'id'});req.result.createObjectStore('clips')};
  req.onerror=req.onblocked=fail;
  req.onsuccess=function(){
   labDb=req.result;
   var read=labDb.transaction('records').objectStore('records').getAll();
   read.onerror=fail;
   read.onsuccess=function(){labRows=read.result.sort(function(a,b){return b.time-a.time});resolve()}
  }
 }catch(e){fail()}
});
labReady.then(labCount);
function labStore(store,method,value,id){
 return new Promise(function(resolve,reject){
  if(!labDb){reject();return}
  var tx=labDb.transaction(store,method==='get'?'readonly':'readwrite'),obj=tx.objectStore(store);
  var req=id?obj[method](value,id):obj[method](value);
  tx.oncomplete=function(){resolve(req.result)};tx.onerror=tx.onabort=reject
 })
}
function labCount(){
 if(liveLab)liveLab.refresh();
 if(el('filmRecent'))filmRecent();
 if(labPage&&labPage.view==='films')filmRecords();
 var count=labRows.filter(function(r){return !r.film}).length;
 if(el('labTotal'))el('labTotal').textContent=count?'实验记录 · '+count:'实验记录';
 if(labPage&&labPage.view==='list')labList()
}
function labHome(){
 return '<div class="labEntry">'+btn('labHome',aiIcon('FlaskConical')+labTitle)+btn('labHistory',aiIcon('History')+'<span id="labTotal">实验记录'+(labRows.some(function(r){return !r.film})?' · '+labRows.filter(function(r){return !r.film}).length:'')+'</span>')+'</div>'
}
function labClosePlayer(){
 if(!labPlayer)return;
 var m=labPlayer;labPlayer=null;soundClose(m);
 if(m.timer)cancelAnimationFrame(m.timer);
 if(m.video){m.video.pause();m.video.removeAttribute('src');m.video.load()}
 if(m.url)URL.revokeObjectURL(m.url)
}
function labBack(){
 if(!labPage||filmReturn)return false;
 if(liveLab.cancel())return true;
 if(filmJob){filmCancel();filmSetup(labPage);filmError('已停止等待，发出的请求仍可能计费。');return true}
 sqlClose(labPage);labClosePlayer();
 labPage=labStack.pop()||null;
 while(labPage&&labPage.view==='wait'&&!labJob)labPage=labStack.pop()||null;
 if(labPage)labDraw();
 else{
  labLayer.hidden=true;labLayer.innerHTML='';el('layout').removeAttribute('inert');document.body.classList.remove('labActive');
  labCount()
 }
 return true
}
function labGo(p,replace){
 if(labPage&&!replace){labPage.scroll=el('labBody').scrollTop;if(labPage.r&&!labTemp[labPage.r.id])delete labPage.blob;labStack.push(labPage)}
 labClosePlayer();labPage=p;labLayer.hidden=false;el('layout').setAttribute('inert','');
 document.body.classList.add('labActive');labDraw()
}
function labStart(qid,key,index,replace){
 if(isIoT)return liveLab.act(['lxOpen',qid||'topic-'+key]);
 if(isNetwork)return networkStart(qid,key,replace);
 if(!isDB)return osStart(qid,key,null,replace);
 var q=B[qid],k=key||q.tags[0],lesson=q&&q.tags[0]===k&&experiments[qid]?qid:k;
 labGo({view:'setup',qid:qid||'',k:k,lesson:lesson,index:index||0,pred:-1,reverse:Math.random()<.5},replace)
}
function labDraw(){
 var p=labPage,q=B[p.qid],list=p.view==='list';
 var film=p.view==='studio'||p.view==='deck'||p.view==='film'||p.view==='films'||p.film||p.r&&p.r.film;
 var head='<div class="labHead">'+aiTool('labBack','ChevronLeft','返回')+'<h2>'+(p.view==='lxSetup'?'AI 模拟实验':p.view==='lxRun'?'模拟实验卡':p.view==='network'?'网络实验台':p.view==='sql'?'SQL 编辑器':p.view==='os'?(isMCU?'单片机实验':'操作系统实验'):p.view==='sim'?'仿真实验台':film?(p.view==='films'?'动画与课件记录':p.view==='play'?'动画回放':p.view==='deck'?'PPT 课件':'AI 动画与课件'):list?labTitle:p.view==='setup'?'实验准备':'实验回放')+'</h2>'+
 (film?(p.view==='films'||p.view==='wait'||filmJob?'':aiTool('filmRecords','History','全部讲解记录')):list||p.view==='sql'?'':btn('labHistory:'+(p.qid||''),aiIcon('History')+(q?'本题记录':'记录'),'labLink'))+'</div>';
 labLayer.innerHTML=head+'<div id="labBody"></div>';
 var body=el('labBody');
 if(p.view==='lxSetup'||p.view==='lxRun')liveLab.draw(p);
 else if(p.view==='os')osLabDraw(p);
 else if(p.view==='network')networkLabDraw(p);
 else if(p.view==='sql')sqlBody(p);
 else if(p.view==='studio')studioPicker();
 else if(p.view==='deck')deckDraw(p);
 else if(p.view==='sim')simDraw(p);
 else if(p.view==='film')filmSetup(p);
 else if(p.view==='films')filmRecords();
 else if(list){
  body.innerHTML='<div class="labTabs">'+btn('labMode:topics',aiIcon('FlaskConical')+'按知识点',p.mode==='topics'?'on':'')+btn('labMode:exam',aiIcon('FileText')+'原卷实战',p.mode==='exam'?'on':'')+btn('labMode:history',aiIcon('History')+'实验记录',p.mode==='history'?'on':'')+'</div>'+
  (p.mode==='topics'?liveLab.home():'')+
  (q?'<div class="labFilter">'+esc(q.label)+btn('labAll','全部记录'+aiIcon('ChevronRight'),'labLink')+'</div>':'')+
  '<input type="search" class="field" id="labFind" value="'+esc(p.find||'')+'" aria-label="搜索实验" placeholder="查知识点、题目或实验条件"><div id="labList"></div>';
  el('labFind').oninput=function(){p.find=this.value;labList()};labList()
 }else if(p.view==='setup')labSetup();
 else if(p.view==='wait')labBusy();
 else labShow(p);
 body.scrollTop=p.scroll||0
}
function labDate(t){
 var d=new Date(t),z=function(n){return ('0'+n).slice(-2)};
 return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+' '+z(d.getHours())+':'+z(d.getMinutes())+':'+z(d.getSeconds())
}
function labList(){
 if(isNetwork)return networkList();
 if(!isDB)return osList();
 var p=labPage,term=(p.find||'').trim().toLowerCase(),history=p.mode==='history',exam=p.mode==='exam',out='',prev=0,n=0;
 var items=history?labRows.filter(function(r){return !r.film}):exam?Q.filter(function(q){return q.k===4||q.k===5}):pointKeys;
 items.forEach(function(item){
  var q=history?B[item.qid]:exam?item:null,k=history?item.k:exam?q.tags[0]:item,point=points[k],l=experiments[exam?q.id:k];
  if(!point||(!l&&!item.live)||p.qid&&(!q||p.qid!==q.id))return;
  var title=history?item.title:exam?q.stem.split('〔')[0]:l.title;
  var sub=history?labDate(item.time)+' · '+item.label:exam?point.name:point.name+' · '+(l.variants[0].token?'SQL':'情境模拟');
  var search=[title,sub,point.name,q?q.label+' '+q.stem:'',l&&l.scene,l&&l.variants.map(function(v){return v.label}).join(' ')].join(' ').toLowerCase();
  if(search.indexOf(term)<0)return;
  var group=history?labDate(item.time).slice(0,10):exam?q.v:point.ch;
  if(prev!==group){out+='<h3 class="labGroup">'+(history?group:exam?'试卷'+digits[group]:'第 '+group+' 章　'+chTitles[group])+'</h3>';prev=group}
  n++;
  out+='<div class="labItem">'+btn(history?'labReplay:'+item.id:exam?'labOpen:'+q.id:'labTopic:'+k,
   '<span class="labBadge">'+aiIcon(history?'Play':l.variants[0].token?'Table2':'Layers3')+'</span><span>'+esc(title)+'<small>'+esc(sub)+'</small>'+
   (history?'<small>'+esc(q?q.label:point.name)+(labTemp[item.id]?' · 临时记录':'')+'</small>':'')+'</span>'+aiIcon('ChevronRight'),'labRow')+
   (history?aiTool('labDelete:'+item.id,'Trash2','删除这条记录','labDelete'):'')+'</div>'
 });
 el('labList').innerHTML=(!term&&!history?sqlLink('SQL 编辑器')+simLinks('',''):'')+(!labStorage?'<p class="topnote">本机存储不可用，新实验仅在本次打开期间保留。</p>':'')+
 '<div class="labCount">'+(history?'本机记录':exam?'原表实验':'知识点实验')+' · '+n+(history?' 条':' 个')+'</div>'+
 (out||'<p class="empty">'+(term?'没有匹配的实验。':'这里还没有实验记录。')+'</p>')
}
function labTable(t){
 return '<div class="labTable"><table>'+t.map(function(r,i){
  var tag=i?'td':'th';
  return '<tr>'+r.map(function(x){return '<'+tag+'>'+esc(x)+'</'+tag+'>'}).join('')+'</tr>'
 }).join('')+(t.length===1?'<tr><td colspan="'+t[0].length+'">没有符合条件的记录</td></tr>':'')+'</table></div>'
}
function labSetup(){
 var p=labPage,l=experiments[p.lesson],q=B[p.qid],pt=points[p.k],v=l.variants[p.index],origin=q||B[l.sample];
 var body=el('labBody'),old=body.scrollTop;
 body.innerHTML=sqlLink(v.token?'修改并运行本实验 SQL':'打开 SQL 练习库')+simLinks(p.k,p.qid)+(q&&q.tags.length>1?'<div class="labSwitch">'+q.tags.map(function(k){return btn('labSwitch:'+k,esc(points[k].name),p.k===k?'on':'')}).join('')+'</div>':'')+
 '<div class="labScene"><div class="labMeta">'+aiIcon(v.token?'Table2':'Layers3')+esc(pt.name)+' · '+(v.token?(origin&&origin.k===4&&p.k===origin.tags[0]?'等价 SQL':'SQL 实验'):'情境模拟')+'</div>'+
 '<h2>'+esc(l.title)+'</h2><p>'+esc(l.scene)+'</p>'+
 (origin?'<details><summary>'+esc(origin.label)+' · '+(origin.g?'查看材料':'查看原题')+'</summary><div class="material"><p>'+esc(origin.stem)+'</p>'+(bank.groups[origin.g]||'')+'</div></details>':'')+
 (v.token?'<details><summary>先看原表 · '+(v.steps[0].table.length-1)+' 行</summary>'+labTable(v.steps[0].table)+'</details>':'')+'</div>'+
 '<h3 class="labPrompt"><i>1</i>选择实验条件</h3><div class="labOptions">'+l.variants.map(function(x,i){return btn('labVariant:'+i,esc(x.label),i===p.index?'on':'')}).join('')+'</div>'+
 '<h3 class="labPrompt"><i>2</i>'+esc(l.ask)+'<small>可跳过</small></h3><div class="labGuess">'+(p.reverse?[1,0]:[0,1]).map(function(i,j){return btn('labPredict:'+i,'<b>'+('AB'[j])+'</b><span>'+esc(l.variants[i].result)+'</span>',p.pred===i?'on':'')}).join('')+'</div>'+
 '<div class="labFoot">'+btn('labRun',aiIcon('Clapperboard')+'生成实验微视频','primary full')+
 '<small>约 21 秒 · 本机生成 · '+(labStorage?'自动记入实验记录':'仅本次打开有效')+'</small></div>'+
 '<details><summary>先补基础 · '+esc(pt.name)+'</summary><div class="material"><p>'+esc(pt.body)+'</p><p>'+esc(pt.example)+'</p></div></details>';
 body.querySelectorAll('.labOptions button,.labGuess button').forEach(function(b){b.setAttribute('aria-pressed',String(b.classList.contains('on')))});
 body.scrollTop=old
}
function labBusy(){
 el('labBody').innerHTML='<div class="labBusy">'+aiIcon('Clapperboard')+'<h3>正在生成'+(labPage.deck?'课件':labPage.film?'讲解动画':'实验微视频')+'</h3><p id="labProgress" role="status">正在整理内容…</p><progress id="labMeter" max="100" value="1"></progress></div>'
}
function labReport(percent){
 if(el('labMeter')){el('labMeter').value=percent;el('labProgress').textContent='绘制表格和字幕 · '+percent+'%'}
}
function labSnapshot(p){
 var l=experiments[p.lesson],v=l.variants[p.index],steps=JSON.parse(JSON.stringify(v.steps)),mode=v.token?'SQLite 预演':'情境模拟';
 if(v.token&&window.StudyLab){
  try{
   var tables=JSON.parse(window.StudyLab.run(v.token));
   if(tables.length===steps.length&&tables.every(function(t){return Array.isArray(t)&&t.length&&Array.isArray(t[0])})){
    steps.forEach(function(s,i){s.table=tables[i]});mode='SQLite 执行'
   }
  }catch(e){}
 }
 var t=Date.now();
 return {id:t.toString(36)+'-'+Math.random().toString(36).slice(2),time:t,qid:p.qid,k:p.k,lesson:p.lesson,title:l.title,scene:l.scene,
  steps:steps,index:p.index,pred:p.pred,choices:l.variants.map(function(x){return {label:x.label,result:x.result}}),label:v.label,mode:mode}
}
async function labRun(){
 if(labJob){toast('上一个视频还在生成，请稍候');return}
 var p=labPage,r=p.view==='os'?osRecord(p):p.view==='network'?networkRecord(p):p.view==='sim'?simRecord(p):labSnapshot(p),wait={view:'wait',qid:p.qid};
 labJob=r.id;labGo(wait);
 await labReady;
 labRows.unshift(r);
 try{await labStore('records','put',r)}catch(e){labTemp[r.id]=true}
 labCount();
 var blob;
 try{
  blob=await labEncode(r,labReport);
  if(!labTemp[r.id])await labStore('clips','put',blob,r.id)
 }catch(e){}
 labJob=null;
 if(labPage===wait)labGo({view:'play',qid:r.qid,r:r,blob:blob},true);
 else toast(labTemp[r.id]?'临时实验已生成':'实验已存入记录')
}
async function labDelete(id){
 if(labJob===id){toast('视频还在生成，请稍候');return}
 try{
  if(!labTemp[id])await new Promise(function(resolve,reject){
   var tx=labDb.transaction(['records','clips'],'readwrite');
   tx.objectStore('records').delete(id);tx.objectStore('clips').delete(id);
   tx.oncomplete=resolve;tx.onerror=tx.onabort=reject
  });
  delete labTemp[id];labRows=labRows.filter(function(r){return r.id!==id});
  labStack=labStack.filter(function(p){return !p.r||p.r.id!==id});
  labCount()
 }catch(e){toast('删除失败，记录仍保留')}
}

var LAB_STEP=7,LAB_W=720,LAB_H=880;
function labPaint(canvas,r,seconds){
 if(r.film)return filmPaint(canvas,r,seconds);
 var ctx=canvas.getContext('2d',{alpha:false}),ix=Math.min(r.steps.length-1,Math.floor(seconds/LAB_STEP)),local=seconds-ix*LAB_STEP;
 var s=r.steps[ix],t=s.table;
 function fill(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function font(size,bold,mono){ctx.font=(bold?'bold ':'')+size+'px '+(mono?'Consolas, monospace':'"Microsoft YaHei", "Noto Sans SC", sans-serif')}
 function put(str,x,y,w,color,size,bold,align,mono){
  ctx.textAlign=align||'left';ctx.textBaseline='middle';font(size,bold,mono);
  ctx.fillStyle=color;ctx.fillText(str,x,y,w)
 }
 function lines(str,size,mono){
  font(size,false,mono);
  var list=[];
  str.split('\n').forEach(function(line){
   var cur='';
   (line.match(/[A-Za-z0-9_.]+|./g)||[]).forEach(function(c){
    if(cur&&ctx.measureText(cur+c).width>638){list.push(cur);cur=''}
    if(cur||c!==' ')cur+=c
   });
   if(cur)list.push(cur)
  });return list
 }
 fill(0,0,720,880,'#f0f5f2');
 fill(0,0,720,116,'#103f38');
 put(r.title,32,38,482,'#f6fffa',32,true);
 put(r.mode,686,39,164,'#a1e1c9',24,true,'right');
 put('条件 · '+r.label,32,85,650,'#ffe1a5',27,false);
 for(var i=0;i<r.steps.length;i++)fill(i*720/r.steps.length,116,720/r.steps.length-4,8,i<=ix?'#eaae56':'#c1d5cb');
 put(('0'+(ix+1)).slice(-2)+'   '+s.name,32,164,500,'#125949',32,true);
 put((t.length-1)+' 行',686,164,120,'#42695f',25,false,'right');
 var formatted=s.code.replace(/ (JOIN|HAVING|WHERE) /g,'\n$1 ');
 if(formatted.length>110)formatted=s.code;
 var codeSize=29,code=lines(formatted,codeSize,true);
 while(code.length>5&&codeSize>19)code=lines(formatted,--codeSize,true);
 var ch=codeSize+8,cy=201+ch*code.length+20;
 fill(24,199,672,cy-199,'#e0eaf5');
 code.forEach(function(line,i){
  var active=Math.min(code.length-1,Math.floor(local*1.8))===i;
  if(active)fill(24,210+i*ch,6,ch,'#2977aa');
  put(line,41,211+i*ch+ch/2,640,active?'#064986':'#254d69',codeSize,false,'left',true)
 });
 var start=cy+20,limit=Math.max(3,Math.floor((664-start)/50)-1),count=t.length-1;
 var pages=Math.max(1,Math.ceil(count/limit)),pageNo=Math.min(pages-1,Math.floor(local*pages/LAB_STEP));
 var offset=pageNo*limit,rows=t.slice(1+offset,1+offset+limit);
 var rh=Math.min(72,Math.floor((664-start)/(Math.max(1,Math.min(count,limit))+1)));
 var widths=t[0].map(function(v,j){font(29,true);return Math.max(95,Math.max.apply(null,t.map(function(row){return ctx.measureText(row[j]).width}))+32)});
 var sum=widths.reduce(function(a,b){return a+b},0);
 var highlight=r.mode==='情境模拟'?rows.length-1:Math.min(rows.length-1,Math.floor((local-pageNo*LAB_STEP/pages)*1.8));
 [t[0]].concat(rows).forEach(function(row,i){
  var x=24,y=start+rh*i,hi=highlight===i-1&&i>0;
  fill(x,y,672,rh-2,!i?'#166957':hi?'#ffedc7':'#ffffff');
  row.forEach(function(val,j){
   var w=672*widths[j]/sum;
   if(j)fill(x,y,2,rh-2,i?'#dfebe5':'#458a7d');
   put(val,x+w/2,y+rh/2,w-16,!i?'#fff':hi?'#7c4b0a':'#183f35',i?30:27,!i||hi,'center');x+=w
  })
 });
 if(!count)put('没有符合条件的记录',360,start+rh*1.5,630,'#675039',30,true,'center');
 if(pages>1)put('第 '+(offset+1)+' 至 '+(offset+rows.length)+' 行',687,681,340,'#416754',22,false,'right');
 fill(0,704,720,176,'#123c35');
 var size=32,subs=lines(s.note,size,false);
 while(subs.length>3&&size>20)subs=lines(s.note,--size,false);
 subs.forEach(function(str,i){put(str,39,791+(i-(subs.length-1)/2)*(size+12),645,'#f5fff9',size,false)});
 fill(0,873,720*seconds/(LAB_STEP*r.steps.length),7,'#efb85f')
}
// Lossy WebP supplies VP8 keyframes. Keep only visual changes, timestamped in microseconds.
function labVp8(canvas){
 var uri=canvas.toDataURL('image/webp',.87);
 if(uri.indexOf('data:image/webp')!==0)throw Error('WebP unavailable');
 var raw=atob(uri.split(',')[1]),bytes=new Uint8Array(raw.length);
 for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 var view=new DataView(bytes.buffer);
 for(var j=12;j+8<=bytes.length;){
  var length=view.getUint32(j+4,true);
  if(raw.slice(j,j+4)==='VP8 ')return bytes.slice(j+8,j+8+length);
  j+=8+length+(length&1)
 }
 throw Error('No VP8 keyframe')
}
async function labEncode(r,progressFn,audioPlayer){
 var canvas=document.createElement('canvas');canvas.width=LAB_W;canvas.height=LAB_H;
 var target=new WebMMuxer.ArrayBufferTarget(),mux=audioPlayer?await soundMux(audioPlayer,target):new WebMMuxer.Muxer({target:target,video:{codec:'V_VP8',width:LAB_W,height:LAB_H}});
 var frames=[];
 r.steps.forEach(function(s,i){
  if(r.film){
   var beat=5.3/s.rows.length;
   for(var k=0;k<s.rows.length;k++)for(var z=0;z<=5;z++)frames.push(i*7+k*beat+z*(s.kind==='filter'?.19:.145));
   frames.push(i*7+6.7);return
  }
  var n=Math.min(12,Math.max(4,s.table.length+1,Math.ceil(s.code.length/26)));
  for(var j=0;j<n;j++)frames.push(i*7+j*.56);
  frames.push(i*7+6.62)
 });
 frames.push(r.steps.length*7);
 for(var i=0;i<frames.length;i++){
  if(i%3===0)await new Promise(function(done){setTimeout(done,4)});
  labPaint(canvas,r,frames[i]);
  mux.addVideoChunkRaw(labVp8(canvas),'key',Math.round(frames[i]*1e6));
  if(progressFn)progressFn(Math.round((i+1)/frames.length*100))
 }
 mux.finalize();return new Blob([target.buffer],{type:'video/webm'})
}
function labClock(t){var s=Math.floor(t);return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
function labControls(){
 var m=labPlayer;if(!m)return;
 var time=Math.min(m.duration,m.time),i=m.timeline.index(time);
 el('labSeek').value=time;
 el('labTime').textContent=labClock(time)+' / '+labClock(m.duration);
 var button=el('labToggle'),label=m.playing?'暂停':time>=m.duration-.01?'重播':'播放';
 if(button.title!==label){button.title=label;button.setAttribute('aria-label',label);button.innerHTML=aiIcon(m.playing?'Pause':time>=m.duration-.01?'RotateCcw':'Play')}
 labLayer.querySelectorAll('.labChapters button').forEach(function(b,j){b.classList.toggle('on',j===i)});
 if(m.r.director)dirRender(m,i,time-m.timeline.starts[i]);
 else if(!m.video||m.video.hidden||m.r.motion)labPaint(el('labCanvas'),m.r,time)
}
function labPause(){
 var m=labPlayer;if(!m)return;
 soundStop(m);m.waitPlay=false;
 if(m.video)m.video.pause();
 if(m.timer)cancelAnimationFrame(m.timer);
 m.playing=false;labControls()
}
function labSeek(t){
 var m=labPlayer;if(!m)return;
 m.time=Math.max(0,Math.min(m.duration,t));
 if(m.video&&m.video.readyState)m.video.currentTime=m.time;
 if(m.playing)soundPlay(m);
 labControls()
}
function labToggle(){
 var m=labPlayer;if(!m)return;
 if(m.playing||m.waitPlay){labPause();return}
 if(lessonCtx)lessonCtx.resume().catch(function(){});
 if(!m.soundReady&&m.ready){
  m.waitPlay=true;
  m.ready.then(function(){if(m===labPlayer&&m.waitPlay){m.waitPlay=false;labToggle()}});return
 }
 if(m.time>=m.duration-.01)labSeek(0);
 m.playing=true;soundPlay(m);labControls();
 if(m.video){
  m.video.playbackRate=m.speed;
  if(m.r.motion){
   var sync=function(){
    if(m!==labPlayer||!m.playing||!m.video)return;
    if(!m.video.seeking&&m.video.readyState>=2){
     m.time=m.video.currentTime;
     labPaint(el('labCanvas'),m.r,m.time)
    }
    m.timer=requestAnimationFrame(sync)
   };
   m.timer=requestAnimationFrame(sync)
  }
  m.video.play().catch(function(){if(m===labPlayer&&m.playing){labFallback(m);labToggle()}});
  return
 }
 var last=performance.now();
 function tick(now){
  if(m!==labPlayer||!m.playing)return;
  m.time=Math.min(m.duration,m.time+Math.max(0,now-last)*m.speed/1000);last=now;
  if(m.time>=m.duration){labPause();return}
  labControls();m.timer=requestAnimationFrame(tick)
 }
 m.timer=requestAnimationFrame(tick)
}
function labFallback(m){
 if(m!==labPlayer)return;
 labPause();if(m.video)m.video.hidden=true;
 m.video=null;el('labCanvas').hidden=false;el('labFallback').hidden=false;labControls()
}
function labAttach(m,blob){
 if(m!==labPlayer)return;
 m.blob=blob;
 if(!blob){labFallback(m);return}
 var v=el('labVideo');m.video=v;
 m.url=URL.createObjectURL(blob);v.src=m.url;
 v.onloadeddata=function(){
  if(m!==labPlayer||!m.video)return;
  v.hidden=false;el('labCanvas').hidden=!m.r.motion;
  if(m.r.motion)v.classList.add('studioClock');
  if(m.time)v.currentTime=m.time;labControls()
 };
 v.ontimeupdate=function(){if(m===labPlayer&&m.video&&!v.seeking){m.time=v.currentTime;labControls()}};
 v.onended=function(){if(m===labPlayer&&m.video){m.time=m.duration;labPause()}};
 v.onerror=function(){if(m===labPlayer&&m.video)labFallback(m)}
}
async function labShow(p){
 var r=p.r,timeline=dirTimeline(r),pt=points[r.k],q=B[r.qid],l=experiments[r.lesson],other=1-r.index;
 var ans=r.pred===-1?'实验结果':r.pred===r.index?'预测正确':'和预测不同';
 var source=r.film||r.sim?null:q||B[l.sample];
 el('labBody').innerHTML=(r.film?studioTools(r):'')+(r.director?dirView():'<div class="labFilm"><canvas id="labCanvas" width="720" height="880" aria-label="分步讲解动画"></canvas><video id="labVideo" playsinline muted preload="auto" hidden></video></div>')+
 '<div class="labCtrl"><input type="range" id="labSeek" aria-label="视频进度" min="0" max="'+timeline.total+'" value="0" step="0.05"><div>'+
 aiTool('labPrev','StepBack','上一步')+'<button id="labToggle" data-action="labPlay" class="aiTool"></button>'+aiTool('labNext','StepForward','下一步')+
 '<span id="labTime"></span><select id="labSpeed" aria-label="播放速度"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>'+
 aiTool('labSave','Download','导出 WebM 视频')+'</div></div>'+
 soundPanel()+'<div id="dirStatus" role="status"></div><div class="labChapters'+(r.film||r.sim?' filmSteps':'')+'">'+r.steps.map(function(s,i){return btn('labStep:'+i,(i+1)+' '+esc(s.name))}).join('')+'</div>'+
 '<p class="topnote" id="labFallback" hidden>当前使用逐帧动画回放。导出时会尝试生成 WebM 视频。</p>'+
 (labTemp[r.id]?'<p class="topnote">本机存储不可用，这次记录仅临时保留。可以导出视频。</p>':'')+
 (r.sim?simInfo(r):r.film?filmInfo(r):'<div class="labInfo"><small>'+esc(labDate(r.time))+' · '+(labTemp[r.id]?'临时记录':'已记入实验记录')+'</small>'+
 '<h3>'+ans+' · '+esc(r.choices[r.index].result)+'</h3><p>'+esc(r.steps[2].note)+'</p>'+
 (r.pred>=0&&r.pred!==r.index?'<p>你预测的是「'+esc(r.choices[r.pred].result)+'」。试着换个条件验证。</p>':'')+
 '<div class="labCompare">'+r.choices.map(function(x,i){return '<div'+(i===r.index?' class="current"':'')+'><b>'+esc(x.label)+'</b><span>'+esc(x.result)+'</span></div>'}).join('')+'</div>'+
 btn('labChange',aiIcon('ArrowLeftRight')+'换成「'+esc(r.choices[other].label)+'」再试','secondary full')+
 (l.variants[r.index].token?sqlLink('修改并运行本实验 SQL'):'')+'<h3>逐步拆解</h3><p>'+esc(r.scene)+'</p>'+
 r.steps.map(function(s,i){return '<div class="labStep"><div class="labFilter"><b>'+ (i+1)+'　'+esc(s.name)+'</b>'+btn('labStep:'+i,aiIcon('Play')+'看这一步','labLink')+'</div><pre>'+esc(s.code)+'</pre>'+labTable(s.table)+'<p>'+esc(s.note)+'</p></div>'}).join('')+
 '<h3>'+esc(pt.name)+'</h3><p>'+esc(pt.body)+'</p><p>再举个例子，'+esc(pt.example)+'</p><div class="note">'+esc(pt.tip)+'</div>'+
 (source?'<details><summary>'+esc(source.label)+' · 原题解析</summary><div class="material"><p>'+esc(source.stem)+'</p>'+source.ex+'</div></details>':'')+
 (r.mode==='SQLite 预演'?'<p class="savedText">当前展示打包时由 SQLite 执行并保存的结果。</p>':'')+
 btn('labSave',aiIcon('Download')+'导出 WebM 视频','subtle full')+'</div>');
 var m=labPlayer={r:r,timeline:timeline,choices:[],duration:timeline.total,time:0,playing:false,speed:1};
 el('labSeek').oninput=function(){labSeek(+this.value)};
 el('labSpeed').onchange=function(){m.speed=+this.value;if(m.video)m.video.playbackRate=m.speed;if(m.playing)soundPlay(m)};
 soundInit(m);
 labControls();
 if(r.director){dirPosters(r);return}
 var blob=p.blob;
 if(!blob)try{blob=await labStore('clips','get',r.id)}catch(e){}
 if(m!==labPlayer)return;
 if(!blob){if(r.film&&r.deck){labControls();return}labFallback(m);return}
 var playing=m.playing;labPause();labAttach(m,blob);if(playing)labToggle()
}
window.labExported=function(state){toast(state===1?'文件已导出':state===2?'已取消导出':'保存失败，请重新选择位置')};
async function labExport(b){
 var m=labPlayer;if(!m||m.saving)return;
 m.saving=true;b.disabled=true;labPause();
 try{
  if(m.r.director){m.blob=await dirEncode(m)}
  else if(m.bgm||m.voice){m.blob=await labEncode(m.r,labReport,m)}
  else {
   toast('正在从记录生成视频…');m.blob=await labEncode(m.r);
   if(!labTemp[m.r.id]&&labRows.indexOf(m.r)>=0)try{await labStore('clips','put',m.blob,m.r.id)}catch(e){}
  }
  if(m!==labPlayer)return;
  if(window.StudyLab){
   var reader=new FileReader();
   reader.onload=function(){
    try{if(m===labPlayer&&!window.StudyLab.exportVideo(reader.result.split(',')[1]))window.labExported(0)}catch(e){window.labExported(0)}
   };
   reader.onerror=function(){window.labExported(0)};reader.readAsDataURL(m.blob)
  }else{
   var a=document.createElement('a'),url=URL.createObjectURL(m.blob);
   a.href=url;a.download=(subject+(m.r.film?'讲解-':'实验-'))+m.r.id+'.webm';a.click();setTimeout(function(){URL.revokeObjectURL(url)},60000)
  }
 }catch(e){if(m===labPlayer)toast(e.message==='audio'?'当前系统不支持音频导出，请更新系统 WebView 或将两个音量调为零。':'视频过长或当前设备无法编码，仍可逐步回看')}
 finally{m.saving=false;b.disabled=false}
}
function labAction(a,b){
 var op=a[0],arg=a[1],p=labPage;
 if(op.slice(0,3)!=='lab')return false;
 if(op==='labHome'||op==='labHistory')labGo({view:'list',mode:op==='labHome'?'topics':'history',qid:arg||''});
 else if(op==='labBack')labBack();
 else if(op==='labMode'||op==='labAll')labGo({view:'list',mode:arg||'history'},true);
 else if(op==='labOpen')labStart(arg);
 else if(op==='labTopic')labStart('',arg);
 else if(op==='labSwitch')labStart(p.qid,arg,0,true);
 else if(op==='labVariant'||op==='labPredict'){
  if(op==='labVariant'){p.index=+arg;p.pred=-1}else p.pred=p.pred===+arg?-1:+arg;
  labLayer.querySelectorAll('.labGuess button,.labOptions button').forEach(function(n){
   var k=n.dataset.action.split(':'),active=+k[1]===(k[0]==='labVariant'?p.index:p.pred);
   n.classList.toggle('on',active);n.setAttribute('aria-pressed',String(active))
  })
 }else if(op==='labRun')labRun();
 else if(op==='labDelete')aiConfirm(b,function(){labDelete(arg)});
 else if(op==='labReplay'){
  if(labJob===arg){toast('正在生成，请稍候');return true}
  var r=labRows.find(function(row){return row.id===arg});
  if(r)labGo({view:r.film&&r.deck?'deck':'play',r:r,qid:r.qid})
 }else if(op==='labPlay')labToggle();
 else if(op==='labPrev'||op==='labNext'||op==='labStep'){
  labPause();
  var max=labPlayer.r.steps.length-1,ix=labPlayer.timeline.index(labPlayer.time);
  labSeek(labPlayer.timeline.starts[op==='labStep'?+arg:op==='labPrev'?Math.max(0,ix-1):Math.min(max,ix+1)]);
  if(op==='labStep')el('labBody').scrollTop=0
 }else if(op==='labChange'){
  if(labStack.length&&labStack[labStack.length-1].view==='setup')labStack.pop();
  labStart(p.r.qid,p.r.k,1-p.r.index,true)
 }else if(op==='labSave')labExport(b);
 return true
}
document.addEventListener('visibilitychange',function(){if(document.hidden&&labPlayer)labPause()});
