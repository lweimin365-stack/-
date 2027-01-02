// Keep the paper and answer keys immutable. Each run owns a permutation of question IDs
// and, for single-choice questions, a display position → source position mapping.
function practiceDefaults(){
 var p=progress.practice||{};
 return {random:!!p.random,options:!!p.options,types:['group','shuffle'].includes(p.types)?p.types:'mixed',filter:[]}
}
function practiceShuffle(a){
 var old=a.slice();
 for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}
 if(a.length>1&&a.every(function(x,i){return x===old[i]}))a.push(a.shift());
 return a
}
function orderedQuestions(pool,opt){
 var list=pool.filter(function(id){return !opt.filter.length||opt.filter.includes(B[id].k)});
 function order(a){return opt.random?practiceShuffle(a):a}
 if(opt.types==='mixed')return order(list);
 var groups=new Map();
 list.forEach(function(id){
  var k=B[id].k;
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(id)
 });
 var keys=Array.from(groups.keys());
 if(opt.types==='shuffle')practiceShuffle(keys);
 return keys.reduce(function(a,k){return a.concat(order(groups.get(k)))},[])
}
function optionMapFor(list,opt){
 var map={};
 if(opt.options)list.forEach(function(id){
  var q=B[id];
  // Do not change true/false semantics or the meaning of position-dependent answers.
  if((q.k===1||isIoT&&q.k===6)&&q.choices.length>=2&&q.choices.length<=8&&!q.choices.some(function(c){return /以上|上述|前[两二三]项|[A-D]\s*[、和与及或＋+]\s*[A-D].*(均|都|全|对|错|正确|错误)/.test(c)}))
   map[id]=practiceShuffle(q.choices.map(function(_,i){return i}))
 });
 return map
}
function openQuiz(list,i,saved,whole){
 if(!list||!list[i])return;
 var pool=(saved&&saved.pool||list).slice(),opt=saved&&saved.settings||practiceDefaults();
 if(saved&&!saved.settings)opt={random:false,options:false,types:'mixed',filter:[]};
 var ordered=saved?list.slice():orderedQuestions(pool,opt);
 var pos=saved?i:whole?0:ordered.indexOf(list[i]);
 if(!whole&&!saved&&(opt.random||opt.types==='shuffle')){
  ordered.unshift(ordered.splice(pos,1)[0]);pos=0
 }
 goto({name:'quiz',pool:pool,list:ordered,pos:pos,settings:opt,optionMap:saved&&saved.optionMap||optionMapFor(ordered,opt),showNotes:false})
}
function screenLetter(q,letter){
 var map=page.optionMap[q.id];
 var abc='ABCDEFGH';return map&&letter?letter.split('').map(function(x){return abc[map.indexOf(abc.indexOf(x))]}).sort().join(''):letter
}
function optionLegend(q){
 var map=page.optionMap[q.id];
 if(!map)return '';
 return '<div class="practiceKey"><strong>本次正确选项 '+screenLetter(q,q.ans)+'</strong>（原题 '+q.ans+'）<br>下方解析和 AI 讲解沿用原题字母。<br>'+map.map(function(v,i){return 'ABCDEFGH'[i]+' → 原'+'ABCDEFGH'[v]}).join('　')+'</div>'
}
function practiceEntry(){
 var o=practiceDefaults();
 return btn('practiceSettings',aiIcon('Settings2')+'刷题设置<span>'+practiceLabel(o)+(o.options?' · 选项乱序':'')+'</span>'+ic('right'),'practiceEntry')
}
function practiceLabel(o){return o.types==='shuffle'?(o.random?'题型与题目乱序':'题型乱序'):o.types==='group'?(o.random?'组内乱序':'按题型'):(o.random?'乱序':'正序')}
function practiceTools(){
 var o=page.settings;
 return '<div class="practiceTools">'+btn('practiceSettings',aiIcon('Settings2')+'题型与顺序','practiceSet')+
 btn('practiceOrder',aiIcon(o.random?'Shuffle':'ListOrdered')+(o.random?'乱序':'正序'),'practiceToggle','切换正序和乱序')+
 btn('practiceNotes',aiIcon('NotebookTabs')+'<span>显示笔记</span>','practiceView')+'</div>'+
 (o.options||o.filter.length?'<div class="practiceHint">'+(o.options?(page.optionMap[question().id]?'选项已打乱':'本题保留原选项顺序'):'')+(o.filter.length?(o.options?' · ':'')+'已选 '+o.filter.length+' 种题型':'')+'</div>':'')
}
function practiceNotes(){
 if(page.name!=='quiz'||!el('practiceNotes'))return;
 var id=question().id,n=nbEntries.get('q-'+id),box=el('practiceNotes'),b=content.querySelector('.practiceView');
 var visible=!!page.showNotes||page.inkShown===id;
 b.setAttribute('aria-pressed',String(visible));
 b.querySelector('span').textContent=visible?'隐藏笔记':'显示笔记';
 box.hidden=!visible||!n;
 box.innerHTML=box.hidden?'':'<div class="line"><strong>'+esc(n.title||'本题笔记')+'</strong>'+nbLink(n.id)+'</div><div class="aiAnswer">'+aiFormat(n.body)+'</div>'+nbImages(n,false)+
 n.clips.map(function(c){return '<details><summary>'+esc(c.title)+'</summary><div class="aiAnswer">'+aiFormat(c.a)+'</div></details>'}).join('')
}
function practiceSettings(){
 var quiz=page.name==='quiz',o=quiz?page.settings:practiceDefaults(),pool=quiz?page.pool:ids;
 var counts=new Map();
 pool.forEach(function(id){var k=B[id].k;counts.set(k,(counts.get(k)||0)+1)});
 function pick(name,value,label,checked,radio){
  return '<label><input type="'+(radio?'radio':'checkbox')+'" name="'+name+'" value="'+value+'"'+(checked?' checked':'')+'><span>'+esc(label)+'</span></label>'
 }
 var kinds=Array.from(counts.keys()).map(function(k){
  return pick('practiceKind',k,types[k]+' · '+counts.get(k),!o.filter.length||o.filter.includes(k))
 }).join('');
 modal.innerHTML='<div role="dialog" aria-modal="true" aria-label="刷题设置" class="practiceDialog"><div class="line"><h3>刷题设置</h3>'+btn('practiceCancel',ic('close'),'','关闭')+'</div>'+
 '<fieldset><legend>题目顺序</legend>'+pick('practiceOrder','forward','正序',!o.random,true)+pick('practiceOrder','random','乱序',o.random,true)+'</fieldset>'+
 '<fieldset><legend>选项顺序</legend>'+pick('practiceOptions','yes',isIoT?'单选和多选题选项乱序':'单选题选项乱序',o.options)+'<small>判断题和含“以上”等位置提示的选项保持原序。</small></fieldset>'+
 '<fieldset><legend>题型顺序</legend>'+pick('practiceTypes','mixed','不分组',o.types==='mixed',true)+pick('practiceTypes','group','同类集中',o.types==='group',true)+pick('practiceTypes','shuffle','题型乱序',o.types==='shuffle',true)+'<small>选「题型乱序」会打乱各组出场顺序。组内按上方的题目顺序出题。</small></fieldset>'+
 (quiz?'<fieldset><legend>本组练哪些题型</legend><div class="practiceKinds">'+kinds+'</div>'+btn('practiceAll','全选','linkBtn')+btn('practiceNone','清空','linkBtn')+'</fieldset>':'')+
 '<p class="faint">'+(quiz?'调整题序或范围会从这组第 1 题开始，保留答题记录。题型筛选仅对本组生效。':'各科分别保存顺序偏好。进入练习后可选本组题型。')+'</p>'+
 '<div id="practiceError" role="status"></div>'+btn('practiceApply',quiz?'应用到本组':'保存设置','primary full')+'</div>';
 modal.hidden=false;modal.firstChild.scrollTop=0;
 modal.firstChild.onchange=function(){if(el('practiceError'))el('practiceError').textContent=''}
}
function applyPractice(o){
 var quiz=page.name==='quiz',prev=quiz?page.settings:practiceDefaults();
 progress.practice={random:o.random,types:o.types,options:o.options};
 modal.hidden=true;
 if(!quiz){save();draw(window.scrollY);toast('已保存刷题设置');return}
 var reorder=prev.random!==o.random||prev.types!==o.types||prev.filter.join()!==o.filter.join();
 page.settings=o;
 if(reorder){page.list=orderedQuestions(page.pool,o);page.pos=0}
 if(prev.options!==o.options||reorder)page.optionMap=optionMapFor(page.list,o);
 if(!reorder&&shown){
  var q=question();
  page.returnState={shown:true,choice:choice,open:!!content.querySelector('details[open]'),cls:el('status').className,stamp:el('stamp').textContent,
   status:choice&&choice!==q.ans?'正确选项是 '+screenLetter(q,q.ans)+'，已收进错题本。':el('status').textContent}
 }
 draw(0);toast('已应用设置 · 共 '+page.list.length+' 题')
}
function practiceAction(op,arg){
 if(!op.startsWith('practice'))return false;
 if(op==='practiceSettings')practiceSettings();
 if(op==='practiceCancel')modal.hidden=true;
 if(op==='practiceAll'||op==='practiceNone')modal.querySelectorAll('[name=practiceKind]').forEach(function(n){n.checked=op==='practiceAll'});
 if(op==='practiceApply'){
  var all=modal.querySelectorAll('[name=practiceKind]'),checked=Array.from(all).filter(function(n){return n.checked});
  if(all.length&&!checked.length){el('practiceError').textContent='请至少选一种题型。';return true}
  applyPractice({random:modal.querySelector('[name=practiceOrder]:checked').value==='random',options:modal.querySelector('[name=practiceOptions]').checked,
   types:modal.querySelector('[name=practiceTypes]:checked').value,filter:checked.length===all.length?[]:checked.map(function(n){return +n.value})})
 }
 if(op==='practiceOrder'){
  var o=page.settings;
  applyPractice({random:!o.random,types:o.types,options:o.options,filter:o.filter})
 }
 if(op==='practiceNotes'){
  var id=question().id,show=!(page.showNotes||page.inkShown===id);
  if(!show)ink.close();
  page.inkShown='';page.showNotes=show;practiceNotes();ink.repaint(id);
  if(show&&el('practiceNotes').hidden&&!content.querySelector('.inkGlass path'))toast('本题还没有笔记或可见批注')
 }
 return true
}
