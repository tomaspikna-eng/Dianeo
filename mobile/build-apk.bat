@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Nainstaluj Node.js LTS z https://nodejs.org & pause & exit /b 1)
findstr /c:"NAZOV-PROJEKTU" eas.json >nul && (echo Najprv vypln EXPO_PUBLIC_API_URL a EXPO_PUBLIC_APP_TOKEN v eas.json - pozri README.md & pause & exit /b 1)
call npm install
if errorlevel 1 goto failed
call npx expo install --fix
if errorlevel 1 goto failed
call npm test
if errorlevel 1 goto failed
call npx eas-cli@latest login
if errorlevel 1 goto failed
call npx eas-cli@latest build --platform android --profile preview
if errorlevel 1 goto failed
pause
exit /b 0
:failed
echo Build sa nepodaril. Skontroluj chybu vyssie.
pause
exit /b 1
