"""Build, locally sign and check the standalone Android study app."""
from pathlib import Path
import os,sys,subprocess as sp,shutil,zipfile,hashlib,re
os.chdir(Path(__file__).resolve().parent)
bt=Path('build/build/android-15')
jar='build/platform/android-35/android.jar'
def run(*args,env=None):
    sp.run([str(a) for a in args],check=True,env=env)

run(sys.executable,'-X','utf8','extract.py')
for sub in ('classes','dex'):Path('build',sub).mkdir(exist_ok=True)
run('java','-jar','build/ecj.jar','-proc:none','-nowarn','-encoding','UTF-8','-1.8','-bootclasspath',jar,'-d','build/classes','StudyActivity.java','TutorBridge.java','ChatHttp.java','LabBridge.java','PaperBridge.java','VoiceBridge.java')
run('java','-cp','build/r8.jar','com.android.tools.r8.D8','--min-api','24','--lib',jar,'--output','build/dex',*Path('build/classes').rglob('*.class'))
run(bt/'aapt2.exe','compile','--dir','res','-o','build/res.zip')
run(bt/'aapt2.exe','link','-I',jar,'-o','build/base.apk','--manifest','AndroidManifest.xml','-A','assets','build/res.zip')
# Normalize aapt2 data descriptors before alignment, preserving each compression method.
with zipfile.ZipFile('build/base.apk') as source, zipfile.ZipFile('build/content.apk','w') as z:
    for entry in source.infolist():
        z.writestr(entry.filename,source.read(entry),compress_type=entry.compress_type)
    z.write('build/dex/classes.dex','classes.dex',compress_type=zipfile.ZIP_DEFLATED)
run(bt/'zipalign.exe','-f','4','build/content.apk','build/aligned.apk')
if '--unsigned' in sys.argv:
    run(bt/'zipalign.exe','-c','4','build/aligned.apk')
    print(Path('build/aligned.apk').resolve())
    sys.exit(0)
keydir=Path(os.environ['LOCALAPPDATA'])/'StudyDeckDatabase'/'signing'
keydir.mkdir(exist_ok=True,parents=True)
ks=keydir/'study.p12'
pw=keydir/'study.dpapi'
import ctypes as ct
class Blob(ct.Structure):
    _fields_=[('size',ct.c_ulong),('data',ct.c_void_p)]
def dpapi(data,protect=True):
    buf=ct.create_string_buffer(data)
    src=Blob(len(data),ct.addressof(buf))
    dest=Blob()
    fn=ct.windll.crypt32.CryptProtectData if protect else ct.windll.crypt32.CryptUnprotectData
    if not fn(ct.byref(src),None,None,None,None,1,ct.byref(dest)):raise ct.WinError()
    try:return ct.string_at(dest.data,dest.size)
    finally:ct.windll.kernel32.LocalFree(ct.c_void_p(dest.data))
if not pw.is_file() or not ks.is_file():raise RuntimeError('Original signing identity required for update')
secret=dpapi(pw.read_bytes(),False).decode('ascii')
assert len(secret)==48
env=dict(os.environ,STUDY_SIGN=secret)
signer=bt/'lib/apksigner.jar'
apk='build/study.apk'
run('java','-jar',signer,'sign','--ks',ks,'--ks-key-alias','study','--ks-pass','env:STUDY_SIGN','--key-pass','env:STUDY_SIGN','--min-sdk-version','24','--v1-signing-enabled','true','--v2-signing-enabled','true','--v3-signing-enabled','true','--v4-signing-enabled','false','--out',apk,'build/aligned.apk',env=env)
run('java','-jar',signer,'verify','--verbose','--print-certs',apk)
run(bt/'zipalign.exe','-c','4',apk)
manifest=sp.check_output([bt/'aapt2.exe','dump','badging',apk]).decode('utf8')
print(manifest[:1100])
assert manifest.count('uses-permission:')==1 and 'android.permission.INTERNET' in manifest and 'cn.studydeck.database.StudyActivity' in manifest
xml=Path('AndroidManifest.xml').read_text(encoding='utf8')
version=re.search(r'android:versionName="([0-9.]+)"',xml)[1]
code=re.search(r'android:versionCode="([0-9]+)"',xml)[1]
assert f"versionCode='{code}'" in manifest and f"versionName='{version}'" in manifest and "name='cn.studydeck.database'" in manifest
def cert(file):
    report=sp.check_output(['java','-jar',signer,'verify','--print-certs',file]).decode('utf8')
    return next(line for line in report.splitlines() if 'certificate SHA-256 digest:' in line)
assert cert(apk)==cert('../releases/android/v1.0/Final-Exam-Review-v1.0.apk'), 'Signing key changed'
with zipfile.ZipFile(apk) as z:
    assert z.testzip() is None and z.read('assets/index.html')==Path('assets/index.html').read_bytes()
    assert z.read('classes.dex').startswith(b'dex\n')
    assert z.read('assets/lab-sql.json')==Path('assets/lab-sql.json').read_bytes()
    for v in range(1,15):
        file=f'assets/print/v{v}.pdf'
        assert z.read(file)==Path(file).read_bytes() and z.read(file).startswith(b'%PDF')
    print(z.namelist())
dest=Path(f'../output/mobile/期末刷题-{version}数据库与操作系统.apk')
dest.parent.mkdir(parents=True,exist_ok=True)
shutil.copyfile(apk,dest)
with zipfile.ZipFile(dest.with_suffix('.zip'),'w',compression=zipfile.ZIP_DEFLATED) as z:
    z.write(dest,dest.name)
with zipfile.ZipFile(dest.with_suffix('.zip')) as z:
    assert z.read(dest.name)==dest.read_bytes()
print(dest.resolve(), dest.stat().st_size,hashlib.sha256(dest.read_bytes()).hexdigest())
