// Pen strokes stay outside course HTML, progress, typed drafts and AI material.
var ink=(function(){
 var ns='http://www.w3.org/2000/svg',book=new Map(),db=null,loaded=false,failed=false,active='',mode='pen',color=0,weight=1,penOnly=false,wholeOn=false,collapsed=false,dockPoint=null,drag=null,histories=new Map();
 var colors=['#dd3848','#1d64c6','#1a815f','#252d38'],names=['红','蓝','绿','黑'];
 var scope=null,gesture=null,latest=0,views=new Map();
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
 function allLink(){
  return btn('ink:page',aiIcon('Layers3')+'<span>全部手写</span>','pageInk','全部手写')
 }
 function syncPageButton(){
  var b=content.querySelector('.pageInk');if(!b)return;
  b.disabled=!views.size;
  b.setAttribute('aria-pressed',String(wholeOn));
  b.querySelector('span').textContent=wholeOn?'退出全部':'全部手写';
  b.setAttribute('aria-label',wholeOn?'退出全部手写':'全部手写')
 }
 function historyFor(id){
  if(!histories.has(id))histories.set(id,{undo:[],redo:[]});
  return histories.get(id)
 }
 function syncTools(){
  var h=historyFor(active),lines=book.get(active)||[];
  var pos=page.name==='quiz'?page.pos+1:views.get(active).number;
  el('inkFocus').textContent=(wholeOn?'全部手写':'单题手写')+' · 第 '+pos+' 题';
  el('inkStatus').textContent=failed?'仅本次':lines.length?'已保存':'';
  dock.querySelector('[data-action="ink:undo"]').disabled=!h.undo.length;
  dock.querySelector('[data-action="ink:redo"]').disabled=!h.redo.length;
  var clear=dock.querySelector('[data-action="ink:clear"]');
  clear.disabled=!lines.length;
  if(clear.dataset.confirm){delete clear.dataset.confirm;clear.innerHTML=aiIcon('Trash2')}
 }
 function toolbar(){
  var tool=function(action,label,selected,html){
   return '<button type="button" data-action="ink:'+action+'" aria-label="'+label+'" title="'+label+'"'+(selected===null?'':' aria-pressed="'+!!selected+'"')+'>'+(html||label)+'</button>'
  };
  var grip='<button type="button" class="inkDrag" data-action="ink:fold" aria-expanded="'+!collapsed+'" aria-label="'+(collapsed?'展开画笔工具':'收起画笔工具')+'，按住拖动">'+
   '<span class="inkBubble">'+aiIcon(mode==='move'?'ChevronsUpDown':'PencilLine')+'<i></i></span>'+
   '<span class="inkGrip" aria-hidden="true"></span><span id="inkFocus"></span><small id="inkStatus" role="status"></small>'+
   '<span class="inkFoldLabel">收起'+aiIcon('ChevronDown')+'</span></button>';
  dock.innerHTML=grip+'<div class="inkBody"><div class="inkTools">'+tool('pen','画笔',mode==='pen',aiIcon('PencilLine')+'画笔')+
   tool('high','荧光笔',mode==='high')+tool('erase','橡皮',mode==='erase')+tool('move','滑动',mode==='move')+
   tool('undo','撤销',null,'↶')+tool('redo','重做',null,'↷')+tool('done','完成',null)+'</div>'+
   '<div class="inkTools inkPalette">'+colors.map(function(c,i){return tool('c'+i,names[i]+'色',i===color&&mode==='pen','<i style="background:'+c+'"></i>')}).join('')+
   tool('weight','笔迹粗细',null,['细','中','粗'][weight])+tool('input','仅用触控笔书写',penOnly,penOnly?'仅笔':'指笔')+
   tool('pad','草稿纸',null,'草稿')+tool('note','圈画一键记笔记',null,'记笔记')+tool('clear','清空本题批注',null,aiIcon('Trash2'))+'</div></div>';
  dock.style.setProperty('--ink-color',mode==='high'?'#ffcf33':mode==='erase'?'#e5eded':mode==='move'?'#9be7d0':colors[color]);
  dock.classList.toggle('inkCollapsed',collapsed);
  document.body.classList.toggle('inkCollapsed',collapsed);document.body.classList.toggle('inkMoving',mode==='move');
  dock.hidden=false;syncTools();syncPageButton();placeDock()
 }
 // A movable tool stays inside the usable viewport, including after a size or orientation change.
 function placeDock(x,y){
  if(dock.hidden)return;
  var vp=window.visualViewport,ox=vp?vp.offsetLeft:0,oy=vp?vp.offsetTop:0;
  var w=vp?vp.width:document.documentElement.clientWidth,h=vp?vp.height:innerHeight;
  var footer=bar.getBoundingClientRect(),top=topEl.getBoundingClientRect().bottom;
  var left=ox+8,right=ox+w-8;
  var upper=Math.max(oy+8,top+6),lower=Math.min(oy+h-8,footer.top-8);
  if(lower-upper<165){upper=oy+8;lower=oy+h-8}
  dock.style.maxWidth=Math.max(48,right-left)+'px';dock.style.maxHeight=Math.max(48,lower-upper)+'px';
  var dw=dock.offsetWidth,dh=dock.offsetHeight;
  if(x===undefined){
   x=dockPoint?dockPoint.x-dw/2:collapsed?Math.min(right,footer.right-12)-dw:(left+right-dw)/2;
   y=dockPoint?dockPoint.y-dh/2:lower-dh
  }
  x=Math.max(left,Math.min(right-dw,x));y=Math.max(upper,Math.min(lower-dh,y));
  dock.style.left=Math.round(x)+'px';dock.style.top=Math.round(y)+'px';
  if(drag&&drag.moved)dockPoint={x:x+dw/2,y:y+dh/2}
 }
 var suppressClick=false;
 dock.addEventListener('pointerdown',function(e){
  suppressClick=false;
  var handle=e.target.closest('.inkDrag');
  if(!handle||e.button!==0||drag)return;
  var r=dock.getBoundingClientRect();
  drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top,key:e.pointerId,moved:false};
  handle.setPointerCapture(e.pointerId)
 });
 dock.addEventListener('pointermove',function(e){
  if(!drag||drag.key!==e.pointerId)return;
  var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  drag.moved=true;placeDock(drag.left+dx,drag.top+dy);e.preventDefault()
 });
 function stopDrag(e){
  if(!drag||drag.key!==e.pointerId)return;
  suppressClick=drag.moved;drag=null
 }
 dock.addEventListener('pointerup',stopDrag);dock.addEventListener('pointercancel',stopDrag);dock.addEventListener('lostpointercapture',stopDrag);
 dock.addEventListener('click',function(e){
  if(suppressClick&&e.detail!==0){e.preventDefault();e.stopPropagation()}
  suppressClick=false
 },true);
 function adjustDock(){if(!dock.hidden&&!drag)placeDock()}
 window.addEventListener('resize',adjustDock);
 if(window.visualViewport){
  visualViewport.addEventListener('resize',adjustDock);
  visualViewport.addEventListener('scroll',adjustDock)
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
  var lines=book.get(id)||[],hidden=page.name==='quiz'&&!page.showNotes&&page.inkShown!==id&&!wholeOn&&id!==active;
  view.root.querySelectorAll('.inkLink').forEach(function(b){b.classList.toggle('hasInk',!!lines.length);b.classList.toggle('inking',!wholeOn&&id===active);b.setAttribute('aria-pressed',String(!wholeOn&&id===active))});
  view.root.classList.toggle('inkActive',wholeOn||id===active);
  view.zones.forEach(function(n,zone){
   var here=hidden?[]:lines.filter(function(l){return l.z===zone}),svg=n.querySelector(':scope > .inkGlass');
   if(zone==='pad')n.parentElement.hidden=!(here.length||view.pad);
   if(!here.length&&!wholeOn&&id!==active){if(svg)svg.remove();n.classList.remove('inkHost');return}
   if(!svg)svg=overlay(n,zone,id);
   // Reuse previous paths. Adding a single stroke should not recreate a page of ink.
   var pending=new Set(here),old=Array.from(svg.children);
   old.forEach(function(path){if(!pending.delete(path.inkLine))path.remove()});
   pending.forEach(function(l){var path=pathFor(l);path.inkLine=l;svg.appendChild(path)})
  })
 }
 function bind(){
  if(!loaded||!content)return;
  if(active&&!wholeOn)close();
  views.clear();
  var quiz=page.name==='quiz';
  if(!quiz&&page.name!=='recall')return;
  var ids=quiz?page.list:getIds('v',page.v);
  (quiz?[content]:Array.from(content.querySelectorAll('article.recRow'))).forEach(function(root){
   var id=quiz?question().id:root.id.slice(4),zones=new Map();
   function add(k,selector){var n=root.querySelector(selector);if(n)zones.set(k,n)}
   add('stem',quiz?'.problem':'.recLeft > p');
   if(!quiz){add('left','.recLeft');add('right','.recRight')}
   add('answer','.sourceAnswer');add('notes','.studyNotes');add('material','.material');
   root.querySelectorAll(quiz?'.option':'.recOpts>div').forEach(function(n,i){zones.set('choice'+(quiz&&page.optionMap[id]?page.optionMap[id][i]:i),n)});
   var paper=root.querySelector('.inkPaperBox');
   if(!paper){
    paper=document.createElement('div');paper.className='inkPaperBox';paper.hidden=true;
    paper.innerHTML='<div>手写草稿 <small>仅保存在本机</small></div><div class="inkPaper"></div>';
    root.insertBefore(paper,root.querySelector(quiz?'#status':'.recActions'))
   }
   zones.set('pad',paper.lastChild);
   views.set(id,{root:root,zones:zones,pad:false,number:isMCU?B[id].j:ids.indexOf(id)+1});
   if(wholeOn||book.has(id))repaint(id)
  });
  if(wholeOn&&views.size){
   if(quiz){page.inkShown=question().id;practiceNotes()}
   if(!views.has(active))active=views.keys().next().value;
   toolbar()
  }else if(wholeOn)close();
  syncPageButton()
 }
 function position(e,r){return [Math.round(10000*(e.clientX-r.left)/r.width),Math.round(10000*(e.clientY-r.top)/r.height)]}
 function down(e,svg,z,id){
  if((!wholeOn&&id!==active)||mode==='move'||gesture||e.button>0&&e.button!==5)return;
  e.preventDefault();e.stopPropagation();svg.setPointerCapture(e.pointerId);
  if(penOnly&&e.pointerType==='touch'){gesture={pan:true,y:e.clientY,key:e.pointerId};return}
  if(wholeOn)select(id);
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
  var h=historyFor(active);
  if(!history){h.undo.push(book.get(active)||[]);if(h.undo.length>60)h.undo.shift();h.redo=[]}
  book.set(active,list);repaint(active);syncTools();save(active)
 }
 function select(id){
  if(active===id)return;
  active=id;syncTools()
 }
 function close(){
  if(!active)return false;
  finish();
  var previous=active,wasAll=wholeOn;
  wholeOn=false;active='';scope=null;histories.clear();dock.hidden=true;collapsed=false;drag=null;
  document.body.classList.remove('writing','inkCollapsed','inkMoving');
  views.forEach(function(v,k){if(wasAll||k===previous){v.pad=false;repaint(k)}});
  syncPageButton();return true
 }
 function beforeDraw(){
  if(wholeOn&&scope===page)finish();else close();
  if(page.name==='quiz'&&page.inkShown!==question().id)page.inkShown='';
  content.classList.remove('inkActive')
 }
 function start(id,all){
  finish();
  var wasAll=wholeOn,old=active;
  wholeOn=all;scope=page;active=id;
  if(page.name==='quiz'&&!page.showNotes){page.inkShown=id;practiceNotes()}
  if(!old||mode==='move')mode='pen';
  document.body.classList.add('writing');
  if(wasAll||all)views.forEach(function(v,k){repaint(k)});
  else {if(old&&old!==active)repaint(old);repaint(active)}
  toolbar();
  toast(penOnly?'触控笔写字，手指滑动':'点「滑动」可翻页，按住工具栏顶部可移动')
 }
 function act(a,b){
  if(a[0]!=='ink')return false;
  var arg=a[1];
  if(!loaded){toast('正在读取本机批注，请稍后再试');return true}
  if(arg==='page'){
   if(wholeOn)return close();
   var first=Array.from(views.keys()).find(function(id){return views.get(id).root.getBoundingClientRect().bottom>110});
   if(views.size)start(first||views.keys().next().value,true);
   return true
  }
  if(views.has(arg)){
   if(!wholeOn&&arg===active)return close();
   start(arg,false);return true
  }
  if(!active)return true;
  finish();
  if(arg==='done')return close();
  if(arg==='note'){
   var capture=inkCapture(views.get(active),book.get(active)||[],pathFor);
   if(!capture.parts.length)toast('先在本题圈画，或打开有批注的区域');
   else nbCollect(active,capture.rows.length?'【手写圈画】\n'+pickText(capture.rows):'',capture.parts);
   return true
  }
  if(arg==='fold'){collapsed=!collapsed;toolbar();return true}
  var h=historyFor(active);
  if(arg==='undo'&&h.undo.length){h.redo.push(book.get(active)||[]);change(h.undo.pop(),true);return true}
  else if(arg==='redo'&&h.redo.length){h.undo.push(book.get(active)||[]);change(h.redo.pop(),true);return true}
  else if(arg==='clear'){
   if(b.dataset.confirm===active)change([]);
   else{
    b.dataset.confirm=active;b.textContent='确认';toast('再次点击确认，只清空本题批注');
    setTimeout(function(){if(active&&b.isConnected&&b.dataset.confirm)syncTools()},3500)
   }
   return true
  }else if(arg==='pad'){
   var view=views.get(active);view.pad=true;mode='pen';repaint(active);
   view.zones.get('pad').scrollIntoView({block:'center'})
  }else if(arg==='input'){penOnly=!penOnly;toast(penOnly?'触控笔写字，手指滑动':'手指和触控笔都可以写字')}
  else if(arg==='weight'){weight=(weight+1)%3;if(mode!=='high')mode='pen'}
  else if(/^c[0-3]$/.test(arg)){color=+arg[1];mode='pen'}
  else if(['pen','high','erase','move'].includes(arg))mode=arg;
  else return true;
  toolbar();return true
 }
 window.addEventListener('pagehide',function(){finish()});
 function marked(id){
  if(!views.has(id)||!book.has(id))return [];
  return inkCapture(views.get(id),book.get(id),null).rows
 }
 return {marked:marked,repaint:repaint,beforeDraw:beforeDraw,bind:bind,link:link,allLink:allLink,act:act,close:close}
})();
