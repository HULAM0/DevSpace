@echo off
setlocal
set "PROJECT_DIR=%~dp0"

if not exist "%PROJECT_DIR%backend\.env" (
    copy "%PROJECT_DIR%backend\.env.example" "%PROJECT_DIR%backend\.env" >nul
)

if not exist "%PROJECT_DIR%frontend\.env.local" (
    copy "%PROJECT_DIR%frontend\.env.local.example" "%PROJECT_DIR%frontend\.env.local" >nul
)

start "DevSpace Backend" cmd /k "cd /d ""%PROJECT_DIR%backend"" && npm run dev"
start "DevSpace Frontend" cmd /k "cd /d ""%PROJECT_DIR%frontend"" && npm run dev"

endlocal
