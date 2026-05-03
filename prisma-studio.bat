@echo off
echo ========================================
echo   Prisma Studio - Database GUI
echo ========================================
echo.
echo Opening Prisma Studio in browser...
echo.
cd /d "%~dp0backend"
npx prisma studio
pause
