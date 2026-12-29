// Protect math and code before splitting Markdown lines, columns and emphasis.
// Only escaped text and the local renderer can produce HTML in an answer.
function chatMath(tex,display){
 tex=tex.trim();
 var cls=display?'mathBlock':'mathInline';
 try{
  if(!tex||tex.length>4096)throw Error('size');
  // Let TeX measure the label rows, so long Chinese notes don't overlap adjacent terms.
  if(display&&window.matchMedia('(max-width: 530px)').matches&&(tex.match(/\\underbrace\b/g)||[]).length>=2){
   tex=tex.replace(/_\s*\{(?:\\text\{([\u3400-\u9fff]{6,12})\}|([\u3400-\u9fff]{6,12}))\}/g,function(_,a,b){
    var note=a||b,mid=Math.ceil(note.length/2);
    if(mid%2===1)mid--;
    return '_{\\substack{\\text{'+note.slice(0,mid)+'}\\\\[.38em]\\text{'+note.slice(mid)+'}}}'
   })
  }
  var html=window.katex.renderToString(tex,{
   displayMode:display,throwOnError:true,trust:false,strict:'ignore',
   maxSize:12,maxExpand:500,output:'htmlAndMathml'
  });
  return '<span class="'+cls+'">'+html+'</span>'
 }catch(e){
  return '<span class="'+cls+' mathFallback" title="公式未能排版，显示原文">'+esc(tex)+'</span>'
 }
}
function aiFormat(input,compact){
 var pieces=[],count=0;
 function token(html){return '\uE000'+(pieces.push(html)-1)+'\uE001'}
 function math(tex,block){
  return token(++count<=160?chatMath(tex,block&&!compact):esc(tex))
 }
 // Match code first when it begins before a formula. Keep matrix row breaks intact.
 var rx=/\x60\x60\x60[\s\S]*?(?:\x60\x60\x60|$)|\x60[^\x60\n]+\x60|\\\$|\\\\\[[\s\S]*?\\\\\]|\\\\\([\s\S]*?\\\\\)|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$(?![\s$])(?:\\[^\n]|[^$\\\n])+\$|\\begin\{(align\*?|equation\*?|gather\*?|aligned|cases|[bpv]?matrix)\}[\s\S]*?\\end\{\1\}/g;
 var part=String(input).replace(/\r\n?/g,'\n').replace(/[\uE000\uE001]/g,'').replace(rx,function(raw){
  if(raw.startsWith('\x60\x60\x60')){
   var block=raw.slice(3).replace(/\x60\x60\x60$/,'');
   var lang=block.match(/^[ \t]*([\w+#.-]*)[ \t]*\n/);
   if(lang)block=block.slice(lang[0].length);
   if(lang&&/^(?:math|latex|tex)$/i.test(lang[1])){
    block=block.trim();
    return math(block.replace(/^(?:\\\[|\$\$)|(?:\\\]|\$\$)$/g,''),true)
   }
   return token('<pre>'+esc(block.trim())+'</pre>')
  }
  if(raw[0]==='\x60')return token('<code>'+esc(raw.slice(1,-1))+'</code>');
  if(raw==='\\$')return token('$');
  if(raw.startsWith('\\begin{'))return math(raw,true);
  var doubled=raw.startsWith('\\\\');
  var n=doubled?3:raw[0]==='$'&&raw[1]!=='$'?1:2;
  var tex=raw.slice(n,-n);
  if(doubled)tex=tex.replace(/\\\\/g,'\\');
  if(n===1&&/\s$/.test(tex))return raw;
  return math(tex,raw.startsWith('$$')||raw[n-1]==='[')
 });
 function inline(s){return esc(s).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>')}
 var html=compact?inline(part):chatVisual(part,inline);
 return html.replace(/\uE000(\d+)\uE001/g,function(_,i){return pieces[i]})
}
function chatVisual(part,inline){
 var lines=part.split('\n'),out=[],text=[],list='';
 function flush(){
  if(text.length)out.push('<div class="chatPara">'+inline(text.join('\n')).replace(/\n/g,'<br>')+'</div>');
  text=[];
  if(list){out.push('</'+list+'>');list=''}
 }
 function cols(s){return s.trim().replace(/^\||\|$/g,'').split('|').map(function(t){return t.trim()})}
 for(var i=0;i<lines.length;i++){
  var s=lines[i].trim(),m=s.match(/^【(流程图|对照图|联系图)】\s*(.+)$/);
  if(!s){flush();continue}
  if(m){
   var rows=m[2].split(/[；;]/).map(function(a){return a.split(/[：:]/).map(function(t){return t.trim()})});
   if(rows.length>=2&&rows.length<=6&&rows.every(function(a){return a.length===2&&a[0]&&a[1]})){
    flush();out.push(diagramHtml(m[1]==='联系图'?'er':m[1]==='流程图'?'flow':'compare',rows));continue
   }
  }
  if(s.includes('|')&&i+1<lines.length&&lines[i+1].includes('|')&&cols(lines[i+1]).every(function(c){return /^:?-{2,}:?$/.test(c)})){
   var grid=[cols(s)];i++;
   while(i+1<lines.length&&lines[i+1].includes('|'))grid.push(cols(lines[++i]));
   flush();
   out.push('<div class="labTable"><table>'+grid.map(function(row,n){
    var cell=n?'td':'th';
    return '<tr>'+row.map(function(t){return '<'+cell+'>'+inline(t)+'</'+cell+'>'}).join('')+'</tr>'
   }).join('')+'</table></div>');continue
  }
  m=s.match(/^(?:([-+*])|(\d+)[.)])\s+(.+)/);
  if(m){
   var kind=m[1]?'ul':'ol';
   if(list!==kind){flush();list=kind;out.push('<'+kind+(m[2]?' start="'+m[2]+'"':'')+'>')}
   out.push('<li>'+inline(m[3])+'</li>');continue
  }
  if(list)flush();
  if(/^#{1,6}\s+/.test(s)){flush();out.push('<h4>'+inline(s.replace(/^#+\s+/,''))+'</h4>');continue}
  if(/^(?:-{3,}|\*{3,}|_{3,})$/.test(s)){flush();out.push('<hr>');continue}
  if(/^>\s?/.test(s)){flush();out.push('<blockquote>'+inline(s.slice(1).trim())+'</blockquote>');continue}
  if(/^\uE000\d+\uE001$/.test(s)){flush();out.push(s);continue}
  text.push(s)
 }
 flush();return out.join('')
}
