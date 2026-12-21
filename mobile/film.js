// The model supplies plain text and small diagrams. Only this renderer draws the frames.
var filmJob=null,filmReturn=null;
function filmLink(id){
 return btn('film:'+id,aiIcon('Video')+'AI 动画与 PPT<small>'+(B[id]?'本题':'本章')+'</small>'+aiIcon('ChevronRight'),'filmLink')
}
function filmSource(id){
 if(B[id])return fromQuiz(B[id],'','');
 var n=+id.slice(7),chapter=bank.chapters[n];
 return {id:id,kind:'chapter',name:chapter.title,label:'第 '+n+' 章',text:aiText(chapter.content),tags:pointKeys.filter(function(k){return points[k].ch===n})}
}
function filmSetup(p){
 var s=filmSource(p.source),cfg=aiConfig(),q=B[p.source],keys=s.tags;
 var historyButton=labLayer.querySelector('[data-action="filmRecords"]');if(historyButton)historyButton.hidden=false;
 el('labBody').innerHTML=studioSwitch(p)+'<div class="filmTitle"><small>'+esc(s.label)+'</small><h2>'+esc(s.name)+'</h2></div>'+
 '<div class="filmTags">'+keys.map(function(k){return '<span>'+esc(points[k].name)+'</span>'}).join('')+'</div>'+
 '<h3 class="filmH">讲解重点</h3><div class="labOptions">'+['从零讲起','考前速记'].map(function(t,i){return btn('filmStyle:'+i,t,p.style===i?'on':'')}).join('')+'</div>'+
 '<label class="filmH" for="filmFocus">想多讲哪一步？<small>选填</small></label><textarea id="filmFocus" maxlength="300" rows="2" class="field" placeholder="'+(q?'例如，为什么不能选另一个答案？':isMCU?'例如，用流水灯演示高低电平':isOS?'例如，跟着一个程序从启动讲到结束':'例如，用一张成绩表串起本章知识点')+'">'+esc(p.focus||'')+'</textarea>'+
 dirSetup(p)+'<div class="filmRun"><div id="filmNotice" role="status"></div>'+
 (cfg.saved?btn('filmGenerate',aiIcon('Sparkles')+(p.deck?'生成 AI 课件':'AI 自由创作动画'),'primary full')+
 '<p>'+esc(cfg.model)+' · '+esc((cfg.address||'').split('/')[2]||'')+'</p><p>发送'+(q?'题目、选项、共用材料与解析':'本章讲义')+'和创作要求。调用一次 API，可能产生费用。</p>':
 btn('filmConfig',aiIcon('Settings2')+'设置 AI 接口','primary full'))+
 btn('filmLocal',aiIcon('Clapperboard')+(p.deck?'离线制作 PPT':'离线动画 · 题库原文'),'secondary full')+
 '<p>动画和 PPT 共用一份讲稿。离线版不发送请求。</p></div>'+
 '<div class="filmArchive">'+line('讲解记录',btn('filmRecords','全部讲解'+aiIcon('ChevronRight'),'labLink'))+'<div id="filmRecent"></div></div>';
 el('dirArt').oninput=function(){p.art=this.value};el('filmFocus').oninput=function(){p.focus=this.value};filmRecent()
}
function filmRecent(){
 if(!el('filmRecent'))return;
 var list=labRows.filter(function(r){return r.film&&r.source===labPage.source});
 el('filmRecent').innerHTML=list.map(filmRecordRow).join('')||'<p class="savedText">还没有讲解记录</p>'
}
function filmRecordRow(r){
 return '<div class="labItem">'+btn('labReplay:'+r.id,'<span class="labBadge">'+aiIcon(r.deck?'PanelTopOpen':'Play')+'</span><span>'+esc(r.title)+'<small>'+esc(r.label)+' · '+esc(r.mode)+(r.deck?' · PPT':'')+'</small><small>'+labDate(r.time)+(labTemp[r.id]?' · 临时记录':'')+'</small></span>','labRow')+btn('studioDeck:'+r.id,'PPT','deckQuick','预览 PPT')+aiTool('labDelete:'+r.id,'Trash2','删除讲解记录','labDelete')+'</div>'
}
function filmRecords(){
 var out=labRows.filter(function(r){return r.film}).map(filmRecordRow).join('');
 el('labBody').innerHTML=out||'<div class="empty">还没有讲解记录</div>'
}
function filmError(t){
 var node=el('filmNotice');if(node){node.textContent=t;node.scrollIntoView({block:'center'})}
}
function filmCancel(){
 if(!filmJob)return;
 clearTimeout(filmJob.timer);try{window.StudyTutor.cancel(filmJob.id)}catch(e){}
 filmJob=null
}
function filmRequest(p){
 if(filmJob||labJob||aiJob){filmError('上一个任务还没结束，请稍候');return}
 var s=filmSource(p.source),cfg=aiConfig();
 if(!cfg.saved){filmSetup(p);return}
 var sys=directorPrompt(p,s);
 var msg={op:'ask',animation:true,messages:[{role:'system',content:sys},{role:'user',content:'【学习材料】\n'+s.text+'\n【材料结束】\n重点要求\n'+(p.focus||'按材料讲解')+'\n【美术与动作要求】\n'+(p.art||'你自行设计本题最适合的画面、镜头和节奏。')}]};
 var id=++aiId;
 filmJob={id:id,p:p,model:cfg.model};
 var sent=false;
 try{sent=window.StudyTutor.submit(id,JSON.stringify(msg),'')}catch(e){}
 if(!sent){filmJob=null;filmError('请求未提交，请检查 API 设置或稍后重试。');return}
 labLayer.querySelector('[data-action="filmRecords"]').hidden=true;
 el('labBody').innerHTML='<div class="labBusy">'+aiIcon('Sparkles')+'<h3>正在设计画面与动作</h3><p>'+esc(cfg.model)+'</p>'+btn('filmStop',aiIcon('Square')+'停止生成','subtle full')+'</div>';
 filmJob.timer=setTimeout(function(){if(filmJob&&filmJob.id===id){filmCancel();filmSetup(p);filmError('本次请求超时，可使用离线版。已发出的请求可能计费。')}},235000)
}
function filmParse(text){
 var raw=text.slice(text.indexOf('{'),text.lastIndexOf('}')+1),d=JSON.parse(raw);
 function check(v,n){if(typeof v!=='string'||!v.trim()||v.length>n)throw Error('format');return v.replace(/\s+/g,' ').trim()}
 if(!Array.isArray(d.slides)||d.slides.length<3||d.slides.length>8)throw Error('format');
 return d.slides.map(function(x,i){
  if(!Array.isArray(x.rows)||x.rows.length<1||x.rows.length>5)throw Error('format');
  var rows=x.rows.map(function(row){if(!Array.isArray(row)||row.length!==2)throw Error('row');return [check(row[0],21),check(row[1],32)]});
  var kind=['flow','compare','table','er','change','filter'].indexOf(x.kind)===-1?'compare':x.kind;
  var item={name:check(x.title,32),kind:kind,rows:rows,note:check(x.note,130)};
  if(kind==='filter'){
   if(['>','>=','=','<','<='].includes(x.op)&&/^-?\d{1,5}(\.\d{1,2})?$/.test(String(x.limit))&&rows.every(function(a){return /^-?\d{1,4}(\.\d{1,2})?$/.test(a[1])})){
    item.limit=+x.limit;item.op=x.op
   }else item.kind='compare'
  }
  return item
 })
}
function filmReply(id,ok,text){
 if(!filmJob||filmJob.id!==id)return false;
 var job=filmJob;clearTimeout(job.timer);filmJob=null;
 if(labPage!==job.p)return true;
 if(!ok){filmSetup(job.p);filmError(text);return true}
 try{
  var slides=dirRead(text)||filmParse(text);filmBuild(job.p,slides,job.model)
 }catch(e){
  filmSetup(job.p);filmError((text.includes('<lesson')?e.message+'。':'模型没有返回完整分镜。')+'可修改要求后重试，或看离线讲解。');
  el('filmNotice').insertAdjacentHTML('beforeend','<details><summary>查看原始回复</summary><pre>'+esc(text)+'</pre></details>')
 }
 return true
}
function clipWords(s,n){s=String(s).trim();return s.length>n?s.slice(0,n-1)+'…':s}
function filmLocal(p){
 var s=filmSource(p.source),q=B[p.source],pt=points[s.tags[0]],slides=[];
 function pageOf(title,rows,note,kind){slides.push({name:title,rows:rows,note:note,kind:kind||'compare'})}
 if(q){
  pageOf('先读题',[['题型',types[q.k]],['考点',pt.name]],clipWords(q.stem,88));
  pageOf('概念拆解',[['概念',pt.name],['记忆线索',clipWords(pt.tip,26)]],pt.body);
  var ex=isDB&&(experiments[q.id]||experiments[q.tags[0]]);
  if(!p.style&&ex){
   var v=ex.variants[0],st=v.steps[2];
   pageOf('举个例子',[['场景',ex.title],['条件',clipWords(v.label,24)],['结果',clipWords(v.result,25)]],st.note,'flow')
  }
  var answer=isMCU?[q.correction,q.guide,q.warn&&[65,153].includes(q.j)?'':q.answerText].filter(Boolean).join("\n"):isOS?q.guide+"\n"+q.answerText+(q.warn?"\n"+aiText(q.ex).split("\n")[1]:""):aiText(q.ex),parts=answer.match(/[\s\S]{1,78}(?:[。！？\n]|$)|[\s\S]{1,78}/g)||[answer];
  parts.slice(0,!isDB?(p.style?2:parts.length):p.style?1:4).forEach(function(t,i){
   pageOf('原题解析'+(i?' · '+(i+1):''),[['题目',clipWords(q.title,21)],[q.ans?'参考答案':'题型',q.ans||types[q.k]]],t.trim())
  });
  if(isMCU&&!p.style&&q.k>=3){
   var config=mcuConfig(q.tags[0],q.id);
   var trial=mcuEvaluate({k:q.tags[0],cfg:config,qid:q.id,d:{mode:0,code:config.code}});
   trial.steps.slice(0,3).forEach(function(step){
    pageOf('推演 · '+step.name,step.table.slice(1,5).map(row=>[row[0],row.slice(1).join(' / ')]),step.code+'。'+step.note,'flow')
   })
  }
  if(isOS&&!p.style&&q.k===4){
   var config=osConfig(q.tags[0],q.id);
   config.modes.forEach(function(m,i){
    var calc=osEvaluate({qid:q.id,k:q.tags[0],cfg:config,d:{code:config.code,mode:i}}),last=calc.steps[calc.steps.length-1];
    var data=last.table.slice(1,6).map(function(row){return [row[0],row.slice(1).join(' / ')]});
    var heading=m;
    if(config.type==='disk'&&m.includes('SCAN'))heading+='（假设边界 '+(m.includes('向上')?config.code.split(' ')[1]:'0')+'）';
    if(config.type==='jobs'&&q.j===2)heading+='（按表）';
    pageOf(heading+' · '+(config.type==='jobs'?'开始 / 完成 / 周转':config.type==='pages'?'页框 / 物理地址':'时间拆解'),config.type==='disk'?[['寻道',last.table[1][0]+' ms'],['旋转等待',last.table[1][1]+' ms'],['传输',last.table[1][2]+' ms']]:data,calc.summary+'。'+last.note,'compare')
   })
  }
  pageOf('考前提醒',[['章节',chTitles[q.c]],['回忆一下',pt.name]],pt.tip)
 }else{
  var sets=s.tags,per=p.style?2:1;
  for(var j=0;j<sets.length;j+=per){
   var keys=sets.slice(j,j+per),a=points[keys[0]];
   if(!p.style)pageOf(a.name,[['举例',a.example],['易错点',a.tip]],a.body,'compare');
   else pageOf('本章速记',keys.map(function(k){return [points[k].name,points[k].example]}),keys.map(function(k){return points[k].tip}).join(' '),'compare')
  }
  if(!p.style)pageOf('答题前先判断',[['本章',s.name],['第一个考点',pt.name]],pt.tip);
  var last=points[sets[sets.length-1]];pageOf('考前自查',[['易错点',last.name],['回顾',pt.name]],last.tip)
 }
 var chapter=q?q.c:+p.source.slice(7);
 if(!p.style&&!isDB&&q){
  slides.splice(2,0,{name:'换个场景想一想',kind:'compare',rows:[['考点',pt.name],['问题',clipWords(q.title,22)]],note:pt.example})
 }
 if(!p.style&&isDB){
  var demo;
  if((!q&&[2,4].includes(chapter))||s.tags.some(function(k){return ['filter','sp','having','group'].includes(k)}))
   demo={name:'另举一例 · 逐行筛选',kind:'filter',rows:[['小雨','92'],['小林','75'],['阿宁','80'],['小周','59']],op:'>=',limit:80,note:'WHERE 分数 >= 80 会留下小雨和阿宁。等于 80 也符合条件。分组前就可以按这个条件筛掉不合格的行。'};
  if((!q&&chapter===7)||s.tags.includes('dead'))
   demo={name:'另举一例 · 互相等待',kind:'change',rows:[['甲锁住 A','A 归甲'],['乙锁住 B','B 归乙'],['甲还要 B','甲在等乙'],['乙还要 A','形成死锁']],note:'两人都拿着对方需要的资源。回滚一个事务并释放它的锁，另一个才能继续。'};
  if((!q&&chapter===5)||s.tags.includes('close'))
   demo={name:'另举一例 · 求闭包',kind:'change',rows:[['从 A 开始','已知 A'],['用 A → B','已知 A、B'],['用 B → C','已知 A、B、C']],note:'在只有 A、B、C 的表中，若只有这两条依赖，单靠 A 就能推出全部属性，A 是候选码。'};
  if(demo)slides.splice(1,0,demo)
 }
 filmBuild(p,slides,'')
}
async function filmBuild(p,slides,model){
 if(labJob){filmError('正在生成其他视频，请稍候');return}
 var s=filmSource(p.source),now=Date.now(),r={film:true,director:slides[0].kind==='svg',art:model?p.art||'':'',motion:1,deck:!!p.deck,source:p.source,qid:B[p.source]?p.source:'',id:now.toString(36)+'-'+Math.random().toString(36).slice(2),time:now,
  title:B[p.source]?s.label+' · '+B[p.source].title:s.label+' · '+s.name,mode:model?'AI 讲解':'离线讲解',model:model,label:p.style?'考前速记':'从零讲起',focus:model?p.focus||'':'',steps:slides,k:s.tags[0]};
 if(p.demo){r.title='死锁 · 两列车相互等待';r.mode='离线示范';r.k='dead';r.demo=true}
 if(r.director&&model)r.mode='AI 自由动画';
 if(!r.director&&model)r.mode='兼容分镜';
 labJob=r.id;var wait={view:'wait',film:true,deck:!!p.deck,source:p.source};labGo(wait);await labReady;
 labRows.unshift(r);
 try{await labStore('records','put',r)}catch(e){labTemp[r.id]=true}
 labCount();
 if(p.deck||r.director){
  labJob=null;
  if(labPage===wait)labGo({view:p.deck?'deck':'play',qid:r.qid,r:r},true);
  else toast(labTemp[r.id]?'课件仅临时保留':'已存入讲解记录');
  return
 }
 var blob;
 try{blob=await labEncode(r,labReport);if(!labTemp[r.id])await labStore('clips','put',blob,r.id)}catch(e){}
 labJob=null;
 if(labPage===wait)labGo({view:'play',qid:r.qid,r:r,blob:blob},true);
 else{labCount();toast(labTemp[r.id]?'视频仅临时保留':'已存入讲解记录')}
}
function filmAction(a,b){
 var op=a[0],p=labPage;
 if(op.slice(0,4)!=='film')return false;
 if(op==='film')labGo({view:'film',source:a[1],style:0,focus:''});
 else if(op==='filmStyle'){p.style=+a[1];filmSetup(p)}
 else if(op==='filmRecords')labGo({view:'films'});
 else if(op==='filmConfig'){
  filmReturn=p;labLayer.hidden=true;aiOpen(true)
 }else if(op==='filmGenerate')filmRequest(p);
 else if(op==='filmStop'){filmCancel();filmSetup(p);filmError('已停止等待，发出的请求仍可能计费。')}
 else if(op==='filmLocal')filmLocal(p);
 return true
}
function filmInfo(r){
 var q=B[r.source];
 return '<div class="labInfo"><small>'+esc(r.mode)+' · '+esc(r.model||'题库内容')+' · '+labDate(r.time)+'</small>'+
 '<h3>'+esc(r.title)+'</h3>'+btn('dirRedo',aiIcon('RefreshCw')+'重新设计动画','dirRedo')+
 (r.art?'<p>画面要求　'+esc(r.art)+'</p>':'')+
 (r.model&&!r.director?'<p class="topnote">这条记录使用旧版分镜，可重新设计动画。</p>':'')+(r.focus?'<p>讲解重点　'+esc(r.focus)+'</p>':'')+
 (r.model?'<p class="note">AI 生成的讲解可能有误，请对照原文核实。</p>':'')+
 r.steps.map(function(s,i){return '<div class="labStep"><div class="labFilter"><b>'+ (i+1)+'　'+esc(s.name)+'</b>'+btn('labStep:'+i,aiIcon('Play')+'定位','labLink')+'</div>'+(r.director?'<div class="dirPoster" data-poster="'+i+'"></div>':diagramHtml(s.kind,deckRows(s)))+'<p>'+esc(s.note)+'</p></div>'}).join('')+
 '<details><summary>'+(q?'对照题库解析':'对照章节讲义')+'</summary><div class="material">'+(q?'<p>'+esc(q.stem)+'</p>'+q.ex:bank.chapters[+r.source.slice(7)].content)+'</div></details>'+btn('labSave',aiIcon('Download')+'导出 WebM 视频','subtle full')+'</div>'
}
function diagramHtml(kind,rows){
 return '<div class="diag '+kind+'">'+rows.map(function(row,i){return '<div><i>'+(kind==='flow'?i+1:'')+'</i><b>'+esc(row[0])+'</b><span>'+esc(row[1])+'</span></div>'}).join('')+'</div>'
}
function chatVisual(part){
 var lines=part.split('\n'),out=[],text=[];
 function flush(){
  if(text.length)out.push(esc(text.join('\n')).replace(/^#{1,5} (.+)$/gm,'<strong>$1</strong>').replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/\x60([^\x60\n]+)\x60/g,'<code>$1</code>'));
  text=[]
 }
 function cols(s){return s.trim().replace(/^\||\|$/g,'').split('|').map(function(t){return t.trim().replace(/\*\*|\x60/g,'')})}
 for(var i=0;i<lines.length;i++){
  var s=lines[i],m=s.match(/^\s*【(流程图|对照图|联系图)】\s*(.+)$/);
  if(m){
   var rows=m[2].split(/[；;]/).map(function(a){return a.split(/[：:]/).map(function(t){return t.trim()})});
   if(rows.length>=2&&rows.length<=6&&rows.every(function(a){return a.length===2&&a[0]&&a[1]})){
    flush();out.push(diagramHtml(m[1]==='联系图'?'er':m[1]==='流程图'?'flow':'compare',rows));continue
   }
  }
  if(s.includes('|')&&i+1<lines.length&&lines[i+1].includes('|')&&cols(lines[i+1]).every(function(c){return /^:?-{2,}:?$/.test(c)})){
   var grid=[cols(s)];i++;
   while(i+1<lines.length&&lines[i+1].includes('|'))grid.push(cols(lines[++i]));
   flush();out.push(labTable(grid));continue
  }
  text.push(s)
 }
 flush();return out.join('')
}

function filmPaint(canvas,r,time){
 var c=canvas.getContext('2d',{alpha:false}),idx=Math.min(r.steps.length-1,Math.floor(time/7)),s=r.steps[idx],t=time-idx*7;
 var beat=5.3/s.rows.length,active=Math.min(s.rows.length-1,Math.floor(t/beat)),blue='#245587',forest='#114e48';
 function box(x,y,w,h,bg,rad){
  c.fillStyle=bg;var z=rad||0;
  if(!z){c.fillRect(x,y,w,h);return}
  c.beginPath();c.moveTo(x+z,y);c.arcTo(x+w,y,x+w,y+h,z);c.arcTo(x+w,y+h,x,y+h,z);c.arcTo(x,y+h,x,y,z);c.arcTo(x,y,x+w,y,z);c.closePath();c.fill()
 }
 function font(size,b){c.font=(b?'bold ':'')+size+'px "Microsoft YaHei","Noto Sans SC",sans-serif'}
 function label(str,x,y,w,h,size,fg,b,center){
  var lines;
  do{
   font(size,b);lines=[];var current='';
   Array.from(str).forEach(function(ch){
    if((current&&c.measureText(current+ch).width>w)||ch==='\n'){lines.push(current);current=''}
    if(ch!=='\n')current+=ch
   });
   if(current)lines.push(current);
   if(lines.length*size*1.32<=h||size<=16)break;
   size--
  }while(true);
  c.textAlign=center?'center':'left';c.textBaseline='middle';c.fillStyle=fg;
  lines.forEach(function(line,i){c.fillText(line,center?x+w/2:x,y+h/2+(i-(lines.length-1)/2)*size*1.32,w)})
 }
 box(0,0,720,880,'#f2f6f5');box(0,0,720,124,forest);
 label(r.mode+'   /   '+r.label,36,12,490,45,24,'#ffe3ac',true);
 label((idx+1)+' / '+r.steps.length,569,12,115,45,25,'#e4f4ef',true,true);
 label(clipWords(r.title,30),36,52,648,58,28,'#fff',false);
 box(0,120,720*(idx+Math.min(1,t/7))/r.steps.length,5,'#e4a64c');
 label(s.name,36,135,646,88,39,forest,true);
 function tween(i){var x=Math.max(0,Math.min(1,(t-i*beat)/(s.kind==='filter'?.95:.72)));return x*x*(3-2*x)}
 if(s.kind==='filter'){
  label('原始数据',35,209,200,51,24,blue,true,true);
  label('数值 '+s.op+' '+s.limit,250,209,195,51,25,forest,true,true);
  label('判断结果',458,209,220,51,24,blue,true,true);
  var gap=Math.min(145,350/s.rows.length);
  s.rows.forEach(function(row,i){
   var f=tween(i),yes=passes(s,row[1]),color=yes?forest:'#9d422f',y=265+gap*i,h=gap-10,cy=y+h/2;
   box(32,y,656,h,'#ffffff',11);
   box(236,cy-2,243,4,'#ccdcda');if(f)box(236,cy-2,f*243,4,color);
   label(row[0],40,y,128,h,27,blue,true,true);
   box(323,cy-23,62,46,'#e1ede8',8);label(s.op,325,cy-23,58,46,26,forest,true,true);
   var x=204+f*312;
   box(x-29,cy-29,58,58,f>.55?color:blue,29);
   label(row[1],x-27,cy-25,54,50,23,'white',true,true);
   if(f>.8)label(yes?'保留':'剔除',550,y,123,h,27,color,true,true)
  })
 }else{
 var isFlow=s.kind==='flow'||s.kind==='change',isER=s.kind==='er'&&s.rows.length===3,isTable=s.kind==='table';
 var step=Math.min(192,Math.floor(398/s.rows.length)),top=421-step*s.rows.length/2;
 if(isFlow||isER)box(80,top+step/2,4,step*(s.rows.length-1),'#9bb7b8');
 s.rows.forEach(function(row,i){
  var y=top+i*step,on=i===active,h=step-12,f=tween(i);
  if(isFlow||isER){
   var x=82,cy=y+h/2;
   if(i&&f>0){var path=step-56;box(x-2,cy-step+28,4,f*path,forest);if(f<1)box(x-9,cy-step+19+f*path,18,18,'#bf7a1d',9)}
   c.fillStyle=on?'#db9b37':blue;
   if(isER&&i===1){c.beginPath();c.moveTo(x,cy-32);c.lineTo(x+36,cy);c.lineTo(x,cy+32);c.lineTo(x-36,cy);c.closePath();c.fill()}
   else box(x-28,cy-28,56,56,c.fillStyle,isER?5:28);
   label(isER?['实体','联系','实体'][i]:String(i+1),x-26,cy-23,52,46,isER?19:26,'white',true,true)
  }
  var left=isFlow||isER?132:36,width=684-left,col=Math.floor(width*.4),head=isTable&&!i;
  box(left,y,width,h,head?forest:on?'#ffebc5':'white',14);
  if(on&&!head)box(left,y+11,6,(h-22)*(.1+.9*f),'#d89935',3);
  box(left+col,y+12,2,h-24,head?'#85aca3':on?'#e3bf82':'#dce6e5');
  label(row[0],left+14,y+4,col-28,h-8,29,head?'white':blue,true,true);
  c.save();c.globalAlpha=head?1:.26+.74*f;
  label(row[1],left+col+16+(head?0:25*(1-f)),y+4,width-col-48,h-8,29,head?'white':'#193932',false,head);c.restore()
 });
 }
 box(0,642,720,238,'#133d3d');label('讲解  /  '+(idx+1),36,653,650,37,22,'#9ad6c3',true);
 label(s.note,36,692,648,167,31,'#f8fffd',false)
}
