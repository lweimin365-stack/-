var simScenes={sql:['成绩筛选','filter'],key:['求候选码','close'],lock:['死锁推演','dead']};
function simLinks(k,qid){
 var pt=points[k],pick=pt&&(pt.ch===7?'lock':pt.ch===5||k==='key'?'key':pt.ch===2||pt.ch===4?'sql':'');
 var choices=pick?[pick]:Object.keys(simScenes);
 return '<div class="simLinks"><b>'+aiIcon('Microscope')+'动手仿真'+(k?' · 另举一例':'')+'</b><div>'+choices.map(function(t){
  return btn('simOpen:'+t+':'+(qid||''),simScenes[t][0]+aiIcon('ChevronRight'))
 }).join('')+'</div></div>'
}
function simInit(t){
 if(t==='sql')return {scores:[92,68,81,59],limit:80,having:false,inclusive:true,stage:2};
 if(t==='key')return {attrs:'A',rules:[true,true,true,false],stage:2};
 return {actions:[]}
}
function simOpen(t,qid,state,replace){
 labGo({view:'sim',type:t,qid:qid||'',d:state?JSON.parse(JSON.stringify(state)):simInit(t)},replace)
}
function simStep(name,code,table,note){return {name:name,code:code,table:table,note:note}}
function simSQL(d){
 var rows=d.scores.map(function(v,i){return [['小雨','小林','阿宁','小周'][i],i<2?'一班':'二班',String(v)]});
 var op=d.inclusive?'>=':'>',cond=op+' '+d.limit;
 function keep(v){return d.inclusive?v>=d.limit:v>d.limit}
 function group(list){
  return ['一班','二班'].map(function(c){
   var g=list.filter(function(r){return r[1]===c});
   if(!g.length)return null;
   return [c,String(g.length),(g.reduce(function(s,r){return s+Number(r[2])},0)/g.length).toFixed(1)]
  }).filter(Boolean)
 }
 var h1=['姓名','班级','分数'],h2=['班级','人数','平均分'];
 var where=rows.filter(function(a){return keep(+a[2])}),all=group(rows),pre=group(where),post=all.filter(function(a){return keep(+a[2])});
 var pick=d.having?post:pre,mode='本机推演';
 if(window.StudyLab&&window.StudyLab.grades)try{
  var real=JSON.parse(window.StudyLab.grades(JSON.stringify(d.scores),d.limit,d.having,d.inclusive));
  if(Array.isArray(real)){pick=real;mode='SQLite 执行'}
 }catch(e){}
 var sql='SELECT 班级, COUNT(*), AVG(分数)\nFROM 成绩\n'+(d.having?'GROUP BY 班级\nHAVING AVG(分数) '+cond:'WHERE 分数 '+cond+'\nGROUP BY 班级')+'\nORDER BY 班级';
 var steps=[
  simStep('原始成绩','SELECT * FROM 成绩',[h1].concat(rows),'每行是一个学生。一班有小雨和小林，二班有阿宁和小周。'),
  d.having?simStep('先算班级平均分','SELECT 班级, COUNT(*), AVG(分数)\nFROM 成绩 GROUP BY 班级',[h2].concat(all),'GROUP BY 像让同班同学站在一起。现在每一行代表一个班，所有学生都参与本班的平均分计算。'):
  simStep('先筛掉个人成绩','SELECT * FROM 成绩\nWHERE 分数 '+cond,[h1].concat(where),'WHERE 逐个看学生，留下 '+where.length+' 人。没有留下任何人的班级不会出现在分组结果里。'),
  simStep('最终结果',sql,[h2].concat(pick),d.having?'HAVING 检查整个班的平均分。通过的班里，个人分数仍可以低于门槛。':'只拿留下的学生算平均分。这里算出来的可能比原来全班的平均分高。')
 ];
 return {steps:steps,mode:mode,label:(d.having?'HAVING 班均分 ':'WHERE 个人分 ')+cond,summary:'最终保留 '+pick.length+' 个班',extra:'<h3>同一张表，换个条件</h3><p>'+(d.having?'先用 WHERE 筛个人':'改用 HAVING 筛班均分')+'，结果如下。</p>'+labTable([h2].concat(d.having?pre:post))+'<p>两种写法'+(JSON.stringify(pre)===JSON.stringify(post)?'这次结果一样。试试改低一个人的分数，再看分组人数。':'得到了不同结果。比较人数和平均分，想想谁参与了计算。')+'</p>'}
}
var simRules=[['A','B'],['B','C'],['AC','D'],['D','A']];
function simKey(d){
 var rules=simRules.filter(function(a,i){return d.rules[i]});
 function name(x){return x||'∅'}
 function rule(a){return a[0]+' → '+a[1]}
 function close(seed,log){
  var have=seed,prev;
  do{
   prev=have;
   rules.forEach(function(a){
    if(!have.includes(a[1])&&Array.from(a[0]).every(function(c){return have.includes(c)})){
     have=(have+a[1]).split('').sort().join('');
     if(log)log.push([rule(a),a[1],have])
    }
   })
  }while(have!==prev);
  return have
 }
 var attrs=d.attrs,log=[],result=close(attrs,log),full=result==='ABCD',missing='ABCD'.split('').filter(function(c){return !result.includes(c)}).join('');
 var checks=Array.from(attrs).map(function(c){
  var x=close(attrs.replace(c,''));return ['删 '+c,name(x),x==='ABCD'?'仍能推出全部':'缺少属性']
 });
 var extra=checks.filter(function(a){return a[2]==='仍能推出全部'}),answer=!full?'不是超码':extra.length?'是超码，但不是候选码':'是候选码';
 var note=!full?'还缺 '+missing+'。推不出全部属性，就不能唯一确定整行。':extra.length?extra[0][0]+' 后仍能推出全部属性，原组合里有多余的属性。':'它能推出全部属性。删掉其中任一个都不再满足要求，所以是最小的超码，也叫候选码。';
 var deps=rules.map(rule).join('，')||'没有依赖';
 return {label:'起点 '+name(attrs)+' · 闭包 '+name(result),mode:'闭包推演',summary:name(attrs)+' '+answer,steps:[
  simStep('已知条件','R(A, B, C, D)　起点 '+name(attrs),[['已知','推出']].concat(rules.length?rules:[['无','无']]),'A → B 表示知道 A 就能确定 B，AC 表示 A 和 C 需要同时具备。'),
  simStep('扩充闭包',deps,[['所用依赖','新增','已有属性']].concat(log.length?log:[['无新增','无',name(result)]]),'闭包就是从起点能推出来的所有属性，也包括起点自己。反复用规则，直到再也加不进新属性。'),
  simStep('检查最小性',name(attrs)+' 的闭包 = '+name(result)+'\n'+name(attrs)+' '+answer,[['尝试','新闭包','结果']].concat(checks.length?checks:[['空集','∅','没有可删属性']]),note)
 ]}
}
function simLock(d){
 var owners=['',''],waiting={T1:'',T2:''},steps=[],dead=false;
 function status(t){return waiting[t]?'等 '+waiting[t]:'可执行'}
 function state(title,action,hint){
  dead=!!(waiting.T1&&waiting.T2);
  var table=[['事务','持有排它锁','状态']].concat(['T1','T2'].map(function(t){return [t,owners.map(function(v,i){return v===t?'AB'[i]:''}).join('、').replace(/^、|、$/g,'')||'无',status(t)]}));
  steps.push(simStep(title,action,table,dead?'T1 等 T2，T2 也在等 T1，形成死锁。回滚其中一个事务，就能打破等待环。':hint))
 }
 state('初始状态','A、B 都空闲','把 A、B 想成两把不同的钥匙。排它锁表示一把钥匙同一时间只能交给一个人。');
 d.actions.forEach(function(a){
  var t=a[0],key=a[1],other=t==='T1'?'T2':'T1',i='AB'.indexOf(key);
  if(i===-1){
   waiting[t]='';owners=owners.map(function(v){return v===t?'':v});
   var wake=waiting[other];
   if(wake){owners['AB'.indexOf(wake)]=other;waiting[other]=''}
   state(t+' 回滚',t+' ROLLBACK',t+' 放弃本次操作，释放全部锁。'+(wake?other+' 获得了 '+wake+'，可以继续。':'下次可以重新申请。'))
  }else if(!owners[i]){
   owners[i]=t;state(t+' 拿到 '+key,t+' 申请 X('+key+')',key+' 空闲，'+t+' 拿到排它锁。另一个事务现在不能同时拿走它。')
  }else{
   waiting[t]=key;state(t+' 等待 '+other,t+' 申请 X('+key+')',key+' 已被 '+other+' 锁住。只有一方等待，暂时还没有形成死锁。')
  }
 });
 var graph=[waiting.T1?'T1 → T2':'',waiting.T2?'T2 → T1':''].filter(Boolean).join('　');
 return {steps:steps,owners:owners,waiting:waiting,dead:dead,graph:graph||'没有等待关系',mode:'排它锁模拟',label:d.actions.length+' 次操作 · '+(dead?'死锁':graph?'等待':'无等待'),summary:dead?'发生死锁':graph?'正在等待':'可以继续执行'}
}
function simResult(p){return p.type==='sql'?simSQL(p.d):p.type==='key'?simKey(p.d):simLock(p.d)}

function simButtons(values,op,test){
 return '<div class="simPins">'+values.map(function(name,i){
  var on=!!test(i);
  return btn(op+':'+i,(on?aiIcon('Check'):'')+esc(name),on?'on':'').replace('<button ','<button aria-pressed="'+on+'" ')
 }).join('')+'</div>'
}
function simLockUI(p,v){
 var d=p.d;
 function control(t,k,disabled){return btn('simTake:'+t+':'+k,k==='undo'?'回滚':'申请 '+k,k==='undo'?'withdraw':'').replace('<button ',disabled?'<button disabled ':'<button ')}
 return '<p>两笔事务 T1 和 T2 都需要 A、B 两把排它锁。谁在等谁？</p><div class="simLocks">'+['A','B'].map(function(key,i){
  return '<div>'+aiIcon('LockKeyhole')+'<strong>'+key+'</strong><span>'+(v.owners[i]||'空闲')+'</span></div>'
 }).join('')+'</div><div class="graph'+(v.dead?' dead':'')+'"><b>'+v.graph+'</b> · '+v.summary+'</div>'+
 ['T1','T2'].map(function(t){
  return '<div class="simTurn"><b>'+t+'</b>'+control(t,'A',v.waiting[t]||v.owners[0]===t)+control(t,'B',v.waiting[t]||v.owners[1]===t)+control(t,'undo',!v.waiting[t]&&!v.owners.includes(t))+'</div>'
 }).join('')+'<div class="simBar">'+btn('simCycle',aiIcon('Repeat2')+'重现死锁','labLink')+(d.actions.length?btn('simUndo',aiIcon('StepBack')+'撤销上一步','labLink'):'')+'</div>'
}
function simDraw(p){
 var body=el('labBody'),scroll=body.scrollTop,t=p.type,d=p.d,v=simResult(p);
 var top='<div class="simBar"><h3>'+simScenes[t][0]+'</h3>'+btn('simReset',aiIcon('RotateCcw')+'重置','labLink')+'</div>';
 if(t==='sql'){
  top+=sqlLink('用当前成绩运行 SQL')+'<p>改变及格线，一班还剩几个人参加统计？</p>'+
  '<div class="scoreBox">'+['小雨','小林','阿宁','小周'].map(function(a,i){
   return '<label>'+(i<2?'一班':'二班')+'<b>'+a+'</b><input id="simScore'+i+'" type="number" inputmode="numeric" min="0" max="100" value="'+d.scores[i]+'"></label>'
  }).join('')+'</div>'+simButtons(['WHERE 个人','HAVING 班均'], 'simGroup',function(i){return i===+d.having})+
  '<div class="simCtrl"><button class="op" data-action="simOp" aria-label="切换是否含等号">'+(d.inclusive?'≥':'&gt;')+'</button><input aria-label="分数门槛" id="simLimit" type="range" min="0" max="100" value="'+d.limit+'"><output id="simVal">'+d.limit+' 分</output></div>'
 }else if(t==='key'){
  top+='<p>R(A, B, C, D) 里，哪些属性可以唯一确定一行？</p><h4>从这些属性开始</h4>'+
  simButtons(Array.from('ABCD'),'simAttr',function(i){return d.attrs.includes('ABCD'[i])})+
  '<h4>成立的函数依赖</h4>'+simButtons(simRules.map(function(x){return x.join(' → ')}),'simRule',function(i){return d.rules[i]})+
  '<p class="savedText">A → B 表示知道 A 就能确定 B。AC 表示同时知道 A 和 C。</p>'
 }else top+=simLockUI(p,v);
 body.innerHTML='<div class="simPane">'+top+'<div id="simResult" aria-live="polite"></div>'+
 '<div class="simFoot">'+btn('simSave',aiIcon('Clapperboard')+'保存实验并生成回放','primary full')+'</div></div>';
 simRefresh(p,v);
 if(t==='sql'){
  el('simLimit').oninput=function(){d.limit=+this.value;el('simVal').textContent=d.limit+' 分';simRefresh(p)};
  body.querySelectorAll('.scoreBox input').forEach(function(input,i){
   input.oninput=function(){
    if(this.value==='')return;
    d.scores[i]=Math.min(100,Math.max(0,Math.round(+this.value)));if(+this.value!==d.scores[i])this.value=d.scores[i];simRefresh(p)
   };
   input.onblur=function(){this.value=d.scores[i]}
  })
 }
 body.scrollTop=scroll
}
function simRefresh(p,v){
 v=v||simResult(p);
 var lock=p.type==='lock',i=lock?v.steps.length-1:p.d.stage,s=v.steps[i];
 el('simResult').innerHTML=(!lock?'<div class="simVerdict"><small>'+esc(v.mode)+' · '+esc(v.label)+'</small><strong>'+esc(v.summary)+'</strong></div>'+
 '<div class="labTabs">'+(p.type==='sql'?['原表','中间过程','结果']:['已知','推导','验最小性']).map(function(text,j){return btn('simStep:'+j,(j+1)+' '+text,i===j?'on':'')}).join('')+'</div>':'')+
 '<div class="simStep"><h3>'+esc(s.name)+'</h3><pre>'+esc(s.code)+'</pre>'+labTable(s.table)+'<p>'+esc(s.note)+'</p></div>'+
 (v.extra&&i===2?v.extra:'')+(lock?'<ol>'+v.steps.slice(1).map(function(x){return '<li>'+esc(x.code)+'　'+esc(x.name)+'</li>'}).join('')+'</ol>':'')
}
function simRecord(p){
 var v=simResult(p),now=Date.now();
 return {id:now.toString(36)+'-'+Math.random().toString(36).slice(2),time:now,sim:p.type,k:simScenes[p.type][1],title:simScenes[p.type][0],qid:p.qid,label:v.label,mode:v.mode,summary:v.summary,steps:v.steps,settings:JSON.parse(JSON.stringify(p.d))}
}
function simInfo(r){
 return '<div class="labInfo"><small>'+labDate(r.time)+' · '+esc(r.mode)+'</small><h3>'+esc(r.summary)+'</h3>'+btn('simRetry',aiIcon('RefreshCw')+'按这次条件继续做','secondary full')+
 r.steps.map(function(s,i){return '<div class="labStep"><div class="labFilter"><b>'+esc(s.name)+'</b>'+btn('labStep:'+i,aiIcon('Play')+'定位','labLink')+'</div><pre>'+esc(s.code)+'</pre>'+labTable(s.table)+'<p>'+esc(s.note)+'</p></div>'}).join('')+
 btn('labSave',aiIcon('Download')+'导出 WebM 视频','subtle full')+'</div>'
}
function simAction(a,b){
 var op=a[0],i=+a[1],p=labPage,d=p&&p.d;
 if(!op.startsWith('sim'))return false;
 if(op==='simOpen'){simOpen(a[1],a[2]);return true}
 if(op==='simRetry'&&p.r.sim==='os'){osStart(p.r.qid,p.r.k,p.r.settings);return true}
 if(op==='simRetry'){simOpen(p.r.sim,p.qid,p.r.settings);return true}
 if(op==='simSave'){labRun();return true}
 if(op==='simReset')p.d=simInit(p.type);
 if(op==='simOp')d.inclusive=!d.inclusive;
 if(op==='simGroup')d.having=!!i;
 if(op==='simAttr'){
  var key='ABCD'[i];
  d.attrs=d.attrs.includes(key)?d.attrs.replace(key,''):(d.attrs+key).split('').sort().join('')
 }
 if(op==='simRule')d.rules[i]=!d.rules[i];
 if(op==='simStep'){d.stage=i;simRefresh(p);return true}
 if(op==='simCycle')d.actions=[['T1','A'],['T2','B'],['T1','B'],['T2','A']];
 if(op==='simUndo')d.actions.pop();
 if(op==='simTake'){
  if(d.actions.length>=16){toast('本次已操作 16 步，保存回放或撤销后再试');return true}
  d.actions.push([a[1],a[2]])
 }
 simDraw(p);return true
}
