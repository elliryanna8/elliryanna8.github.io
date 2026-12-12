@echo off
setlocal
cd /d "%~dp0sources"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-offline.ps1"
if errorlevel 1 pause
