@echo off
cd /d "%~dp0"
py -3 launcher.py
if not errorlevel 9009 goto END
python launcher.py
:END
pause
