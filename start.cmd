@echo off
setlocal
cd /d "%~dp0"
if exist "%~dp0.runtime\node.exe" (
  "%~dp0.runtime\node.exe" server\index.mjs
) else (
  where node.exe >nul 2>nul
  if errorlevel 1 (
    echo Node.js 22+ is required. https://nodejs.org/
    pause
    exit /b 1
  )
  node server\index.mjs
)
pause
