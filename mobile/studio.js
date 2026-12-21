function studioHome(){
 return '<div class="studioHome">'+btn('studio',aiIcon('Clapperboard')+'AI 动画与 PPT','studioMain')+btn('filmRecords',aiIcon('History')+'讲解记录')+'</div>'
}
function studioTools(r){
 var ch=points[r.k].ch,sim=!isDB?'':ch===7?'lock':ch===5||r.k==='key'?'key':ch===2||ch===4?'sql':'';
 var action=sim?'simOpen:'+sim+':'+r.qid:r.qid?'labOpen:'+r.qid:'labTopic:'+r.k;
 return '<div class="studioTools">'+btn(action,aiIcon('FlaskConical')+(sim?simScenes[sim][0]:'做实验'),'labLink')+btn('studioDeck',aiIcon('PanelTopOpen')+'预览并导出 PPT','labLink')+'</div>'
}
function studioPicker(){
 var wrong=Q.filter(function(q){return progress.wrong[q.id]});
 el('labBody').innerHTML=(isMCU?btn('film:mcu154',aiIcon('Play')+'流水灯 · 追踪一个 0 的位置<small>单片机示例</small>'+aiIcon('ChevronRight'),'dirHero'):btn('dirDemo',aiIcon('Play')+'死锁 · 两列车相互等待<small>离线示范</small>'+aiIcon('ChevronRight'),'dirHero'))+'<h3 class="filmH">选择章节</h3>'+chTitles.slice(1).map(function(name,i){
  return row('film:chapter'+(i+1),name,'',i+1)
 }).join('')+'<h3 class="filmH">按题讲解</h3><input type="search" class="field" id="studioQuery" placeholder="输入题干、知识点或题号" aria-label="搜索题目">'+
 '<div id="studioMatches"></div>';
 function matches(){
  labPage.query=el('studioQuery').value;
  var term=labPage.query.trim().toLowerCase();
  var found=term?Q.filter(function(q){return q.search.includes(term)||q.tags.some(function(k){return points[k].name.toLowerCase().includes(term)})}):wrong.length?wrong:Q;
  el('studioMatches').innerHTML='<h3 class="labGroup">'+(term?'匹配题目':wrong.length?'我的错题':'全部题目')+' · '+found.length+'</h3>'+
  found.map(function(q){return row('film:'+q.id,clipWords(q.stem,43),q.label+' · '+points[q.tags[0]].name)}).join('')
 }
 el('studioQuery').value=labPage.query||'';el('studioQuery').oninput=matches;matches()
}
function studioSwitch(p){
 return '<div class="labTabs studioTabs">'+btn('studioMode:movie',aiIcon('Film')+'看动画',!p.deck?'on':'')+
 btn('studioMode:deck',aiIcon('PanelTopOpen')+'做 PPT',p.deck?'on':'')+'</div>'
}
function deckTitle(r){
 return B[r.source]?B[r.source].title:chTitles[+r.source.slice(7)]||r.title
}
function deckSub(r){
 return (B[r.source]?B[r.source].label:'第 '+r.source.slice(7)+' 章')+'　·　'+r.label
}
function deckDraw(p){
 var r=p.r,i=p.index||0,s=r.steps[i-1],n=r.steps.length,body=el('labBody');
 body.innerHTML='<div class="deckTop">'+btn('studioWatch',aiIcon('Play')+'看动画','labLink')+
 btn('studioExport',aiIcon('Download')+'导出 PPTX','primary')+'</div>'+
 (labTemp[r.id]?'<p class="topnote">当前记录仅临时保留，请及时导出。</p>':'')+
 '<div class="deckPreview" aria-live="polite">'+(!s?
 '<div class="deckCover"><small>'+subject+'</small><h2>'+esc(deckTitle(r))+'</h2><p>'+esc(deckSub(r))+'</p></div>':
 '<div class="deckBody"><small>'+esc(deckSub(r))+'</small><h2>'+esc(s.name)+'</h2>'+
 (r.director?'<div class="dirPoster" data-poster="'+(i-1)+'"></div>':diagramHtml(s.kind,deckRows(s)))+'<p>'+esc(s.note)+'</p></div>')+'</div>'+
 '<div class="deckNav">'+aiTool('studioAt:'+Math.max(0,i-1),'ChevronLeft','上一页')+'<b>'+(i+1)+' / '+(n+1)+'</b>'+aiTool('studioAt:'+Math.min(n,i+1),'ChevronRight','下一页')+'</div>'+
 '<p class="savedText">'+esc(r.model||'离线讲解')+' · 内容预览 · 导出为 16∶9 可编辑课件</p>'+
 (r.model?'<p class="note">AI 讲解可能有误，复习时请核对题库解析。</p>':'')+
 '<div class="deckList">'+[null].concat(r.steps).map(function(x,j){return btn('studioAt:'+j,'<small>'+('0'+(j+1)).slice(-2)+'</small>'+esc(x?x.name:'封面')+(j===i?aiIcon('Check'):''),i===j?'on':'')}).join('')+'</div>';
 if(r.director)dirPosters(r);
 body.querySelector('.deckNav button').disabled=!i;body.querySelector('.deckNav button:last-child').disabled=i===n;
 body.scrollTop=0
}
function passes(s,v){return s.op==='>'?+v>s.limit:s.op==='<'?+v<s.limit:s.op==='<='?+v<=s.limit:s.op==='='?+v===s.limit:+v>=s.limit}
function deckRows(s){
 if(s.kind!=='filter')return s.rows;
 return [['对象','数值 '+s.op+' '+s.limit+'？']].concat(s.rows.map(function(a){return [a[0],a[1]+'　'+(passes(s,a[1])?'保留':'剔除')]}))
}
function pptText(v){return String(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').trim()}
function pptSize(str,w,h,max){
 var chars=Array.from(pptText(str)),size=max;
 for(;size>10;size--){
  var len=0,lines=1;
  chars.forEach(function(c){
   var cw=c.charCodeAt(0)<128?.62:1.03;
   if(c==='\n'||(len+cw)*size>w*70){lines++;len=0}
   if(c!=='\n')len+=cw
  });
  if(lines*size*1.42<=h*72)break
 }
 return size
}
async function makeDeck(r){
 var doc=new PptxGenJS(),face='Microsoft YaHei',ink='143C3C',green='106854',gold='F3BC63',blue='205D88',white='FFFFFF',W=13.333;
 doc.layout='LAYOUT_WIDE';doc.author='期末刷题';doc.subject=subject;doc.title=pptText(r.title);
 doc.theme={headFontFace:face,bodyFontFace:face,lang:'zh-CN'};
 var slide;
 function rect(x,y,w,h,color){slide.addShape(doc.ShapeType.rect,{x:x,y:y,w:w,h:h,fill:{color:color},line:{transparency:100}})}
 function txt(str,x,y,w,h,size,color,bold,align){
  slide.addText(pptText(str),{x:x,y:y,w:w,h:h,fontFace:face,fontSize:pptSize(str,w,h,size),color:color,bold:!!bold,margin:0,paraSpaceAfter:0,align:align||'left',valign:'middle',lang:'zh-CN',fit:'shrink',breakLine:false})
 }
 slide=doc.addSlide();slide.background={color:ink};
 txt(subject,.87,.71,8,.55,24,'B5E6D7',true);
 rect(.9,2.25,1.1,.075,gold);
 txt(deckTitle(r),.86,2.56,11.65,1.72,48,white,true);
 txt(deckSub(r),.9,5.8,11.5,.65,23,'FBE9C4');
 slide.addNotes(pptText(r.title)+(r.focus?'\n'+pptText(r.focus):''));
 for(var i=0;i<r.steps.length;i++){
  var s=r.steps[i];
  slide=doc.addSlide();slide.background={color:'F6F9F7'};
  txt(deckSub(r),.72,.27,10.5,.39,15,green,true);
  txt((i+1)+' / '+r.steps.length,11.25,.27,1.35,.39,15,green,true,'right');
  txt(s.name,.7,.79,11.95,.76,33,ink,true);
  if(r.director){await dirSlide(slide,s,txt);continue}
  var rows=deckRows(s),count=rows.length;
  if(s.kind==='flow'||s.kind==='er'){
   var rh=3.67/count;
   rows.forEach(function(a,j){
    var y=1.77+j*rh;
    if(j<count-1)rect(1.105,y+rh*.5,.035,rh,'B2CFC4');
    var dia=s.kind==='er'&&j===1;
    slide.addShape(dia?doc.ShapeType.diamond:doc.ShapeType.ellipse,{x:.84,y:y+rh*.5-.28,w:.56,h:.56,fill:{color:dia?'A96322':green},line:{transparency:100}});
    txt(String(j+1),.86,y+rh*.5-.24,.52,.48,16,white,true,'center');
    txt(a[0],1.72,y,3.63,rh-.035,23,blue,true);
    txt(a[1],5.7,y,6.8,rh-.035,22,ink)
   })
  }else{
   var heights=Math.min(1.27,3.48/count),cols=[4.12,7.78];
   var nativeRows=rows.map(function(pair,j){
    return pair.map(function(val,k){
     var head=(s.kind==='table'||s.kind==='filter')&&!j;
     return {text:pptText(val),options:{bold:head||!k,color:head?white:k?ink:blue,fill:{color:head?green:k?white:'E4EFF3'},fontSize:pptSize(val,cols[k]-.41,heights-.075,22)}}
    })
   });
   slide.addTable(nativeRows,{x:.72,y:1.79+(3.54-count*heights)/2,w:11.9,colW:cols,rowH:heights,border:{type:'solid',pt:1,color:'D5E3DC'},autoPage:false,fontFace:face,valign:'middle',margin:[.02,.15,.02,.15],paraSpaceAfter:0,lang:'zh-CN'})
  }
  rect(0,5.68,W,1.82,ink);
  txt(s.note,.73,5.81,11.87,1.49,21,white);
  slide.addNotes(pptText(s.note)+'\n'+rows.map(function(a){return a.map(pptText).join('　')}).join('\n'))
 }
 return doc.write({outputType:'blob',compression:true})
}
async function deckSave(p,b){
 if(p.saving)return;
 p.saving=true;b.disabled=true;
 try{
  var blob=await makeDeck(p.r);
  if(labPage!==p)return;
  if(window.StudyLab){
   var reader=new FileReader();
   reader.onload=function(){if(p===labPage)try{if(!window.StudyLab.exportDeck(reader.result.split(',')[1]))window.labExported(0)}catch(e){window.labExported(0)}};
   reader.onerror=function(){window.labExported(0)};reader.readAsDataURL(blob)
  }else{
   var a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;a.download=subject+'课件-'+clipWords(deckTitle(p.r),36).replace(/[\\/:*?"<>|]/g,'_')+'.pptx';a.click();
   setTimeout(function(){URL.revokeObjectURL(url)},60000)
  }
 }catch(e){toast('课件生成失败，请重新打开讲解记录再试')}
 finally{p.saving=false;b.disabled=false}
}
function studioAction(a,b){
 var op=a[0],arg=a[1],p=labPage;
 if(!op.startsWith('studio'))return false;
 if(op==='studio')labGo({view:'studio'});
 else if(op==='studioMode'){p.deck=arg==='deck';filmSetup(p)}
 else if(op==='studioAt'){p.index=+arg;deckDraw(p)}
 else if(op==='studioExport')deckSave(p,b);
 else if(op==='studioWatch'||op==='studioDeck'){
  var r=arg?labRows.find(function(x){return x.id===arg}):p.r;
  if(r&&r.film)labGo({view:op==='studioWatch'?'play':'deck',r:r,qid:r.qid},!!(p&&p.r===r))
 }
 return true
}
