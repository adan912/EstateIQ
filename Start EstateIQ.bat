@echo off
setlocal
cd /d "%~dp0"
title EstateIQ
echo.
echo   EstateIQ - Property Intelligence
echo.

if exist ".venv\Scripts\python.exe" goto install
py -3.12 -c "import sys" >nul 2>&1
if errorlevel 1 goto try_python
py -3.12 -m venv .venv
if errorlevel 1 goto failed
goto install

:try_python
python -c "import sys; sys.exit(0 if sys.version_info[:2] == (3,12) else 1)" >nul 2>&1
if errorlevel 1 goto missing_python
python -m venv .venv
if errorlevel 1 goto failed

:install
if exist ".venv\.estateiq-ready" goto start
echo Installing Python dependencies. This may take a few minutes...
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto failed
echo ready> ".venv\.estateiq-ready"

:start
if not exist "frontend\dist\index.html" goto missing_frontend
echo Starting EstateIQ. Keep this window open.
echo Your browser will open automatically at http://127.0.0.1:8000
start "" powershell -NoProfile -WindowStyle Hidden -Command "for ($i=0; $i -lt 90; $i++) { try { Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8000/health' -TimeoutSec 1 -ErrorAction Stop | Out-Null; Start-Process 'http://127.0.0.1:8000'; exit } catch { Start-Sleep -Seconds 1 } }"
".venv\Scripts\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
goto end

:missing_python
echo Python 3.12 was not found. Install Python 3.12 and enable Add Python to PATH.
goto end

:missing_frontend
echo The built dashboard is missing. Extract the complete EstateIQ.zip again.
goto end

:failed
echo Setup failed. Check your internet connection and try again.

:end
echo.
pause
