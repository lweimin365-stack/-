// This instance survives page draws. Opening it never starts the microphone.
var petDock=document.createElement('aside'),petPrefsLayer=document.createElement('div'),petPref,petTrigger;
function petStorage(){return typeof iStorage!=='undefined'?iStorage:window.localStorage}
function petRead(){
 var p={};try{p=JSON.parse(petStorage().getItem('study.pet.v1'))||{}}catch(e){}
 return {name:String(p.name||'').trim().slice(0,10)||'小芽',size:[44,54,66].includes(p.size)?p.size:54,
  left:!!p.left,y:Math.min(1,Math.max(0,typeof p.y==='number'?p.y:.81)),autoSpeak:p.autoSpeak!==false,autoSend:p.autoSend!==false,
  rate:Math.max(.7,Math.min(1.5,+p.rate||1)),pitch:Math.max(.7,Math.min(1.3,+p.pitch||1))}
}
function petKeep(){
 try{petStorage().setItem('study.pet.v1',JSON.stringify(petPref))}
 catch(e){toast('本机存储不可用，伴学设置仅本次生效')}
}
petPref=petRead();petDock.id='petDock';petDock.setAttribute('aria-label','语音伴学');
petDock.innerHTML=btn('petOpen',petFace()+'<i>'+aiIcon('Mic')+'</i>','petAvatar','语音伴学')+
 '<div class="petMini"><span id="petCaption" role="status"></span>'+btn('petQuiet',aiIcon('Square'),'','停止朗读')+'</div>'+
 '<div class="petMenu" hidden>'+btn('petOpenChat',aiIcon('MessagesSquare')+'语音问答')+btn('petSettings',aiIcon('Settings2')+'伴学设置')+'</div>';
petPrefsLayer.id='petPrefsLayer';petPrefsLayer.hidden=true;
document.body.append(petDock,petPrefsLayer);
var petAnchor=petDock.querySelector('.petAvatar'),petMenu=petDock.querySelector('.petMenu');
function petBounds(){
 var v=window.visualViewport,x=v?v.offsetLeft:0,y=v?v.offsetTop:0,w=v?v.width:innerWidth,h=v?v.height:innerHeight;
 var area=bar.getBoundingClientRect(),size=petPref.size,top=y+Math.min(h/3,Math.max(64,topEl.offsetHeight+7));
 var low=Math.max(top,Math.min(y+h-8,area.top>top?area.top-9:y+h-8)-size);
 var l=Math.max(x+6,area.left+6),r=Math.min(x+w-6,area.right||x+w)-size-6;
 if(w>=size*2+760){l=area.left-size-8;r=area.right+8}
 return {l:l,r:Math.max(l,r),t:top,b:low}
}
function petPlace(){
 if(!petDock||!petAnchor)return;
 var a=petBounds(),p=petPref,left=p.left?a.l:a.r,top=a.t+(a.b-a.t)*p.y,d=el('inkDock');
 [d,aiLayer.querySelector('.aiComposer')].forEach(function(n){
  if(!n||n.hidden)return;
  var b=n.getBoundingClientRect();
  if(left+p.size>b.left-4&&left<b.right+4&&top+p.size>b.top-4&&top<b.bottom+4)
   top=b.top-p.size-6>=a.t?b.top-p.size-6:Math.min(a.b,b.bottom+6)
 })
 petDock.style.cssText='--size:'+p.size+'px;left:'+Math.round(left)+'px;top:'+Math.round(top)+'px';
 petDock.classList.toggle('petLeft',p.left);
 petAnchor.title=p.name+' · 语音伴学，按住拖动位置';petAnchor.setAttribute('aria-label',petAnchor.title)
}
function petReturn(){
 if(document.body.classList.contains('petOverLab')){
  document.body.classList.remove('petOverLab');labLayer.removeAttribute('inert');el('layout').setAttribute('inert','')
 }
 petPlace()
}
(function(){
 var drag=null,skip=false;
 petAnchor.addEventListener('pointerdown',function(e){
  if(drag||e.button!==0)return;
  skip=false;var b=petAnchor.getBoundingClientRect();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:b.left,top:b.top,a:petBounds()};
  petAnchor.setPointerCapture(e.pointerId)
 });
 petAnchor.addEventListener('pointermove',function(e){
  if(!drag||drag.id!==e.pointerId)return;
  var dx=e.clientX-drag.x,dy=e.clientY-drag.y,a=drag.a;
  if(!skip&&Math.hypot(dx,dy)<6)return;
  skip=true;petMenu.hidden=true;
  petDock.style.left=Math.max(a.l,Math.min(a.r,drag.left+dx))+'px';
  petDock.style.top=Math.max(a.t,Math.min(a.b,drag.top+dy))+'px'
 });
 function end(e){
  if(!drag||drag.id!==e.pointerId)return;
  var a=drag.a;drag=null;
  if(skip&&e.type==='pointerup'){
   petPref.left=petDock.offsetLeft<(a.l+a.r)/2;
   petPref.y=Math.max(0,Math.min(1,(petDock.offsetTop-a.t)/(a.b-a.t||1)));petKeep()
  }
  petPlace()
 }
 ['pointerup','pointercancel','lostpointercapture'].forEach(function(k){petAnchor.addEventListener(k,end)});
 petAnchor.addEventListener('click',function(e){if(skip&&e.detail){e.stopPropagation();e.preventDefault()}skip=false},true);
 petAnchor.addEventListener('contextmenu',function(e){e.preventDefault();if(!skip)petMenu.hidden=!petMenu.hidden});
 document.addEventListener('pointerdown',function(e){if(!petDock.contains(e.target))petMenu.hidden=true});
 window.addEventListener('resize',petPlace);
 var queued=false;
 window.addEventListener('scroll',function(){
  if(!drag&&aiState&&aiState.inline&&!queued){queued=true;requestAnimationFrame(function(){queued=false;if(!drag)petPlace()})}
 },{passive:true});
 if(window.ResizeObserver)new ResizeObserver(function(){if(!drag)petPlace()}).observe(aiLayer);
 if(window.visualViewport){visualViewport.addEventListener('resize',petPlace);visualViewport.addEventListener('scroll',petPlace)}
 if(window.MutationObserver)new MutationObserver(petPlace).observe(el('inkDock'),{attributes:true,attributeFilter:['hidden','style','class']})
})();
function petPrefsOpen(){
 if(!petPrefsLayer.hidden||aiJob)return;
 petStop();petTrigger=document.activeElement;
 var p=petPref;
 function options(items,v){return items.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===v?' selected':'')+'>'+x[1]+'</option>'}).join('')}
 function slider(id,name,val,max){return '<label>'+name+'<input type="range" id="'+id+'" min=".7" max="'+max+'" step=".05" value="'+val+'"><output>'+val.toFixed(2)+'</output></label>'}
 petPrefsLayer.innerHTML='<section class="prefsCard" role="dialog" aria-modal="true" aria-label="伴学设置"><div class="prefsHead">'+petFace()+'<h2>伴学设置</h2>'+aiTool('petPrefsBack','X','关闭设置')+'</div>'+
 '<label>昵称<input type="text" id="petName" maxlength="10" value="'+esc(p.name)+'" placeholder="小芽"></label>'+
 '<label>悬浮大小<select id="petSize">'+options([[44,'小巧'],[54,'标准'],[66,'大号']],p.size)+'</select></label>'+
 '<label>停靠位置<select id="petSide">'+options([[false,'右侧'],[true,'左侧']],p.left)+'</select></label>'+
 slider('petRate','语速',p.rate,1.5)+slider('petPitch','音调',p.pitch,1.3)+
 '<label>回答后自动朗读<input type="checkbox" id="petAutoSpeak" '+(p.autoSpeak?'checked':'')+'></label>'+
 '<label>语音识别后自动发送<input type="checkbox" id="petAutoSend" '+(p.autoSend?'checked':'')+'></label>'+
 '<p>按住头像可上下拖动或换边。只有点麦克风才会开始听。关闭自动发送后，可以先修改识别的文字。</p>'+
 btn('petPrefsSave','保存设置','primary full')+'</section>';
 petPrefsLayer.hidden=false;document.body.classList.add('editingPet');
 petPrefsLayer.querySelector('button').focus({preventScroll:true})
}
petPrefsLayer.oninput=function(e){if(e.target.type==='range')e.target.nextElementSibling.textContent=(+e.target.value).toFixed(2)};
petPrefsLayer.onclick=function(e){if(e.target===petPrefsLayer)petPrefsClose()};
function petPrefsClose(){
 if(petPrefsLayer.hidden)return false;
 petPrefsLayer.hidden=true;petPrefsLayer.innerHTML='';document.body.classList.remove('editingPet');
 if(petTrigger&&petTrigger.isConnected)petTrigger.focus({preventScroll:true});return true
}
function petDockAction(op){
 if(op==='petOpenChat'||op==='petOpen'){petMenu.hidden=true;return petAction('petOpen')}
 if(op==='petQuiet'){petStop();return true}
 if(op==='petSettings'){petMenu.hidden=true;petPrefsOpen();return true}
 if(op==='petPrefsBack')return petPrefsClose();
 if(op==='petPrefsSave'){
  Object.assign(petPref,{name:el('petName').value.trim()||'小芽',size:+el('petSize').value,left:el('petSide').value==='true',
   rate:+el('petRate').value,pitch:+el('petPitch').value,autoSpeak:el('petAutoSpeak').checked,autoSend:el('petAutoSend').checked});
  petPrefsClose();petKeep();petPlace();
  if(aiState&&aiState.pet&&!aiState.settings)aiChat();else toast('已保存伴学设置');
  return true
 }
 return false
}
document.addEventListener('keydown',function(e){
 if(e.key==='Escape'&&!e.isComposing&&(closePicker()||petPrefsClose())){e.preventDefault();e.stopImmediatePropagation()}
},true);
