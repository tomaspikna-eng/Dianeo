@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
set "REMOTE=https://github.com/tomaspikna-eng/Dianeo.git"
where git >nul 2>nul || (echo Git nie je nainstalovany. Nainstaluj Git for Windows. & goto failed)
if not exist "App.js" (echo Umiestni tento subor do rozbaleneho priecinka dianeo-mobile-010. & goto failed)
if not exist "package.json" goto failed
if not exist "backend\mobile_api.py" goto failed
if exist ".git" (echo Lokalny Git repozitar uz existuje. Pre bezpecnost tento skript nic neprepise. & goto failed)
for /f "delims=" %%G in ('git rev-parse --show-toplevel 2^>nul') do (echo Tento priecinok je uz sucastou Git repozitara. & goto failed)
echo Kontrolujem vzdialeny repozitar. Ak treba, prihlas sa cez GitHub.
set "CHECK=%TEMP%\dianeo-remote-%RANDOM%-%RANDOM%.txt"
git ls-remote "%REMOTE%" > "%CHECK%"
if errorlevel 1 (del "%CHECK%" 2>nul & goto failed)
for %%G in ("%CHECK%") do if %%~zG GTR 0 (del "%CHECK%" 2>nul & echo Repozitar uz obsahuje data. Skript nic neprepise. & goto failed)
del "%CHECK%" 2>nul
git init -b main || goto failed
git remote add origin "%REMOTE%" || goto failed
REM Explicit allowlist: never stage .env, pairing files, health data or credentials.
git add -- .gitignore .easignore App.js app.json eas.json index.js logic.js store.js package.json README.md build-apk.bat tests/logic.test.js backend/.env.example backend/requirements.txt backend/start_gateway.py backend/start.bat backend/engine.py backend/food_api.py backend/mobile_api.py backend/tests/test_mobile.py upload-github.bat || goto failed
echo.
git diff --cached --name-only
 echo.
 echo Skontroluj zoznam suborov. Nahratie povol len do privatneho repozitara Dianeo.
choice /C AN /M "Potvrdzujes nahratie (A=ano, N=nie)"
if errorlevel 2 goto cancelled
git commit -m "Initial DIANEO Mobile v0.1.0 demo" || goto failed
git push -u origin main || goto failed
echo.
echo Projekt je nahraty na %REMOTE%
echo Dalsi krok: build-apk.bat alebo prepojenie Expo EAS.
pause
exit /b 0
:cancelled
echo Nahratie zrusene. Lokalny Git repozitar ostal zachovany.
pause
exit /b 1
:failed
echo Nahratie nebolo dokoncene. Pozri chybu vyssie. Ak uz existuje .git, nepouzivaj force push.
pause
exit /b 1
