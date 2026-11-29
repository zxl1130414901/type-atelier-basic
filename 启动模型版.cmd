@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 goto missing
node model-server.mjs --open
if errorlevel 1 pause
exit /b
:missing
echo This launcher requires Node.js 22 or later. Offline mode: open index.html.
pause
