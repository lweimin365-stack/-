"""Apply the account feature to the generated browser shell, with no changes to the offline app."""
from pathlib import Path
from urllib.parse import urlsplit
import base64,hashlib,json,re
folder=Path(__file__).resolve().parent
def read(name):
    return (folder/name).read_text('utf-8')
def configured_url(url):
    if not url:return ''
    u=urlsplit(url)
    if not (u.scheme=='https' and u.hostname and not u.username and not u.password and not u.query and not u.fragment and re.fullmatch(r'https://[a-zA-Z0-9.-]+/[\w./~-]+',url)):
        raise ValueError('请填写无参数、无密码的云函数 HTTPS 网关地址')
    return url
def integrate(doc,url=None):
    if url is None:
        cfg=folder/'review-endpoint.local.json'
        url=json.loads(cfg.read_text('utf8'))['endpoint'] if cfg.is_file() else ''
    url=configured_url(url)
    orig=re.findall(r'<script>(.*?)</script>',doc,re.S)[-1]
    js=orig
    def sub(a,b):
        nonlocal js
        if js.count(a)!=1:raise ValueError('网页结构有变化，请核对 '+a)
        js=js.replace(a,b)
    marker='/*ACCOUNT_ENDPOINT*/'
    api=marker+json.dumps(url,ensure_ascii=True)
    if marker in js:
        js,n=re.subn(r'/\*ACCOUNT_ENDPOINT\*/"[^"]*"',lambda _:api,js)
        if n!=1:raise ValueError('配置已损坏')
    else:
        records=read('study-records.js').split('if(typeof module')[0]
        ui=read('study-account.js').replace(marker+"''",api)
        sub('var courses={',records+'\n'+ui+'\nvar courses={')
        sub('var t=courseSwitch()+iHome()+','var t=courseSwitch()+iHome()+studyAccount.home()+')
        sub('function iLayerClose(){','function iLayerClose(){\n studyAccount.close();')
        sub('function record(q,yes){','function record(q,yes){\n studyAccount.log("answer",q.id,yes?1:0);')
        sub('save();qhead(q);','save();studyAccount.log("star",q.id,progress.marked[q.id]?1:0);qhead(q);')
        sub('function run(m,s,provider,record,replace){','function run(m,s,provider,record,replace){\n  studyAccount.log("lab");')
        sub('draw(0);iInit()\n})();','studyAccount.prepare(progress,courseId);draw(0);iInit();studyAccount.init()\n})();')
        for key in ["'database.study.memories'+courseSuffix","'cn.studydeck.experiments'+courseSuffix","'cn.studydeck.packs.'+courseId","'cn.studydeck.notebook.'+courseId"]:
            sub('indexedDB.open('+key+',1)','indexedDB.open(studyAccount.scoped('+key+'),1)')
        js=js.replace("indexedDB.open('cn.studydeck.ink.'+courseId,1)","indexedDB.open(studyAccount.scoped('cn.studydeck.ink.'+courseId),1)")
        sub('学习记录保存在当前设备','在「我的学习」查看五科记录和保存方式')
        sub('学习进度保存在当前浏览环境。','游客进度保存在当前浏览器。')
        doc=doc.replace('</style>',read('study-account.css')+'</style>',1)
    def digest(s):return "'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'"
    assert digest(orig) in doc[:1600]
    return doc.replace('<script>'+orig+'</script>','<script>'+js+'</script>').replace(digest(orig),digest(js))
