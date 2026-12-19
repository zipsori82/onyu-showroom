@echo off
rem Onyu's Moving Diary homepage: start the local-only server (127.0.0.1:4397) if it is not running, then open it.
cd /d "%~dp0"
powershell -NoProfile -Command "try { (Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:4397/__health).Content } catch { '' }" | findstr /c:"ok" >nul
if errorlevel 1 (
  start "onyu-home 4397" /min node server.mjs 4397
  ping -n 3 127.0.0.1 >nul
)
start "" "http://127.0.0.1:4397/"
