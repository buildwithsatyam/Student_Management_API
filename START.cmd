@echo off
setlocal
cd /d "%~dp0"
title Student Management API
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js and npm, then reopen this file.
  goto failed
)
if not exist "node_modules\.bin\nodemon.cmd" (
  echo Installing packages. Internet access is required on first run.
  call npm ci --no-fund --no-audit
  if errorlevel 1 goto failed
)
call npm run setup
if errorlevel 1 goto failed
echo Checking the API with temporary records in MySQL...
call npm test
if errorlevel 1 goto failed
echo Checks passed. Keep this window open while using the API.
call npm start
if errorlevel 1 goto failed
exit /b 0
:failed
echo Check the message above and the Troubleshooting section of README.md.
pause
exit /b 1
