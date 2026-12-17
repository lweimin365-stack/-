"""Publish the study app to its own branch and version tags in a shared repository."""
import os, subprocess, sys, re
from pathlib import Path

root=Path(__file__).resolve().parent
os.chdir(root)
url='https://github.com/lweimin365-stack/-.git'
project='final-exam-review'
destination='refs/heads/'+project
prefix='refs/tags/'+project+'/'

def git(*args,capture=True,strict=True):
    proc=subprocess.run(['git',*args], stdout=subprocess.PIPE if capture else None,
                        check=strict,env=dict(os.environ,GIT_TERMINAL_PROMPT='0',
                        GCM_INTERACTIVE='Never',GH_PROMPT_DISABLED='1'))
    return proc.stdout.decode('utf8').strip() if capture else proc.returncode

def plan():
    if git('remote','get-url','--push','--all','origin')!=url or git('remote','get-url','origin')!=url:
        raise SystemExit('请核对 origin 的读写地址。')
    branch=git('branch','--show-current')
    if branch not in ('main',project) or not git('ls-files','mobile/StudyActivity.java'):
        raise SystemExit('请先切换到期末刷题的源码分支。')
    if git('status','--porcelain'):
        raise SystemExit('请先检查工作区和未提交的文件。脚本只上传已经提交的内容。')
    subprocess.run([sys.executable,'-X','utf8','release.py','--check'],check=True)
    expected={destination:git('rev-parse','HEAD')}
    for tag in git('tag','--merged','HEAD').splitlines():
        short=tag.removeprefix(project+'/')
        if not re.fullmatch(r'(?:ios-)?v\d+\.\d+(?:\.\d+)?',short):
            continue
        target=prefix+short
        sha=git('rev-parse','refs/tags/'+tag)
        if target in expected and expected[target]!=sha:
            raise SystemExit('存在冲突的同名版本 '+short)
        expected[target]=sha
    for entry in Path('releases/android').glob('v*/release.json'):
        if prefix+entry.parent.name not in expected:
            raise SystemExit('缺少安卓版本标签 '+entry.parent.name)
    if prefix+'ios-v1.7' not in expected:
        raise SystemExit('缺少 iPhone 版本标签，请先同步本项目的标签。')
    return expected

def main():
    expected=plan()
    specs=[oid+':'+ref for ref,oid in expected.items()]
    print('仅同步',project,'分支及其',len(specs)-1,'个版本标签。',flush=True)
    def push(opts,preview):
        args=['--dry-run'] if preview else []
        return git(*opts,'-c','push.followTags=false','push','--atomic',*args,'origin',
                   *specs,capture=False,strict=not preview)
    def configured():
        if push([],True)==0:return []
        for name in git('credential-manager','github','list',strict=False).splitlines():
            name=name.strip()
            if not re.fullmatch('[A-Za-z0-9-]{1,39}',name):continue
            opts=['-c','credential.helper=','-c','credential.helper=manager',
                  '-c','credential.username='+name,'-c','credential.interactive=false']
            if push(opts,True)==0:return opts
        return None
    options=configured()
    if options is None and '--login' in sys.argv:
        print('请在 GitHub 登录对 lweimin365-stack/- 有写入权限的账号。请勿转发验证码。',flush=True)
        subprocess.run(['git','credential-manager','github','login','--device','--force'],check=True)
        options=configured()
    if options is None:raise SystemExit('预检失败，未上传。请核对仓库权限及远端分支和版本。')
    if '--check' in sys.argv:return
    push(options,False)
    remote={row.split()[1]:row.split()[0] for row in git(*options,'ls-remote','--refs','origin',*expected).splitlines()}
    if remote!=expected:raise SystemExit('请复核远端分支和版本。')
    print('已核对分支及版本标签。',url[:-4]+'/tree/'+project,flush=True)

if __name__=='__main__':
    try:main()
    except subprocess.CalledProcessError as e:raise SystemExit('执行失败，返回状态码 '+str(e.returncode))
