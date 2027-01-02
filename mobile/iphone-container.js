// Variables used by Scriptable.
// icon-color: teal; icon-glyph: book-open;
// 期末刷题。只读取手动选择的题库和本应用自己的数据。
const fm=FileManager.local(),root=fm.joinPath(fm.documentsDirectory(),'期末刷题');
if(!fm.fileExists(root))fm.createDirectory(root,true);
const version='__DIGEST__';
const path=fm.joinPath(root,'五科-'+version.slice(0,16)+'.json'),record=fm.joinPath(root,'学习记录.json'),backup=fm.joinPath(root,'上次记录.json'),credential='cn.studydeck.iphone.api.v1';
function sha256(str){
 const len=Data.fromString(str).toBase64String().replace(/=+$/,'').length*3>>2;
 let bytes=[],offset=0,cursor=0;
 function next(){
  offset+=bytes.length;
  let end=Math.min(str.length,cursor+65536);
  if(end<str.length&&/[\uD800-\uDBFF]/.test(str.charAt(end-1)))end--;
  bytes=Data.fromString(str.slice(cursor,end)).getBytes();cursor=end
 }
 let h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
 const constants=[];
 for(let i=2;constants.length<64;i++){
  let prime=true;for(let j=2;j*j<=i;j++)if(i%j===0){prime=false;break}
  if(prime)constants.push((Math.cbrt(i)*4294967296)|0)
 }
 const rot=(n,k)=>(n>>>k)|(n<<(32-k)),w=new Int32Array(64);
 const total=(len+72)&~63;
 const byte=i=>{if(i>=len)return i===len?128:i>=total-4?(len*8>>>((total-1-i)*8))&255:0;if(i>=offset+bytes.length)next();return bytes[i-offset]&255};
 for(let block=0;block<total;block+=64){
  for(let i=0;i<16;i++){let x=block+4*i;w[i]=byte(x)<<24|byte(x+1)<<16|byte(x+2)<<8|byte(x+3)}
  for(let i=16;i<64;i++){
   let x=w[i-15],y=w[i-2];
   w[i]=w[i-16]+(rot(x,7)^rot(x,18)^x>>>3)+w[i-7]+(rot(y,17)^rot(y,19)^y>>>10)
  }
  let [a,b,c,d,e,f,g,j]=h;
  for(let i=0;i<64;i++){
   let t=j+(rot(e,6)^rot(e,11)^rot(e,25))+((e&f)^(~e&g))+constants[i]+w[i];
   let u=(rot(a,2)^rot(a,13)^rot(a,22))+((a&b)^(a&c)^(b&c));
   j=g;g=f;f=e;e=(d+t)|0;d=c;c=b;b=a;a=(t+u)|0
  }
  let vals=[a,b,c,d,e,f,g,j];for(let i=0;i<8;i++)h[i]=(h[i]+vals[i])|0
 }
 return h.map(i=>('00000000'+(i>>>0).toString(16)).slice(-8)).join('')
}
async function alertBox(title,message){
 let a=new Alert();a.title=title;a.message=message;a.addAction('知道了');await a.presentAlert()
}
async function run(){
 if(!fm.fileExists(path)){
  let a=new Alert();a.title='导入五科题库';a.message='在解压后的文件夹里选“五科题库.json”。只需要导入一次。';a.addAction('选择题库');a.addCancelAction('取消');
  if(await a.presentAlert()<0)return;
  let files=await DocumentPicker.open(['public.json','public.text','public.data']);
  if(!files.length)return;
  let raw=fm.readString(files[0]);
  if(!raw||sha256(raw)!==version){await alertBox('题库没有通过校验','请选和脚本放在同一份压缩包内的“五科题库.json”。');return}
  fm.writeString(path,raw)
 }
 let bank=JSON.parse(fm.readString(path));
 let state={values:{},os:{notes:[],labs:[]},db:{notes:[],labs:[]},iot:{notes:[],labs:[]}};
 if(fm.fileExists(record)||fm.fileExists(backup)){
  try{state=JSON.parse(fm.readString(record))}catch(e){state=JSON.parse(fm.readString(backup))}
 }
 function save(text){
  let next=JSON.parse(text),temp=fm.joinPath(root,'写入中.json');
  fm.writeString(temp,text);
  if(fm.fileExists(record)){if(fm.fileExists(backup))fm.remove(backup);fm.move(record,backup)}
  fm.move(temp,record);state=next
 }
 function settings(){return Keychain.contains(credential)?JSON.parse(Keychain.get(credential)):{}}
 function meta(){let c=settings();return c.key?{saved:true,address:c.address,model:c.model}:{saved:false}}
 let view=new WebView(),closed=false,instance=0;
 const quote=o=>JSON.stringify(o).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 async function load(){
  instance++;
  const seed=encodeURIComponent(JSON.stringify({cfg:meta(),state:state}));
  const doc=bank.page.replace('<!--PHONE_DATA-->',()=>'<meta name="study-phone" content="'+seed+'">');
  await view.loadHTML(doc)
 }
 async function result(obj){
  if(!closed)try{await view.evaluateJavaScript('window.studyResult('+quote(obj)+');true')}catch(e){}
 }
 async function api(m,gen){
  const cmd=m.cmd,id=m.id;
  async function finish(ok,text){if(instance===gen)await result({id:id,ok:ok,text:text,cfg:meta()})}
  try{
   if(cmd.op==='forget'){if(Keychain.contains(credential))Keychain.remove(credential);return finish(true,'已删除 API 设置')}
   let cfg=settings(),address=cmd.op==='ask'?cfg.address:cmd.address,model=cmd.op==='ask'?cfg.model:cmd.model;
   let key=m.key||(cfg.address===address?cfg.key:'');
   if(!key||!model||!/^https:\/\/[a-z0-9.-]+(?::\d{1,5})?(?:\/[a-z0-9_.~-]+)*\/chat\/completions$/i.test(address))return finish(false,'请检查 HTTPS 地址、密钥和模型。');
   if(cmd.op==='save'){Keychain.set(credential,JSON.stringify({key:key,address:address,model:model}));return finish(true,'已保存到手机钥匙串')}
   if(!['test','ask'].includes(cmd.op))return finish(false,'无法识别的操作。');
   let req=new Request(address);req.method='POST';req.timeoutInterval=cmd.animation?225:110;
   req.onRedirect=()=>null;req.headers={'Content-Type':'application/json','Authorization':'Bearer '+key};
   req.body=JSON.stringify({model:model,stream:false,messages:cmd.op==='test'?[{role:'user',content:'请只回复 OK'}]:cmd.messages});
   let raw=await req.loadString(),status=req.response.statusCode;
   if(status<200||status>299)return finish(false,'接口返回 HTTP '+status+'，请检查服务商地址、权限和额度。');
   if(!raw||raw.length>3000000)return finish(false,'接口回复为空或过长。');
   let body=JSON.parse(raw),text=body.choices[0].message.content;
   if(Array.isArray(text))text=text.map(x=>x.text||'').join('\n');
   if(typeof text!=='string'||!text.trim())return finish(false,'模型没有返回可显示的正文。');
   return finish(true,cmd.op==='test'?'连接成功。':text.trim())
  }catch(e){return finish(false,'未收到有效回复，请检查网络和 Chat Completions 接口设置。')}
 }
 async function dispatch(m){
  if(m.kind==='state'){save(m.data);return}
  if(m.kind==='reload'){await load();return}
  if(m.kind==='api'){api(m,instance).catch(()=>{});return}
  if(m.kind==='file'||m.kind==='pdf'){
   let data=m.kind==='pdf'?bank.pdf[String(m.v)]:m.base64;
   let name=String(m.name).replace(/[\/\\:*?"<>|\n\r]/g,'_');
   if(!data||!/\.(pdf|pptx|webm|mp4|txt)$/i.test(name))return;
   try{await DocumentPicker.exportData(Data.fromBase64String(data),name)}catch(e){await result({kind:'notice',message:'未保存文件，可重试或在“文件”中查看。'})}
  }
 }
 await load();
 const shown=view.present(true).then(()=>{closed=true});
 while(!closed){
  let items;
  try{
   const batch=view.evaluateJavaScript('window.studyNext(function(s){completion(s)})',true);
   const raw=await Promise.race([shown,batch]);
   if(!raw||closed)break;items=JSON.parse(raw)
  }catch(e){if(!closed)await alertBox('界面已关闭','请重新打开脚本继续学习。');break}
  for(const item of items){
   try{await dispatch(item)}catch(e){await result({kind:'notice',message:'写入失败，请检查本机可用空间。'})}
  }
 }
}
try{await run()}catch(e){await alertBox('未能打开题库','请检查是否已解压完整，确认所选文件已下载到手机。')}
Script.complete()
