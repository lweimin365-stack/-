(function(){
'use strict';
if(!NodeList.prototype.forEach)NodeList.prototype.forEach=Array.prototype.forEach;
var paths={
 chip:'M5 5H19V19H5Z M9 9H15V15H9Z M9 2V5 M15 2V5 M9 19V22 M15 19V22 M2 9H5 M2 15H5 M19 9H22 M19 15H22',
 book:'M12 6 Q7 3 2 5 V19 Q7 17 12 20 Q17 17 22 19 V5 Q17 3 12 6 V20',
 paper:'M5 3 H15 L20 8 V21 H5 Z M15 3 V8 H20 M9 12 H16 M9 16 H15',
 star:'M12 2 L15.1 8.5 22 9.4 17 14.3 18.1 21.2 12 17.9 5.9 21.2 7 14.3 2 9.4 8.9 8.5 Z',
 search:'M18 10.5 A7.5 7.5 0 1 1 3 10.5 A7.5 7.5 0 1 1 18 10.5 M16 16 L21.5 21.5',
 left:'M14.5 5 L7.5 12 14.5 19', right:'M9 5 L16 12 9 19', arrow:'M4 12 H20 M13 5 L20 12 13 19',
 grid:'M3 3 H10 V10 H3 Z M14 3 H21 V10 H14 Z M3 14 H10 V21 H3 Z M14 14 H21 V21 H14 Z',
 globe:'M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2 M2 12H22 M12 2C15 5 15 19 12 22 M12 2C9 5 9 19 12 22',
 close:'M5 5L19 19 M5 19L19 5',
 stack:'M3 6 C3 1 21 1 21 6 S3 11 3 6 V18 C3 23 21 23 21 18 V6 M3 12 C3 17 21 17 21 12',
 list:'M8 5 H21 M8 12 H21 M8 19 H21 M3 5 H4 M3 12 H4 M3 19 H4',
 round:'M3 11 A9 9 0 1 1 5 18 M3 4 V11 H10 M12 7 V12 L16 14',
};
function ic(n){return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[n]+'"/></svg>'}
function el(id){return document.getElementById(id)}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function btn(a,label,cl,name){return '<button type="button" data-action="'+esc(a)+'" class="'+(cl||'')+'"'+(name?' aria-label="'+esc(name)+'"':'')+'>'+label+'</button>'}
function row(a,label,sub,prefix){return btn(a,(prefix?'<span class="badge">'+prefix+'</span>':'')+'<span class="txt">'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+ic('right'),'row')}
function rowset(s){return '<div class="list">'+s+'</div>'}
function line(t,sub){return '<div class="line"><h2>'+esc(t)+'</h2><small>'+(sub||'')+'</small></div>'}
function selected(i,k){return +i===+k?' selected':''}
var courses={db:'数据库原理',os:'操作系统',mcu:'单片机原理与应用',net:'计算机网络',iot:'物联网通信技术'};
var courseId='db';
try{
 var savedCourse=localStorage.getItem('study.subject');
 if(Object.prototype.hasOwnProperty.call(courses,savedCourse))courseId=savedCourse;
}catch(e){}
var isOS=courseId==='os',isMCU=courseId==='mcu',isDB=courseId==='db',isNetwork=courseId==='net',isIoT=courseId==='iot';
if(isOS)bank=/*OS_BANK*/;
if(isMCU)bank=/*MCU_BANK*/;
if(isNetwork)bank=/*NETWORK_BANK*/;
if(isIoT)bank=/*IOT_BANK*/;
var subject=courses[courseId],numVolumes=isDB?10:bank.volumes.length-1;
var courseSuffix=isDB?'':'.'+courseId;
var labTitle=isMCU?'单片机实验室':isOS?'操作系统实验室':isNetwork?'计算机网络实验室':isIoT?'物联网通信实验室':'数据库实验室';
document.documentElement.classList.toggle('osCourse',isOS);
document.documentElement.classList.toggle('mcuCourse',isMCU);
document.documentElement.classList.toggle('iotCourse',isIoT);
function paperNumber(v){return (isMCU?15:isOS?10:isNetwork?21:isIoT?25:0)+v}
function volumeName(i){return isDB?'试卷'+digits[i]:bank.volumes[i]}
function courseSwitch(){
 return '<nav class="courses" aria-label="切换科目">'+Object.keys(courses).map(function(key){
  return btn('course:'+key,ic({db:'stack',os:'grid',mcu:'chip',net:'globe',iot:'globe'}[key]||'grid')+({db:'数据库',os:'操作系统',mcu:'单片机',net:'计网',iot:'物联网'}[key]||courses[key]),courseId===key?'current':'')
 }).join('')+'</nav>'
}
var Q=bank.questions,ids=Q.map(function(q){return q.id}),B={},types=['全部题型','单项选择','判断','简答','关系代数','SQL','规范化','数据库设计','事务与恢复'],digits='〇一二三四五六七八九十',chTitles=['','认识数据库','关系代数与 SQL','安全性和完整性','十套查询实战','候选码与范式','E-R 图与数据库设计','并发与封锁','故障恢复与日志'];
if(!isDB){types=bank.types;chTitles=bank.titles}
var storeKey='cn.studydeck.'+courseId+'.1',persist=true,progress={};
try{progress=JSON.parse(localStorage.getItem(storeKey)||'{}');if(!progress)progress={}}catch(e){persist=false}
['marked','wrong','record','draft'].forEach(function(n){if(!progress[n])progress[n]={}});
function save(){try{localStorage.setItem(storeKey,JSON.stringify(progress))}catch(e){persist=false;toast('本机存储不可用，记录仅本次有效')}}
function textOf(s){var n=document.createElement('div');n.innerHTML=s;return n.textContent}
var gc={};
Object.keys(bank.groups).forEach(function(id){gc[id]=textOf(bank.groups[id])});
Q.forEach(function(q){B[q.id]=q;q.search=[q.source||'',q.stem,q.label,q.title,q.choices.join(' '),textOf(q.ex),gc[q.g]||''].join(' ').toLowerCase()});
var topEl=el('top'),content=el('content'),bar=el('bottom'),modal=el('panel'),stack=[],page={name:'home'},shown=false,choice='',lastToast,scroll;
if(progress.large)document.documentElement.style.fontSize='18px';
function toast(t){clearTimeout(lastToast);el('toast').textContent=t;el('toast').hidden=false;lastToast=setTimeout(function(){el('toast').hidden=true},1850)}
function goto(p,keep){if(!keep){page.scroll=window.scrollY;stack.push(page)}page=p;draw(0)}
function root(n){stack=[];page={name:n};draw(0)}
window.goBack=function(){
 if(closePicker()||petPrefsClose())return true;
 if(aiState&&aiState.pet&&!nbEdit&&!el('studySheet'))return tutorBack();
 if(batchBack())return true;
 if(nbBack())return true;
 if(materialsBack())return true;
 if(labBack())return true;
 if(closePoint())return true;
 if(ink.close())return true;
 if(tutorBack())return true;
 if(!modal.hidden){modal.hidden=true;return true}
 if(stack.length){page=stack.pop();draw(page.scroll||0);return true}
 if(page.name!=='home'){root('home');return true}return false
};
function header(label,ismain,addon){topEl.innerHTML=(ismain?'<div class="mark">'+ic(isMCU?'chip':isNetwork||isIoT?'globe':isOS?'grid':'stack')+'</div>':btn('back',ic('left'),'','返回'))+'<h1>'+esc(label)+'</h1>'+(addon||'')+btn('size',progress.large?'A−':'A+','','切换字号')}
function nav(which){bar.innerHTML=[['home','book','学习'],['paper','paper','试卷'],['review','round','复习'],['notebook','pen','笔记'],['search','search','找题']].map(function(t){return btn('tab:'+t[0],(t[1]==='pen'?aiIcon('PencilLine'):ic(t[1]))+'<span>'+t[2]+'</span>','tab '+(which===t[0]?'picked':''))}).join('')}
function getIds(k,n){return Q.filter(function(q){return !k||(k==='v'&&!isDB?q.vols.includes(n):q[k]===n)}).map(function(q){return q.id})}
function count(keys){return keys.filter(function(id){return progress.record[id]}).length}
function statLabel(keys){return '已练 '+count(keys)+' / '+keys.length+' 题'}
function cards(n){return Object.keys(progress[n]).filter(function(id){return B[id]&&progress[n][id]}).reverse()}
function iotPriority(){
 if(!isIoT)return '';
 var keys=getIds('v',10),n=count(keys);
 return '<section class="iotPriority"><div><h2>标红必考题</h2><span>已练 '+n+' / 40</span></div><p>39 道题和 1 组 LoRa 演算，按教材顺序编排</p><div>'+btn('start:v:10',ic('paper')+'刷必考题','primary')+btn('recall:10',ic('book')+'背题与打印','subtle')+'</div><details><summary>按教材章节练习</summary>'+[2,3,4,5,7,8,9].map(function(c,i){return row('focusChapter:'+c,['通信原理','ZigBee','蓝牙','RFID','NB-IoT 与 LoRa','移动通信','综合应用'][i],Q.filter(function(q){return q.chapter===c&&q.focus}).length+' 题',''+c)}).join('')+'</details></section>'
}
function iotSourceLinks(q){
 if(!isIoT||!q.pdfPage)return '';
 return '<div class="iotSources">'+btn('iotPdf:'+q.v+':'+q.pdfPage,aiIcon('FileText')+'查看原题扫描页','subtle')+(q.answerPage&&q.answerPage!==q.pdfPage?btn('iotPdf:'+q.v+':'+q.answerPage,aiIcon('BookOpenText')+'查看答案扫描页','subtle'):'')+'</div>'
}
function home(){
 header(subject,true,nbHome()+btn('extra:route',ic('list'),'','学习路线'));nav('home');
 var n=count(ids),last=progress.last&&B[progress.last.id],a=last?'resume':'chapter:1';
 var ttl=last?'继续上次的练习':isMCU?'从点亮第一盏灯开始':isOS?'从电脑开机讲起':isNetwork?'从一条数据包开始':isIoT?'从无线信号开始':'从一张成绩表开始';
 var sub=last?last.label:isMCU?'7 章知识讲解　·　174 道习题':isOS?'6 章知识讲解　·　原有 52 题 + 计科期末复习·大二下 58 题':isNetwork?'5 章知识讲解　·　80 道习题':isIoT?'6 个专题　·　9 份原卷　·　126 条练习':'8 章知识讲解　·　10 套期末试卷';
 var t=courseSwitch()+iotPriority()+'<div class="hero"><div class="heroArt">'+(isNetwork||isIoT?ic("globe"):isMCU?ic("chip"):'<svg viewBox="0 0 120 120" fill="none" stroke="white" stroke-width="2.3"><g transform="rotate(-14,60,60)"><ellipse cx="68" cy="31" rx="40" ry="17"/><path d="M28 31V83C28 106 108 106 108 83V31 M28 48C28 71 108 71 108 48 M28 65C28 88 108 88 108 65"/></g></svg>')+'</div><small>学习进度　'+n+' / '+Q.length+' 题</small><h2>'+ttl+'</h2><p>'+esc(sub)+'</p><div class="progress"><span style="width:'+(100*n/Q.length)+'%"></span></div>'+btn(a,(last?'继续练习':'开始第一章')+ic('arrow'))+'</div>';
 t+='<div class="actions">'+btn('extra:words',ic('book')+'术语速查')+btn('extra:check',ic('grid')+'考前自查')+(isOS?btn('extra:secondyear',ic('paper')+'计科期末复习·大二下提纲'):'')+'</div>'+liveLab.home()+materialsLink()+tutorHome()+labHome()+studioHome()+homeNotes()+line('按章节学习','先看知识点，再练题');
 var r='';
 for(var i=1;i<chTitles.length;i++){var l=getIds('c',i);r+=row('chapter:'+i,chTitles[i],statLabel(l),'0'+i)}
 return t+rowset(r)+'<div class="footText">离线题库 · 学习记录保存在此设备</div>'
}
function paper(){
 header('按卷练习',true);nav('paper');
 var t=isMCU?line('单片机 · 分组复习','原题号 1–174')+'<p class="savedText">选择一组练习，或打开全卷背题。各组共用本课程的学习进度。</p>':isOS?line('操作系统 · 分卷复习','按来源整理')+'<p class="savedText">原有 52 题与“计科期末复习·大二下”补充 58 题分卷保留，学习进度共享。</p>':isNetwork?line('计算机网络 · 分组复习','原题号 1–80')+'<p class="savedText">按单选、简答、分析分组，也可打开全卷背题。</p>':isIoT?line('物联网通信技术 · 分卷复习','复习题一至复习题九')+'<p class="savedText">每份复习题分别保留题目顺序与原页，可按卷、题型或知识点练习。</p>':line('十套原卷','每卷 100 分'),r='';
 if(isIoT)t=iotPriority()+t;
 for(var i=1;i<=(isIoT?9:numVolumes);i++){var list=getIds('v',i);r+='<div class="paperLine">'+row('start:v:'+i,volumeName(i),statLabel(list)+(!isDB?'':'　·　7 道大题'),String(i).padStart?String(i).padStart(2,'0'):i)+btn('recall:'+i,aiIcon('BookOpenText')+'背题','recBtn')+'</div>'}
 return t+practiceEntry()+rowset(r)+line('按题型练习')+rowset(types.map(function(s,i){return !i?'':row('start:k:'+i,s,statLabel(getIds('k',i)),ic('paper'))}).join(''))
}
function chapter(){
 var c=page.n;header('第 '+c+' 章',false,nbLink('c-'+c)+tutorShortcut()+btn('start:c:'+c,'练题','linkBtn'));nav('home');
 return '<div class="lxTools">'+liveLab.link('chapter'+c)+filmLink('chapter'+c)+'</div>'+ '<div class="box article">'+bank.chapters[c].content+'</div>'+btn('start:c:'+c,'练习本章 '+getIds('c',c).length+' 题 '+ic('arrow'),'primary full')+(c<chTitles.length-1?btn('chapter:'+(c+1),'下一章 · '+chTitles[c+1],'secondary full'):'')
}
function extra(){
 var t=page.n;header({check:'考前自查',words:'术语速查',route:'学习路线',secondyear:'计科期末复习·大二下提纲'}[t],false,tutorShortcut());nav('home');
 var filter=t==='words'?'<div class="dictSearch"><input type="search" class="field" id="lookup" aria-label="查找术语" placeholder="搜索术语、解释或例子" value="'+esc(page.word||'')+'"><small id="dictCount" aria-live="polite"></small></div>':'';
 return filter+(t==='words'?['words0','words1']:[t]).map(function(id){return '<div class="box article">'+bank.extras[id]+'</div>'}).join('')
}
function glossary(){
 var s=el('lookup').value.trim().toLowerCase(),count=0;page.word=el('lookup').value;
 content.querySelectorAll('.article').forEach(function(section){
   var hits=0;
   section.querySelectorAll('tr').forEach(function(row){
     if(row.querySelector('th'))return;
     row.hidden=s!==''&&row.textContent.toLowerCase().indexOf(s)===-1;
     if(!row.hidden)hits++
   });
   section.hidden=!hits;count+=hits
 });
 el('dictCount').textContent=count?(s?'找到 '+count+' 组术语':'共 '+count+' 组术语'):'没有找到，换个关键词试试。'
}
function quizList(keys,lim){
 return keys.slice(0,lim||keys.length).map(function(id,i){var q=B[id];return row('choose:'+i,q.stem.slice(0,48)+(q.stem.length>48?'…':''),q.label+' · '+points[q.tags[0]].name,progress.wrong[id]?'错':progress.record[id]?'✓':i+1)}).join('')
}
function review(){
 header('我的复习',true);nav('review');
 var s=page.mode||'wrong',modes=[['wrong','错题'],['marked','收藏'],['record','已练习']];
 var tabs='<div class="stat">'+modes.map(function(m){return btn('mode:'+m[0],'<b>'+cards(m[0]).length+'</b>'+m[1],m[0]===s?'active':'')}).join('')+'</div>';
 var a=cards(s);page.list=a;
 var tips=s==='wrong'?'答错的题会自动收录，重练答对后移出。':s==='marked'?'点星号收藏想反复看的题。':'按最近一次作答的时间排列。';
 return '<div style="height:12px"></div>'+tabs+'<p class="savedText">'+tips+'</p>'+(a.length?btn('startReview','开始复习 '+a.length+' 题','primary full')+rowset(quizList(a)):'<div class="box empty">这里暂时没有题目。'+btn('tab:paper','去选一套试卷','secondary full')+'</div>')
}
function search(){
 header('查找题目',true);nav('search');
 var s='<input id="find" class="field" aria-label="搜索题目" placeholder="'+(isMCU?'输入原题号或关键词，如 153、串口、TMOD':isNetwork?'输入题号或关键词，如 67、握手、分片':isIoT?'输入关键词，如 WLAN、LoRa、蜂窝、SNR':isOS?'输入题号、来源或关键词，如缺页、调度':'输入关键词，如候选码、查询、HAVING')+'" type="search" value="'+esc(page.term||'')+'">';
 s+='<div class="chooser"><select id="vol" aria-label="试卷"><option value="0">全部试卷</option>';for(var i=1;i<=numVolumes;i++)s+='<option value="'+i+'"'+selected(i,page.vol)+'>' +volumeName(i)+'</option>';
 s+='</select><select id="kind" aria-label="题型">'+types.map(function(t,i){return '<option value="'+i+'"'+selected(i,page.kind)+'>'+t+'</option>'}).join('')+'</select></div>';
 return '<div style="height:12px"></div>'+s+'<div id="listHits"></div>'
}
function refresh(){
 var s=el('find').value.trim(),v=+el('vol').value,k=+el('kind').value;
 if(s!==page.term||v!==page.vol||k!==page.kind)page.lim=35;
 page.term=s;page.vol=v;page.kind=k;
 var a=Q.filter(function(q){return (!v||(!isDB?q.vols.includes(v):v===q.v))&&(!k||k===q.k)&&(!s||((isMCU||isNetwork||isIoT)&&/^\d{1,3}$/.test(s)?q.j===+s:q.search.indexOf(s.toLowerCase())!==-1))}).map(function(q){return q.id});
 page.list=a;var lim=page.lim||35;
 el('listHits').innerHTML='<div class="tops"><b>找到 '+a.length+' 道题</b>'+btn('tab:search','重置')+'</div>'+(a.length?rowset(quizList(a,lim)):'<p class="empty">试试少输入几个字，或切换试卷。</p>')+(a.length>lim?btn('more','再显示 35 题','secondary full'):'')
}
function question(){return B[page.list[page.pos]]}
function starLabel(q){return btn('star',ic('star'),progress.marked[q.id]?'flag':'',progress.marked[q.id]?'取消收藏':'收藏')}
function qhead(q){header('第 '+(page.pos+1)+' / '+page.list.length+' 题',false,nbLink('q-'+q.id)+tutorShortcut()+starLabel(q))}
var iotDocuments=new Map(),iotRenderId=0;
function iotPdfView(){
 var doc=bank.originals[page.file-1],total=doc?doc.pages:1;
 header((doc?doc.name:'原题 PDF')+' · 第 '+page.pdfPage+' 页',false);
 bar.innerHTML='<div class="seq">'+btn('iotPdfMove:'+(Math.max(1,page.pdfPage-1)),ic('left')+'上一页','subtle', '上一页')+btn('iotPdfMove:'+(Math.min(total,page.pdfPage+1)),ic('right')+'下一页','primary','下一页')+'</div>';
 return '<div class="iotPdfHead"><span>'+esc(doc?doc.name:'原题 PDF')+'</span><b>第 '+page.pdfPage+' / '+total+' 页</b></div><div id="iotPdfState" class="savedText">正在载入原卷扫描页…</div><div class="iotPdfCanvas"><canvas id="iotPdfCanvas" aria-label="原题扫描页"></canvas></div>'
}
async function iotPdfRender(){
 var token=++iotRenderId,doc=bank.originals[page.file-1],state=el('iotPdfState'),canvas=el('iotPdfCanvas');
 if(!doc||!state||!canvas)return;
 try{
  for(var tries=0;!window.pdfjsLib&&tries<40;tries++)await new Promise(function(ok){setTimeout(ok,50)});
  if(!window.pdfjsLib)throw Error('PDF 阅读组件尚未就绪，请稍后重试。');
  var id=page.file,promise=iotDocuments.get(id);
  if(!promise){var bin=atob(doc.data),bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);promise=window.pdfjsLib.getDocument({data:bytes,isEvalSupported:false,useWorkerFetch:false,useWasm:false,disableFontFace:true,enableXfa:false}).promise;iotDocuments.set(id,promise)}
  var pdf=await promise;if(token!==iotRenderId)return;
  var pg=await pdf.getPage(page.pdfPage),base=pg.getViewport({scale:1}),view=pg.getViewport({scale:Math.min(1600/base.width,2300/base.height)});
  canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);canvas.style.width='100%';canvas.style.height='auto';
  await pg.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;
  if(token===iotRenderId)state.textContent='原始扫描页 · '+doc.name+' · 第 '+page.pdfPage+' 页';
 }catch(err){if(token===iotRenderId&&state)state.textContent='暂时无法显示原页：'+err.message}
}
function quiz(){
 var q=question(),s=q.choices.length,ix=page.pos,ln=page.list.length,order=page.optionMap&&page.optionMap[q.id]||q.choices.map(function(_,i){return i});
 shown=false;choice='';qhead(q);
 progress.last={id:q.id,list:page.list,pos:page.pos,pool:page.pool,optionMap:page.optionMap,settings:page.settings};save();
 bar.innerHTML='<div class="seq">'+btn('prev','上一题','subtle')+btn('grid',ic('grid')+'题号','num','打开题号列表')+btn('next',ix+1===ln?'完成练习':'下一题','primary')+'</div>';bar.querySelector('button').disabled=ix===0;
 var t='<div class="qhero"><i style="width:'+(100*(ix+1)/ln)+'%"></i></div><div class="tops quizInk"><span class="label">'+esc(q.label)+'</span><small>'+(q.focus?'标红必考':'第 '+q.c+' 章')+'</small><span class="inkChoices">'+ink.link(q.id)+ink.allLink()+'</span></div>'+practiceTools();
 if(!isDB)t+='<p class="osRefs">'+esc(q.source)+'</p>';
 t+='<div class="labQuick">'+pointButtons(q)+btn('labOpen:'+q.id,aiIcon('FlaskConical')+'做实验','labDo')+'</div>';
 if(isMCU)t+=studiedText(q,false);
 if(q.g)t+='<details '+(isDB&&(q.k===4||q.k===5)?'':'open')+'><summary>'+(isDB&&(q.k===4||q.k===5)?'查看题目原表与字段说明':isMCU?'查看本题 C51 程序':'本题材料')+'</summary><div class="material">'+bank.groups[q.g]+'</div></details>';
 t+=(isMCU?'':studiedText(q,false))+(q.figure||'')+'<div class="lxTools">'+liveLab.link(q.id)+filmLink(q.id)+'</div>';
 t+=iotSourceLinks(q);
 if(s){var letters=q.k===2?'√×':'ABCDEFGH';t+=order.map(function(orig,i){var display=letters[i],stored=letters[orig];return btn((q.k===6?'multiChoice:':'answer:')+stored,'<span class="letter">'+display+'</span><span>'+(q.choicesHtml?q.choicesHtml[orig]:esc(q.choices[orig]))+'</span>','option'+(q.k===6&&choice.indexOf(stored)!==-1?' selected':''))}).join('');if(q.k===6)t+=btn('multiSubmit','提交选择','primary full')}
 else t+='<div class="subject"><textarea class="field" id="scratch" placeholder="可以在这里写思路和步骤，也可以直接在纸上做。" aria-label="本题草稿">'+esc(progress.draft[q.id]||'')+'</textarea><small>本题草稿自动保存在手机上</small></div>';
 t+='<p class="status" id="status" role="status"></p>'+btn('reveal',s?'查看解析':'核对答案与步骤','secondary full')+'<div id="solution" hidden class="box ex"><div class="line" style="margin-top:0"><h2>答案与解析</h2>'+ink.link(q.id)+(q.warn?'<span class="warn">题库口径提醒</span>':'')+'</div>'+optionLegend(q)+'<div class="tiny">'+esc(q.title)+'</div>'+q.ex+'<div id="grade">'+(!s?'<div class="actions" style="margin-top:16px">'+btn('grade:no','还需练习')+btn('grade:yes','已经掌握')+'</div>':'')+'</div><div id="stamp" class="status"></div>'+btn('retry','重做本题','linkBtn full')+'</div>';
 return t+'<div id="practiceNotes" hidden></div>'+btn('aiSolve',aiIcon('Sparkles')+'AI 逐题解答'+aiIcon('ArrowUpRight'),'askAgain')+batchLink(ln)
}
function record(q,yes){
 delete progress.record[q.id];progress.record[q.id]=yes?'yes':'no';
 if(yes)delete progress.wrong[q.id];else progress.wrong[q.id]=1;
 save()
}
function reveal(){
 shown=true;var submit=content.querySelector('[data-action=multiSubmit]');if(submit)submit.hidden=true;el('solution').hidden=false;document.querySelector('[data-action="reveal"]').hidden=true;
 checkTips();
 document.querySelectorAll('.option').forEach(function(o){var val=o.getAttribute('data-action').split(':')[1],q=question();o.disabled=true;o.style.opacity='1';if(q.k===6?q.ans.indexOf(val)!==-1:val===q.ans)o.classList.add('correct');else if(q.k===6?choice.indexOf(val)!==-1:val===choice)o.classList.add('wrong')});
 if(!choice)el('solution').scrollIntoView({block:'start'});else if(el('status').getBoundingClientRect().bottom>window.innerHeight-130)window.scrollBy(0,el('status').getBoundingClientRect().top-window.innerHeight*.45);
 if(!choice)window.scrollBy(0,-75);
}
function showGrid(){
 var t='<div><div class="line"><h3>跳转到题号</h3>'+btn('close',ic('close'),'','关闭')+'</div><p class="faint">绿色为已答对，橙色为待复习。</p><div class="qgrid" style="margin-top:14px">';
 page.list.forEach(function(id,i){var st=progress.record[id];t+=btn('skip:'+i,String(i+1),(st==='yes'?'knew':st==='no'?'missed':'')+(i===page.pos?' current':''))});
 modal.innerHTML=t+'</div></div>';modal.hidden=false;modal.querySelector('.current').scrollIntoView({block:'center'})
}
function end(){
 var keys=page.list,done=count(keys),wrong=keys.filter(function(id){return progress.wrong[id]});
 header('练习小结',false);nav('review');page.wrongs=wrong;
 return '<div class="box"><span class="label">本组最新记录</span><h2>已练 '+done+' / '+keys.length+' 题</h2><p>已答对或掌握 '+(done-wrong.length)+' 题，待复习 '+wrong.length+' 题，尚未作答 '+(keys.length-done)+' 题。</p><p class="faint">仅查看解析不会计为已作答。</p>'+(wrong.length?btn('revisit','再练错题','primary full'):'')+(keys.length>done?btn('unfinished','继续未答题','secondary full'):'')+btn('tab:home','回到学习首页','subtle full')+'</div>'
}
function hints(){
 content.querySelectorAll('.article table.learn,.article table.words').forEach(function(table){
  var rows=table.rows,head=rows[0].cells,short=true;
  for(var r=1;r<rows.length;r++)for(var j=0;j<rows[r].cells.length;j++)
    if(rows[r].cells[j].textContent.length>6)short=false;
  if(short){table.classList.add('compact');return}
  table.classList.add('stacked');
  for(var i=1;i<rows.length;i++)for(var c=1;c<rows[i].cells.length;c++)
    rows[i].cells[c].setAttribute('data-heading',head[c].textContent)
 });
 if(el('lookup'))glossary();
 if(el('lookup'))content.querySelectorAll('.words tr').forEach(function(row,i){
   if(row.querySelector('td'))row.cells[0].insertAdjacentHTML('beforeend',btn('term:'+i,aiIcon('MessageCircleQuestionMark'),'askTerm','问 AI 解释这个词'))
 });
 content.querySelectorAll('.graph,.tablewrap').forEach(function(n){
   var a=document.createElement('small');a.className='wideTip';a.textContent=n.classList.contains('graph')?'左右滑动看全图，也可双指放大。':'左右滑动查看完整表格。';n.parentNode.insertBefore(a,n.nextSibling)
 });
 checkTips()
}
function checkTips(){
 content.querySelectorAll('.wideTip').forEach(function(node){
   var n=node.previousElementSibling;
   node.hidden=n.scrollWidth<=n.clientWidth+2
 })
}
window.addEventListener('resize',checkTips);
document.addEventListener('toggle',checkTips,true);
function draw(y){
 ink.beforeDraw();
 var inlineId=aiState&&aiState.inline?aiState.source.id:'';
 if(inlineId)document.body.appendChild(aiLayer);
 modal.hidden=true;el('toast').hidden=true;
 content.innerHTML=({notebook:nbView,materials:materialsView,home:home,paper:paper,recall:paperView,review:review,search:search,quiz:quiz,chapter:chapter,extra:extra,end:end,memories:memories,catalog:catalog,readSaved:readSaved,iotPdf:iotPdfView})[page.name]();
 if(page.name==='materials')materialsBind();
 if(page.name==='notebook')nbList();
 if(page.name==='search')refresh();hints();restoreStudy();ink.bind();practiceNotes();if(page.name==='iotPdf')iotPdfRender();
 if(page.name==='quiz'&&page.restoreScan){
  var prev=page.restoreScan;delete page.restoreScan;choice=prev.choice;
  if(question().k===6)content.querySelectorAll('[data-action^="multiChoice:"]').forEach(function(b){b.classList.toggle('selected',choice.includes(b.dataset.action.split(':')[1]))});
  if(prev.shown){el('status').textContent=prev.status;reveal()}
 }
 if(inlineId){
  if(page.name==='recall'&&el('rec-'+inlineId))mountInline(inlineId);
  else closeInline(false)
 }
 if(!persist&&page.name==='home')content.insertAdjacentHTML('afterbegin','<div class="topnote">本机存储暂不可用，本次学习记录无法长期保留。</div>');
 window.scrollTo(0,y||0);petPlace()
}
document.addEventListener('input',function(e){if(e.target.id==='scratch'){progress.draft[question().id]=e.target.value;save()}else if(e.target.id==='find')refresh();else if(e.target.id==='lookup')glossary()});
document.addEventListener('change',function(e){if(e.target.id==='vol'||e.target.id==='kind')refresh()});
document.addEventListener('click',function(e){
 if(e.target===modal){if(batchBack())return;if(!matBusy)modal.hidden=true;return}
 var b=e.target.closest('[data-action]');if(!b||b.disabled)return;
 var a=b.getAttribute('data-action').split(':'),op=a[0],arg=a[1],q;
 if(op==='course'){if(arg!==courseId&&Object.prototype.hasOwnProperty.call(courses,arg)){try{localStorage.setItem('study.subject',arg);location.reload()}catch(e){toast('无法保存科目，请检查本机存储')}}return}
 if(pickAction(op,arg,b)||petDockAction(op))return;
 if(matBusy&&op!=='matStop')return;
 if(practiceAction(op,arg)||batchAction(op,arg)||petAction(op)||ink.act(a,b)||notebookAction(a,b)||materialsAction(a,b)||liveLab.act(a)||networkAction(a)||osAction(a,b)||sqlAction(a,b)||dirAction(a)||studioAction(a,b)||simAction(a,b)||recAction(a,b)||filmAction(a,b)||labAction(a,b)||studyAction(a,b)||tutorAction(op,arg,b))return;
 if(op==='tab'){root(arg);return}
 if(op==='back'){window.goBack();return}
 if(op==='size'){progress.large=!progress.large;document.documentElement.style.fontSize=progress.large?'18px':'16px';b.textContent=progress.large?'A−':'A+';save();checkTips();return}
 if(op==='extra'){goto({name:'extra',n:arg});return}
 if(op==='chapter'){goto({name:'chapter',n:+arg});return}
 if(op==='mode'){page.mode=arg;draw(0);return}
 if(op==='startReview'){openQuiz(page.list,0,null,true);return}
 if(op==='choose'){openQuiz(page.list,+arg);return}
 if(op==='focusChapter'&&isIoT){openQuiz(Q.filter(function(q){return q.focus&&q.chapter===+arg}).map(function(q){return q.id}),0,null,true);return}
 if(op==='start'){openQuiz(getIds(arg,+a[2]),0,null,true);return}
 if(op==='iotPdf'){if(page.name==='quiz')page.restoreScan={choice:choice,shown:shown,status:el('status').textContent};goto({name:'iotPdf',file:+arg,pdfPage:+a[2]});return}
 if(op==='iotPdfMove'&&page.name==='iotPdf'){var total=bank.originals[page.file-1].pages;page.pdfPage=Math.max(1,Math.min(total,+arg));draw(0);return}
 if(op==='resume'){var w=progress.last;openQuiz(w.list,w.pos,w);return}
 if(op==='more'){page.lim=(page.lim||35)+35;refresh();return}
 if(op==='revisit'){openQuiz(page.wrongs,0,null,true);return}
 if(op==='unfinished'){openQuiz(page.list.filter(function(id){return !progress.record[id]}),0,null,true);return}
 if(page.name!=='quiz')return;
 q=question();
 if(op==='star'){if(progress.marked[q.id])delete progress.marked[q.id];else progress.marked[q.id]=1;save();qhead(q);toast(progress.marked[q.id]?'已加入收藏':'已取消收藏')}
 if(op==='grid')showGrid();
 if(op==='close')modal.hidden=true;
 if(op==='skip'){page.pos=+arg;draw(0)}
 if(op==='prev'&&page.pos>0){page.pos--;draw(0)}
 if(op==='next'){if(page.pos+1<page.list.length){page.pos++;draw(0)}else goto({name:'end',list:page.list.slice()})}
 if(op==='answer'&&!shown){choice=arg;var ok=choice===q.ans;record(q,ok);el('status').textContent=q.derived?'备考参考选 '+screenLetter(q,q.ans)+'，原卷未标答案。':ok?'答对了，看看理由。':'正确选项是 '+screenLetter(q,q.ans)+'，已收进错题本。';el('status').classList.add(ok?'ok':'bad');reveal()}
 if(op==='multiChoice'&&!shown){choice=choice.indexOf(arg)!==-1?choice.replace(arg,''):(choice+arg);choice=choice.split('').sort().join('');b.classList.toggle('selected',choice.indexOf(arg)!==-1);return}
 if(op==='multiSubmit'&&!shown){if(!choice){toast('请先选择答案');return}var exact=choice===q.ans;record(q,exact);el('status').textContent=exact?'选择正确，看看理由。':'正确答案为 '+screenLetter(q,q.ans).split('').join('、')+'，已收进错题本。';el('status').classList.add(exact?'ok':'bad');reveal()}
 if(op==='reveal')reveal();
 if(op==='grade'){record(q,arg==='yes');el('stamp').textContent=arg==='yes'?'已标记为掌握。':'已加入错题本。';el('stamp').className='status ok'}
 if(op==='retry')draw(0);
});
/*TUTOR*/
draw(0)
})();
