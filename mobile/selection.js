// The checked excerpts belong to this question's draft. Keep unsubmitted notes and ink local.
var pickLayer=document.createElement('div'),picker=null;
pickLayer.id='pickLayer';pickLayer.hidden=true;document.body.appendChild(pickLayer);
function pickValid(st){return !!(st&&st.source.kind==='quiz'&&B[st.source.id])}
function pickKey(x){return x.title+'\n'+x.text}
function pickText(items){return items.map(function(x){return '【'+x.title+'】'+x.text}).join('\n')}
function pickSentences(text){
 // Keep decimal points, code blocks and multi-line TeX intact.
 var out=[],line='',end='';
 function flush(){if(line.trim())out.push(line.trim());line=''}
 String(text).replace(/\r\n?/g,'\n').split(/(\x60\x60\x60|\\\[|\\\]|\$\$|\\\(|\\\)|[。！？!?；]+[”’」』）】]?|\n)/).forEach(function(s){
  if(!s)return;
  if(end){line+=s;if(s===end){end='';if(s==='\x60\x60\x60'||s==='\\]'||s==='$$')flush()}return}
  var closing={'\x60\x60\x60':'\x60\x60\x60','\\[':'\\]','$$':'$$','\\(':'\\)'};
  if(Object.prototype.hasOwnProperty.call(closing,s)){end=closing[s];if(s!=='\\(')flush()}
  line+=s;if(/^[。！？!?；\n]/.test(s))flush()
 });
 flush();return out
}
function pickMarkup(text){
 if(/\\(?:\[|\()|\$\$|^\x60\x60\x60/.test(text))return '<span class="pickFormula">'+aiFormat(text,true)+'</span>';
 return '<span class="pickPhrase">'+esc(text)+'</span>'
}
function pickRows(st){
 var q=B[st.source.id],groups=[];
 function group(title,rows){
  var items=rows.filter(function(row){return row.text&&row.text.trim()});
  if(items.length)groups.push({title:title,items:items})
 }
 function lines(title,text){group(title,pickSentences(text).map(function(t){return {title:title,text:t}}))}
 lines('题干',q.stem);
 var map=page.name==='quiz'&&page.optionMap[q.id],letters=q.k===2?'√×':'ABCDEFGH';
 group('选项',q.choices.map(function(_,i){
  var j=map?map[i]:i;
  return {title:'选项 '+letters[i]+(map?'（原题 '+letters[j]+'）':''),text:q.choices[j]}
 }));
 var elx=document.createElement('div');elx.innerHTML=q.ex;
 elx.querySelectorAll('.sourceHeading,.studyHeading,.wideTip,script,style').forEach(function(n){n.remove()});
 var answer=elx.querySelector('.sourceAnswer');
 if(answer){lines(q.derived?'原卷说明':'原题库答案',aiText(answer.innerHTML));answer.remove()}
 lines('补充讲解',aiText(elx.innerHTML));
 if(q.g)lines('共用材料',aiText(bank.groups[q.g]));
 var turns=st.chat.pairs;
 if(turns.length){
  var i=turns.findIndex(function(t){return t.id===st.selected});
  if(i<0)i=turns.length-1;
  lines('AI 讲解 · 第 '+(i+1)+' 轮',turns[i].a)
 }
 var written=ink.marked(q.id);
 if(written.length)group('手写圈画',written);
 var keys=new Set();groups.forEach(function(g){g.items.forEach(function(x){keys.add(pickKey(x))})});
 group('已引用的片段',(st.picked||[]).filter(function(x){return !keys.has(pickKey(x))}));
 return groups
}
function pickBar(st){
 if(!pickValid(st))return '';
 var picks=st.picked||[];
 return '<div class="pickBar"><div class="pickRow">'+btn('pickOpen',aiIcon('ListChecks')+'圈选原文'+(picks.length?'<b>'+picks.length+'</b>':''),'pickOpen')+
 (picks.length?btn('pickNote',aiIcon('NotebookTabs')+'记笔记','pickSave')+btn('pickClear','清空','pickClear'):'<small>勾选题目、答案或解析里的句子</small>')+'</div>'+
 (picks.length?'<div class="pickTags">'+picks.map(function(x,i){
  return btn('pickDrop:'+i,'<span>'+esc(x.title)+' · '+esc(x.text)+'</span>'+aiIcon('X'),'','移除 '+x.title+' '+x.text)
 }).join('')+'</div>':'')+'</div>'
}
function pickRefresh(){
 var old=aiLayer.querySelector('.pickBar');if(!old||!pickValid(aiState))return;
 old.outerHTML=pickBar(aiState);petPlace();
 var field=el('aiQuestion');field.placeholder=aiState.picked.length?'直接发送，或补充想问的问题…':aiState.chat.pairs.length?'继续追问…':'输入你没听懂的地方…'
}
function pickCount(){
 if(!picker)return;
 var size=picker.chosen.size;
 el('pickCount').textContent='已选 '+size+' 处';
 pickLayer.querySelectorAll('.pickFoot button').forEach(function(b){b.disabled=!size||(b.dataset.action==='pickAsk'&&(!!aiJob||!!petListener))});
 pickLayer.querySelectorAll('.pickGroup').forEach(function(g){
  var all=g.querySelectorAll('input'),n=g.querySelectorAll('input:checked').length;
  g.querySelector('button').textContent=n===all.length?'取消全选':'全选'
 })
}
function pickOpen(){
 var st=aiState;if(!pickValid(st)||st.settings||picker)return;
 var groups=pickRows(st),items=[],chosen=new Map();
 (st.picked||[]).forEach(function(x){chosen.set(pickKey(x),x)});
 var behind=[el('layout'),aiLayer,petDock].filter(function(n){return !n.hasAttribute('inert')});
 picker={st:st,items:items,chosen:chosen,behind:behind,trigger:document.activeElement};
 var html=groups.map(function(g,i){
  return '<section class="pickGroup" id="pickG'+i+'"><div><b>'+esc(g.title)+'</b>'+btn('pickGroup:'+i,'全选')+'</div>'+
   g.items.map(function(x){
    var k=items.push(x)-1;
    return '<label class="pickItem"><input type="checkbox" data-pick-index="'+k+'" '+(chosen.has(pickKey(x))?'checked':'')+'><span>'+
    (g.title===x.title?'':'<b>'+esc(x.title)+'</b>')+pickMarkup(x.text)+'</span></label>'
   }).join('')+'</section>'
 }).join('');
 pickLayer.innerHTML='<section class="pickSheet" role="dialog" aria-modal="true" aria-labelledby="pickTitle">'+
 '<div class="pickHead"><div><small>'+esc(st.source.label)+'</small><h2 id="pickTitle">圈选原文</h2></div>'+aiTool('pickBack','X','取消圈选')+'</div>'+
 '<div class="pickTabs">'+groups.map(function(g,i){return btn('pickJump:'+i,esc(g.title))}).join('')+'</div>'+
 '<div class="pickBody">'+html+'</div><button type="button" data-action="pickPhrase" id="pickPhrase" hidden></button><div class="pickControls"><span id="pickCount" aria-live="polite"></span>'+
 btn('pickPaint',aiIcon('PencilLine')+'滑动圈选')+btn('pickNone','清空')+'</div>'+
 '<div class="pickFoot">'+btn('pickStore',aiIcon('NotebookTabs')+'记笔记','secondary')+btn('pickUse','引用到追问','secondary')+btn('pickAsk',aiIcon('Sparkles')+'直接问 AI','primary')+'</div></section>';
 behind.forEach(function(n){n.setAttribute('inert','')});
 document.body.classList.add('picking');pickLayer.hidden=false;pickCount();
 pickLayer.querySelector('.aiTool').focus({preventScroll:true})
}
function closePicker(){
 if(!picker)return false;
 var p=picker;picker=null;pickLayer.hidden=true;pickLayer.innerHTML='';document.body.classList.remove('picking');
 p.behind.forEach(function(n){n.removeAttribute('inert')});
 if(p.trigger&&p.trigger.isConnected)p.trigger.focus({preventScroll:true});return true
}
function pickChange(input,on){
 var x=picker.items[+input.dataset.pickIndex],key=pickKey(x);
 if(on)picker.chosen.set(key,x);else picker.chosen.delete(key);
 // Repeated text in the same source is one quote.
 pickLayer.querySelectorAll('[data-pick-index]').forEach(function(n){if(pickKey(picker.items[+n.dataset.pickIndex])===key)n.checked=on})
}
pickLayer.addEventListener('change',function(e){
 if(picker&&e.target.hasAttribute('data-pick-index')){pickChange(e.target,e.target.checked);pickCount()}
});
pickLayer.addEventListener('click',function(e){
 if(e.target===pickLayer){closePicker();return}
 if(picker&&picker.paint&&e.detail&&e.target.closest('.pickItem')){e.preventDefault();e.stopPropagation()}
},true);
function pickBrush(e){
 if(!picker||picker.pointer!==e.pointerId)return;
 var row=document.elementFromPoint(e.clientX,e.clientY);
 row=row&&row.closest('.pickItem');if(!row||!pickLayer.contains(row))return;
 var c=row.querySelector('input');if(c.checked!==picker.on){pickChange(c,picker.on);pickCount()}
}
pickLayer.addEventListener('pointerdown',function(e){
 if(!picker||!picker.paint||picker.pointer!=null||e.button!==0)return;
 var row=e.target.closest('.pickItem');if(!row)return;
 picker.pointer=e.pointerId;picker.on=!row.querySelector('input').checked;
 e.preventDefault();row.setPointerCapture(e.pointerId);pickBrush(e)
});
pickLayer.addEventListener('pointermove',pickBrush);
['pointerup','pointercancel','lostpointercapture'].forEach(function(t){
 pickLayer.addEventListener(t,function(e){if(picker&&picker.pointer===e.pointerId)picker.pointer=null})
});
function pickAction(op,arg,b){
 if(!op.startsWith('pick'))return false;
 if(!pickValid(aiState))return true;
 var st=aiState;
 if(op==='pickOpen'){pickOpen();return true}
 if(op==='pickDrop'||op==='pickClear'){
  if(op==='pickClear')st.picked=[];else st.picked.splice(+arg,1);pickRefresh();return true
 }
 if(op==='pickNote'){nbCollect(st.source.id,'【圈选原文】\n'+pickText(st.picked));return true}
 if(!picker||picker.st!==st)return true;
 if(op==='pickBack')return closePicker();
 if(op==='pickPhrase'&&picker.phrase){
  var phrase=picker.phrase;
  var input=picker.fragmentInput;
  if(input&&input.checked)pickChange(input,false);
  picker.chosen.set(pickKey(phrase),phrase);
  b.hidden=true;picker.phrase=null;window.getSelection().removeAllRanges();pickCount();return true
 }
 if(op==='pickJump'){
  var target=el('pickG'+arg),body=target.parentElement;
  body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top;return true
 }
 if(op==='pickPaint'){
  picker.paint=!picker.paint;b.setAttribute('aria-pressed',String(picker.paint));
  pickLayer.querySelector('.pickBody').classList.toggle('painting',picker.paint);
  b.innerHTML=aiIcon(picker.paint?'Check':'PencilLine')+(picker.paint?'结束圈选':'滑动圈选');return true
 }
 if(op==='pickNone'){picker.phrase=null;el('pickPhrase').hidden=true;picker.chosen.clear();pickLayer.querySelectorAll('input').forEach(function(c){c.checked=false});pickCount();return true}
 if(op==='pickGroup'){
  var group=el('pickG'+arg),on=!!group.querySelector('input:not(:checked)');
  group.querySelectorAll('input').forEach(function(c){pickChange(c,on)});pickCount();return true
 }
 if(op==='pickUse'||op==='pickStore'||op==='pickAsk'){
  st.picked=Array.from(picker.chosen.values());closePicker();pickRefresh();
  if(op==='pickAsk'){if(!aiJob&&!petListener)aiRun('ask');return true}
  if(op==='pickStore')nbCollect(st.source.id,'【圈选原文】\n'+pickText(st.picked));
  else if(st.inline)aiLayer.querySelector('.aiComposer').scrollIntoView({block:'nearest'});
  return true
 }
 return true
}

document.addEventListener('selectionchange',function(){
 if(!picker||picker.paint)return;
 var sel=window.getSelection();if(!sel||!sel.rangeCount||sel.isCollapsed)return;
 var node=sel.getRangeAt(0).commonAncestorContainer;
 var element=node.nodeType===3?node.parentElement:node;
 var phrase=element&&element.closest&&element.closest('.pickPhrase');
 if(!phrase||!pickLayer.contains(phrase))return;
 var text=sel.toString().trim(),item=picker.items[+phrase.closest('label').querySelector('input').dataset.pickIndex];
 if(!text||!item.text.includes(text))return;
 picker.fragmentInput=phrase.closest('label').querySelector('input');picker.phrase={title:item.title,text:text};var b=el('pickPhrase');b.hidden=false;b.textContent='只选这段「'+compactText(text,18)+'」'
});
