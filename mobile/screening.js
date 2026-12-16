function dirTimeline(r){
 var total=0,starts=r.steps.map(function(s){var t=total;total+=s.duration||7;return t});
 return {total:total,starts:starts,index:function(t){var i=0;while(i<starts.length-1&&t>=starts[i+1])i++;return i}}
}
function dirCaption(s,t,option){
 var now='';
 s.cues.forEach(function(c){if(c.at<=t&&(c.option<0||c.option===option))now=c.text});
 return now||s.cues[0].text
}
function dirRender(m,i,t){
 var s=m.r.steps[i],option=m.choices[i]||0;
 if(i!==m.scene){
  m.scene=i;m.stage=dirStage(s);
  var frame=el('dirFrame');frame.textContent='';frame.appendChild(m.stage.svg);
  frame.setAttribute('aria-label',s.name);
  el('dirTitle').textContent=(i+1)+' / '+m.r.steps.length+'　'+s.name;
  el('dirOptions').innerHTML=s.options.map(function(x,j){return btn('dirOption:'+j,esc(x),j===option?'on':'')}).join('');
  el('dirOptions').hidden=!s.options.length
 }
 m.stage.draw(t,option);
 var caption=dirCaption(s,t,option);if(el('dirCaption').textContent!==caption)el('dirCaption').textContent=caption
}
function dirView(){
 return '<div class="dirTheater"><div id="dirTitle"></div><div id="dirFrame" role="img"></div><div id="dirCaption"></div></div><div id="dirOptions" hidden></div>'
}
function dirSetup(p){
 return '<label class="filmH" for="dirArt">画面与动作<small>留空由模型设计</small></label>'+
 '<textarea id="dirArt" class="field" maxlength="1000" rows="2" placeholder="例如，用地铁线路演示事务等待，镜头跟着列车走。">'+esc(p.art||'')+'</textarea>'
}
function dirAction(a){
 var m=labPlayer,p=labPage;
 if(a[0]==='dirOption'&&m){
  var i=m.scene;m.choices[i]=+a[1];m.scene=-1;labPause();labSeek(m.timeline.starts[i]);soundLoad(m);labToggle();return true
 }
 if(a[0]==='dirRedo'){
  var r=p.r;labGo({view:'film',source:r.source,focus:r.focus||'',art:r.art||'',style:r.label==='考前速记'?1:0});return true
 }
 if(a[0]==='dirDemo'){
  var steps=dirRead(directorExample);
  filmBuild({source:isOS?'chapter3':'chapter7',demo:true,focus:'',style:0},steps,'');return true
 }
 return false
}
function dirPosters(r){
 var frames=labLayer.querySelectorAll('[data-poster]');
 frames.forEach(function(n){
  var s=r.steps[+n.dataset.poster],stage=dirStage(s);stage.draw(s.poster,0);n.appendChild(stage.svg)
 })
}
function dirImage(stage,time,option,w){
 stage.draw(time,option);
 var node=stage.svg.cloneNode(true);
 node.setAttribute('width',w);node.setAttribute('height',Math.round(w/stage.ratio));
 var xml=new XMLSerializer().serializeToString(node);
 return new Promise(function(resolve,reject){
  var img=new Image();img.onload=function(){resolve(img)};img.onerror=function(){reject(Error('画面转换失败'))};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml)
 })
}
async function dirSlide(slide,s,txt){
 var stage=dirStage(s),img=await dirImage(stage,s.poster,0,Math.round(Math.min(1400,1200*stage.ratio)));
 var canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
 var ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0);
 var w=Math.min(7,5.25*stage.ratio),h=w/stage.ratio;
 slide.addImage({data:canvas.toDataURL('image/png'),x:.7+(7-w)/2,y:1.78+(5.25-h)/2,w:w,h:h,altText:s.name});
 txt(s.note,8.03,1.8,4.66,5.14,21,'173C39');
 slide.addNotes(pptText(s.note))
}
function dirSubtitles(ctx,str,w,h){
 var size=29,lines;
 do{
  ctx.font=size+'px "Microsoft YaHei","Noto Sans SC",sans-serif';
  var line='';lines=[];
  Array.from(str).forEach(function(ch){
   if(ch==='\n'||ctx.measureText(line+ch).width>w-62){lines.push(line);line=''}
   if(ch!=='\n')line+=ch
  });lines.push(line);if(lines.length*size*1.44<h-16&&(lines.length===1||lines[lines.length-1].length>2||size<=23))break;
  size--
 }while(size>12);
 ctx.fillStyle='#112729';ctx.fillRect(0,880-h,w,h);
 ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
 lines.forEach(function(x,i){ctx.fillText(x,w/2,880-h/2+(i-(lines.length-1)/2)*size*1.44,w-48)})
}
async function dirEncode(m){
 var r=m.r,canvas=document.createElement('canvas');canvas.width=720;canvas.height=880;
 var ctx=canvas.getContext('2d',{alpha:false});
 var target=new WebMMuxer.ArrayBufferTarget(),mux=await soundMux(m,target);
 var encoder=null,err=null,size=0,choices=m.choices.slice();
 var config={codec:'vp8',width:720,height:880,bitrate:Math.min(1700000,Math.floor(112000000/m.duration)),framerate:24};
 if(typeof VideoEncoder!=='undefined'&&typeof VideoFrame!=='undefined')try{
  if((await VideoEncoder.isConfigSupported(config)).supported){
   encoder=new VideoEncoder({output:function(chunk,meta){size+=chunk.byteLength;mux.addVideoChunk(chunk,meta)},error:function(e){err=e}});
   encoder.configure(config)
  }
 }catch(e){encoder=null}
 var fps=encoder?24:Math.min(9,330/m.duration);
 try{
  for(var i=0;i<r.steps.length;i++){
   var s=r.steps[i],stage=dirStage(s),n=Math.max(2,Math.ceil(s.duration*fps)),option=choices[i]||0;
   var w=Math.min(720,720*stage.ratio),h=w/stage.ratio;
   for(var j=0;j<n+(i===r.steps.length-1?1:0);j++){
    if(labPlayer!==m||err||size>17600000)throw Error('export');
    var t=j*s.duration/n,stamp=Math.round((m.timeline.starts[i]+t)*1e6);
    var img=await dirImage(stage,t,option,Math.round(w));
    ctx.fillStyle='#112729';ctx.fillRect(0,0,720,880);ctx.fillStyle='#fff';ctx.fillRect((720-w)/2,(720-h)/2,w,h);ctx.drawImage(img,(720-w)/2,(720-h)/2,w,h);
    dirSubtitles(ctx,dirCaption(s,t,option),720,160);
    if(encoder){
     var frame=new VideoFrame(canvas,{timestamp:stamp});
     try{encoder.encode(frame,{keyFrame:j%48===0})}finally{frame.close()}
     if(encoder.encodeQueueSize>6)await encoder.flush()
    }else{
     var bytes=labVp8(canvas);size+=bytes.length;mux.addVideoChunkRaw(bytes,'key',stamp)
    }
    if(j%6===0){
     if(el('dirStatus'))el('dirStatus').textContent='正在导出 '+Math.round(stamp/10000/m.duration)+'%';
     await new Promise(function(resolve){setTimeout(resolve,1)})
    }
   }
  }
  if(encoder)await encoder.flush();
  if(err||size>17800000)throw Error('export');
  mux.finalize();return new Blob([target.buffer],{type:'video/webm'})
 }finally{if(encoder&&encoder.state!=='closed')encoder.close();if(labPlayer===m&&el('dirStatus'))el('dirStatus').textContent=''}
}
