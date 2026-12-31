// Note IDs are scoped to the current subject's store. Both ends are committed together.
function nbScope(n){
 return {'q-':'question','v-':'paper','s-':'subject'}[n.id.slice(0,2)]||'other'
}
function nbScopeBar(){
 var volumes='';
 for(var i=1;i<=numVolumes;i++)volumes+='<option value="'+i+'">'+esc(volumeName(i))+'</option>';
 return '<div class="nbCreate">'+btn('nbOpen:s-'+courseId,aiIcon('GraduationCap')+'整科笔记')+
 '<select id="nbVolume" aria-label="选择试卷">'+volumes+'</select>'+btn('nbVolumeOpen',aiIcon('NotebookTabs')+'整卷笔记')+'</div>'+
 '<div class="nbScopes">'+[['all','全部范围'],['question','单题'],['paper','整卷'],['subject','整科'],['linked','有关联']].map(function(t){
  return btn('nbScope:'+t[0],t[1],(page.scope||'all')===t[0]?'active':'')
 }).join('')+'</div>'
}
function nbRelated(n){
 var seen=new Set([n.id]),rows=[n];
 for(var i=0;i<rows.length;i++)rows[i].links.forEach(function(id){
  if(!seen.has(id)&&nbEntries.has(id)){seen.add(id);rows.push(nbEntries.get(id))}
 });
 return rows
}
function nbConnections(){
 var e=nbEdit,n=e.note,group=nbRelated(n),others=group.slice(1);
 e.related=others;
 e.options=Array.from(nbEntries.values()).filter(function(o){return o.id!==n.id&&!n.links.includes(o.id)}).sort(function(a,b){return b.time-a.time});
 el('nbLinks').innerHTML='<div class="nbRelHead"><b>'+aiIcon('Layers3')+'关联笔记'+(others.length?' · '+others.length:'')+'</b>'+
 (others.length?btn('nbGroup',aiIcon('Download')+'合并导出 '+group.length+' 篇'):'')+'</div>'+
 (others.length?'<details class="nbGroup"><summary>一起复习 · 查看关联内容</summary>'+others.map(function(o,i){
  return '<section><b>'+esc(nbTitle(o))+'</b><small>'+esc(nbOrigin(o))+'</small><div class="aiAnswer">'+aiFormat(o.body)+'</div>'+
   o.clips.map(function(c){return '<details><summary>'+esc(c.title)+'</summary><div class="aiAnswer">'+aiFormat(c.a)+'</div></details>'}).join('')+nbImages(o,false)+
   (n.links.includes(o.id)?btn('nbDetach:'+i,'解除关联','nbDanger'):'<small>间接关联</small>')+'</section>'
 }).join('')+'</details>':'')+
 (e.options.length?'<div class="nbPair"><select id="nbTarget" aria-label="要关联的笔记">'+e.options.map(function(o,i){
  return '<option value="'+i+'">'+esc(nbOrigin(o)+' · '+nbTitle(o))+'</option>'
 }).join('')+'</select>'+btn('nbConnect','添加关联')+'</div>':'<small>'+(others.length?'已关联本学科的其他笔记':'再写一篇笔记，就可以把它们关联起来。')+'</small>')
}
function nbRelationAction(op,arg,b){
 if(op==='nbScope'){
  page.scope=arg;document.querySelectorAll('.nbScopes button').forEach(function(x){x.classList.toggle('active',x===b)});nbList();return true
 }
 if(op==='nbVolumeOpen'){var id='v-'+el('nbVolume').value;nbReady.then(function(){if(b.isConnected)nbOpen(id)});return true}
 var e=nbEdit;if(!e)return false;
 var n=e.note;
 if(op==='nbGroup'){nbExport(nbRelated(n));return true}
 if(op==='nbConnect'||op==='nbDetach'){
  var add=op==='nbConnect',other=add?e.options[+el('nbTarget').value]:e.related[+arg];
  if(!other||other===n||n.links.includes(other.id)===add)return true;
  if(add){n.links.push(other.id);other.links.push(n.id)}
  else {
   n.links=n.links.filter(function(v){return v!==other.id});other.links=other.links.filter(function(v){return v!==n.id})
  }
  e.changed.add(other);nbConnections();nbCommit();return true
 }
 if(op==='nbDropInk'){
  aiConfirm(b,function(){n.drawings.splice(+arg,1);nbDrawings();nbCommit()});return true
 }
 return false
}
function nbImages(n,edit){
 return n.drawings.map(function(d,i){
  return '<details class="nbSketch"'+(edit&&i===0?' open':'')+'><summary>'+aiIcon('PencilLine')+'手写圈画 · '+esc(noteDate(d))+'</summary>'+
    d.parts.map(function(x){return '<figure><figcaption>'+esc(x.name)+'</figcaption><img alt="'+esc(x.name)+'的圈画" src="'+esc(x.img)+'"></figure>'}).join('')+
    (edit?btn('nbDropInk:'+i,'移除此圈画','nbDanger'):'')+'</details>'
 }).join('')
}
function nbDrawings(){el('nbDrawings').innerHTML=nbImages(nbEdit.note,true)}
function nbCollect(id,text,parts){
 nbReady.then(function(){
  if(nbEdit||!B[id])return;
  nbOpen('q-'+id,null,true);
  var e=nbEdit,n=e.note,added=false;
  if(text&&!n.body.includes(text)){n.body+=(n.body?'\n\n':'')+text;el('nbText').value=n.body;el('nbLength').textContent=n.body.length+' 字';added=true}
  if(parts&&parts.length&&!n.drawings.some(function(d){return JSON.stringify(d.parts)===JSON.stringify(parts)})){
   n.drawings.unshift({time:Date.now(),parts:parts});nbDrawings();added=true
  }
  el('nbPreview').innerHTML=aiFormat(n.body);
  if(!added)return toast('这份摘录已经在本题笔记中');
  nbCommit();e.pending.then(function(){if(!e.error&&nbEdit===e)toast('已存入本题笔记')})
 })
}
function nbExtraText(n){
 return [n.links.length?'关联笔记　'+n.links.map(function(id){var x=nbEntries.get(id);return x?nbTitle(x):''}).join('、'):'',
  n.drawings.length?'手写圈画共 '+n.drawings.length+' 份，图片保存在应用内。':''].filter(Boolean).join('\n')
}
