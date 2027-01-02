"""Deploy only the website to the separate Pages branch, without switching checkouts."""
from pathlib import Path
import os,json,subprocess as sp,sys,hashlib,re
from mobile.iot_focus import quick_html
root=Path(__file__).resolve().parent
os.chdir(root)
site=root/'output/iPhone/web'
repo='lweimin365-stack/-'
url='https://github.com/'+repo+'.git'
branch='final-exam-review-web'
target='refs/heads/'+branch
files=['index.html','sw.js','app.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png']+[f'print/v{i}.pdf' for i in range(1,36)]+['print/iot-all.pdf']

def git(*args,body=None):
    return sp.check_output(['git','-c','http.version=HTTP/1.1',*args],input=body).decode('utf8').strip()
def tree(files):
    entries=[]
    for name,value in files.items():
        if isinstance(value,dict):
            mode='040000 tree '+tree(value)
        else:
            mode='100644 blob '+git('hash-object','-w','--stdin',body=value)
        entries.append(mode+'\t'+name+'\n')
    return git('mktree',body=''.join(entries).encode())
def check():
    assert git('remote','get-url','--push','--all','origin')==url==git('remote','get-url','origin')
    out={'.nojekyll':b'','print':{}}
    sig=hashlib.sha256((root/'mobile/iphone-worker.js').read_text('utf8').encode())
    for name in files:
        p=site/name
        assert p.resolve().is_relative_to(site.resolve()) and not p.is_symlink()
        data=p.read_bytes()
        if name!='sw.js':sig.update(data)
        if '/' in name:
            assert data.startswith(b'%PDF')
            out['print'][p.name]=data
        else:out[name]=data
    assert sig.hexdigest()[:14].encode() in out['sw.js']
    assert hashlib.sha256(out['index.html']).hexdigest().encode() in out['sw.js']
    # Keep the lightweight handout independent of the full app's offline cache.
    quick=quick_html(web=True).encode('utf8')
    assert quick.count(b'<article>')==40 and quick.count(b'<details>')==40
    assert len(quick)<150000 and b'./study-116.html?course=iot' in quick and b'print/v35.pdf' in quick
    out['iot.html']=quick
    doc=out['index.html']
    # Older installed workers ignore the query string on / and /index.html.
    # A distinct pathname reaches the full five-course app even with v1.15 installed.
    out['study-116.html']=doc
    assert all(x.encode() in doc for x in ('计算机网络','物联网通信技术','iot1q1','iot9q4','iotFocus40','标红必考题','osppt-1','osstudy-12','netq80','mcu174','v10k','导入复习资料','window.StudyTutor=','aiSolve','KaTeX_Main','逐题解答','notebookAction','我的笔记'))
    assert not re.search(rb'(?i)wxid_|[a-z]:[\\/]+Users[\\/]|OneDrive[\\/]|(?:gh[pousr]_|github_pat_|sk-(?:proj-)?)[a-zA-Z0-9_-]{24,}|-----BEGIN [^-]*PRIVATE KEY-----',doc)
    print('Verified website snapshot',hashlib.sha256(doc).hexdigest())
    return out

if __name__=='__main__':
    data=check()
    if '--check' in sys.argv:sys.exit(0)
    head=git('ls-remote','--heads','origin',target)
    parent=[]
    if head:
        prev=head.split()[0]
        git('fetch','--no-tags','origin',target)
        if git('rev-parse','FETCH_HEAD')!=prev:raise SystemExit('Branch changed, please retry.')
        base=['.nojekyll','print']+files[:6]
        assert git('ls-tree','--name-only',prev).splitlines() in (sorted(base),sorted(base+['iot.html']),sorted(base+['iot.html','study-116.html']))
        assert git('log','-1','--format=%s',prev).startswith('期末刷题网站 ')
        parent=['-p',prev]
    oid=tree(data)
    if parent and git('rev-parse',prev+'^{tree}')==oid:
        print('Website up to date',prev)
        sys.exit(0)
    account=json.loads(sp.check_output(['gh','api','user']))
    assert account['login']=='lweimin365-stack'
    email=str(account['id'])+'+'+account['login']+'@users.noreply.github.com'
    commit=git('-c','user.name='+account['login'],'-c','user.email='+email,'commit-tree',oid,*parent,'-m','期末刷题网站 '+hashlib.sha256(data['index.html']).hexdigest()[:12])
    git('-c','push.followTags=false','push','origin',commit+':'+target)
    assert git('ls-remote','--heads','origin',target).split()[0]==commit
    print('Published',commit)
