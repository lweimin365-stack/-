"""Stage the read-only QR preview and offline packages beside the website."""
import os, shutil, zipfile
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
out=Path('../output/iPhone')
deps=Path('build/iphone-deps')
shutil.copytree(deps/'segno',out/'lib'/'segno',ignore=shutil.ignore_patterns('__pycache__'),dirs_exist_ok=True)
shutil.copyfile(next(deps.glob('segno*.dist-info/licenses/LICENSE')),out/'lib'/'segno-LICENSE.txt')
shutil.copyfile('iphone-serve.py',out/'serve.py')
shutil.copyfile('iphone-guide.txt',out/'离线安装说明.txt')
(out/'启动扫码版.cmd').write_bytes(b'@echo off\r\nchcp 65001 >nul\r\ncd /d "%~dp0"\r\npowershell.exe -NoProfile -Command "$ip=Get-NetIPConfiguration | Where-Object {$_.IPv4DefaultGateway -and $_.IPv4Address} | Select-Object -First 1 -ExpandProperty IPv4Address | Select-Object -First 1 -ExpandProperty IPAddress; if ($ip) {python.exe -X utf8 .\\serve.py $ip} else {python.exe -X utf8 .\\serve.py}"\r\nif errorlevel 1 pause\r\n')
with zipfile.ZipFile(out/'期末刷题-电脑扫码启动包.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
    for name in ('启动扫码版.cmd','serve.py','离线安装说明.txt','期末刷题-iPhone离线包.zip'):
        z.write(out/name,name)
    for folder in ('web','lib'):
        for f in (out/folder).rglob('*'):
            if f.is_file() and '__pycache__' not in f.parts:z.write(f,f.relative_to(out).as_posix())
print('QR launcher ready')
