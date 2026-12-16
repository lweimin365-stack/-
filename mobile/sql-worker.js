var library,db;
function table(stmt,quota){
 var names=stmt.getColumnNames(),rows=[],limited=false;
 while(stmt.step()){
  if(rows.length===200||--quota.left<0){limited=true;break}
  rows.push(stmt.get().map(function(v){
   if(v===null)return null;
   if(v instanceof Uint8Array)return '二进制 · '+v.length+' 字节';
   var value=String(v);
   return value.length>1024?value.slice(0,1024)+'…':value
  }))
 }
 return {names:names,rows:rows,limited:limited}
}
function schema(){
 var x=db.exec("SELECT name,sql FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY name LIMIT 40");
 return x.length?x[0].values:[]
}
function snapshot(){
 var state=db.export();
 if(state.length>4194304)throw Error('实验数据库超过 4 MB');
 db.run('PRAGMA foreign_keys=ON');return state
}
self.onmessage=async function(e){
 var msg=e.data;
 try{
  if(msg.init){
   library=await initSqlJs({wasmBinary:msg.engine});
   db=new library.Database(msg.state||undefined);
   db.run('PRAGMA foreign_keys=ON');
   if(!msg.state)msg.init.forEach(function(sql){db.run(sql)});
   self.postMessage({ready:true,state:snapshot(),schema:schema()});return
  }
  var results=[],quota={left:500},started=performance.now(),n=0;
  for(var stmt of db.iterateStatements(msg.code)){
   if(++n>40)throw Error('一次最多运行 40 条语句');
   var source=stmt.getSQL(),result=table(stmt,quota);
   result.sql=source.slice(0,500);
   if(!result.names.length)result.affected=/^\s*(?:insert|update|delete|replace)\b/i.test(source)?db.getRowsModified():null;
   results.push(result)
  }
  if(!n)throw Error('请先输入一条 SQL 语句');
  var state=snapshot();
  self.postMessage({results:results,schema:schema(),state:state,ms:Math.round(performance.now()-started)})
 }catch(err){self.postMessage({error:String(err.message||err).slice(0,750),init:!!msg.init})}
}
