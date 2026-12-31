// Voice tutoring is opt-in. Keep the existing tutor and its turn history as
// the only source of truth. Stale recognition and speech events are ignored.
var petSession=0,petListener=null,petSpeech=null;
function petFace(){
 return '<svg class="petFace" aria-hidden="true" viewBox="0 0 80 80"><circle cx="40" cy="41" r="37" fill="#d2eee1"/>'+
 '<g stroke="#22574c" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path fill="#f3bf6b" d="M12 38Q7 6 27 23Q40 18 53 23Q73 6 68 38C79 77 1 77 12 38Z"/>'+
 '<path fill="#fff9e6" stroke="none" d="M16 48Q26 29 40 42Q54 29 64 48C66 69 14 69 16 48Z"/>'+
 '<path fill="#54b581" d="M40 22Q25 23 25 10Q38 9 40 22Q39 6 56 6Q57 19 40 22Z"/>'+
 '<path fill="#fff" d="M40 72Q30 65 15 67V55Q29 53 40 61Q51 53 65 55V67Q50 65 40 72ZM40 61V72"/>'+
 '<g class="petEyes" fill="#163a36"><ellipse cx="28" cy="40" rx="2" ry="3"/><ellipse cx="52" cy="40" rx="2" ry="3"/></g>'+
 '<path d="M18 46h6m32 0h6" stroke="#f08e74" stroke-width="4"/><path class="petSmile" d="M36 47Q40 52 44 47" fill="none"/>'+
 '<ellipse class="petMouth" cx="40" cy="49" rx="4" ry="3.5" fill="#d76453"/></g></svg>'
}
function petMicLabel(){return petPref.autoSend?'说话提问，识别后自动发送':'说话输入，检查后发送'}
function petStage(){
 return '<div id="petStage">'+petFace()+'<div id="petBubble" role="status">我是'+esc(petPref.name)+'。点麦克风说话，'+(petPref.autoSend?'说完自动提问。':'检查文字后发送。')+'</div>'+
 aiTool('petSettings','Settings2','伴学设置')+aiTool('petReplay','AudioOn','朗读上一条回答')+'</div>'
}
function petSay(s){
 var n=el('petBubble');if(n){n.textContent=s;n.scrollTop=0}
 el('petCaption').textContent=s
}
function petBusy(pending){
 if(!el('petStage'))return;
 petSay(pending?'我在想这道题怎么讲更好懂…':'可以继续提问。');
 aiLayer.querySelectorAll('.petMic,[data-action=petReplay]').forEach(function(n){n.disabled=pending})
}
function petPlaying(on){
 petDock.classList.toggle('speaking',on);
 var stage=el('petStage');if(!stage)return;
 stage.classList.toggle('speaking',on);
 var control=stage.querySelector('[data-action=petReplay]');
 control.innerHTML=aiIcon(on?'Square':'AudioOn');
 control.title=on?'停止朗读':'朗读上一条回答';control.setAttribute('aria-label',control.title)
}
function petStop(){
 ++petSession;
 var prev=petListener,voice=petSpeech;
 petListener=null;petSpeech=null;
 if(prev){
  clearTimeout(prev.timer);
  if(prev.rec)try{prev.rec.abort()}catch(e){}
  if(el('aiQuestion')){el('aiQuestion').readOnly=false;el('aiQuestion').value=prev.draft;fitDraft()}
  if(el('petStage')){
   el('petStage').classList.remove('listening');
   var n=aiLayer.querySelector('.petMic');n.innerHTML=aiIcon('Mic');n.setAttribute('aria-label',petMicLabel());
   aiLayer.querySelector('.aiSend').disabled=false
  }
 }
 if(voice){
  clearTimeout(voice.timer);
  try{if(voice.native)window.StudyVoice.quiet();else window.speechSynthesis.cancel()}catch(e){}
 }
 petPlaying(false)
}
function petListen(){
 if(petListener){petStop();petSay('已取消语音提问。');return}
 if(!aiState.cfg.saved){aiSettings();aiNote('先设置接口，再点麦克风提问。');return}
 if(!memReady)return aiNote('正在读取对话，请稍后再试。');
 petStop();
 var R=window.SpeechRecognition||window.webkitSpeechRecognition,native=window.StudyVoice&&window.StudyVoice.listen;
 if(!R&&!native){petSay('当前设备不支持语音识别。可以用键盘听写，再点发送。');return}
 var l=petListener={id:++petSession,draft:el('aiQuestion').value,st:aiState};
 var mic=aiLayer.querySelector('.petMic');mic.innerHTML=aiIcon('Square');mic.setAttribute('aria-label','取消语音提问');
 aiLayer.querySelector('.aiSend').disabled=true;el('aiQuestion').readOnly=true;
 el('petStage').classList.add('listening');petSay(petPref.autoSend?'正在听… 说完自动发送，点方块取消。':'正在听… 说完后可以修改，点方块取消。');aiNote('');
 l.timer=setTimeout(function(){window.petVoiceResult(l.id,false,'等待超时，请重新说一次。')},60000);
 try{
  if(native){window.StudyVoice.listen(l.id);return}
  var rec=l.rec=new R();rec.lang='zh-CN';rec.continuous=false;rec.interimResults=true;
  rec.onresult=function(e){
   if(petListener!==l)return;
   var text='',final='';
   for(var i=0;i<e.results.length;i++){
    text+=e.results[i][0].transcript;
    if(e.results[i].isFinal)final+=e.results[i][0].transcript
   }
   petSay(text);l.text=final
  };
  rec.onend=function(){window.petVoiceResult(l.id,!!l.text,l.text||'没听清，再说一次吧。')};
  rec.onerror=function(e){window.petVoiceResult(l.id,false,e.error==='not-allowed'?'麦克风权限未开启，可以继续打字。':'没听清，检查语音服务后再试。')};
  rec.start()
 }catch(e){window.petVoiceResult(l.id,false,'无法启动语音输入，可以在下方打字。')}
}
window.petVoiceResult=function(id,ok,text){
 var l=petListener;
 if(!l||l.id!==id||aiState!==l.st||!el('petStage'))return;
 petStop();
 if(!ok||!text.trim()){petSay(text||'已取消语音提问。');return}
 if(!petPref.autoSend){
  var field=el('aiQuestion'),draft=l.draft+(l.draft?'\n':'')+text.trim();
  if(draft.length>2400){petSay('输入框已满，请缩短草稿后再说。');return}
  field.value=draft;field.dispatchEvent(new Event('input',{bubbles:true}));petSay('已转成文字，检查后点发送。');return
 }
 aiQuickAsk(['语音提问',text.trim().slice(0,2400)])
};
function petReply(text,manual){
 petStop();
 var temp=document.createElement('div');temp.innerHTML=aiFormat(text);
 temp.querySelectorAll('.katex-mathml').forEach(function(n){n.remove()});
 temp.querySelectorAll('pre').forEach(function(n){n.textContent='代码请看上方示例。'});
 temp.querySelectorAll('p,li,td,th,h2,h3,h4,br').forEach(function(n){n.appendChild(document.createTextNode(' '))});
 var plain=temp.textContent.replace(/\s+/g,' ').trim()||text;
 if(!manual&&!petPref.autoSpeak){petSay(plain);return}
 var parts=plain.match(/[^。！？；\n]{1,75}[。！？；]?|[。！？；]/gu)||[plain];
 var s=petSpeech={parts:parts,index:0,native:false};
 function fail(){
  if(s!==petSpeech)return;
  petStop();petSay(plain);if(!el('petStage'))return toast('朗读中断，打开伴学可查看完整回答');aiNote('系统朗读不可用，请检查中文语音或点喇叭重试。',true)
 }
 function next(){
  if(s!==petSpeech)return;
  clearTimeout(s.timer);
  if(s.index===parts.length){petSpeech=null;petPlaying(false);return}
  var part=parts[s.index++],id=s.id=1000000+(++petSession);
  petSay(part);petPlaying(true);
  s.timer=setTimeout(fail,40000);
  try{
   if(window.StudyVoice&&window.StudyVoice.speak&&window.StudyVoice.status()===1){
    s.native=true;window.StudyVoice.speak(id,part,petPref.rate,petPref.pitch);return
   }
   if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return fail();
   var u=s.utterance=new SpeechSynthesisUtterance(part);u.lang='zh-CN';u.rate=petPref.rate;u.pitch=petPref.pitch;
   var voices=window.speechSynthesis.getVoices?window.speechSynthesis.getVoices():[];
   var zh=voices.filter(function(v){return /^zh/i.test(v.lang)});
   if(zh.length)u.voice=zh.find(function(v){return v.localService})||zh[0];
   u.onend=function(){if(id===s.id)next()};u.onerror=function(){if(id===s.id)fail()};
   window.speechSynthesis.speak(u)
  }catch(e){fail()}
 }
 s.done=function(ok){if(ok)next();else fail()};next()
}
window.petSpoken=function(id,ok){if(petSpeech&&petSpeech.native&&petSpeech.id===id)petSpeech.done(ok)};
function petAction(op){
 if(op==='petOpen'){
  if(aiJob){toast('请先完成或停止当前解答');return true}
  if(aiState&&!aiState.inline){if(!aiState.settings&&!aiState.pet){aiState.pet=true;petStop();aiChat()}return true}
  petStop();
  var src=aiState&&aiState.inline?aiState.source:aiSource();
  if(page.name==='recall'&&!aiState){
   var start=content.querySelector('.recCols').getBoundingClientRect().bottom;
   var row=Array.from(content.querySelectorAll('.recRow')).find(function(n){return n.getBoundingClientRect().bottom>start+12});
   if(row)src=fromQuiz(B[row.id.slice(4)],'','')
  }
  var citations=aiState&&aiState.inline&&aiState.source.id===src.id?aiState.picked:null;
  if(aiState&&aiState.inline)closeInline(false);
  if(labPage&&!labLayer.hidden){
   if(labPage.qid&&B[labPage.qid])src=fromQuiz(B[labPage.qid],'','');
   labLayer.setAttribute('inert','');document.body.classList.add('petOverLab')
  }
  ink.close();aiOpen(false,undefined,src,0,false,true);
  if(citations&&citations.length&&aiState.source.id===src.id){aiState.picked=citations;pickRefresh()}
  return true
 }
 if(!aiState||!aiState.pet||!el('petStage')||aiJob)return false;
 if(op==='petMic'){petListen();return true}
 if(op==='petReplay'){
  if(petSpeech){petStop();petSay('已停止朗读。');return true}
  var pairs=aiState.chat.pairs;
  if(pairs.length)petReply(pairs[pairs.length-1].a,true);else petSay('等我答完第一道题，就能点这里重听。');
  return true
 }
 return false
}
window.addEventListener('pagehide',petStop);
