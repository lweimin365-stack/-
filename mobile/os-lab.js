// Local, bounded teaching interpreters. All inputs are treated as data.
function osList(){
 var p=labPage,term=(p.find||'').trim().toLowerCase(),history=p.mode==='history',exam=p.mode==='exam',html='',group='',count=0;
 var rows=history?labRows.filter(function(r){return !r.film}):exam?Q:pointKeys;
 rows.forEach(function(item){
  var q=history?B[item.qid]:exam?item:null,k=history?item.k:exam?q.tags[0]:item;
  if(!points[k]||p.qid&&p.qid!==item.qid)return;
  var pt=points[k],title=history?item.title:exam?clipWords(q.stem,60):pt.name;
  var sub=history?labDate(item.time)+' · '+item.summary+(labTemp[item.id]?' · 临时记录':''):exam?q.label+' · '+pt.name:isIoT?'按考点生成物联网模拟实验':osConfig(k,'').title;
  if(![title,sub,pt.name,bank.aliases[k],q&&q.search,history&&item.settings.code].join(' ').toLowerCase().includes(term))return;
  var name=history?labDate(item.time).slice(0,10):exam?types[q.k]:'第 '+pt.ch+' 章　'+chTitles[pt.ch];
  if(group!==name){group=name;html+='<h3 class="labGroup">'+esc(name)+'</h3>'}
  html+='<div class="labItem">'+btn(history?'labReplay:'+item.id:exam?'labOpen:'+q.id:'labTopic:'+k,'<span class="labBadge">'+aiIcon(history?'Play':'FlaskConical')+'</span><span>'+esc(title)+'<small>'+esc(sub)+'</small></span>'+aiIcon('ChevronRight'),'labRow')+(history?aiTool('labDelete:'+item.id,'Trash2','删除记录','labDelete'):'')+'</div>';count++
 });
 el('labList').innerHTML=(!labStorage?'<p class="topnote">仅本次打开有效，请及时导出视频。</p>':'')+'<div class="labCount">'+(history?'本机记录':exam?'原题实验':'知识点实验')+' · '+count+'</div>'+(html||'<p class="empty">'+(term?'没有匹配的实验':'暂无实验记录')+'</p>')
}
var osScenes={
 os:['给打印机排队','响应打印完成中断','分配设备使用权','处理异步事件'],
 system:['多人同时使用终端','故障报警必须在时限内响应','分时，轮流获得 CPU','实时，首先满足时限'],
 features:['一颗核心轮流执行两个任务','两颗核心同时各做一件事','并发，交替推进','并行，同一瞬间执行'],
 boot:['刚开机，还未找到内核','内核已经装入并开始运行','引导程序定位内核','内核初始化硬件'],
 mode:['应用主动请求读取文件','运行时设备发来中断','系统调用，请求内核服务','中断触发内核处理'],
 proc:['程序还在磁盘上','系统创建了执行实例','静态的程序','进程，有自己的 PCB'],
 state:['磁盘还没读完','读盘结束，CPU 正忙','阻塞，等事件','就绪，只等 CPU'],
 thread:['纯用户级线程之间切换','内核线程之间切换','用户态线程库负责','内核调度器负责'],
 multi:['单道程序等输入','另有一道就绪程序','CPU 可能空闲','CPU 可以执行就绪程序'],
 dead:['甲持 A 等 B，乙持 B 等 A','甲乙都先取 A 后取 B','互相等待，形成死锁','打破环路，可以依次完成'],
 thrash:['书桌两格，反复交替读三本书','书桌三格，反复交替读三本书','用 LRU 时反复换书','装满后都能直接取用'],
 io:['刚收到读盘请求，需要设置设备寄存器','读盘已完成，设备通知 CPU','设备驱动程序发命令','中断处理程序接收通知'],
 dma:['设备一就绪就通知 CPU 逐次搬运','控制器独立搬运整块数据','中断驱动','DMA 直接存储器访问'],
 links:['F3 是 F1 的硬链接，删除 F1','F2 软链接到 F1，删除 F1 后路径不存在','F3 仍指向原索引结点','F2 还在，目标已经找不到'],
 paths:['从根目录找 /课程/笔记','在课程目录找 笔记','绝对路径，从根出发','相对路径，从当前目录出发'],
 mmap:['两进程共享映射同一文件区间','两进程都用私有写时复制映射','写入可共享，仍需同步','写入私有副本，不直接共享修改']
};
function osConfig(k,id){
 if(isMCU)return mcuConfig(k,id);
 function spec(type,title,hint,code,modes){return {type:type,title:title,hint:hint,code:code,modes:modes||[]}}
 if(k==='schedule'||k==='turn'){
  var second=id==='os4q2';
  return spec('jobs','谁先运行？算出平均周转时间','每行一个作业，依次写到达、运行时间和优先数。数字越小优先级越高，同分先到先服务。'+(second?'可切换为题干的同时到达条件。':'以 10:00 为第 0 分钟。'),second?'0 10 3\n1 3 1\n2 2 3\n3 1 4\n4 5 2':'0 30 1\n10 60 1\n20 40 1\n30 20 1',['FCFS','SJF','HRRN','非抢占优先级'])
 }
 if(k==='page'||k==='replace'){
  var n=id==='os4q4'?1:id==='os4q5'?2:0;
  return spec('pages','拆地址，换页，再拼回去','首行是十六进制逻辑地址，页大小 1 KB。下方每行依次是页号、框号、装入时刻、上次访问、R、M。行序就是时钟扫描顺序。横线表示未给出。',[
   '15EBH\n3 7 160 - 1 -\n1 4 230 - 1 -\n0 2 130 - 1 -\n2 9 200 - 1 -',
   '17EBH\n2 2 26 162 1 -\n1 4 130 160 1 -\n0 7 60 161 1 -\n3 9 20 163 1 -',
   '12CAH\n0 7 120 279 1 1\n1 2 230 280 0 0\n2 4 126 275 1 0\n3 9 160 260 1 1'][n],['FIFO','CLOCK'].concat(n?['LRU']:[],n===2?['改进 CLOCK']:[]))
 }
 if(k==='disk'){
  var block=id==='os4q7';
  return spec('disk','沿电梯路线移动磁头','第一行写起点、最大磁道号、转速、每道毫秒数。第二行是各次请求。'+(block?'第三行写每次读取 KB 数和传输速率 MB/s。':'第三行写每磁道扇区数，每次读一扇区。')+'严格 SCAN 的边界是练习假设，按题意可改。',block?'200 399 6000 1\n300 120 160 210\n4 20':'100 199 6000 1\n50 80 30 120\n100',block?['LOOK 向下','SCAN 向下','LOOK 向上','SCAN 向上']:['LOOK 向上','SCAN 向上','LOOK 向下','SCAN 向下'])
 }
 if(k==='banker')return spec('bank','资源够不够周转？','第一行是同类资源总量。后面每行写一个进程的最大需求和已经占有的数量。试试把总量改成 5。','4\n4 2\n3 1\n1 0');
 if(k==='buffer'||k==='sem'){
  var code=id==='os3q2'?'empty1=1 full1=0 emptyM=1 fullM=0 empty2=1 full2=0\nP(empty1) V(full1)\nP(full1) V(empty1) P(emptyM) V(fullM)\nP(fullM) V(emptyM) P(empty2) V(full2)\nP(full2) V(empty2)':id==='os3q3'?'empty=2 mutex=1 odd=0 even=0\nP(empty) P(mutex) V(mutex) V(odd)\nP(odd) P(mutex) V(mutex) V(empty)\nP(even) P(mutex) V(mutex) V(empty)':id==='os1q8'?'S=3\nP(S) P(S)':'empty=1 full=0\nP(empty) V(full)\nP(full) V(empty)';
  return spec('pv','改写 P、V 指令，观察等待队列','首行定义初值，后面每行代表一个进程。每轮各尝试一条指令。P 取许可，V 还许可。'+(id==='os3q3'?'这里模拟只放入一个奇数，偶数进程会等待。':'可以删去一次 V，看看谁停了下来。')+'只模拟同步顺序，等待不一定是死锁。',code)
 }
 var formulas={
  ratio:['响应比是多少？','等待分钟数、运行分钟数','60 60'],
  tlb:['命中率改变要多等多久？','顺序访问模型。依次填快表耗时、内存耗时（微秒）、命中率（0 到 100 的百分数）。','0.5 2 80'],
  index:['两级索引能找多大的文件？','块大小和块号大小，单位都是字节。索引块和数据块同样大。',id==='os1q22'?'512 2':'1024 4'],
  single:['两块数据能省多少时间？','读入、复制、处理一块数据各需多少微秒？只允许处理和下一次读入重叠。','80 40 30'],
  reloc:['搬家后数据放在哪儿？','填入十进制基址和偏移，假设地址在允许范围内。','4000 36']
 };
 if(formulas[k])return spec('calc',...formulas[k]);
 var a=osScenes[k];return spec('scene','换条件看结果','先预测，再运行。切换条件后对照两次结果。','',a.slice(0,2))
}
function osStart(qid,key,settings,replace){
 var k=key||B[qid].tags[0],cfg=osConfig(k,qid);
 labGo({view:'os',k:k,qid:qid||'',cfg:cfg,d:settings?Object.assign({},settings):{code:cfg.code,mode:0}},replace)
}
function osLabDraw(p){
 var body=el('labBody'),q=B[p.qid],pt=points[p.k],c=p.cfg,d=p.d;
 body.innerHTML='<section class="osPanel"><small>'+esc(q?q.label+' · '+pt.name:'第 '+pt.ch+' 章 · '+pt.name)+'</small><h3>'+esc(c.title)+'</h3>'+
 (q?'<details><summary>展开原题和已知条件</summary>'+esc(q.stem)+(q.g?'<div class="material">'+bank.groups[q.g]+'</div>':'')+'</details>':'')+
 (c.modes.length?'<label>'+(isMCU?'实验模式':c.type==='scene'?'情境条件':'选择算法')+'<select id="osMode" class="field">'+c.modes.map(function(m,i){return '<option value="'+i+'"'+selected(i,d.mode)+'>'+esc(m)+'</option>'}).join('')+'</select></label>':'')+
 '<p class="osTip">'+esc(c.hint)+'</p>'+
 (c.code?'<label>'+(isMCU?'修改后点运行':c.type==='pv'?'同步指令':'输入数据')+'<textarea class="field" id="osCode" rows="'+Math.max(2,d.code.split('\n').length)+'" spellcheck="false" autocapitalize="off" maxlength="1600">'+esc(d.code)+'</textarea></label>':'')+
 '<div class="osControls">'+btn('osRun',aiIcon('Play')+' 运行')+(p.qid==='os4q2'?btn('osZero','同时到达'):'')+btn('osReset','还原')+'</div></section><div id="osOut" aria-live="polite"></div>';
 function invalidate(){p.result=null;el('osOut').innerHTML=''}
 if(el('osCode'))el('osCode').oninput=function(){d.code=this.value;invalidate()};
 if(el('osMode'))el('osMode').onchange=function(){d.mode=+this.value;invalidate()};
 if(p.result)osOutput(p)
}
function osOutput(p){
 var r=p.result;
 el('osOut').innerHTML='<div class="simVerdict"><small>运行结果 · '+esc(r.label)+'</small><strong>'+esc(r.summary)+'</strong></div>'+
 (isMCU?mcuDisplay(r):'')+
 (r.flow?'<div class="osFlow">'+r.flow.map(function(x){return '<span style="flex:'+x[1]+'">'+esc(x[0])+'<small>'+x[2]+'–'+x[3]+'</small></span>'}).join('')+'</div>':'')+
 btn('osSave',aiIcon('Clapperboard')+'生成视频并记入实验记录','filmLink')+
 r.steps.map(function(s,i){return '<div class="osSteps"><b>'+(i+1)+' · '+esc(s.name)+'</b><pre>'+esc(s.code)+'</pre>'+labTable(s.table)+'<p>'+esc(s.note)+'</p></div>'}).join('')
}
function osAction(a){
 if(isDB||!a[0].startsWith('os'))return false;
 var p=labPage;
 if(!p||p.view!=='os')return false;
 if(a[0]==='osSave'){if(p.result)labRun();return true}
 if(a[0]==='osReset'){p.d={mode:0,code:p.cfg.code};p.result=null;osLabDraw(p);return true}
 if(a[0]==='osZero'){p.d.code=p.d.code.replace(/^[ \t]*\d+/gm,'0');el('osCode').value=p.d.code}
 try{p.result=osEvaluate(p);osOutput(p)}
 catch(e){p.result=null;el('osOut').innerHTML='<p role="alert" class="osError">'+esc(e.message)+'</p>'}
 el('osOut').scrollIntoView({block:'nearest'});if(el('osOut').getBoundingClientRect().height>el('labBody').clientHeight)el('osOut').scrollIntoView({block:'start'});
 return true
}
function osRecord(p){
 var r=p.result,now=Date.now();
 return {id:now.toString(36)+'-'+Math.random().toString(36).slice(2),time:now,sim:'os',k:p.k,title:points[p.k].name,qid:p.qid,label:r.label,mode:'本机仿真',summary:r.summary,steps:r.steps,settings:Object.assign({},p.d)}
}
function osEvaluate(p){
 if(isMCU)return mcuEvaluate(p);
 var d=p.d,k=p.k,c=p.cfg,m=c.modes[d.mode]||points[k].name,steps=[],flow=null;
 function requireThat(ok,msg){if(!ok)throw Error(msg||'格式不符，请对照输入说明或点还原。')}
 function add(name,code,table,note){steps.push(simStep(name,String(code),table.map(function(row){return row.map(String)}),note))}
 function done(summary){return {steps:steps,summary:summary,label:m,flow:flow}}
 function fmt(n){return String(+n.toFixed(4))}
 function nums(s,len,dec){
  var row=s.trim().split(/[\s,，、]+/);
  requireThat((!len||len===row.length)&&row.length<=12&&row.every(function(x){return (dec?/^\d+(?:\.\d{1,4})?$/:/^\d+$/).test(x)&&+x<=1000000}),'请检查每行的数字个数和格式，使用空格分开，最大数值 1000000。');return row.map(Number)
 }
 var lines=d.code.trim().split(/\n+/);
 requireThat(lines.length<=13,'一次最多输入 13 行。');
 if(c.type==='jobs'){
  var jobs=lines.map(function(line,i){var a=nums(line,3);requireThat(a[1]>0,'运行时间要大于 0。');return {name:'J'+(i+1),id:i,t:a[0],len:a[1],priority:a[2]}});
  var t=0,sum=0,order=[],completed=[['作业','开始','完成','周转']];flow=[];
  while(jobs.length){
   var before=t;t=Math.max(t,Math.min(...jobs.map(function(j){return j.t})));
   if(t>before)flow.push(['空闲',t-before,before,t]);
   var ready=jobs.filter(function(j){return j.t<=t});
   function score(x){return [x.t,x.len,-(1+(t-x.t)/x.len),x.priority][d.mode]}
   ready.sort(function(a,b){return score(a)-score(b)||a.t-b.t||a.id-b.id});
   var win=ready[0],end=t+win.len,turn=end-win.t;
   add('第 '+t+' 分钟选 '+win.name,m+'  →  '+win.name+' 运行至 '+end,[['就绪','等待','用时',['到达','用时比较','响应比','优先数'][d.mode]]].concat(ready.map(function(x){return [x.name,t-x.t,x.len,fmt(Math.abs(score(x)))]})),(t>before?'先空闲至 '+t+'。':'')+'只比较已到达的作业。周转 = '+end+' − '+win.t+' = '+turn+'。');
   sum+=turn;order.push(win.name);flow.push([win.name,win.len,t,end]);completed.push([win.name,t,end,turn]);t=end;jobs.splice(jobs.indexOf(win),1)
  }
  var avg=fmt(sum/order.length);
  add('核对平均值',sum+' ÷ '+order.length+' = '+avg,completed,points.turn.tip);
  return done(order.join(' → ')+' · 平均周转 '+avg)
 }
 if(c.type==='pages'){
  var addr=lines.shift().trim().toUpperCase().replace(/^0X/,'').replace(/H$/,'');
  requireThat(/^[0-9A-F]{1,4}$/.test(addr)&&lines.length,'请在第一行输入 1 到 4 位十六进制地址，并在下方填写页表。');
  var logical=parseInt(addr,16),pageNo=Math.floor(logical/1024),off=logical%1024;
  function hex(n){return ('0000'+n.toString(16).toUpperCase()).slice(-4)+'H'}
  var tab=lines.map(function(s){var v=s.trim().split(/\s+/);requireThat(v.length===6&&v.every(function(x,i){return x==='-'&&(i===3||i===5)||/^\d{1,6}$/.test(x)&&+x<=(i<2?63:i>=4?1:999999)}),'每行写六项，页号、框号为 0 到 63，标志位为 0 或 1。');return v.map(function(x){return x==='-'?null:+x})});
  requireThat([0,1].every(function(i){return new Set(tab.map(function(x){return x[i]})).size===tab.length}),'页号和物理框号各自不能重复。');
  if(p.qid==='os4q5')requireThat(pageNo<6&&tab.every(function(x){return x[0]<6}),'这个进程仅有 6 页，有效页号是 0～5。');
  add('拆开地址',hex(logical)+' = '+pageNo+' × 0400H + '+hex(off),[['页号','偏移','页大小'],[pageNo,hex(off),'1024 B']],'以 1024 为一页，除法的商是页号，余数是偏移。');
  var hit=tab.find(function(x){return x[0]===pageNo}),victim=hit,scan=[['页','访问位','动作']];
  if(!hit){
   if(m==='FIFO'||m==='LRU'){
    var col=m==='FIFO'?2:3;
    requireThat(tab.every(function(x){return x[col]!==null}),'缺少比较时刻。');
    victim=tab.reduce(function(x,y){return x[col]<=y[col]?x:y});
    add('缺页 · '+m,'最早时刻 '+victim[col]+' → 淘汰页 '+victim[0],[['页','页框',col===2?'装入':'上次使用']].concat(tab.map(function(x){return [x[0],x[1],x[col]]})),col===2?'先进先出，只看装入时间。':'比较上次访问时间，找最久未使用的页。')
   }else{
    var enhanced=m==='改进 CLOCK';
    if(enhanced)requireThat(tab.every(function(x){return x[5]!==null}),'改进 CLOCK 需要修改位。');
    for(var pass=0;!victim&&pass<4;pass++){
     for(var x of tab){
      var target=enhanced?pass%2:0,pick=!x[4]&&(!enhanced||x[5]===target),reset=!!x[4]&&(!enhanced||target===1);
      scan.push([x[0],enhanced?x[4]+','+x[5]:x[4],pick?'选中':reset?'清 R':'跳过']);
      if(pick){victim=x;break}if(reset)x[4]=0
     }
    }
    if(enhanced)scan[0][1]='R,M';
    add('缺页 · 时钟扫描','从页 '+tab[0][0]+' 出发 → 淘汰页 '+victim[0],scan,enhanced?'先找 (0,0)，再找 (0,1) 并清除经过的访问位。必要时重复。':'访问位为 1 就清零并前进，遇到 0 就选中。')
   }
  }
  var result=hex(victim[1]*1024+off);
  add(hit?'命中 · 直接查表':'装入空出的页框',victim[1]+' × 0400H + '+hex(off)+' = '+result,[['目标页','页框','物理地址'],[pageNo,victim[1],result]],'页内偏移不变。页框号决定了物理地址的起点。');
  return done((hit?'命中':'淘汰页 '+victim[0])+' · 页框 '+victim[1]+' · '+result)
 }
 if(c.type==='disk'){
  requireThat(lines.length===3);
  var [start,max,rpm,move]=nums(lines[0],4,true),req=nums(lines[1]),block=p.qid==='os4q7',data=nums(lines[2],block?2:1,true);
  requireThat(Number.isInteger(start)&&Number.isInteger(max)&&start<=max&&rpm>0&&req.every(function(x){return x<=max})&&data.every(function(n){return n>0})&&(block||Number.isInteger(data[0])),'检查磁道边界、转速和最后一行的正数。');
  var up=m.includes('向上'),dir=up?1:-1,first=req.filter(x=>(x-start)*dir>=0).sort((a,b)=>(a-b)*dir),rest=req.filter(x=>(x-start)*dir<0).sort((a,b)=>(b-a)*dir);
  var edge=up?max:0;
  if(rest.length&&m.includes('SCAN')&&first[first.length-1]!==edge&&edge!==start)first.push(edge);
  var route=[start].concat(first,rest),dist=0,rows=[['从','到','移动','累计']];
  route.forEach(function(t,i){if(i){var n=Math.abs(t-route[i-1]);dist+=n;rows.push([route[i-1],t,n,dist])}});
  add('按方向排序',route.join(' → '),rows,'仅计算到最后一个请求为止，路过边界本身不额外读数据。');
  var rev=60000/rpm,seek=dist*move,delay=rev/2*req.length,trans=(block?data[0]*1000/(1024*data[1]):rev/data[0])*req.length,total=+(seek+delay+trans).toFixed(2);
  add('加上等待和传输',fmt(seek)+' + '+fmt(delay)+' + '+fmt(trans)+' ≈ '+total+' ms',[['寻道','旋转等待','传输'],[fmt(seek),fmt(delay),fmt(trans)]],'每圈 '+fmt(rev)+' 毫秒。随机读取平均等半圈，按 '+req.length+' 次请求累加。');
  return done('移动 '+dist+' 道 · 总时间 '+total+' ms')
 }
 if(c.type==='bank'){
  var available=nums(lines.shift(),1)[0],seq=[];
  var procs=lines.map(function(s,i){var [max,held]=nums(s,2);requireThat(held<=max,'已占用量不能超过最大需求。');available-=held;return ['P'+(i+1),max-held,held]});
  requireThat(available>=0&&procs.length,'资源总量不得小于已分配总量，并且至少要有一个进程。');
  while(procs.length){
   var i=procs.findIndex(x=>x[1]<=available),x=procs[i];
   add('可用资源 '+available,x?x[0]+' 完成，余量 '+available+' + '+x[2]+' = '+(available+x[2]):'没有能完成的进程',[['进程','尚需','已占']].concat(procs),x?'临时借出的数量用完退回，只把它原本持有的数量加回来。':'找不到安全序列。这不表示此刻必然死锁。');
   if(!x)break;available+=x[2];seq.push(x[0]);procs.splice(i,1)
  }
  return done(procs.length?'不安全 · 剩余 '+procs.length+' 个进程无法保证完成':'安全序列 '+seq.join(' → '))
 }
 if(c.type==='pv'){
  var sem=Object.create(null),trace=[['进程','操作','结果']],round=0;
  lines.shift().trim().split(/\s+/).forEach(function(v){var a=v.match(/^([A-Za-z]\w{0,11})=(\d{1,4})$/);requireThat(a&&sem[a[1]]===undefined,'初值写成 empty=1 full=0，名称不要重复。');sem[a[1]]=+a[2]});
  var names=Object.keys(sem),threads=lines.map(function(s){return s.trim().split(/[;\s；]+/).filter(Boolean).map(function(op){var a=op.match(/^([PV])\((\w+)\)$/i);requireThat(a&&sem[a[2]]!==undefined,'请检查 '+op+'。每个 P、V 指令中的信号量都要先定义。');return [a[1].toUpperCase(),a[2]]})});
  requireThat(threads.length&&threads.every(x=>x.length)&&threads.reduce((n,x)=>n+x.length,0)<=60&&names.length<=8,'一次输入 1～60 条指令，最多 8 个信号量。');
  var queue=names.map(()=>[]),waiting=threads.map(()=>false);
  function state(){return [['许可','可用','等待']].concat(names.map((x,i)=>[x,sem[x],queue[i].map(v=>'P'+(v+1)).join(' ')||'—']))}
  add('读取初值',names.map(x=>x+'='+sem[x]).join(' '),state(),'有可用许可才可以取。阻塞的进程暂时不再执行下一条指令。');
  while(threads.some((x,i)=>x.length&&!waiting[i])){
   round++;
   threads.forEach(function(ops,i){
    if(!ops.length||waiting[i])return;
    var [op,key]=ops.shift(),pool=queue[names.indexOf(key)],out='';
    if(op==='P'){
     if(sem[key]){sem[key]--;out='余 '+sem[key]}else{waiting[i]=true;pool.push(i);out='阻塞'}
    }else if(pool.length){var w=pool.shift();waiting[w]=false;out='唤醒 P'+(w+1)}
    else{sem[key]++;out='余 '+sem[key]}
    trace.push(['P'+(i+1),op+'('+key+')',out])
   })
  }
  var blocked=waiting.filter(Boolean).length;
  add('逐条执行','轮转 '+round+' 轮',trace,'直接把归还的许可交给队首等待者，被唤醒者不用重复执行 P。');
  add('查看结束状态',blocked?'等待中的进程还需要其他人发出 V。':'本轮指令均已执行。',state(),'这里只执行给定的一轮指令，不对临界区业务逻辑作正确性证明。');
  return done((blocked?blocked+' 个进程仍在等待':'全部执行完毕')+' · '+names.map(x=>x+'='+sem[x]).join(' '))
 }
 if(c.type==='calc'){
  requireThat(lines.length===1);
  var [a,b,h]=nums(lines[0],k==='single'||k==='tlb'?3:2,k!=='index'&&k!=='reloc'),value,expr;
  if(k==='single'){value=fmt(a+b+Math.max(a,h)+b+h)+' μs';expr=a+' + '+b+' + max('+a+', '+h+') + '+b+' + '+h}
  if(k==='tlb'){requireThat(h<=100,'命中率请输入 0 到 100。');value=fmt(a+b+b*(1-h/100))+' μs';expr=a+' + '+b+' + '+b+' × '+(100-h)+'%'}
  if(k==='ratio'){requireThat(b>0,'运行时间必须大于 0。');value=fmt(1+a/b);expr='1 + '+a+' ÷ '+b}
  if(k==='reloc'){value=String(a+b);expr=a+' + '+b}
  if(k==='index'){requireThat(a>=b&&b>0&&a<=65536,'请检查块大小（不超过 65536 字节）和块号字节数。');var n=Math.floor(a/b);value=fmt(n*n*a/1048576)+' MB';expr=n+'² × '+a+' ÷ 1024²';add('一块能放多少个号码？',a+' ÷ '+b+' 取整',[['块大小','每个块号','个数'],[a,b,n]],points[k].body)}
  add('代入数据',expr+' = '+value,[['输入','输出'],[lines[0],value]],points[k].tip);return done(value)
 }
 var scene=osScenes[k],result=scene[d.mode+2],pt=points[k];
 add('观察条件',m,[['条件','结果'],[m,result]],pt.body);
 add('换一个条件',scene[1-d.mode],[['第一种','第二种'],[scene[2],scene[3]]],pt.tip);
 return done(result)
}
