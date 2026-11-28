@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 goto python
py -3 local-server.py
goto done
:python
where python >nul 2>nul
if errorlevel 1 (echo Potrebujes existujuci Python 3 zo Scanner Labu. & pause & exit /b 1)
python local-server.py
:done
pause
