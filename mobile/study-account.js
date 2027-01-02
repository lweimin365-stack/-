// The browser holds its login in this tab only. Guest data stays in the original stores.
var studyAccount=(function(){
 const endpoint=/*ACCOUNT_ENDPOINT*/'';
 const active=!iNative&&!iLan;
 const enabled=active&&!!endpoint&&location.protocol==='https:'&&location.origin==='https://lweimin365-stack.github.io'&&location.pathname.startsWith('/-/');
 const model=makeStudyRecords(),sessionKey='review.login.v1',dayKey='review.history.v1';
 let account=null,flight=null,retry=0,checking=false,loginID=0,lastSync='',notice='',failed=false,leaving=false;
 const read=(storage,key)=>{try{return JSON.parse(storage.getItem(key)||'null')}catch{return null}};
 if(enabled)try{
  const s=read(sessionStorage,sessionKey);
  if(s&&s.until>Date.now()&&/^[a-f0-9]{32}$/.test(s.account)&&/^[a-f0-9]{64}$/.test(s.token)&&s.data&&Array.isArray(s.queue))account=s;
  else sessionStorage.removeItem(sessionKey);
 }catch{}
 const scope=account?'.wx.'+account.account:'';
 if(account){
  const orig=iStorage;
  iStorage={
   getItem(k){return k==='study.subject'?orig.getItem(k):k==='study.web.endpoint'?null:sessionStorage.getItem(k+scope)},
   setItem(k,v){if(k==='study.subject')return orig.setItem(k,v);sessionStorage.setItem(k+scope,String(v))}
  }
 }
 function capture(){
  if(!account)return;
  try{sessionStorage.setItem(sessionKey,JSON.stringify(account))}catch{failed=true;notice='当前标签页的存储空间不足，请同步后再离开。'}
 }
 function scoped(name){return name+scope}
 function localData(){
  if(account)return account.data;
  const d=model.empty();
  try{
   d.days=read(localStorage,dayKey)||{};
   for(const id of Object.keys(model.sizes)){
    const x=id===courseId?progress:read(localStorage,'cn.studydeck.'+id+'.1');
    if(!x)continue;
    const c=d.courses[id];
    for(const [k,v] of Object.entries(x.record||{}))if(v==='yes'||v==='no')c.answers[k]=[0,v==='yes'?1:0];
    for(const [k,v] of Object.entries(x.marked||{}))if(v)c.stars[k]=[0,1]
   }
  }catch{failed=true}
  return d
 }
 function project(p,id,data){
  const c=data.courses[id]||{answers:{},stars:{}};p.record={};p.wrong={};p.marked={};
  for(const [k,v] of Object.entries(c.answers).sort((a,b)=>a[1][0]-b[1][0])){
   if(!Object.prototype.hasOwnProperty.call(B,k))continue;
   p.record[k]=v[1]?'yes':'no';if(!v[1])p.wrong[k]=1
  }
  for(const [k,v] of Object.entries(c.stars))if(v[1]&&Object.prototype.hasOwnProperty.call(B,k))p.marked[k]=1
 }
 function prepare(p,id){if(account)project(p,id,account.data)}
 function log(kind,q,value){
  if(!active||leaving)return;
  const at=Date.now(),e={kind,at,course:courseId};
  if(q)e.q=q;if(value!==undefined)e.value=value;
  if(!account){
   try{
    const d=model.empty();d.days=read(localStorage,dayKey)||{};
    model.apply(d,e);localStorage.setItem(dayKey,JSON.stringify(d.days))
   }catch{failed=true}
   return
  }
  if(account.until<=at){exit('登录已过期，请重新连接微信。');return}
  e.id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  model.apply(account.data,e);account.queue.push(e);capture();
  if(!retry)retry=setTimeout(()=>{retry=0;sync()},1200)
 }
 let last=Date.now(),tick=last,seconds=0,isActive=false;
 function step(){
  const now=Date.now();
  if(isActive)seconds+=Math.max(0,Math.min(16000,now-tick,last+60000-tick))/1000;
  tick=now;isActive=!document.hidden&&document.hasFocus()&&now-last<60000;
  if(seconds>=15||!isActive)flush()
 }
 function flush(){const n=Math.floor(seconds);if(n>0){seconds-=n;log('time',null,Math.min(n,60))}}
 async function request(payload){
  if(!enabled)throw Error('unavailable');
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),14000);
  try{
   const r=await fetch(endpoint,{method:'POST',body:JSON.stringify(payload),headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal});
   const obj=await r.json();
   if(!r.ok||obj.error)throw Error(obj.error||'unavailable');
   return obj
  }finally{clearTimeout(timer)}
 }
 function exit(message){
  leaving=true;
  try{
   sessionStorage.removeItem(sessionKey);
   for(const k of Object.keys(sessionStorage))if(scope&&k.endsWith(scope))sessionStorage.removeItem(k);
   if(message)sessionStorage.setItem('review.flash',message)
  }finally{location.reload()}
 }
 async function sync(){
  if(!account||leaving)return false;
  if(flight)return flight;
  flight=(async()=>{
   try{
    do{
     const events=account.queue.slice(0,60);
     const r=await request({op:'sync',token:account.token,events});
     if(leaving)return false;
     if(r.account!==account.account||!r.data)throw Error('auth');
     account.queue.splice(0,events.length);account.data=r.data;
     for(const e of account.queue)model.apply(account.data,e);
     project(progress,courseId,account.data);capture();
    }while(account.queue.length);
    lastSync=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});notice='';
    if(page.name==='home'&&!iModal&&!labPage&&!aiState)draw(scrollY);
    return true
   }catch(e){
    if(e.message==='auth'){exit('请重新微信登录，游客记录已保留。');return false}
    notice='同步未完成，记录暂存在本标签页。请联网后重试。';return false
   }finally{flight=null;syncLabel()}
  })();
  return flight
 }
 function syncLabel(){
  const n=el('acSyncLabel');
  if(n&&account)n.textContent=notice||(account.queue.length?'等待同步 '+account.queue.length+' 条':lastSync?'上次同步 '+lastSync:'已连接微信')
 }
 async function logout(){
  if(!account||checking)return;
  checking=true;
  try{
   step();flush();
   if(account.queue.length&&!await sync()&&!confirm('仍有未同步的学习记录。退出将丢失这些记录，仍要退出吗？'))return;
   leaving=true;
   try{await request({op:'logout',token:account.token})}catch{exit('已退出本机，云端登录将自动过期。');return}
   exit('已退出微信，已返回本机记录。')
  }finally{checking=false}
 }
 function duration(n){return n<60?n+' 秒':n<3600?Math.floor(n/60)+' 分钟':Math.floor(n/3600)+' 小时 '+Math.floor(n%3600/60)+' 分钟'}
 function metric(v,t){return '<div><b>'+esc(v)+'</b><small>'+esc(t)+'</small></div>'}
 function home(){
  if(!active)return '';
  return btn('accountOpen','<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20v-1.5c0-6.4 15-6.4 15 0V20"/></svg><strong>我的学习</strong><small>'+(account?'微信已登录':'本机记录')+'</small>'+ic('right'),'acEntry')
 }
 function profile(){
  if(!active)return;
  step();flush();
  const d=localData(),{counts,totals,today}=model.stats(d);
  const user=account?'微信用户 · '+account.account.slice(-6).toUpperCase():'当前浏览器';
  let text='<div id="studyProfile"><div class="acTop"><div><small>'+esc(user)+'</small><h3>今天学了 '+duration(today[3])+'</h3></div><span>'+today[2]+' 次模拟实验</span></div>'+
    '<div class="acNumbers">'+metric(today[0],'今日作答')+metric(today[0]?Math.round(100*today[1]/today[0])+'%':'—','今日答对率')+metric(totals.done-totals.yes,'待复习')+metric(totals.stars,'收藏')+'</div>';
  const recent=Array.from({length:7},(_,i)=>{const date=model.day(Date.now()-(6-i)*86400000);return {date,n:(d.days[date]||[0])[0]}});
  const max=Math.max(1,...recent.map(day=>day.n));
  text+='<div class="acSection"><h3>近 7 天作答</h3><div class="acChart">'+recent.map(({date,n},i)=>'<div><b>'+n+'</b><span><i style="height:'+Math.max(3,n*100/max)+'%"></i></span><small>'+(i===6?'今天':date.slice(5).replace('-','/'))+'</small></div>').join('')+'</div></div>'+
   '<div class="acSection"><h3>五科进度 <small>共练过 '+totals.done+' 题</small></h3>';
  for(const [id,c] of Object.entries(counts)){
   const limit=model.sizes[id];
   text+='<div class="acCourse"><div><b>'+esc(id==='mcu'?'单片机':courses[id])+'</b><small>待复习 '+(c.done-c.yes)+' · 已练 '+c.done+' / '+limit+'</small></div><span><i style="width:'+Math.min(100,c.done*100/limit)+'%"></i></span></div>'
  }
  text+='</div><div class="acPrivacy"><h3>'+(account?'微信学习账户':'保存学习记录')+'</h3>';
  if(account)text+='<p id="acSyncLabel" role="status"></p><div class="actions">'+btn('accountSync','立即同步')+btn('accountLogout','退出登录')+'</div><p>当前标签页登录，最长 12 小时。关闭前请确认同步成功。可在小程序内删除云端记录。</p>';
  else if(enabled)text+='<p>登录后单独保存微信账户的学习进度。当前游客记录仍留在此浏览器。</p>'+btn('accountLogin','微信登录','primary full');
  else text+='<p>学习进度保存在当前浏览器。清除网站数据会移除本机记录。微信同步尚未开通。</p>';
  text+='<details><summary>统计方法和隐私</summary><p>按北京时间统计，含重复作答和主观题自评。每题最近一次结果决定是否待复习。打开一次互动实验记一次。网页在前台且有焦点时计时，闲置一分钟后暂停。每天的统计从功能上线后开始，保留近 90 天。</p><p>微信登录后仅同步题号、答题对错、收藏状态、时间和实验次数。笔记、草稿、导入资料和 AI 对话不会随学习进度同步。模型密钥仅在本次打开期间有效。</p></details></div></div>';
  iLayer('我的学习',text);syncLabel();
  if(failed)toast('浏览器存储不可用，部分统计可能无法保存。')
 }
 let pairing=null;
 function close(){
  loginID++;
  if(pairing){const p=pairing;pairing=null;request({op:'cancel',code:p.code,ticket:p.ticket}).catch(()=>{})}
 }
 async function login(){
  if(!enabled||account)return;
  try{sessionStorage.setItem('review.check','1');sessionStorage.removeItem('review.check')}
  catch{toast('请允许本网站使用标签页存储后重试。');return}
  iLayer('微信登录','<div class="acPair" id="acPair" role="status">正在获取配对码…</div>');
  const id=++loginID;
  try{
   const p=await request({op:'start'});
   if(id!==loginID)return;
   if(!/^[2-9A-HJ-NP-Z]{8}$/.test(p.code)||!/^[a-f0-9]{64}$/.test(p.ticket))throw Error('invalid');
   pairing=p;
   const img=p.image&&/^[a-zA-Z0-9+/=]+$/.test(p.image)?'<img alt="微信小程序码" src="data:image/jpeg;base64,'+p.image+'">':'';
   el('acPair').innerHTML=img+'<p>'+(img?'用微信扫码，或在':'打开')+'「期末刷题」小程序，输入配对码。</p><strong>'+p.code.slice(0,4)+' '+p.code.slice(4)+'</strong><p id="acTimer"></p><small>请只确认自己打开的网页。同步五科答题、错题、收藏、实验次数和学习时长。游客记录保留在本机。</small>'+btn('accountOpen','取消','secondary full');
   const end=Math.min(p.until,Date.now()+180000);
   while(id===loginID){
    if(Date.now()>end)throw Error('expired');
    el('acTimer').textContent='等待手机确认 · '+Math.ceil((end-Date.now())/1000)+' 秒后过期';
    await new Promise(resolve=>setTimeout(resolve,2500));
    if(id!==loginID)return;
    const r=await request({op:'poll',ticket:p.ticket,code:p.code});
    if(id!==loginID){if(r.token)request({op:'logout',token:r.token}).catch(()=>{});return}
    if(r.waiting)continue;
    if(!/^[a-f0-9]{32}$/.test(r.account)||!/^[a-f0-9]{64}$/.test(r.token)||!r.data)throw Error('invalid');
    pairing=null;sessionStorage.setItem(sessionKey,JSON.stringify({account:r.account,token:r.token,until:r.until,data:r.data,queue:[]}));
    location.reload();return
   }
  }catch(e){
   if(id!==loginID)return;
   close();el('acPair').innerHTML='<p>'+(e.message==='expired'?'配对码已过期或取消。':'微信登录暂不可用，请检查网络后重试。')+'</p>'+btn('accountLogin','重新获取','primary full')+btn('accountOpen','返回我的学习','secondary full')
  }
 }
 function init(){
  if(!active)return;
  if(enabled)try{const msg=sessionStorage.getItem('review.flash');if(msg){sessionStorage.removeItem('review.flash');toast(msg)}}catch{}
  document.addEventListener('click',async ev=>{
   const b=ev.target.closest('[data-action^="account"]');if(!b||b.disabled)return;
   switch(b.dataset.action){
    case 'accountOpen':profile();break;
    case 'accountLogin':login();break;
    case 'accountSync':step();flush();b.disabled=true;await sync();if(el('studyProfile')){if(page.name==='home')draw(scrollY);profile()}break;
    case 'accountLogout':logout();break
   }
  });
  for(const type of ['pointerdown','keydown','scroll','touchstart','focus'])window.addEventListener(type,()=>{if(Date.now()-last>1000||!isActive){step();last=Date.now();isActive=!document.hidden&&document.hasFocus()}},{passive:true});
  document.addEventListener('visibilitychange',()=>{step();flush();if(account&&account.queue.length)sync()});
  for(const type of ['blur','pagehide'])window.addEventListener(type,()=>{step();flush();if(account&&account.queue.length)sync()});
  setInterval(()=>{step();if(account&&account.until<=Date.now()&&!leaving)exit('登录已过期，请重新登录。')},10000);
  step();
  if(account){sync();window.addEventListener('online',sync);window.addEventListener('focus',()=>{if(!leaving)sync()});setInterval(()=>{if(!document.hidden&&account.queue.length&&!leaving)sync()},30000)}
 }
 return {init,prepare,scoped,home,close,log}
})();
