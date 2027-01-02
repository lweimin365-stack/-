"""Create the iPhone web app and the companion offline import from Android's checked assets."""
import base64, hashlib, html, json, os, re, shutil, zipfile, sys
from pathlib import Path
from PIL import Image,ImageDraw
os.chdir(Path(__file__).resolve().parent)
dest=Path('../output/iPhone')
site=dest/'web'
site.mkdir(parents=True,exist_ok=True)
def read(f): return Path(f).read_text(encoding='utf-8')
def put(f,s): Path(f).write_bytes(s.encode())
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def b64(b):return base64.b64encode(b).decode('ascii')
def digest(s):return b64(hashlib.sha256(s.encode()).digest())
doc=read('assets/index.html')
scripts=re.findall(r'<script>(.*?)</script>',doc,re.S)
assert len(scripts)==4
core=scripts[-1]
assert len(json.loads(scripts[-2][len('var bank='):-1])['questions'])==345
assert len(json.loads(read('build/os-bank.json'))['questions'])==110
assert len(json.loads(read('build/mcu-bank.json'))['questions'])==174
assert len(json.loads(read('build/network-bank.json'))['questions'])==80
assert len(json.loads(read('build/iot-bank.json'))['questions'])==126
def sub(a,b,n=1):
    global core
    count=core.count(a)
    if count!=n:raise RuntimeError((a,count,n))
    core=core.replace(a,b)
def section(a,b,text):
    global core
    i=core.index(a);j=core.index(b,i);core=core[:i]+text+'\n'+core[j:]
sub('localStorage.getItem(','iStorage.getItem(',4)
sub('localStorage.setItem(','iStorage.setItem(',4)
sub('window.goBack=function(){','window.goBack=function(){\n if(iLayerClose())return true;')
sub('var t=courseSwitch()+','var t=courseSwitch()+iHome()+')
sub(" if(op==='course'){"," if(op==='phoneHelp'){iHow();return}\n if(op==='course'){")
sub("iStorage.setItem('study.subject',arg);location.reload()","iStorage.setItem('study.subject',arg);if(iNative)queueMicrotask(function(){iPush({kind:'reload'})});else location.reload()")
sub("function aiSettings(){","function aiSettings(){\n if(iLan)return iSecureConfig();")
sub('var custom=cfg.saved&&cfg.address!==aiDefault;', 'var custom=!!cfg.address&&cfg.address!==aiDefault;')
sub('密钥在本机加密保存，仅发往上方地址。更换地址需重新填写。请确认接口可信。',"""'+(iNative?'密钥保存在 Scriptable 钥匙串中，仅发送到设定的 HTTPS 地址。请只导入可信的脚本。':'密钥只保留在当前网页内存。刷新或切换科目后请重填。服务商需允许浏览器跨域访问。')+'""")
sub('当前环境缺少安卓接口，请在新版 App 中打开。','当前浏览器无法连接 AI。')
sub("function startArchive(){","function startArchive(){\n if(iNative)return iNativeNotes();")
sub("function persistTurns(add,remove){","function persistTurns(add,remove){\n if(iNative)return iKeepNotes();")
sub('var labReady=new Promise(function(resolve){','var labReady=iNative?iNativeRecords():new Promise(function(resolve){')
sub('function labStore(store,method,value,id){','function labStore(store,method,value,id){\n if(iNative){if(store==="records")iKeepLabs();return Promise.resolve()}')
sub('if(!labTemp[id])await new Promise','if(!iNative&&!labTemp[id])await new Promise')
sub('delete labTemp[id];labRows=labRows.filter(function(r){return r.id!==id});','delete labTemp[id];labRows=labRows.filter(function(r){return r.id!==id});if(iNative)iKeepLabs();')
sub("if(p.deck||r.director){","if(p.deck||r.director||iPath){")
section(' var blob;\n try{\n  blob=await labEncode(r,labReport);',' labJob=null;', ' var blob;')
section(' var blob=p.blob;', 'window.labExported=', '}')
section('async function labExport(b){','function labAction(a,b){','async function labExport(b){return iExport(b)}')
section('  if(window.StudyLab){\n   var reader=new FileReader();',' }catch(e){toast(\'课件生成失败',r"""  iSave(blob,subject+'课件-'+clipWords(deckTitle(p.r),36).replace(/[\\/:*?"<>|]/g,'_')+'.pptx');""")
sub("function soundStop(m){","function soundStop(m){\n iSayStop(m);")
sub(" if(!m.r.demo&&native){",""" if(!m.r.demo){
  m.useSpeech=!!(window.speechSynthesis&&window.SpeechSynthesisUtterance);
  status.textContent=m.useSpeech?'播放时使用系统中文朗读。导出保留画面、字幕和配乐。':'系统朗读不可用，请看字幕。配乐可独立调节。';return
 }
 if(!m.r.demo&&native){""")
sub(' var t0=ctx.currentTime,base=m.time;',' iSayStart(m);\n var t0=ctx.currentTime,base=m.time;')
sub(" el('labSeek').value=time;"," iSayTick(m);\n el('labSeek').value=time;")
sub('导出 WebM 视频','导出视频',core.count('导出 WebM 视频'))
sub("请更新系统 WebView 后重新进入。","请更新 iOS 后重试。")
sub('离线题库 · 学习记录保存在此设备','学习记录保存在当前设备')
sub("var courses={",read('iphone.js')+'\nvar courses={')
sub("var isOS=courseId", "if(iCourse)courseId=iCourse;\nvar isOS=courseId")
sub('draw(0)\n})();','draw(0);iInit()\n})();')
doc=doc.replace('<script>'+scripts[-1]+'</script>','<script>'+core+'</script>')
doc=doc.replace("'sha256-"+digest(scripts[-1])+"'", "'sha256-"+digest(core)+"'")
doc=doc.replace("img-src data: blob:","manifest-src 'self'; connect-src 'self' https:; img-src 'self' data: blob:").replace("worker-src blob:","worker-src 'self' blob:")
doc=doc.replace('maximum-scale=4','maximum-scale=5,viewport-fit=cover')
doc=doc.replace('</style>',read('iphone.css')+'</style>',1)
links='<link rel="apple-touch-icon" href="./apple-touch-icon.png"><link rel="manifest" href="./app.webmanifest"><link rel="icon" href="./icon-192.png">'
meta='<meta name="theme-color" content="#f4f6f3"><meta name="apple-mobile-web-app-title" content="期末刷题"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="referrer" content="no-referrer">'
doc=doc.replace('<title>期末刷题',meta+links+'<title>期末刷题')
for s in re.findall(r'<script>(.*?)</script>',doc,re.S):assert "'sha256-"+digest(s)+"'" in doc[:1600]
assert 'window.studyNext' in doc and 'iStorage.getItem' in doc and 'window.StudyTutor=' in doc
from study_account import integrate as integrate_account
webdoc=integrate_account(doc)
build=hashlib.sha256(webdoc.encode()).hexdigest()[:16]
webdoc=webdoc.replace('<title>期末刷题',f'<meta name="study-build" content="{build}"><title>期末刷题',1)
put(site/'index.html',webdoc)
icon=Image.new('RGB',(1024,1024),'#0c5449')
draw=ImageDraw.Draw(icon)
for y in range(1024): draw.line([(0,y),(1024,y)],fill=(11,65+y*42//1024,63+y*26//1024))
draw.polygon([(170,278),(338,278),(484,337),(484,774),(345,722),(170,722)],fill='#fff9eb')
draw.polygon([(540,337),(686,278),(854,278),(854,722),(675,722),(540,774)],fill='#e0f5e9')
draw.polygon([(660,265),(754,265),(754,488),(707,450),(660,488)],fill='#f9bd62')
for y in (422,516,610):draw.line([(236,y),(337,y),(422,y+33)],fill='#2a7a6a',width=30,joint='curve')
for n,file in [(180,'apple-touch-icon.png'),(192,'icon-192.png'),(512,'icon-512.png')]:icon.resize((n,n),Image.Resampling.LANCZOS).save(site/file)
put(site/'app.webmanifest',dump(dict(name='期末刷题 · 数据库、操作系统、单片机、计算机网络与物联网',short_name='期末刷题',id='./',start_url='./',scope='./',display='standalone',lang='zh-CN',background_color='#f4f6f3',theme_color='#f4f6f3',icons=[{'src':f'./icon-{n}.png','sizes':f'{n}x{n}','type':'image/png','purpose':'any maskable'} for n in (192,512)])))
(site/'print').mkdir(exist_ok=True)
pdf={}
for n in range(1,36):
    f=Path('assets/print/v%d.pdf'%n);shutil.copyfile(f,site/'print'/f.name);pdf[str(n)]=b64(f.read_bytes())
all_iot=Path('assets/print/iot-all.pdf');shutil.copyfile(all_iot,site/'print'/all_iot.name);pdf['iot-all']=b64(all_iot.read_bytes())
files=['index.html','app.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png']+['print/v%d.pdf'%v for v in range(1,36)]+['print/iot-all.pdf']
sig=hashlib.sha256(read('iphone-worker.js').encode())
for f in files:sig.update((site/f).read_bytes())
hashes=[hashlib.sha256((site/f).read_bytes()).hexdigest() for f in files]
put(site/'sw.js',read('iphone-worker.js').replace('/*VERSION*/',sig.hexdigest()[:14]).replace('/*FILES*/',dump(files)).replace('/*BUILD*/',build).replace('/*HASHES*/',dump(hashes)))
with zipfile.ZipFile(dest/'期末刷题-Safari网站包.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
    for f in files+['sw.js']:z.write(site/f,f)
# Native page uses an exact local copy and a different network policy.
native=doc.replace(links,'').replace("connect-src 'self' https:","connect-src 'none'").replace('manifest-src \'self\'','manifest-src \'none\'').replace('<title>期末刷题','<!--PHONE_DATA--><title>期末刷题')
payload=dump({'version':1,'page':native,'pdf':pdf})
put(Path('build/iphone-offline.json'),payload)
body=read('iphone-container.js').replace('__DIGEST__',hashlib.sha256(payload.encode()).hexdigest())
script={'name':'期末刷题','script':body,'icon':{'glyph':'book-open','color':'teal'},'always_run_in_app':True,'share_sheet_inputs':[],'types':['public.json']}
put(Path('build/iphone-import.js'),body)
with zipfile.ZipFile(dest/'期末刷题-iPhone离线包.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
    z.writestr('期末刷题.scriptable',dump(script));z.writestr('五科题库.json',payload);z.writestr('使用说明.txt',read('iphone-guide.txt'))
    z.writestr('备用导入/期末刷题.js',body)
with zipfile.ZipFile(dest/'期末刷题-iPhone离线包.zip') as z:assert z.testzip() is None
print('iPhone checked',len(doc.encode()),len(payload.encode()),sig.hexdigest()[:14])
