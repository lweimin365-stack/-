@echo off
chcp 65001 >nul
cd /d "%~dp0"
python.exe -X utf8 publish.py --login
if errorlevel 1 (
 echo GitHub upload incomplete.
) else (
 echo GitHub upload verified.
)
pause
