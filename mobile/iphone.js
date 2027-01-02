// Browser shell. The native offline container supplies data only, never dynamic JS.
var iSeed=document.querySelector('meta[name="study-phone"]');
var iNative=iSeed?JSON.parse(decodeURIComponent(iSeed.content)):null;
if(iSeed)iSeed.remove();
var iLan=!iNative&&!window.isSecureContext,iPath=iNative?'native':iLan?'lan':'web';
document.documentElement.classList.add(iPath);
var iQueue=[],iReceiver=null,iDirty=false,iModal=null,iPrev=null,iApi=null,iCalls=new Map();
var iOffline=iNative?'离线题库 · 本机保存':iLan?'局域网 · 需电脑在线':'准备离线题库…';
var iNewBuild=false;
var iState=iNative?iNative.state:null;
if(iState&&!iState.mcu)iState.mcu={notes:[],labs:[]};
if(iState&&!iState.net)iState.net={notes:[],labs:[]};
if(iState&&!iState.iot)iState.iot={notes:[],labs:[]};
var iCourse=!iNative&&new URLSearchParams(location.search).get('course');
if(!['db','mcu','os','net','iot'].includes(iCourse))iCourse='';
if(iCourse){
 try{history.replaceState(null,'',location.pathname);window.localStorage.setItem('study.subject',iCourse)}catch(e){}
}
function iPush(obj){
 if(!iNative)return;
 iQueue.push(obj);iFlush()
}
function iFlush(){
 if(!iReceiver||!iQueue.length)return;
 var receive=iReceiver;iReceiver=null;receive(JSON.stringify(iQueue.splice(0)))
}
window.studyNext=function(fn){iReceiver=fn;iFlush()};
function iWrite(){
 if(!iNative||iDirty)return;
 iDirty=true;Promise.resolve().then(function(){iDirty=false;iPush({kind:'state',data:JSON.stringify(iState)})})
}
var iStorage=iNative?{getItem:function(k){return iState.values[k]||null},setItem:function(k,v){iState.values[k]=String(v);iWrite()}}:{
 getItem:function(k){return window.localStorage.getItem(k)},setItem:function(k,v){window.localStorage.setItem(k,v)}
};
function iLoadMeta(){
 if(iLan)return {saved:false};
 if(iNative)return iNative.cfg;
 var meta={saved:false};
 try{var old=JSON.parse(iStorage.getItem('study.web.endpoint')||'null');if(old){meta.address=old.address;meta.model=old.model}}catch(e){}
 return meta
}
function iApiSet(meta){
 iApi=meta;
 try{if(meta)window.localStorage.setItem('study.web.endpoint',JSON.stringify({model:meta.model,address:meta.address}));else window.localStorage.removeItem('study.web.endpoint')}catch(e){}
}
function iError(status){
 return status===401||status===403?'密钥无效或模型未授权，请检查服务商设置。':status===429?'请求受限，请检查额度，稍后重试。':status===404?'地址或模型不存在，请核对接口。':'接口返回 HTTP '+status+'，请检查模型和服务状态。'
}
window.studyResult=function(reply){
 if(reply.kind==='notice'){toast(reply.message);return}
 if(reply.cfg)iNative.cfg=reply.cfg;
 if(!iCalls.has(reply.id))return;
 iCalls.delete(reply.id);window.tutorDone(reply.id,reply.ok,reply.text)
};
window.StudyTutor={
 config:function(){return JSON.stringify(iApi?{saved:true,address:iApi.address,model:iApi.model}:iLoadMeta())},
 cancel:function(id){var c=iCalls.get(id);if(c)c.abort();iCalls.delete(id)},
 submit:function(id,json,key){
  var cmd=JSON.parse(json),ctl=new AbortController();iCalls.set(id,ctl);
  if(iNative){iPush({kind:'api',id:id,cmd:cmd,key:key});return true}
  Promise.resolve().then(async function(){
   function finish(ok,text){window.studyResult({id:id,ok:ok,text:text})}
   if(iLan)return finish(false,'局域网预览不接收 API 密钥。请用手机离线包或 HTTPS 版。');
   if(cmd.op==='forget'){iApiSet(null);return finish(true,'已删除设置')}
   var address=cmd.address||(iApi&&iApi.address),model=cmd.model||(iApi&&iApi.model);
   var secret=key||(iApi&&address===iApi.address&&iApi.key);
   if(!secret||!model||!/^https:\/\/[^\/?#@\s]+(\/[\w.~/-]*)?\/chat\/completions$/i.test(address))return finish(false,'请重新填写 HTTPS 地址、模型和密钥。');
   if(cmd.op==='save'){iApiSet({address:address,model:model,key:secret});return finish(true,'密钥仅在本次打开期间有效')}
   try{
    var data={model:model,stream:false,messages:cmd.op==='test'?[{role:'user',content:'请只回复 OK'}]:cmd.messages};
    var res=await fetch(address,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:ctl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},body:JSON.stringify(data)});
    if(!res.ok)return finish(false,iError(res.status));
    var raw=await res.text();if(raw.length>3000000)return finish(false,'回复过长，请缩小问题范围。');
    var obj=JSON.parse(raw),msg=obj.choices&&obj.choices[0]&&obj.choices[0].message;
    var answer=msg&&msg.content;
    if(Array.isArray(answer))answer=answer.map(function(x){return x.text||''}).join('\n');
    if(typeof answer!=='string'||!answer.trim())return finish(false,'回复缺少正文，请核对 Chat Completions 格式。');
    finish(true,cmd.op==='test'?'连接成功，模型已响应。':answer.trim())
   }catch(e){if(!ctl.signal.aborted)finish(false,e instanceof SyntaxError?'服务未返回 JSON，请检查接口。':'无法连接。请检查网络及服务商的跨域设置，或使用 iPhone 离线包直连。')}
  });
  return true
 }
};
function iSayStop(m){
 if(!m||!m.iVoices)return;
 m.iVoices=null;
 if(window.speechSynthesis)try{speechSynthesis.cancel()}catch(e){}
}
function iSayTick(m){
 var v=m.iVoices;if(!v||!m.playing||!m.voice)return;
 var cue=v.list.filter(function(c){return c.time<=m.time+.04&&c.time+c.seconds>m.time}).pop();
 if(!cue||cue===v.last)return;
 v.last=cue;
 try{
  speechSynthesis.cancel();
  var part=cue.text.slice(Math.floor(cue.text.length*Math.max(0,m.time-cue.time)/cue.seconds)),u=new SpeechSynthesisUtterance(part);
  var voice=speechSynthesis.getVoices().filter(function(v){return /^zh[-_](CN|Hans)/i.test(v.lang)}).sort(function(a,b){return Number(b.localService)-Number(a.localService)})[0];
  if(voice)u.voice=voice;
  u.lang='zh-CN';u.volume=m.voice;u.rate=Math.max(.8,Math.min(2.6,m.speed*cue.text.length/4.8/cue.seconds));
  u.onerror=function(e){if(m.iVoices===v&&e.error!=='canceled'&&e.error!=='interrupted'&&el('voiceNote'))el('voiceNote').textContent='系统朗读没有启动，请检查中文语音，或阅读画面字幕。'};
  v.current=u;speechSynthesis.speak(u)
 }catch(e){iSayStop(m)}
}
function iSayStart(m){
 if(!m.useSpeech||!m.voice)return;
 m.iVoices={list:soundList(m)};iSayTick(m)
}
function iLayerClose(){
 if(!iModal)return false;
 iModal.remove();iModal=null;
 if(iPrev&&iPrev.isConnected)try{iPrev.focus({preventScroll:true})}catch(e){}
 iPrev=null;return true
}
function iLayer(title,body){
 iLayerClose();iPrev=document.activeElement;
 iModal=document.createElement('div');iModal.className='appleBackdrop';
 iModal.innerHTML='<section class="appleSheet" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="sheetTitle"><h2>'+esc(title)+'</h2><button type="button" class="closeApple">完成</button></div>'+body+'</section>';
 document.body.appendChild(iModal);
 iModal.onclick=function(e){if(e.target===iModal||e.target.closest('.closeApple'))iLayerClose()};
 iModal.querySelector('.closeApple').focus({preventScroll:true})
}
function iHome(){
 if(iNewBuild)return '<button class="iphoneLink" data-action="phoneHelp"><span id="iPhoneStatus">新题库已就绪</span><span>刷新使用新版'+ic('right')+'</span></button>';
 return '<button class="iphoneLink" data-action="phoneHelp"><span id="iPhoneStatus">'+esc(iOffline)+'</span><span>'+(iNative?'使用说明':iLan?'下载离线包':innerWidth>800?'离线使用说明':'添加到主屏幕')+ic('right')+'</span></button>'
}
function iHow(){
 if(iNewBuild){location.reload();return}
 if(iNative){
  iLayer('iPhone 离线版','<div class="phoneInfo"><strong>五门课 · 835 题</strong><p>题库、实验、课件、原卷扫描页和背题 PDF 已放进手机。做题记录会自动保存在本机。用完请正常关闭窗口。</p></div><p>AI 需要网络。在首页的 API 设置中填入自己的服务商地址和模型。测试、提问或生成 AI 内容时会调用接口。</p><p>旁白使用系统中文朗读。保存 PDF 后在“文件”中打开，点共享可打印。</p>');return
 }
 var lan='<div class="phoneInfo"><strong>不带电脑也能用</strong><ol><li>在 iPhone 安装 Scriptable，点下方下载。</li><li>到“文件”解压，打开“期末刷题.scriptable”导入，点运行。</li><li>首次选取同目录里的“五科题库.json”，之后直接打开脚本。</li></ol><a class="primary full" download="期末刷题-iPhone离线包.zip" href="./iphone.zip">下载 iPhone 离线包</a></div><p>局域网预览需要电脑在线，关闭后无法重新加载。此页不接收密钥。离线包的记录和 API 设置独立保存。</p>';
 var web='<div class="phoneInfo"><strong>在手机或电脑上使用</strong><ol><li>iPhone 用 Safari 打开本页，点共享。</li><li>选择“添加到主屏幕”，如有“作为网页 App 打开”请开启。</li><li>从主屏幕首次打开时保持联网，等首页显示“离线题库已就绪”。</li></ol><p>安卓手机在浏览器菜单中选择“安装应用”或“添加到主屏幕”。电脑可直接收藏网址。</p></div><p>学习进度保存在当前浏览环境。系统清理网站数据后需要重新下载离线资源。AI 提问需要网络。</p>';
 iLayer(iLan?'在 iPhone 上复习':'五科复习 · 835 题',iLan?lan:web)
}
function iSecureConfig(){
 aiState.settings=true;
 aiLayer.innerHTML=aiTop('API 设置','')+'<div class="aiFlow"><div class="aiForm"><h3>在手机本机连接 AI</h3><p class="note">当前是局域网预览。为保护密钥，请用离线包或 HTTPS 版配置 AI。</p>'+btn('phoneHelp','查看安装步骤','primary full')+'<p class="savedText">可以先在题目里使用离线讲解、实验和 PPT。</p></div></div>'
}
function iSave(blob,name){
 if(iNative){
  var reader=new FileReader();
  reader.onload=function(){iPush({kind:'file',name:name,base64:reader.result.split(',')[1]});toast('请选择保存位置')};
  reader.onerror=function(){toast('文件读取失败')};reader.readAsDataURL(blob);return
 }
 var url=URL.createObjectURL(blob);
 iLayer('文件已生成','<div class="phoneInfo"><strong>'+esc(name)+'</strong><p>可以存入“文件”，稍后打开。</p></div><button class="primary full" id="iShare" hidden>共享或存储到“文件”</button><a class="secondary full" download="'+esc(name)+'" href="'+url+'">下载到本机</a>');
 var file=new File([blob],name,{type:blob.type});
 if(navigator.canShare&&navigator.canShare({files:[file]})){
  el('iShare').hidden=false;el('iShare').onclick=async function(){try{await navigator.share({files:[file]});iLayerClose()}catch(e){if(e.name!=='AbortError')toast('可点下方下载到本机')}}
 }
 setTimeout(function(){URL.revokeObjectURL(url)},300000)
}
window.StudyPaper={output:function(v,print){
 var name=(v>10?subject+'-'+volumeName(page.v):'数据库原理-试卷'+v)+'-背题本.pdf';
 if(iNative){iPush({kind:'pdf',v:v,name:name});return toast('保存后在“文件”中打开，可共享打印')}
 var a=document.createElement('a');a.href='./print/v'+v+'.pdf';a.rel='noopener';
 if(print){a.target='_blank';toast('打开后点共享，再选择打印')}else a.download=name;
 document.body.appendChild(a);a.click();a.remove()
}};
function iResize(){
 var v=window.visualViewport;
 if(!v||v.scale>1.02)return;
 var keyboard=window.innerHeight-v.height>110;
 document.documentElement.style.setProperty('--vheight',keyboard?v.height+'px':'100%');
 document.documentElement.style.setProperty('--vtop',keyboard?v.offsetTop+'px':'0px')
}
function iInit(){
 if(window.visualViewport){visualViewport.addEventListener('resize',iResize);visualViewport.addEventListener('scroll',iResize)}
 iResize();
 document.addEventListener('keydown',function(e){if(e.key==='Escape')window.goBack()});
 function status(s){iOffline=s;if(el('iPhoneStatus'))el('iPhoneStatus').textContent=s}
 if(iNative||iLan)return;
 if(!('serviceWorker' in navigator))return status('本次在线使用');
 var sw=navigator.serviceWorker,build=document.querySelector('meta[name="study-build"]').content;
 var wait=setTimeout(function(){status('离线题库仍在准备')},50000);
 function prepare(){if(sw.controller)sw.controller.postMessage('study:prepare')}
 sw.addEventListener('message',function(e){
  var m=e.data;
  if(!m||m.type!=='study:cache'||e.source!==sw.controller)return;
  clearTimeout(wait);
  // Keep the open question and any unsaved writing intact until the learner returns home.
  var changed=iNewBuild!==(m.build!==build);
  iNewBuild=m.build!==build;
  if(changed&&el('iPhoneStatus'))el('iPhoneStatus').parentNode.outerHTML=iHome();
  if(!iNewBuild)status(m.state==='ready'?'离线题库已就绪':m.state==='partial'?'题库可离线 · 附件待补全':'题库可离线 · 正在下载附件')
 });
 sw.addEventListener('controllerchange',prepare);
 window.addEventListener('online',prepare);
 prepare();
 sw.register('./sw.js',{updateViaCache:'none'}).then(function(reg){
  if(!sw.controller&&reg.active)reg.active.postMessage('study:prepare');
  window.addEventListener('online',function(){reg.update().catch(function(){})})
 }).catch(function(){if(!sw.controller){clearTimeout(wait);status('在线使用 · 尚未缓存')}})
}
function iNativeNotes(){
 archive=iState[courseId].notes;
 memReady=true;memIssue=false
}
function iNativeRecords(){
 labRows=iState[courseId].labs;return Promise.resolve()
}
function iKeepNotes(){
 iState[courseId].notes=archive;iWrite()
}
function iKeepLabs(){
 iState[courseId].labs=labRows;iWrite()
}
// On iPhone, record the same timeline to a supported MP4 or WebM stream.
async function iExport(b){
 var m=labPlayer;if(!m||m.saving)return;
 var canvas=document.createElement('canvas');canvas.width=720;canvas.height=880;
 var type=typeof MediaRecorder!=='undefined'&&['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(function(t){return MediaRecorder.isTypeSupported(t)});
 if(!type||!canvas.captureStream){toast('此浏览器不支持录制，可在记录中回放。');return}
 labPause();m.saving=true;b.disabled=true;
 var ctx=canvas.getContext('2d'),stream,rec,timer,parts=[],player=[],out,recErr=false;
 var start=m.time,controls=labLayer.querySelectorAll('.labCtrl button,.labCtrl input,.labCtrl select,.labChapters button,[data-action="labSave"]');
 controls.forEach(function(n){n.disabled=true});
 var status=el('dirStatus');
 status.innerHTML='<p class="note">按原速录制画面与配乐，请保留前台。系统实时朗读不会写入文件。<span id="iPercent"></span></p><button id="iStop" class="secondary full">取消录制</button>';
 var canceled=false;el('iStop').onclick=function(){canceled=true};
 try{
  var act=soundContext();await act.resume();await m.ready;
  stream=canvas.captureStream(24);
  var tracks=m.tracks||[],audio=m.bgm||tracks.length&&m.voice;
  if(audio){
   out=act.createMediaStreamDestination();stream.addTrack(out.stream.getAudioTracks()[0]);
   function channel(buf,vol,at,rate,loop){
    var src=act.createBufferSource(),gain=act.createGain();src.buffer=buf;src.loop=loop;src.playbackRate.value=rate;gain.gain.value=vol;src.connect(gain);gain.connect(out);player.push({src:src,at:at})
   }
   if(m.bgm){var pcm=soundMusic(),music=act.createBuffer(1,pcm.length,24000);music.copyToChannel(pcm,0);channel(music,m.bgm,0,1,true)}
   tracks.forEach(function(c){if(m.voice)channel(c.buf,m.voice,c.at,c.speed,false)})
  }
  rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:1700000});
  var end=new Promise(function(resolve){rec.onstop=resolve;rec.onerror=function(){recErr=true;resolve()}});
  rec.ondataavailable=function(e){if(e.data.size)parts.push(e.data)};
  var stage,index=-1;
  async function paint(t){
   if(!m.r.director){labPaint(canvas,m.r,t);return}
   var i=m.timeline.index(t),s=m.r.steps[i],opt=m.choices[i]||0;
   if(i!==index){stage=dirStage(s);index=i}
   var w=Math.min(720,720*stage.ratio),h=w/stage.ratio,sec=t-m.timeline.starts[i];
   var img=await dirImage(stage,sec,opt,Math.round(w));
   ctx.fillStyle='#112729';ctx.fillRect(0,0,720,880);ctx.fillStyle='white';ctx.fillRect((720-w)/2,(720-h)/2,w,h);ctx.drawImage(img,(720-w)/2,(720-h)/2,w,h);
   dirSubtitles(ctx,dirCaption(s,sec,opt),720,160)
  }
  await paint(0);rec.start(1000);
  var t0=performance.now(),a0=act.currentTime;player.forEach(function(x){x.src.start(a0+x.at)});
  while(!recErr&&!canceled&&labPlayer===m&&!document.hidden){
   var t=(performance.now()-t0)/1000;if(t>=m.duration)break;
   await paint(t);if(labPlayer!==m)break;
   m.time=t;labControls();el('iPercent').textContent=' 已录制 '+Math.floor(100*t/m.duration)+'%';
   await new Promise(function(done){setTimeout(done,42)})
  }
  if(rec.state!=='inactive')rec.stop();
  await Promise.race([end,new Promise(function(resolve){timer=setTimeout(function(){recErr=true;resolve()},9000)})]);
  if(canceled||labPlayer!==m||document.hidden||performance.now()-t0<m.duration*1000-80){toast('已取消录制');return}
  if(recErr||!parts.length)throw Error('recording');
  var mp4=type.indexOf('mp4')!==-1;
  iSave(new Blob(parts,{type:mp4?'video/mp4':'video/webm'}),subject+'-'+m.r.id+(mp4?'.mp4':'.webm'))
 }catch(e){toast('未能录制视频。可以直接回放，或导出课件。')}
 finally{
  clearTimeout(timer);
  if(rec&&rec.state!=='inactive')try{rec.stop()}catch(e){}
  player.forEach(function(x){try{x.src.stop()}catch(e){}});
  if(stream)stream.getTracks().forEach(function(track){track.stop()});
  m.saving=false;controls.forEach(function(n){n.disabled=false});b.disabled=false;
  if(labPlayer===m){status.innerHTML='';m.time=start;labControls()}
 }
}
