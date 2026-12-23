@echo off
setlocal
set "PROJECT_DIR=%~dp0"

if not exist "%PROJECT_DIR%backend\.env" (
    copy "%PROJECT_DIR%backend\.env.example" "%PROJECT_DIR%backend\.env" >nul
)

if not exist "%PROJECT_DIR%frontend\.env.local" (
    copy "%PROJECT_DIR%frontend\.env.local.example" "%PROJECT_DIR%frontend\.env.local" >nul
)

curl.exe -fsS http://localhost:5000/api/health >nul 2>nul
if errorlevel 1 start "DevSpace Backend" cmd /k "cd /d ""%PROJECT_DIR%backend"" && npm run dev"

curl.exe -fsS http://localhost:3000/ >nul 2>nul
if errorlevel 1 start "DevSpace Frontend" cmd /k "cd /d ""%PROJECT_DIR%frontend"" && npm run dev"

echo Waiting for DevSpace to start...
for /L %%i in (1,1,30) do (
    curl.exe -fsS http://localhost:3000/ >nul 2>nul && goto open_browser
    timeout /t 1 /nobreak >nul
)

:open_browser
set "DEVSPACE_URL=http://localhost:3000"
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%DEVSPACE_URL%"
) else if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%DEVSPACE_URL%"
) else if exist "%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe" "%DEVSPACE_URL%"
) else (
    start "" "%DEVSPACE_URL%"
)

endlocal
