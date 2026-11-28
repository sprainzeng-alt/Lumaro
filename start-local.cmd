@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  call npm.cmd ci --cache .npm-cache
  if errorlevel 1 (
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)
if not exist .env.local echo LOCAL_CORPUS_PREVIEW=true>.env.local
echo Open the Local address printed below. Keep this window open.
call npm.cmd run dev
pause

