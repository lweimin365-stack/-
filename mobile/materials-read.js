// Read only document content. Do not follow external relationships, macros or links.
function matCheck(ok,msg){if(!ok)throw Error(msg||'未能读取正文，请导出为 PDF 或粘贴文字。')}
async function matImage(blob){
 var im=new Image();
 var data=await new Promise((ok,no)=>{
  var reader=new FileReader();reader.onerror=()=>no(Error('无法读取图片，请转换成 JPG。'));
  reader.onload=()=>ok(reader.result);reader.readAsDataURL(blob)
 });
 try{
  im.src=data;await im.decode();
  var ratio=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,im.naturalWidth*ratio);canvas.height=Math.max(1,im.naturalHeight*ratio);
  var ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);
  return matJPEG(canvas)
 }catch(e){throw Error('无法解码图片，请将原图导出为 JPG 或 PNG 后重试。')}
}
function matJPEG(canvas){
 var s=canvas.toDataURL('image/jpeg',.84);
 if(s.length>2250000)s=canvas.toDataURL('image/jpeg',.6);
 matCheck(s.startsWith('data:image/jpeg;base64,')&&s.length<2400000,'图片过大，请裁剪后重试。');return s
}
async function matPDF(bytes,add,status){
 var lib=window.pdfjsLib;
 matCheck(lib&&window.pdfjsWorker,'PDF 引擎加载中或当前浏览器版本过低。请稍后重试或更新浏览器。');
 var job;
 try{
  // Use the packaged PDF.js loopback worker, including on iOS without module Workers.
  job=lib.getDocument({data:bytes,isEvalSupported:false,useWorkerFetch:false,useWasm:false,disableFontFace:true,enableXfa:false,stopAtErrors:false,maxImageSize:24000000});
  var pdf=await job.promise;
  matCheck(pdf.numPages<=400,'PDF 超过 400 页，请按章节拆分。');
  for(let i=1;i<=pdf.numPages;i++){
   status('正在读取 PDF 第 '+i+' / '+pdf.numPages+' 页');
   var pg=await pdf.getPage(i),items=(await pg.getTextContent()).items,out='',y;
   for(var it of items){
    if(!it.str)continue;
    if(y!=null&&Math.abs(it.transform[5]-y)>Math.max(3,it.height*.55)&&!out.endsWith('\n'))out+='\n';
    out+=it.str+(it.hasEOL?'\n':'');y=it.transform[5]
   }
   var src='第 '+i+' 页',img=null;
   if(out.replace(/\s/g,'').length<16||out.includes('\uFFFD')||matDraft.renderPDF){
    let view=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(3,1580/Math.max(view.width,view.height))});
    var canvas=document.createElement('canvas');canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);
    await pg.render({canvasContext:canvas.getContext('2d'),viewport:v}).promise;img=matJPEG(canvas);canvas.width=0
   }
   add(src,out,img);pg.cleanup();await new Promise(r=>setTimeout(r,0))
  }
 }finally{if(job)await job.destroy().catch(()=>{});}
}
async function matOffice(bytes,ppt,add){
 var zip=await JSZip.loadAsync(bytes),entries=Object.values(zip.files);
 matCheck(entries.length<15000,'文件部件过多，请拆分后重试。');
 var budget=0,seen=new Set();
 async function read(name,type){
  var obj=zip.file(name);matCheck(obj,'缺少文档部件，请尝试另存为 PDF。');
  var size=obj._data.uncompressedSize;budget+=size;
  matCheck(size<=20000000&&budget<85000000,'解压的素材过多，请按章节拆分。');
  return obj.async(type)
 }
 async function xml(name){
  var raw=await read(name,'string');matCheck(!/<!DOCTYPE/i.test(raw));
  var d=new DOMParser().parseFromString(raw,'application/xml');matCheck(!d.querySelector('parsererror'));return d
 }
 function all(d,n){return Array.from(d.getElementsByTagNameNS('*',n))}
 function get(node,key){return Array.from(node.attributes).find(a=>a.localName===key&&a.prefix)?.value}
 function paras(d){return all(d,'p').map(p=>Array.from(p.getElementsByTagNameNS('*','*')).map(a=>a.localName==='t'?a.textContent:a.localName==='br'?'\n':a.localName==='tab'?'\t':'').join('').trim()).filter(Boolean)}
 async function rel(path){
  var dir=path.slice(0,path.lastIndexOf('/')+1),rels=new Map(),file=dir+'_rels/'+path.slice(dir.length)+'.rels';
  if(zip.file(file))for(var a of all(await xml(file),'Relationship')){
   if(a.getAttribute('TargetMode')==='External')continue;
   var target=a.getAttribute('Target');
   if(!target||target.includes(':')||target.startsWith('//'))continue;
   var pathName=new URL(target,'https://local.invalid/'+dir).pathname.slice(1);
   rels.set(a.getAttribute('Id'),pathName)
  }
  return rels
 }
 async function images(doc,links,title){
  for(var node of all(doc,'blip')){
   var path=links.get(get(node,'embed'));
   if(!path||seen.has(path)||!/\.(jpe?g|png|webp|bmp)$/i.test(path))continue;
   seen.add(path);var f=zip.file(path);if(!f||f._data.uncompressedSize<1800)continue;
   let bits=await read(path,'uint8array'),jpeg;
   try{jpeg=await matImage(new Blob([bits],{type:'image/'+path.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')}))}catch(e){continue}
   add(title+' · 插图 '+seen.size,'',jpeg)
  }
 }
 if(!ppt){
  var doc=await xml('word/document.xml'),parts=paras(doc);
  // Group paragraphs without implying a Word page number, and keep code with its question.
  var chunk='',start=1;
  for(let i=0;i<parts.length;i++){
   if(chunk&&(chunk.length>1800&&/^(第|[一二三四五六七八九十]+[、.]|\d+[.．、])/.test(parts[i])||chunk.length>5000)){
    add('段落 '+start+'–'+i,chunk);start=i+1;chunk=''
   }
   chunk+=parts[i]+'\n'
  }
  if(chunk)add('段落 '+start+'–'+parts.length,chunk);
  await images(doc,await rel('word/document.xml'),'Word');return
 }
 var order=await rel('ppt/presentation.xml'),slides=all(await xml('ppt/presentation.xml'),'sldId').map(n=>order.get(get(n,'id')));
 for(let i=0;i<slides.length;i++){
  var path=slides[i],slide=await xml(path),links=await rel(path),text=paras(slide).join('\n'),title='幻灯片 '+(i+1);
  var notes=Array.from(links.values()).find(path=>/^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(path));
  if(notes){
   var note=paras(await xml(notes)).filter(x=>x!==String(i+1)).join('\n');
   if(note)text+='\n讲者备注\n'+note
  }
  if(text.trim())add(title,text);
  await images(slide,links,title)
 }
}
// Old Office compound binaries. Retain recoverable text; exact pagination isn't available.
function matLegacy(bytes,ppt,add){
 var bin=CFB.read(bytes,{type:'array'});
 function stream(name){var f=CFB.find(bin,name);matCheck(f&&f.content);return new Uint8Array(f.content)}
 function view(a){return new DataView(a.buffer,a.byteOffset,a.byteLength)}
 function decode(a,wide){return new TextDecoder(wide?'utf-16le':'gb18030').decode(a).replace(/[\x00-\x08\x0e-\x1f]/g,'').replace(/[\r\v\f]/g,'\n').trim()}
 if(ppt){
  var s=stream('PowerPoint Document'),v=view(s),seq=0,unique=new Set();
  function visit(i,end,depth){
   if(depth>24)return;
   while(i+8<=end){
    var kind=v.getUint16(i+2,true),size=v.getUint32(i+4,true),at=i+8,stop=at+size;
    if(stop>end)break;
    if((s[i]&15)===15)visit(at,stop,depth+1);
    else if(kind===4000||kind===4008){
     var t=decode(s.slice(at,stop),kind===4000);
     if(t&&!unique.has(t)){unique.add(t);add('旧版 PPT 文本 '+(++seq),t)}
    }
    i=stop
   }
  }
  visit(0,s.length,0);return
 }
 var word=stream('WordDocument'),w=view(word),flags=w.getUint16(10,true);
 matCheck(!(flags&256),'请先使用 Word 打开加密文件并导出未加密副本。');
 var table=stream(flags&512?'1Table':'0Table'),t=view(table),ptr=w.getUint32(418,true);
 while(table[ptr]===1)ptr+=3+t.getUint16(ptr+1,true);
 matCheck(table[ptr]===2);
 var count=(t.getUint32(ptr+1,true)-4)/12;ptr+=5;
 matCheck(Number.isInteger(count)&&count>0&&count<100000);
 var limit=w.getUint32(76,true),out='';
 for(let i=0;i<count;i++){
  var base=t.getUint32(ptr+4*i,true),next=t.getUint32(ptr+4*i+4,true);
  if(base>=limit)break;
  var fc=t.getUint32(ptr+4*(count+1)+8*i+2,true),short=fc&0x40000000,from=(fc&0x3fffffff)/(short?2:1);
  var len=(Math.min(next,limit)-base)*(short?1:2);
  matCheck(len>=0&&from+len<=word.length&&out.length+len<=2000000);
  out+=decode(word.slice(from,from+len),!short)
 }
 if(out)add('旧版 Word 正文',out)
}
async function matRead(file,add,status){
 matCheck(file.size>0&&file.size<=50*1024*1024,'单文件应小于 50 MB 且内容非空。');
 var ext=file.name.toLowerCase().split('.').pop();
 if(/^(png|jpg|jpeg|webp|bmp|heic|heif|gif)$/.test(ext))return add('照片','',await matImage(file));
 var bytes=new Uint8Array(await file.arrayBuffer());
 if(ext==='pdf')return matPDF(bytes,add,status);
 if(ext==='pptx'||ext==='docx')return matOffice(bytes,ext==='pptx',add);
 if(ext==='ppt'||ext==='doc')return matLegacy(bytes,ext==='ppt',add);
 matCheck(['txt','md','csv'].includes(ext),'支持 PPT、Word、PDF、常见图片、TXT、Markdown 和 CSV。');
 var text=new TextDecoder(bytes[0]===255&&bytes[1]===254?'utf-16le':'utf8').decode(bytes);
 if(text.includes('\uFFFD'))text=new TextDecoder('gb18030').decode(bytes);
 add('正文',text)
}
