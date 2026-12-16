"""Publish committed main and release tags together to the requested repository."""
import os, subprocess, sys, re
from pathlib import Path
root=Path(__file__).resolve().parent
os.chdir(root)
url='https://github.com/lwm77/Final-Exam-Review.git'
def git(*a, capture=True, strict=True):
    p=subprocess.run(['git',*a],stdout=subprocess.PIPE if capture else None,check=strict,env=dict(os.environ,GIT_TERMINAL_PROMPT='0',GCM_INTERACTIVE='Never',GH_PROMPT_DISABLED='1'))
    return p.stdout.decode('utf8').strip() if capture else p.returncode
def main():
    if git('remote','get-url','--push','origin')!=url:raise SystemExit('目标仓库已改变，请先检查 origin。')
    if git('branch','--show-current')!='main':raise SystemExit('请先切回 main。')
    if git('status','--porcelain'):raise SystemExit('本地还有未提交内容。先核对并提交要发布的文件，脚本不会自动上传工作区。')
    subprocess.run([sys.executable,'-X','utf8','release.py','--check'],check=True)
    tags=[x for x in git('tag','--merged','main').splitlines() if re.fullmatch(r'(?:ios-)?v\d+\.\d+(?:\.\d+)?',x)]
    refs=['refs/heads/main']+['refs/tags/'+t for t in tags]
    expected={ref:git('rev-parse',ref) for ref in refs}
    print('待同步',len(tags),'个标签和 main 分支。仅推送已提交的内容。',flush=True)
    def allowed(options):
        return not git(*options,'push','--dry-run','--atomic','origin',*refs,capture=False,strict=False)
    def configured():
        if allowed([]):return []
        for login in git('credential-manager','github','list',strict=False).splitlines():
            login=login.strip()
            if not re.fullmatch('[A-Za-z0-9-]{1,39}',login):continue
            options=['-c','credential.helper=','-c','credential.helper=manager','-c','credential.username='+login,'-c','credential.interactive=false']
            if allowed(options):return options
        return None
    options=configured()
    if options is None and '--login' in sys.argv:
        print('当前账号不能写入。请在 GitHub 官方页面选择对 lwm77/Final-Exam-Review 有写入权限的账号。请勿把验证码发给他人。',flush=True)
        subprocess.run(['git','credential-manager','github','login','--device','--force'],check=True)
        options=configured()
    if options is None:raise SystemExit('写入权限尚未开通，未上传。请检查 GitHub 登录账号和仓库权限。')
    if '--check' in sys.argv:return
    git(*options,'push','--atomic','origin',*refs,capture=False)
    remote={row.split()[1]:row.split()[0] for row in git(*options,'ls-remote','--refs','origin',*refs).splitlines()}
    if any(remote.get(k)!=v for k,v in expected.items()):raise SystemExit('远端内容需要复核。')
    print('已核对 main 和全部版本标签。',url[:-4],flush=True)
if __name__=='__main__':
    try:main()
    except subprocess.CalledProcessError as e:raise SystemExit('执行失败，Git 返回状态码 '+str(e.returncode))
