@echo off
echo =======================================================
echo    TaleOS LAN Launcher (Phone Play Enabled)
echo =======================================================
echo.

echo [1/2] Starting Backend Server (0.0.0.0:8000)...
start "TaleOS Backend" cmd /k "cd backend && call venv\Scripts\activate && uvicorn main:app --host 0.0.0.0 --port 8000"

echo [2/2] Starting Frontend Server (Network Exposed)...
start "TaleOS Frontend" cmd /k "cd frontend && npm run dev -- --host"

echo.
echo =======================================================
echo All servers launched! Keep the black windows open.
echo.
echo To play on THIS computer:
echo    http://localhost:5173
echo.
echo To play on your PHONE (must be on the same Wi-Fi):
echo Look for the "IPv4 Address" below (e.g., 192.168.1.X)
echo Open your phone's browser and go to:
echo    http://[IPv4 Address]:5173
echo =======================================================
echo.
ipconfig | findstr "IPv4 Address"
echo.
pause
