var voiceClips=/*VOICE_CLIPS*/,voiceId=0,voiceJob,lessonCtx,musicPcm;
function soundPanel(){
 return '<div class="soundBox"><label>旁白<input type="range" min="0" max="100" value="93" id="voiceLevel"></label><label>配乐<input type="range" min="0" max="100" value="32" id="musicLevel"></label></div><div id="voiceNote" role="status"></div>'
}
function soundContext(){
 if(!lessonCtx)lessonCtx=new (window.AudioContext||window.webkitAudioContext)({sampleRate:24000});
 return lessonCtx
}
function soundStop(m){
 if(!m)return;
 if(m.sources)m.sources.forEach(function(src){try{src.stop()}catch(e){}});
 m.sources=[]
}
function soundClose(m){
 soundStop(m);
 if(voiceJob&&voiceJob.owner===m){
  try{window.StudyVoice.cancel()}catch(e){}
  window.voiceReady(voiceJob.id,false)
 }
}
window.voiceReady=function(id,ok){
 if(!voiceJob||voiceJob.id!==id)return;
 var job=voiceJob;voiceJob=null;clearTimeout(job.timer);
 var data='';
 try{if(ok)data=window.StudyVoice.read(id)}catch(e){}
 job.finish(data)
};
function soundNative(m,text,duration){
 return new Promise(function(finish){
  var id=++voiceId;
  voiceJob={id:id,owner:m,finish:finish,timer:setTimeout(function(){window.voiceReady(id,false)},20000)};
  try{window.StudyVoice.synthesize(id,text,Math.min(1.65,Math.max(1,text.length/4.4/duration)))}catch(e){window.voiceReady(id,false)}
 })
}
// Original electric-piano pattern with soft bass, two overlapping phrases and a short echo.
function soundMusic(){
 if(musicPcm)return musicPcm;
 var rate=24000,pcm=new Float32Array(24*rate);
 function note(beat,midi,gain,life){
  var shift=Math.round(beat*.75*rate),freq=2*Math.PI*440*Math.pow(2,(midi-69)/12)/rate;
  for(var j=0;j<life*rate;j++){
   var t=j/rate,x=freq*j,env=(1-Math.exp(-52*t))*Math.exp(-5*t/life)*Math.min(1,14*(life-t));
   pcm[(shift+j)%pcm.length]+=gain*env*(Math.sin(x)+.18*Math.sin(2.002*x)+.045*Math.sin(3*x))
  }
 }
 var chords=[[50,57,61,66],[45,52,59,61],[47,54,57,62],[43,50,57,59],[50,57,64,66],[49,56,59,64],[47,54,61,62],[45,52,57,61]];
 var melody=[78,76,73,71,74,73,69,71,78,81,76,73,74,76,73,69];
 chords.forEach(function(c,i){
  note(i*4,c[0]-12,.115,3.7);
  c.forEach(function(n,j){note(i*4+j*.10,n,.075,3.95)});
  note(i*4+2.18,c[2],.050,1.82);
  for(var j=0;j<2;j++){
   var b=i*4+.5+j*1.75;note(b,melody[i*2+j],.086,2.2);note(b+.53,melody[i*2+j],.021,1.7)
  }
 });musicPcm=pcm;return pcm
}
function soundList(m){
 var clips=[];
 m.r.steps.forEach(function(s,i){
  var chosen=m.choices[i]||0;
  var cues=m.r.director?s.cues.filter(function(c){return c.option<0||c.option===chosen}):[{at:0,text:s.note}];
  cues.forEach(function(c,j){
   var seconds=(cues[j+1]?cues[j+1].at:s.duration||7)-c.at;
   if(seconds>.08)clips.push({time:m.timeline.starts[i]+c.at,seconds:seconds,text:c.text,clip:c.clip})
  })
 });return clips
}
async function soundPrepare(m){
 var generation=m.audioGen=(m.audioGen||0)+1,tracks=[],ctx=soundContext(),native=window.StudyVoice;
 var valid=function(){return m===labPlayer&&generation===m.audioGen};
 m.tracks=tracks;m.voiced=false;
 var status=el('voiceNote');
 if(!m.r.demo&&native){
  for(var t=0;t<35&&valid()&&native.status()===0;t++)await new Promise(function(done){setTimeout(done,100)});
 }
 if(!m.r.demo&&(!native||native.status()!==1)){
  if(valid())status.textContent='旁白需要系统离线中文语音，当前仅播放配乐。';return
 }
 var list=soundList(m);
 for(var i=0;i<list.length&&valid();i++){
  var c=list[i],key=m.r.demo?'clip'+c.clip:c.text+'|'+c.seconds;
  status.textContent='准备旁白 '+(i+1)+' / '+list.length;
  var buf=m.soundCache.get(key);
  if(!buf){
   var str=m.r.demo?voiceClips[+c.clip]:await soundNative(m,c.text,c.seconds);
   if(!valid())return;
   if(!str)throw Error('no voice');
   var bytes=Uint8Array.from(atob(str),function(x){return x.charCodeAt(0)});
   buf=await ctx.decodeAudioData(bytes.buffer);m.soundCache.set(key,buf)
  }
  var stretch=Math.max(1,buf.duration/Math.max(.1,c.seconds-.06));
  tracks.push({buf:buf,at:c.time,speed:stretch,end:c.time+buf.duration/stretch})
 }
 if(valid()){m.voiced=!!tracks.length;status.textContent=''}
}
function soundLoad(m){
 if(voiceJob&&voiceJob.owner===m)soundClose(m);
 m.soundReady=false;
 m.ready=soundPrepare(m).catch(function(){if(labPlayer===m)el('voiceNote').textContent='中文语音合成失败，请检查系统语音包。'}).then(function(){if(labPlayer===m&&m.ready===task)m.soundReady=true});
 var task=m.ready
}
function soundInit(m){
 m.soundCache=new Map();m.voice=.93;m.bgm=.32;
 ['voiceLevel','musicLevel'].forEach(function(id,i){
  var n=el(id);
  try{var old=localStorage.getItem('mixer.'+id);if(old!=null)n.value=old}catch(e){}
  m[i?'bgm':'voice']=+n.value/100;
  n.oninput=function(){
   m[i?'bgm':'voice']=+n.value/100;
   try{localStorage.setItem('mixer.'+id,n.value)}catch(e){}
   if(m.playing)soundPlay(m)
  }
 });soundLoad(m)
}
function soundPlay(m){
 soundStop(m);
 if(!m.soundReady||!lessonCtx)return;
 var ctx=soundContext();ctx.resume().catch(function(){});
 var t0=ctx.currentTime,base=m.time;
 function play(buf,at,speed,vol,loop){
  var src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=buf;src.loop=!!loop;src.playbackRate.value=speed*m.speed;gain.gain.value=vol;
  src.connect(gain);gain.connect(ctx.destination);
  src.start(t0+Math.max(0,at-base)/m.speed,Math.max(0,base-at)*speed%(loop?buf.duration:1e8));m.sources.push(src);
  return gain.gain
 }
 if(!m.music){
  var pcm=soundMusic();m.music=ctx.createBuffer(1,pcm.length,24000);m.music.copyToChannel(pcm,0)
 }
 var gain=play(m.music,0,1,m.bgm,true);
 (m.tracks||[]).forEach(function(c){
  if(c.end<=base||!m.voice)return;
  play(c.buf,c.at,c.speed,m.voice,false);
  gain.setValueAtTime(m.bgm*.46,t0+Math.max(0,c.at-base)/m.speed);
  gain.linearRampToValueAtTime(m.bgm,t0+(c.end-base)/m.speed+.15);
  gain.setValueAtTime(m.bgm*.46,t0+Math.max(0,c.end-base-.02)/m.speed)
 })
}
async function soundMux(m,target){
 await m.ready;
 if(m!==labPlayer)throw Error('cancel');
 var voice=m.voice,vol=m.bgm,list=m.tracks||[],music=soundMusic();
 var opts={target:target,video:{codec:'V_VP8',width:720,height:880}};
 if(!vol&&(!voice||!list.length))return new WebMMuxer.Muxer(opts);
 if(typeof AudioEncoder==='undefined'||typeof AudioData==='undefined')throw Error('audio');
 opts.audio={codec:'A_OPUS',sampleRate:48000,numberOfChannels:1};
 var mux=new WebMMuxer.Muxer(opts),failed=null,first=null;
 var enc=new AudioEncoder({output:function(chunk,meta){
  if(first===null)first=chunk.timestamp;
  mux.addAudioChunk(chunk,meta,chunk.timestamp-first)
 },error:function(e){failed=e}});
 try{
  enc.configure({codec:'opus',numberOfChannels:1,sampleRate:48000,bitrate:64000});
  var idx=0,duck=1;
  for(var k=0;k<Math.ceil(m.duration*50);k++){
   var samples=new Float32Array(960);
   for(var j=0;j<960;j++){
    var n=k*960+j,t=n/48000;
    while(idx<list.length&&list[idx].end<=t)idx++;
    var c=list[idx],talk=c&&t>=c.at&&voice>0;
    duck+=((talk?.46:1)-duck)*.00025;
    var v=0;
    if(talk){
     var pos=(t-c.at)*c.speed*c.buf.sampleRate,ix=Math.floor(pos),buf=c.buf.getChannelData(0);
     v=(buf[ix]||0)*(1-(pos-ix))+(buf[ix+1]||0)*(pos-ix)
    }
    samples[j]=Math.min(1,Math.max(-1,v*voice+music[(n>>1)%music.length]*vol*duck*Math.min(1,(m.duration-t)*3)))
   }
   var audio=new AudioData({format:'f32',sampleRate:48000,numberOfFrames:960,numberOfChannels:1,timestamp:k*20000,data:samples});
   enc.encode(audio);audio.close();
   if(k%40===39)await enc.flush();
   if(failed||labPlayer!==m)throw Error('audio')
  }
  await enc.flush();if(failed)throw Error('audio')
 }finally{if(enc.state!=='closed')enc.close()}
 return mux
}
