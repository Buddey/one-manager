@echo off
echo ========================================
echo   GTD Manager - Start Server
echo ========================================
echo.

cd /d "%~dp0backend"

REM Check build
if not exist "dist\app.js" (
    echo [ERROR] Build not found. Run build.bat first.
    pause
    exit /b 1
)

REM Setup env if needed
if not exist ".env" (
    echo [INFO] First start, creating .env from .env.production...
    copy /Y ".env.production" ".env" >nul
)

REM Check if port 3000 is in use
netstat -ano | findstr ":3000 " >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo [WARN] Port 3000 is already in use.
    echo.
    echo   Maybe the server is already running?
    echo   Open: http://localhost:3000
    echo.
    echo   To restart, first run: taskkill /f /im node.exe
    echo.
    pause
    exit /b 0
)

echo [OK] Starting server...
echo.
echo Open: http://localhost:3000
echo Press Ctrl+C to stop
echo.

set NODE_ENV=production
node dist/app.js

pause
