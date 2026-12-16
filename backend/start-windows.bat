@echo off
REM NUMA UK - run the backend on THIS Windows PC (free). Papers are generated here,
REM then saved to a file and added to the phone app ("Add papers from a file").
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this again. & pause & exit /b 1)
set DATA_DIR=C:\numa-data
set PORT=3000
set TRUST_PROXY=0
if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo A settings file was created. Put your OpenAI key, a username and a password in it, save, close Notepad and run this again.
  notepad ".env"
  exit /b 0
)
if not exist "%DATA_DIR%\book-index.json" (
  echo Adding textbooks from C:\numa-old-data ...
  node scripts\add-pdfs.mjs "C:\numa-old-data" --apply
)
node scripts\build-web.mjs
echo.
echo NUMA UK is starting. Open http://localhost:3000 in Chrome/Edge. Close this window to stop.
start "" http://localhost:3000
node server.mjs
pause
