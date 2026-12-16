"""Restore the pinned Android tools on Windows if the local build cache has been removed."""
from pathlib import Path
import os, hashlib, subprocess, tempfile, zipfile
os.chdir(Path(__file__).resolve().parent)
build=Path('build')
build.mkdir(exist_ok=True)
repo='https://dl.google.com/android/repository/'
packages=[
 ('https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.26.0/ecj-3.26.0.jar','ac0ba5876eaf7ebb47749a0d1be179c51f194b9dd0b875d1c09e1b530f5a2db5',{'':'ecj.jar'}),
 ('https://dl.google.com/dl/android/maven2/com/android/tools/r8/3.3.75/r8-3.3.75.jar','92104f8584add622a08347d95ae27623ef48bfbda6f6c6093e9b8efcc14b883d',{'':'r8.jar'}),
 (repo+'platform-35_r02.zip','0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0',{'android-35/android.jar':'platform/android-35/android.jar'}),
 (repo+'build-tools_r35_windows.zip','5753c679a1b90bcf6fbc9945a2ce39dfb9e74f1df0831a1e1866ae5b594326f0',
  {'android-15/'+name:'build/android-15/'+name for name in ['aapt2.exe','zipalign.exe','lib/apksigner.jar','libwinpthread-1.dll','lib64/libwinpthread-1.dll','NOTICE.txt','source.properties','dexdump.exe']})
]
for url,sha,files in packages:
    if all((build/f).is_file() for f in files.values()):continue
    with tempfile.TemporaryDirectory() as folder:
        target=Path(folder)/'archive'
        subprocess.run(['curl.exe','-fsSL','--max-time','180',url,'-o',str(target)],check=True)
        if hashlib.sha256(target.read_bytes()).hexdigest()!=sha:raise ValueError('Unexpected checksum for '+url)
        if '' in files:(build/files['']).write_bytes(target.read_bytes())
        else:
            with zipfile.ZipFile(target) as z:
                for name,dest in files.items():
                    (build/dest).parent.mkdir(parents=True,exist_ok=True)
                    (build/dest).write_bytes(z.read(name))
