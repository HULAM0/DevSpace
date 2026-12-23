@echo off
setlocal

cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
    echo Node.js and npm were not found. Install Node.js, then run this file again.
    pause
    exit /b 1
)

if not exist "backend\.env" (
    echo backend\.env is missing. Copy backend\.env.example to backend\.env and configure MongoDB and JWT_SECRET.
    pause
    exit /b 1
)

if not exist "frontend\.env.local" (
    echo frontend\.env.local is missing. Copy frontend\.env.local.example to frontend\.env.local.
    pause
    exit /b 1
)

echo Starting DevSpace backend and frontend...
start "DevSpace Backend" cmd /k "cd /d ""%~dp0backend"" && npm run dev"
start "DevSpace Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo Waiting for the frontend to start...
timeout /t 6 /nobreak >nul

where msedge.exe >nul 2>nul
if not errorlevel 1 (
    start "" msedge.exe "http://localhost:3000"
) else (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Start-Process msedge 'http://localhost:3000' -ErrorAction Stop } catch { Start-Process 'http://localhost:3000' }"
)

echo DevSpace is starting at http://localhost:3000
echo API health check: http://localhost:5000/api/health
endlocal
