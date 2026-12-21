"""Archive a signed Android build without changing older releases."""
from pathlib import Path
from zipfile import ZipFile
import argparse,hashlib,json,os,re,subprocess,sys
root=Path(__file__).resolve().parent
folder=root/'releases'/'android'
tools=root/'mobile'/'build'/'build'/'android-15'
package='cn.studydeck.database'
def sha(b):
    return hashlib.sha256(b).hexdigest()
def metadata(apk):
    output=subprocess.check_output([tools/'aapt2.exe','dump','badging',apk]).decode('utf-8')
    match=re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([\d.]+)'",output)
    if not match or match[1]!=package or not re.fullmatch(r'\d+\.\d+(\.\d+)?',match[3]):
        raise SystemExit('Unexpected package or version')
    report=subprocess.check_output(['java','-jar',tools/'lib/apksigner.jar','verify','--print-certs',apk]).decode('utf-8')
    fingerprint=re.findall(r'certificate SHA-256 digest: ([0-9a-f]{64})',report)
    if len(fingerprint)!=1:raise SystemExit('Expected a single Android signer')
    return match[3],int(match[2]),fingerprint[0]
def existing():
    rows=[json.loads(p.read_text(encoding='utf8')) for p in folder.glob('v*/release.json')]
    return sorted(rows,key=lambda m:m['versionCode'])
def check(rows):
    prev=0
    for r in rows:
        version=r['version']
        d=folder/('v'+version)
        f=d/r['apk']
        if prev>=r['versionCode'] or sha(f.read_bytes())!=r['sha256'] or r['signer']!=rows[0]['signer']:raise SystemExit('Bad release '+version)
        prev=r['versionCode']
        with ZipFile(f) as z:
            if z.testzip() or z.read('assets/index.html')!=(d/'index.html').read_bytes():raise SystemExit('Bad snapshot '+version)
    print('Verified',len(rows),'release files and HTML snapshots')
def archive(apk,title,notes,expected=None):
    version,code,signer=metadata(apk)
    if expected is not None and expected!=version:raise SystemExit('Version mismatch')
    rows=existing()
    if rows and (code<=rows[-1]['versionCode'] or signer!=rows[0]['signer']):raise SystemExit('Signer mismatch or non-increasing version code')
    data=apk.read_bytes()
    with ZipFile(apk) as z:
        if z.testzip():raise SystemExit('Bad APK')
        page=z.read('assets/index.html')
        if not expected and page!=(root/'mobile/assets/index.html').read_bytes():raise SystemExit('APK differs from the current build')
    d=folder/('v'+version)
    filename='Final-Exam-Review-v'+version+'.apk'
    r=dict(version=version,versionCode=code,package=package,title=title,notes=notes,apk=filename,sha256=sha(data),signer=signer)
    d.mkdir(parents=True,exist_ok=False)
    (d/filename).write_bytes(data)
    (d/'index.html').write_bytes(page)
    (d/'release.json').write_bytes((json.dumps(r,ensure_ascii=False,indent=2)+'\n').encode())
    rows.append(r)
    log=['# 安卓版本记录','','按安卓安装包中的版本号归档。每个目录含原签名 APK、包内网页源码和校验信息。早期标签是本次整理的快照，提交时间为归档时间。1.0 至 1.6 的独立 Java 源文件未留存。完整可维护源码从 1.7 收录，iPhone 适配见本项目源码分支。','','| 版本 | 更新内容 | 安装包 | 网页源码 |','| --- | --- | --- | --- |']
    for entry in reversed(rows):
        path='releases/android/v'+entry['version']+'/'
        log.append('| v{} · {} | {} | [APK]({}{}) | [HTML]({}index.html) |'.format(entry['version'],entry['title'],entry['notes'],path,entry['apk'],path))
    (root/'CHANGELOG.md').write_bytes(('\n'.join(log)+'\n').encode())
    (root/'releases'/'SHA256SUMS').write_bytes(''.join('{}  releases/android/v{}/{}\n'.format(x['sha256'],x['version'],x['apk']) for x in rows).encode())
    check(rows)
    print('Archived v'+version)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--check',action='store_true')
    p.add_argument('--apk',type=Path)
    p.add_argument('--title')
    p.add_argument('--notes')
    args=p.parse_args()
    if args.check:check(existing())
    elif args.apk and args.title and args.notes:archive(args.apk,args.title,args.notes)
    else:p.error('Supply --check or all of --apk, --title and --notes')
