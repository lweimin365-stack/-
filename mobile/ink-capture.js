// Map strokes to the text actually laid out in a question. Only visible regions
// are eligible. Keep a local SVG snapshot, never send ink or the notebook to AI.
function inkCapture(view,lines,pathFor){
 var parts=[],rows=[],seen=new Set();
 if(!view||!lines.length)return {parts:parts,rows:rows};
 view.zones.forEach(function(zone,key){
  var here=lines.filter(function(l){return l.z===key});
  if(!here.length)return;
  var glass=zone.querySelector(':scope > .inkGlass'),box=(glass||zone).getBoundingClientRect();
  if(!box.width||!box.height)return;
  var name=({stem:'题干',pad:'手写草稿',left:'题目栏',right:'答案栏',answer:'原题库答案',notes:'补充讲解',material:'共用材料'})[key]||'选项';
  var bounds=here.map(function(l){
   var x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;
   for(var i=0;i<l.p.length;i+=2){
    var u=l.p[i]*box.width/10000,v=l.p[i+1]*box.height/10000;
    x=Math.min(u,x);y=Math.min(v,y);r=Math.max(r,u);b=Math.max(b,v)
   }
   var pad=Math.max(3,l.w/2);
   return {x:x-pad,r:r+pad,y:y-pad,b:b+pad}
  });
  var low=Math.max(0,Math.min.apply(null,bounds.map(function(b){return b.y}))-33);
  var high=Math.min(box.height,Math.max.apply(null,bounds.map(function(b){return b.b}))+33);
  var walk=document.createTreeWalker(zone,NodeFilter.SHOW_TEXT),node,range=document.createRange(),letters=[];
  while((node=walk.nextNode())){
   if(!node.data.trim()||node.parentElement.closest('svg,.nbRec,.recActions,.sourceHeading,.studyHeading,.recCover,.wideTip,[hidden]'))continue;
   range.selectNodeContents(node);
   var all=range.getBoundingClientRect();
   if(!all.width||all.bottom<box.top+low||all.top>box.top+high)continue;
   var style=getComputedStyle(node.parentElement),font=parseFloat(style.fontSize)||16;
   var start=0;
   pickSentences(node.data).forEach(function(sentence){
    var at=node.data.indexOf(sentence,start),end=at+sentence.length;if(at<0)return;start=end;
    range.setStart(node,at);range.setEnd(node,end);
    var hit=Array.from(range.getClientRects()).some(function(rect){
     var x=rect.left-box.left,y=rect.top-box.top;
     return bounds.some(function(b){return x<b.r&&x+rect.width>b.x&&y<b.b&&y+rect.height+font*.33>b.y})
    });
    if(hit&&!seen.has(name+'\n'+sentence)){rows.push({title:'圈画 · '+name,text:sentence});seen.add(name+'\n'+sentence)}
   });
   if(!pathFor)continue;
   var run=null;
   for(var j=0;j<node.data.length;){
    var char=String.fromCodePoint(node.data.codePointAt(j));
    range.setStart(node,j);j+=char.length;range.setEnd(node,j);
    var rect=range.getBoundingClientRect(),x=rect.left-box.left,y=rect.top-box.top;
    if(!rect.width||y+rect.height<low||y>high||x<0||x>box.width)continue;
    if(!run||Math.abs(run.y-y)>1){
     run={x:x,y:y,h:rect.height,text:'',size:font,bold:+style.fontWeight>=600};letters.push(run)
    }
    run.text+=char
   }
  }
  if(!pathFor)return;
  letters.forEach(function(l){low=Math.min(low,l.y-4);high=Math.max(high,l.y+l.h+4)});
  var w=box.width,h=Math.max(1,high-low);
  var label=letters.map(function(l){
   return '<text x="'+l.x.toFixed(1)+'" y="'+(l.y+l.h*.5+l.size*.36).toFixed(1)+'" font-size="'+l.size+'" font-weight="'+(l.bold?650:400)+'">'+esc(l.text)+'</text>'
  }).join('');
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 '+low+' '+w+' '+h+'"><rect y="'+low+'" width="'+w+'" height="'+h+'" fill="#fbfaf5"/>'+
   '<g font-family="sans-serif" fill="#203d34" xml:space="preserve">'+label+'</g><g transform="scale('+w/10000+' '+box.height/10000+')">'+
   here.map(function(l){return pathFor(l).outerHTML}).join('')+'</g></svg>';
  parts.push({name:name,img:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)})
 });
 return {parts:parts,rows:rows}
}
