@echo off
echo [ZeroProblems Classifier] Запуск...

cd /d "%~dp0"

start "Classifier Backend" cmd /k "cd /d %~dp0 && python backend.py"

timeout /t 3 /nobreak >nul

start "Classifier Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Backend:  http://localhost:8001
echo Frontend: http://localhost:5174
echo.
pause
