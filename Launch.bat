@echo off
setlocal
title Character Sheet Pro (localhost:8000)
rem Serves this folder at http://localhost:8000 (this computer only) and opens the app in the default browser.
rem Close this window, or press Ctrl+C, to stop the server.
cd /d "%~dp0"
set "PORT=8000"
set "URL=http://localhost:%PORT%/sources/"

rem Already running (launched twice)? Just open the browser.
netstat -ano | findstr /r /c:"127\.0\.0\.1:%PORT% .*LISTENING" /c:"0\.0\.0\.0:%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  echo A server is already running on port %PORT%. Opening %URL%
  start "" "%URL%"
  exit /b 0
)

set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY (
  echo Python 3 is needed to run the app locally.
  echo Install it from https://www.python.org/downloads/ and try again.
  pause
  exit /b 1
)

rem Open the browser as soon as the server answers (gives up after about 10 seconds).
start "" /b powershell.exe -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 40;$i++){try{(New-Object Net.Sockets.TcpClient('127.0.0.1',%PORT%)).Close();Start-Process '%URL%';break}catch{Start-Sleep -Milliseconds 250}}"

echo Character Sheet Pro is running at %URL%
echo Close this window to stop it.
echo.
%PY% -m http.server %PORT% --bind 127.0.0.1
if errorlevel 1 (
  echo.
  echo The server stopped with an error. If port %PORT% is used by another program, close it and try again.
  pause
)
