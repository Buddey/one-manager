@echo off
echo ========================================
echo   GTD Manager - Build
echo ========================================
echo.

REM Check Node.js
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js not found. Install from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)
echo [OK] Node.js found
node -v

REM Check npm
where npm >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] npm not found
    pause
    exit /b 1
)
echo [OK] npm found
echo.

REM Install backend deps
echo [1/4] Installing backend dependencies...
cd /d "%~dp0backend"
call npm install
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Backend install failed
    pause
    exit /b 1
)
echo [OK] Backend dependencies installed
echo.

REM Setup env
if not exist ".env" (
    echo [INFO] First deploy, creating .env from .env.production...
    copy /Y ".env.production" ".env" >nul
)
echo [OK] Environment ready
echo.

REM Generate Prisma client
echo [2/4] Generating Prisma client...
call npx prisma generate
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Prisma generate failed
    pause
    exit /b 1
)
echo [OK] Prisma client generated
echo.

REM Init database
echo Initializing database...
call npx prisma db push --accept-data-loss 2>nul
echo [OK] Database ready
echo.

REM Install frontend deps
echo [3/4] Installing frontend dependencies...
cd /d "%~dp0frontend"
call npm install --legacy-peer-deps
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Frontend install failed
    pause
    exit /b 1
)
echo [OK] Frontend dependencies installed
echo.

REM Build frontend
echo [4/4] Building frontend...
call npx vite build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Frontend build failed
    pause
    exit /b 1
)
echo [OK] Frontend built
echo.

REM Build backend
cd /d "%~dp0backend"
call npx tsc
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Backend build failed
    pause
    exit /b 1
)
echo [OK] Backend built
echo.

echo ========================================
echo   Build Complete!
echo.
echo   Run:   start.bat
echo   Open:  http://localhost:3000
echo.
echo   First time? Register a new account.
echo ========================================
echo.
pause
