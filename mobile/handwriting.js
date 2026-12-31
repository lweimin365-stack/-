// Pen strokes stay outside course HTML, progress, typed drafts and AI material.
var ink=(function(){
 var ns='http://www.w3.org/2000/svg',book=new Map(),db=null,loaded=false,failed=false,active='',mode='pen',color=0,weight=1,penOnly=false;
 var colors=['#dd3848','#1d64c6','#1a815f','#252d38'],names=['红','蓝','绿','黑'];
 var undo=[],redo=[],gesture=null,latest=0,views=new Map();
 var dock=document.createElement('aside');dock.id='inkDock';dock.hidden=true;dock.setAttribute('aria-label','手写批注工具');document.body.append(dock);
 function ready(rows,problem){
  rows.forEach(function(rec){if(B[rec.id]&&Array.isArray(rec.lines))book.set(rec.id,rec.lines)});
  loaded=true;failed=!!problem;bind()
 }
 if(matNative())ready(iState[courseId].handwriting||[]);
 else try{
  var open=indexedDB.open('cn.studydeck.ink.'+courseId,1);
  open.onupgradeneeded=function(){open.result.createObjectStore('pages',{keyPath:'id'})};
  open.onerror=function(){ready([],true)};
  open.onsuccess=function(){
   db=open.result;
   var read=db.transaction('pages').objectStore('pages').getAll();
   read.onsuccess=function(){ready(read.result)};read.onerror=function(){ready([],true)}
  }
 }catch(e){ready([],true)}
 function save(id){
  var data=book.get(id)||[],serial=++latest;
  function done(ok){
   if(!ok){failed=true;toast('批注未能保存，请先保留本页')}
   if(serial===latest&&el('inkStatus'))el('inkStatus').textContent=ok?'已保存':'仅本次'
  }
  if(el('inkStatus'))el('inkStatus').textContent='保存中';
  if(matNative()){
   iState[courseId].handwriting=Array.from(book,function(x){return {id:x[0],lines:x[1]}}).filter(function(x){return x.lines.length});
   iWrite();done(true);return
  }
  try{
   if(!db)throw Error();
   var tx=db.transaction('pages','readwrite'),store=tx.objectStore('pages');
   tx.oncomplete=function(){done(true)};tx.onabort=function(){done(false)};
   if(data.length)store.put({id:id,lines:data});else store.delete(id)
  }catch(e){done(false)}
 }
 function link(id){
  return btn('ink:'+id,aiIcon('PencilLine')+'<span>手写</span>','inkLink','手写批注')
 }
 function toolbar(){
  var tool=function(action,label,selected,html){
   return '<button type="button" data-action="ink:'+action+'" aria-label="'+label+'" title="'+label+'"'+(selected===null?'':' aria-pressed="'+!!selected+'"')+'>'+(html||label)+'</button>'
  };
  dock.innerHTML='<div class="inkTools">'+tool('pen','画笔',mode==='pen',aiIcon('PencilLine')+'画笔')+
   tool('high','荧光笔',mode==='high')+tool('erase','橡皮',mode==='erase')+tool('move','滑动',mode==='move')+
   tool('undo','撤销',null,'↶')+tool('redo','重做',null,'↷')+tool('done','完成',null)+'</div>'+
   '<div class="inkTools inkPalette">'+colors.map(function(c,i){return tool('c'+i,names[i]+'色',i===color&&mode!=='high','<i style="background:'+c+'"></i>')}).join('')+
   tool('weight','笔迹粗细',null,['细','中','粗'][weight])+tool('input','仅用触控笔书写',penOnly,penOnly?'仅笔':'指笔')+
   tool('pad','草稿纸',null,'草稿')+tool('clear','清空本题批注',null,aiIcon('Trash2'))+
   '<small id="inkStatus" role="status">'+(failed?'仅本次':(book.get(active)||[]).length?'已保存':'手写中')+'</small></div>';
  dock.querySelector('[data-action="ink:undo"]').disabled=!undo.length;
  dock.querySelector('[data-action="ink:redo"]').disabled=!redo.length;
  dock.querySelector('[data-action="ink:clear"]').disabled=!(book.get(active)||[]).length;
  dock.hidden=false
 }
 function pathFor(line){
  var p=document.createElementNS(ns,'path');
  p.setAttribute('fill','none');p.setAttribute('stroke',line.high?'#ffcd15':colors[line.c]);
  p.setAttribute('stroke-width',line.w);p.setAttribute('stroke-opacity',line.high?'.4':'1');
  p.setAttribute('vector-effect','non-scaling-stroke');
  p.setAttribute('stroke-linejoin','round');p.setAttribute('stroke-linecap','round');
  p.setAttribute('d',curve(line.p));return p
 }
 function curve(a){
  var d='M'+a[0]+' '+a[1];
  if(a.length===2)return d+'l.01 0';
  for(var i=2;i<a.length-2;i+=2)d+='Q'+a[i]+' '+a[i+1]+' '+(a[i]+a[i+2])/2+' '+(a[i+1]+a[i+3])/2;
  return d+'L'+a[a.length-2]+' '+a[a.length-1]
 }
 function overlay(n,zone,id){
  var svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','inkGlass');svg.setAttribute('viewBox','0 0 10000 10000');svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');svg.dataset.zone=zone;
  n.classList.add('inkHost');n.insertBefore(svg,n.firstChild);
  svg.addEventListener('pointerdown',function(e){down(e,svg,zone,id)});
  svg.addEventListener('pointermove',move);
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(t){svg.addEventListener(t,finish)});
  svg.addEventListener('contextmenu',function(e){e.preventDefault()});
  svg.addEventListener('click',function(e){e.preventDefault();e.stopPropagation()});
  return svg
 }
 function repaint(id){
  var view=views.get(id);if(!view)return;
  var lines=book.get(id)||[];
  view.root.querySelectorAll('.inkLink').forEach(function(b){b.classList.toggle('hasInk',!!lines.length);b.classList.toggle('inking',id===active)});
  view.root.classList.toggle('inkActive',id===active&&mode!=='move');
  view.zones.forEach(function(n,zone){
   var here=lines.filter(function(l){return l.z===zone}),svg=n.querySelector(':scope > .inkGlass');
   if(zone==='pad')n.parentElement.hidden=!(here.length||view.pad);
   if(!here.length&&id!==active){if(svg)svg.remove();n.classList.remove('inkHost');return}
   if(!svg)svg=overlay(n,zone,id);
   // Reuse previous paths. Adding a single stroke should not recreate a page of ink.
   var pending=new Set(here),old=Array.from(svg.children);
   old.forEach(function(path){if(!pending.delete(path.inkLine))path.remove()});
   pending.forEach(function(l){var path=pathFor(l);path.inkLine=l;svg.appendChild(path)})
  })
 }
 function bind(){
  if(!loaded||!content)return;
  if(active)close();
  views.clear();
  var quiz=page.name==='quiz';
  if(!quiz&&page.name!=='recall')return;
  (quiz?[content]:Array.from(content.querySelectorAll('article.recRow'))).forEach(function(root){
   var id=quiz?question().id:root.id.slice(4),zones=new Map();
   function add(k,selector){var n=root.querySelector(selector);if(n)zones.set(k,n)}
   add('stem',quiz?'.problem':'.recLeft > p');
   add('answer','.sourceAnswer');add('notes','.studyNotes');add('material','.material');
   root.querySelectorAll(quiz?'.option':'.recOpts>div').forEach(function(n,i){zones.set('choice'+i,n)});
   var paper=root.querySelector('.inkPaperBox');
   if(!paper){
    paper=document.createElement('div');paper.className='inkPaperBox';paper.hidden=true;
    paper.innerHTML='<div>手写草稿 <small>仅保存在本机</small></div><div class="inkPaper"></div>';
    root.insertBefore(paper,root.querySelector(quiz?'#status':'.recActions'))
   }
   zones.set('pad',paper.lastChild);
   views.set(id,{root:root,zones:zones,pad:false});
   if(book.has(id))repaint(id)
  })
 }
 function position(e,r){return [Math.round(10000*(e.clientX-r.left)/r.width),Math.round(10000*(e.clientY-r.top)/r.height)]}
 function down(e,svg,z,id){
  if(id!==active||mode==='move'||gesture||e.button>0&&e.button!==5)return;
  e.preventDefault();e.stopPropagation();svg.setPointerCapture(e.pointerId);
  if(penOnly&&e.pointerType==='touch'){gesture={pan:true,y:e.clientY,key:e.pointerId};return}
  var r=svg.getBoundingClientRect(),p=position(e,r),erase=mode==='erase'||e.button===5;
  var line={z:z,c:color,w:(mode==='high'?[10,17,25]:[1.7,3,5])[weight],high:mode==='high',p:p};
  gesture={key:e.pointerId,id:id,line:line,svg:svg,box:r,erase:erase,before:book.get(id)||[],cut:new Set(),last:p.slice()};
  if(erase)cut(p);else{gesture.path=pathFor(line);svg.appendChild(gesture.path)}
 }
 function cut(point){
  var g=gesture,x=point[0],y=point[1],sx=g.box.width/10000,sy=g.box.height/10000;
  Array.from(g.svg.children).forEach(function(node){
   var line=node.inkLine;if(!line||g.cut.has(line))return;
   var a=line.p;
   for(var i=0;i<a.length;i+=2){
    var j=Math.max(i-2,0),dx=(a[i]-a[j])*sx,dy=(a[i+1]-a[j+1])*sy;
    var px=(x-a[j])*sx,py=(y-a[j+1])*sy;
    var t=Math.min(1,Math.max(0,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
    if(Math.hypot(px-t*dx,py-t*dy)<=9+line.w/2){g.cut.add(line);node.style.display='none';break}
   }
  })
 }
 function move(e){
  var g=gesture;if(!g||g.key!==e.pointerId)return;
  e.preventDefault();
  if(g.pan){window.scrollBy(0,g.y-e.clientY);g.y=e.clientY;return}
  var events=e.getCoalescedEvents?e.getCoalescedEvents():[];
  (events.length?events:[e]).forEach(function(ev){
   var p=position(ev,g.box);
   if(g.erase){cut(p);return}
   if(Math.hypot((p[0]-g.last[0])*g.box.width,(p[1]-g.last[1])*g.box.height)<8000)return;
   g.line.p.push(p[0],p[1]);g.last=p
  });
  if(!g.erase&&!g.frame)g.frame=requestAnimationFrame(function(){g.frame=0;g.path.setAttribute('d',curve(g.line.p))})
 }
 function finish(e){
  var g=gesture;if(!g||e&&g.key!==e.pointerId)return;
  if(e&&e.type==='pointerup'&&!g.pan)move(e);
  gesture=null;if(g.pan)return;
  if(g.frame)cancelAnimationFrame(g.frame);
  if(g.erase&&!g.cut.size)return;
  change(g.erase?g.before.filter(function(l){return !g.cut.has(l)}):g.before.concat([g.line]))
 }
 function change(list,history){
  if(!history){undo.push(book.get(active)||[]);if(undo.length>60)undo.shift();redo=[]}
  book.set(active,list);repaint(active);toolbar();save(active)
 }
 function close(){
  if(!active)return false;
  finish();var id=active;active='';undo=[];redo=[];dock.hidden=true;
  document.body.classList.remove('writing');
  var view=views.get(id);if(view)view.pad=false;
  repaint(id);return true
 }
 function act(a,b){
  if(a[0]!=='ink')return false;
  var arg=a[1];
  if(!loaded){toast('正在读取本机批注，请稍后再试');return true}
  if(views.has(arg)){
   if(arg===active)return close();
   close();active=arg;mode='pen';document.body.classList.add('writing');repaint(active);toolbar();
   toast(penOnly?'触控笔写字，手指滑动':'在题干或答案上画，点「滑动」可翻页');return true
  }
  if(!active)return true;
  if(arg==='done')return close();
  if(arg==='undo'&&undo.length){redo.push(book.get(active)||[]);change(undo.pop(),true);return true}
  else if(arg==='redo'&&redo.length){undo.push(book.get(active)||[]);change(redo.pop(),true);return true}
  else if(arg==='clear'){
   if(b.dataset.confirm==='yes')change([]);
   else{b.dataset.confirm='yes';b.textContent='确认';toast('再次点击确认，只清空本题批注');setTimeout(function(){if(b.isConnected)toolbar()},3500)}
   return true
  }else if(arg==='pad'){
   var view=views.get(active);view.pad=true;mode='pen';repaint(active);
   view.zones.get('pad').scrollIntoView({block:'center'})
  }else if(arg==='input'){penOnly=!penOnly;toast(penOnly?'触控笔写字，手指滑动':'手指和触控笔都可以写字')}
  else if(arg==='weight'){weight=(weight+1)%3;if(mode!=='high')mode='pen'}
  else if(/^c[0-3]$/.test(arg)){color=+arg[1];mode='pen'}
  else if(['pen','high','erase','move'].includes(arg))mode=arg;
  else return true;
  repaint(active);toolbar();return true
 }
 window.addEventListener('pagehide',function(){finish()});
 return {bind:bind,link:link,act:act,close:close}
})();
