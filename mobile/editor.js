var sqlBundle=/*SQL_ASSETS*/,sqlExamples=/*SQL_EXAMPLES*/;
function sqlLink(title){
 return btn('sqlOpen',aiIcon('PencilLine')+'<span>'+esc(title||'SQL 编辑器')+'</span>'+aiIcon('ChevronRight'),'sqlLink')
}
function sqlStart(p){
 var item=p&&p.view==='setup'?experiments[p.lesson].variants[p.index]:null;
 var token=item?item.token:p&&p.r&&p.r.lesson?experiments[p.r.lesson].variants[p.r.index].token:'';
 var ex=sqlExamples[token],title=ex?(p.view==='setup'?experiments[p.lesson].title:p.r.title):'学生成绩';
 var init=sqlExamples['tuple.0'].init,code='SELECT 姓名, 班, 分数\nFROM 成绩\nWHERE 分数 >= 80\nORDER BY 分数 DESC;';
 if(ex){
  init=ex.init;code=ex.seq.slice(1).reduce(function(out,pair){return out.concat(pair)},[]).filter(Boolean).map(function(x){return x.trim().replace(/;?$/,';')}).join('\n\n')
 }else if(p&&p.view==='sim'&&p.type==='sql'){
  var v=simSQL(p.d);title='成绩筛选';token='scores.'+v.steps[2].code.replace(/\s/g,'');
  init=['CREATE TABLE 成绩(姓名 TEXT, 班级 TEXT, 分数 INTEGER)','INSERT INTO 成绩 VALUES '+v.steps[0].table.slice(1).map(function(row){return "('"+row[0]+"','"+row[1]+"',"+Number(row[2])+")"}).join(',')];
  code=v.steps[2].code+';'
 }
 var key='sql.draft.'+(token||'home'),draft='';
 try{draft=localStorage.getItem(key)||''}catch(e){}
 labGo({view:'sql',qid:p&&p.qid||'',title:title,init:init,initial:code,code:draft||code,key:key,history:[],worker:null})
}
function sqlBody(p){
 el('labBody').innerHTML='<div class="sqlTitle"><b>'+esc(p.title)+'</b><span>SQLite · 本次实验</span></div>'+
 '<details class="sqlTables"><summary>数据表与字段</summary><div id="sqlSchema"></div></details>'+
 '<label class="sqlLine" for="sqlInput">SQL'+btn('sqlExample',aiIcon('FileText')+'恢复示例','labLink')+'</label>'+
 '<textarea id="sqlInput" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="SQL 代码" maxlength="30000" rows="7">'+esc(p.code)+'</textarea>'+
 '<div class="sqlKeys">'+['SELECT ','FROM ','WHERE ','GROUP BY ','ORDER BY ','*','=',"'",'(',')',',',';'].map(function(k,i){return btn('sqlKey:'+i,esc(k),'sqlKey')}).join('')+'</div>'+
 '<div class="sqlRun">'+btn('sqlRun',aiIcon('Play')+'运行','primary')+btn('sqlStop',aiIcon('Square')+'停止','labLink')+btn('sqlReset',aiIcon('RotateCcw')+'重置数据','labLink')+'</div>'+
 '<div id="sqlState" role="status"></div><div id="sqlOutput"></div><details class="sqlHistory"><summary>本次运行记录</summary><div id="sqlHistory"></div></details>';
 var editor=el('sqlInput');
 editor.oninput=function(){p.code=this.value;try{localStorage.setItem(p.key,p.code)}catch(e){}};
 editor.onkeydown=function(e){if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();sqlRun(p)}};
 sqlBoot(p)
}
function sqlStatus(p,status,busy,stop){
 if(labPage!==p)return;
 p.busy=busy;el('sqlState').textContent=status;
 labLayer.querySelector('[data-action="sqlRun"]').disabled=busy;
 labLayer.querySelector('[data-action="sqlStop"]').hidden=!stop;
 labLayer.querySelector('[data-action="sqlReset"]').disabled=busy
}
function sqlClose(p){
 if(!p)return;
 clearTimeout(p.timeout);
 if(p.worker){p.worker.terminate();p.worker=null}
 if(p.url){URL.revokeObjectURL(p.url);p.url=null}
}
function sqlError(p,err){
 var code=String(err),msg=/no such column/i.test(code)?'找不到字段，请核对列名和别名。':/no such table/i.test(code)?'找不到这张表，请先核对表名。':/syntax error|incomplete input/i.test(code)?'语法有误，请检查关键字、引号、逗号或括号。':/constraint failed/i.test(code)?'数据违反了约束，请检查主码、外码和取值范围。':/already exists/i.test(code)?'这个表或视图已经存在，可以重置数据再试。':'运行失败';
 el('sqlOutput').innerHTML='<div class="sqlErr"><b>'+msg+'</b><pre>'+esc(code)+'</pre></div>'
}
function sqlBoot(p,after){
 sqlClose(p);
 sqlStatus(p,'载入本地数据库…',true,false);
 try{
  var bytes=function(base){return Uint8Array.from(atob(base),function(ch){return ch.charCodeAt(0)})};
  p.url=URL.createObjectURL(new Blob([bytes(sqlBundle.worker)],{type:'text/javascript'}));
  var work=p.worker=new Worker(p.url);
  function fail(reason){if(p.worker!==work||labPage!==p)return;sqlClose(p);sqlStatus(p,'数据库未就绪',true,false);sqlError(p,reason)}
  work.onerror=function(e){fail(e.message||'请更新系统 WebView 后重新进入。')};
  work.onmessage=function(e){
   if(labPage!==p||p.worker!==work)return;
   clearTimeout(p.timeout);
   var data=e.data;
   if(data.error){
    if(data.init){fail(data.error);return}
    sqlError(p,data.error);sqlBoot(p,'本次更改已撤销');return
   }
   p.state=data.state;
   el('sqlSchema').innerHTML=data.schema.map(function(row,i){return btn('sqlTable:'+i,aiIcon('Table2')+esc(row[0]),'labLink')+'<pre>'+esc(row[1]||'')+'</pre>'}).join('')||'当前没有数据表';
   p.schema=data.schema;
   if(data.ready){sqlStatus(p,after||'就绪 · '+data.schema.length+' 张表或视图',false,false);return}
   p.history.unshift(p.running);p.history=p.history.slice(0,12);
   el('sqlHistory').innerHTML=p.history.map(function(s,i){return btn('sqlRestore:'+i,aiIcon('History')+esc(clipWords(s,85)),'sqlPast')}).join('');
   sqlStatus(p,'完成 '+data.results.length+' 条语句 · '+data.ms+' ms',false,false);
   el('sqlOutput').innerHTML=data.results.map(function(item,i){
    var info=item.names.length?(item.limited?'仅显示前 ':'')+item.rows.length+' 行':item.affected==null?'执行成功':'影响 '+item.affected+' 行';
    return '<section class="sqlSection"><b>结果 '+(i+1)+'　'+info+'</b>'+
     (item.names.length?labTable([item.names].concat(item.rows.map(function(r){return r.map(function(v){return v==null?'NULL':v})}))):'')+
     '<details><summary>运行语句</summary><pre>'+esc(item.sql)+'</pre></details></section>'
   }).join('');
   el('sqlOutput').firstElementChild.scrollIntoView({block:'nearest'})
  };
  p.timeout=setTimeout(function(){fail('初始化超时，请重新打开实验。')},12000);
  work.postMessage({init:p.init,engine:bytes(sqlBundle.wasm),state:p.state})
 }catch(e){sqlClose(p);sqlStatus(p,'数据库未就绪',true,false);sqlError(p,e.message)}
}
function sqlRun(p,code){
 if(p.busy||!p.worker)return;
 var editor=el('sqlInput'),selection=editor.value.slice(editor.selectionStart,editor.selectionEnd).trim();
 p.running=code||selection||editor.value;
 if(!p.running.trim()){toast('请输入 SQL 语句');return}
 el('sqlOutput').textContent='';editor.blur();
 sqlStatus(p,selection&&!code?'运行选中语句…':'正在执行…',true,true);
 p.timeout=setTimeout(function(){if(p===labPage)sqlBoot(p,'运行超时，已撤销本次更改')},5000);
 p.worker.postMessage({code:p.running})
}
function sqlAction(a,b){
 var p=labPage,op=a[0],i=+a[1];
 if(!op.startsWith('sql'))return false;
 if(op==='sqlOpen'){sqlStart(p);return true}
 var ed=el('sqlInput');
 if(op==='sqlKey'){ed.setRangeText(b.textContent,ed.selectionStart,ed.selectionEnd,'end');ed.focus();ed.oninput()}
 if(op==='sqlRun')sqlRun(p);
 if(op==='sqlTable')sqlRun(p,'SELECT * FROM "'+p.schema[i][0].replace(/"/g,'""')+'" LIMIT 100;');
 if(op==='sqlStop')sqlBoot(p,'已停止，保留上次成功的结果');
 if(op==='sqlReset'){
  if(!p.reset){p.reset=true;b.innerHTML=aiIcon('Check')+'确认重置';p.resetTimer=setTimeout(function(){p.reset=false;b.innerHTML=aiIcon('RotateCcw')+'重置数据'},3500)}
  else{clearTimeout(p.resetTimer);p.reset=false;b.innerHTML=aiIcon('RotateCcw')+'重置数据';p.state=null;el('sqlOutput').textContent='';sqlBoot(p,'数据已重置')}
 }
 if(op==='sqlRestore'||op==='sqlExample'){ed.value=op==='sqlRestore'?p.history[i]:p.initial;ed.oninput();ed.scrollIntoView({block:'center'})}
 return true
}
