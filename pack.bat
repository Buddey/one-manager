@echo off
cd /d "%~dp0"
echo ==========================================
echo   GTD Manager - Pack & Distribute
echo ==========================================
echo.

powershell -ExecutionPolicy Bypass -File "%~dp0pack.ps1"

echo.
echo ==========================================
echo   Done! Copy "GTD-Manager-Release.zip" to
echo   target PC, unzip, then run build.bat
echo ==========================================
echo.
pause
