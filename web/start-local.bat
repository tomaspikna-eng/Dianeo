@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 goto python
echo Otvor v prehliadaci http://localhost:8765
start "" "http://localhost:8765"
py -m http.server 8765 --bind 127.0.0.1
pause
exit /b
:python
where python >nul 2>nul
if errorlevel 1 (echo Potrebujes Python 3. & pause & exit /b 1)
echo Otvor v prehliadaci http://localhost:8765
start "" "http://localhost:8765"
python -m http.server 8765 --bind 127.0.0.1
pause
