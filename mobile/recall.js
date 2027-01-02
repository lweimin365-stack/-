// Reuse the glossary and course notes. Match longer phrases before individual words.
var lookupTerms=[],wordIndex=Object.create(null);
function defineWords(names,meaning,example){
 names.split('|').forEach(function(name){
  if(!name)return;
  var key=name.toUpperCase(),id=wordIndex[key];
  if(id===undefined){id=lookupTerms.length;wordIndex[key]=id}
  lookupTerms[id]={name:name,meaning:meaning,example:example}
 })
}
var lexBox=document.createElement('div');
lexBox.innerHTML=bank.extras.words0+bank.extras.words1;
lexBox.querySelectorAll('.words tr').forEach(function(tr){
 if(tr.querySelector('td'))defineWords(tr.cells[0].textContent.split('、').filter(function(s){return s.length>1||s==='域'}).join('|'),tr.cells[1].textContent,tr.cells[2].textContent)
});
var courseAliases={
 arch:'三级模式|外模式|内模式|存储模式|概念模式',map:'数据独立性|逻辑独立性|物理独立性|两级映像',sys:'数据库系统|数据库管理系统|DBMS|DBS|DB',evo:'数据管理|数据冗余|数据不一致|文件系统',model:'关系模型|数据模型',tuple:'关系数据库|元组|二维表|关系数据模型',key:'主码|主键|候选键|组合码|复合主键',sql:'SQL|DDL|DML|DCL|SELECT|INSERT|UPDATE|DELETE',ddl:'建表|CREATE TABLE|ALTER TABLE|DROP TABLE',like:'LIKE|模糊查询|通配符',null:'NULL|空值|三值逻辑',basic:'关系代数|笛卡尔积|并运算|差运算',sp:'投影|选择运算',join:'自然连接|等值连接|JOIN',sort:'DISTINCT|ORDER BY|排序|去重',sub:'EXISTS|嵌套查询|相关子查询',agg:'COUNT|SUM|AVG|聚合函数',filter:'WHERE|HAVING',view:'视图|基本表',idx:'索引',protect:'数据库保护|安全性|完整性',audit:'审计|加密',access:'自主存取控制|强制存取控制|DAC|MAC',grant:'GRANT|REVOKE|查询权限|授权|授予|收回权限',integrity:'实体完整性|参照完整性|用户定义的完整性|用户自定义完整性',fk:'外码|外键|级联删除',trigger:'触发器',two:'两表连接',three:'三表连接',diff:'差集',group:'GROUP BY|分组统计',having:'HAVING|分组筛选',makeview:'建立视图|CREATE VIEW',distinct:'去重计数',fd:'传递依赖|部分依赖|完全函数依赖|部分函数依赖|函数依赖集',close:'闭包',normal:'1NF|2NF|3NF|第一范式|第二范式|第三范式|范式级别',bcnf:'BCNF',four:'4NF|第四范式|多值依赖',split:'模式分解|分解',loss:'无损连接|无损分解',preserve:'保持函数依赖|保持依赖',plan:'数据库设计|概念设计|逻辑设计|物理设计',req:'需求分析',er:'E-R 图|E-R图|ER图|联系类型|概念模型|一对多|多对多',convert:'转换为关系模式',acid:'原子性|一致性|隔离性|持久性|ACID',lock:'共享锁|排它锁|排他锁|读锁|写锁|S 锁|X 锁|S锁|X锁',level:'三级封锁协议|一级封锁协议|二级封锁协议|封锁协议',twophase:'两段锁协议|两段锁|2PL',grain:'封锁粒度|锁粒度',dead:'死锁|等待图',starve:'活锁|饥饿',serial:'冲突可串行化|可串行化|优先图|前驱图',anomaly:'并发控制|丢失修改|读脏数据|脏读|不可重复读',log:'日志文件|先写日志|WAL',check:'检查点',redo:'UNDO|REDO|重做|撤销',failure:'系统故障|介质故障|事务故障',backup:'数据库恢复|数据恢复|转储|镜像'
};
if(!isDB)courseAliases=bank.aliases;
Object.keys(courseAliases).forEach(function(k){var pt=points[k];defineWords(courseAliases[k],pt.body,pt.example)});
if(!isDB)lexBox.querySelectorAll('.words tr').forEach(function(tr){
 if(tr.querySelector('td'))defineWords(tr.cells[0].textContent.split('、').join('|'),tr.cells[1].textContent,tr.cells[2].textContent)
});
if(isDB)[
 ['数据库','按统一规则组织并长期保存的一批相关数据。','教务处的学生、课程和选课记录可以放在同一个库里。'],
 ['关系数据库|关系模型|关系数据模型','用一张张二维表来组织数据，表与表通过列中的值联系起来。','学号把学生表和成绩表关联起来。'],
 ['模式|概念模式','整个数据库的逻辑结构。它描述全体数据怎样组织、受到哪些约束。','学校统一规定学生表有学号和姓名两列。'],
 ['外模式','某一类用户能看到的局部数据结构。','班主任只看到本班同学的成绩。'],
 ['内模式|存储模式','数据库在设备里怎样存储和访问数据。','成绩记录如何写进文件，查学号时用哪个索引。'],
 ['投影','在关系代数里只保留指定的列，相同的结果只留一行。','全班名单只抄班号，30 人都在一班，结果就一行。'],
 ['元组','关系表中的一行，描述一条完整记录。','成绩表里「01，数学，86」合在一起就是一条记录。'],
 ['主码|主键','从候选码中选定的一组标识。它能唯一认行，不能重复或为空。','同名的学生也能用不同的学号区分。'],
 ['外码|外键','这组列引用另一张表或本表的候选码，用来建立关联。','选课表中的学号要能在学生表里找到，除非规则允许它为空。'],
 ['部分依赖|部分函数依赖','不用给齐决定因素，取其中一部分就足以确定目标值。','学号和课号合起来认一条选课记录，但只知道学号就能查姓名。'],
 ['传递依赖','先用一组属性确定另一组，再通过它间接确定目标。判断范式还要检查中间属性能否反推原属性。','学号决定班号，班号决定班主任，班号不能反推出一个学生。'],
 ['脏读|读脏数据','读到了别人尚未提交、随后可能撤销的修改。','老师临时录入 90 分，学生看到了。老师撤销后成绩仍为 70。'],
 ['不可重复读','一个事务前后两次读同一行，中间别人提交了修改，两次读数不同。','第一次查余额是 100 元，再查时已变成 150 元。'],
 ['丢失修改','后一次写入使用旧数据计算，盖掉了别人已做的修改。','从 100 分别扣 10 和 20，正确结果 70，覆盖后却剩 80。'],
 ['查询权限','系统允许某位用户读取指定的数据。','给小林 SELECT 权限后，他能查看表里的记录，修改还需要 UPDATE。'],
 ['SQL','用来定义表、读写数据、管理权限等的数据库语言。','SELECT 姓名 FROM 学生 取出学生表中的姓名列。']
].forEach(function(row){defineWords.apply(null,row)});
var sortedWords=Object.keys(wordIndex).sort(function(a,b){return b.length-a.length});
var wordPattern=new RegExp(sortedWords.join('|'),'gi');
function studiedText(q,compact){
 var found=[],printed=Object.create(null);
 function mark(s,inline){
  var start=0,out='';
  s.replace(wordPattern,function(raw,pos){
   var id=wordIndex[raw.toUpperCase()];
   if((/^[A-Za-z0-9]/.test(raw)&&/[A-Za-z0-9_]/.test(s.charAt(pos-1)))||(/[A-Za-z0-9]$/.test(raw)&&/[A-Za-z0-9_]/.test(s.charAt(pos+raw.length))))return;
   if(raw==='关系'&&/联系|之间的$|之间$|下列$/.test(s.slice(Math.max(0,pos-4),pos)))return;
   if(found.indexOf(id)===-1)found.push(id);
   if(inline&&!printed[id]){
    out+=esc(s.slice(start,pos))+btn('word:'+id,esc(raw),'inlineWord','解释 '+raw);start=pos+raw.length;printed[id]=true
   }
  });
  return out+esc(s.slice(start))
 }
 var stem=mark(q.stem,true);
 if(compact)return stem;
 q.choices.forEach(function(s){mark(s,false)});
 var more=found.filter(function(id){return !printed[id]});
 if(!found.length||(!more.length&&found.length<2)){
  var key=q.tags[0],extra=courseAliases[key]&&courseAliases[key].split('|')[0],i=extra&&wordIndex[extra.toUpperCase()];
  if(i!==undefined&&!printed[i]&&!more.length&&(!found.length||q.k>=4))more.push(i)
 }
 return '<div class="problem">'+stem+'</div>'+(more.length?'<div class="wordBar">'+aiIcon('BookOpenText')+more.slice(0,6).map(function(id){return btn('word:'+id,esc(lookupTerms[id].name),'termTag')}).join('')+'</div>':'')
}
function openWord(id,qid){
 var w=lookupTerms[id],box=document.createElement('div');box.id='studySheet';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',w.name);
 box.innerHTML='<section><div class="sheetHead"><span>'+aiIcon('BookOpenText')+'术语速查</span>'+aiTool('dismissPoint','X','关闭术语')+'</div><div class="sheetScroll"><h2>'+esc(w.name)+'</h2><p>'+esc(w.meaning)+'</p><h3>'+aiIcon('Lightbulb')+'举个例子</h3><p>'+esc(w.example)+'</p></div><div class="sheetActions">'+btn('wordAsk:'+id,aiIcon('Sparkles')+'发给 AI 讲解','subtle')+btn('dismissPoint','返回题目','primary')+'</div></section>';
 box.querySelector('[data-action^="wordAsk"]').dataset.id=qid;document.body.classList.add('readingPoint');document.body.appendChild(box);box.onclick=function(e){if(e.target===box)closePoint()}
}

if(!progress.recall)progress.recall={};
function recallAnswer(q){
 if(!q.ans)return q.ex;
 return q.ex.replace(/^(<p class="lead">)(?:[ABCD√×][\s　]+|正确[。．]?|错误[。．]?)/,'$1').replace('<p class="lead"></p>','')
}
function paperView(){
 var cfg=aiConfig(),v=page.v,rows=getIds('v',v),mode=page.filter||'all',done=rows.filter(function(id){return progress.recall[id]==='yes'}).length;
 var revisit=rows.filter(function(id){return progress.recall[id]==='again'}).length;
 header((isDB?'卷'+digits[v]:isOS&&v===5?'计科期末复习·大二下':volumeName(v))+' · 背题',false,btn('recOutput',aiIcon('Download')+'导出打印','aiQuick'));
 bar.innerHTML='<div class="recFooter">'+btn('recMask',aiIcon(page.mask?'BookOpenText':'PanelTopOpen')+(page.mask?'显示答案':'遮住答案'),'secondary')+btn('recJump',ic('grid')+'题号','subtle')+btn('recTop',aiIcon('ArrowUp')+'顶部','subtle')+'</div>';
 var last='',list=rows.filter(function(id){return mode==='all'||(mode==='again'?progress.recall[id]==='again':progress.recall[id]!=='yes')});
 var t='<div class="recFilters">'+[['all','全部 '+rows.length],['unfinished','未掌握 '+(rows.length-done)],['again','待复习 '+revisit]].map(function(a){return btn('recFilter:'+a[0],a[1],a[0]===mode?'on':'')}).join('')+'</div>';
 if(list.length)t+='<div class="paperAssist">'+btn('nbOpen:v-'+v,aiIcon('NotebookTabs')+'整卷笔记','nbPaperBtn')+batchLink(list.length)+'</div>';
 t+='<div class="recCols"><div class="recInkTitle"><b>题目与选项</b>'+ink.allLink()+'</div><div class="sourceSwitch">'+btn('recOriginal',page.original?'显示补充讲解':'只背原答案','recOriginal')+'</div></div>';
 page.visible=list;
 return t+(list.map(function(id){
  var q=B[id],show=!page.mask||page.opened[id],num=rows.indexOf(id)+1,state=progress.recall[id],g=q.g&&last!==q.g?'<details class="recSource"><summary>本组材料 · '+esc(textOf(bank.groups[q.g].match(/<h3>.*?<\/h3>/)[0]))+'</summary><div class="material">'+bank.groups[q.g]+'</div></details>':'';
  last=q.g;
  var opts=q.k===1||q.k===6?q.choices.map(function(x,i){return '<div><b>'+('ABCDEFGH'[i])+'</b>'+(q.choicesHtml?q.choicesHtml[i]:esc(x))+'</div>'}).join(''):'';
  var ans=q.ans&&!q.derived?(q.k===2?(q.ans==='√'?'正确':'错误'):q.k===6?q.ans.split('').join('、'):q.ans):'';
  var iotSource=iotSourceLinks(q);
  return (isMCU?'':g)+'<article class="recRow" id="rec-'+id+'"><div class="recLeft"><div class="nbRec"><small>'+(isMCU?q.j:String(num).padStart(2,'0'))+'　'+(q.focus?esc(q.label):types[q.k])+'</small>'+ink.link(q.id)+nbLink('q-'+q.id)+'</div><p>'+studiedText(q,true)+'</p>'+(q.figure||'')+'<div class="recOpts">'+opts+'</div>'+iotSource+(isMCU&&q.g?'<div class="material">'+bank.groups[q.g]+'</div>':'')+'</div>'+
   '<div class="recRight">'+(show?'<div class="recKey">'+(ans?'<b>'+esc(ans)+'</b>':'')+esc(q.title)+'</div><div class="recWhy'+(page.original?' onlyOriginal':'')+'">'+recallAnswer(q)+'</div>':btn('recShow:'+id,aiIcon('BookOpenText')+'看答案','recCover'))+'</div>'+
   '<div class="recActions lxRow">'+btn('lxOpen:'+id,aiIcon('Beaker')+'AI 实验')+btn('aiSolve:'+id,aiIcon('Sparkles')+((page.chats&&page.chats[id]||solvedTurn(id,cfg))?'继续问答':'逐题解答'),'recSolve')+btn('film:'+id,aiIcon('Video')+'视频')+(!isDB?btn('labOpen:'+id,aiIcon('FlaskConical')+'实验'):'')+btn('recFlag:'+id+':again',aiIcon('Bookmark')+'待复习',state==='again'?'again':'')+btn('recFlag:'+id+':yes',aiIcon('CheckCheck')+'已掌握',state==='yes'?'yes':'')+'</div></article>'
 }).join('')||'<div class="empty">这组没有题目了。</div>')
}
function recDraw(id){
 var node=el('rec-'+id),y=node?node.getBoundingClientRect().top:0,was=window.scrollY;
 draw(was);node=el('rec-'+id);
 if(node)window.scrollBy(0,node.getBoundingClientRect().top-y)
}
window.paperResult=toast;
function recAction(a,b){
 var op=a[0],arg=a[1];
 if(op==='word'){openWord(+arg,b.closest(".recRow")?b.closest(".recRow").id.slice(4):"");return true}
 if(op==='wordAsk'){
  var w=lookupTerms[+arg];closePoint();
  if(aiState&&aiState.inline){if(aiJob){toast('请先等当前解答完成');return true}closeInline(false)}
  var from=page.name==='recall'?fromQuiz(B[b.dataset.id]||B[page.visible[0]],'',''):aiSource();
  aiOpen(false,undefined,from);aiQuickAsk(['术语讲解','请结合这道题，举例讲清楚“'+w.name+'”是什么意思。']);return true
 }
 if(op.slice(0,3)!=='rec')return false;
 if(op==='recall')goto({name:'recall',v:+arg,filter:'all',mask:false,opened:{}});
 else if(op==='recOriginal'){
  var active=Array.from(content.querySelectorAll('.recRow')).find(function(n){return n.getBoundingClientRect().bottom>110});
  page.original=!page.original;recDraw(active?active.id.slice(4):'')
 }
 else if(op==='recMask'){page.mask=!page.mask;page.opened={};var active=Array.from(content.querySelectorAll('.recRow')).find(function(n){return n.getBoundingClientRect().bottom>90});recDraw(active?active.id.slice(4):'')}
 else if(op==='recShow'){page.opened[arg]=true;recDraw(arg)}
 else if(op==='recFlag'){
  if(progress.recall[arg]===a[2])delete progress.recall[arg];else progress.recall[arg]=a[2];save();recDraw(arg)
 }else if(op==='recFilter'){page.filter=arg;draw(0)}
 else if(op==='recTop')window.scrollTo(0,0);
 else if(op==='recJump'){
  modal.innerHTML='<div>'+line('跳到题目',aiTool('recClose','X','关闭'))+'<div class="qgrid">'+getIds('v',page.v).map(function(id,i){return btn('recAt:'+id,isMCU?B[id].j:i+1,progress.recall[id]==='yes'?'knew':progress.recall[id]==='again'?'missed':'')}).join('')+'</div></div>';modal.hidden=false
 }else if(op==='recAt'){
  modal.hidden=true;if(!el('rec-'+arg)){page.filter='all';draw(0)}
  el('rec-'+arg).scrollIntoView({block:'start'})
 }else if(op==='recOutput'){
  modal.innerHTML='<div>'+line(volumeName(page.v)+' · A4 背题本',aiTool('recClose','X','关闭'))+'<p>整卷 '+getIds('v',page.v).length+' 题，含完整材料和答案详解。</p>'+btn('recPdf',aiIcon('Download')+'导出 PDF','primary full')+btn('recPrint',aiIcon('FileText')+'系统打印','secondary full')+'</div>';modal.hidden=false
 }else if(op==='recClose')modal.hidden=true;
 else if(op==='recPdf'||op==='recPrint'){
  modal.hidden=true;
  if(window.StudyPaper)window.StudyPaper.output(paperNumber(page.v),op==='recPrint');
  else{var link=document.createElement('a');link.href='print/v'+(paperNumber(page.v))+'.pdf';link.download=volumeName(page.v)+'-背题本.pdf';link.click()}
 }
 return true
}
