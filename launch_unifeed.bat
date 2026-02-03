@echo off
echo ==========================================
echo       STARTING UNIFEED SYSTEM
echo ==========================================

:: 1. Start ML Service in a new window
echo [1/3] Launching ML Service...
start "UNIFEED ML Service" cmd /k "cd ml_service && uvicorn main:app --reload --port 8000"

:: 2. Start Backend Server in a new window
echo [2/3] Launching Backend Server...
start "UNIFEED Backend" cmd /k "cd server && node src/index.js"

:: Give the server a moment to start
timeout /t 5 >nul

:: 3. Run the Test Script in this window
echo [3/3] Running Integration Tests...
echo ------------------------------------------
cd server
node test_flows.js

echo.
echo ==========================================
echo       TEST COMPLETE
echo ==========================================
echo.
echo Keep the other windows open to keep the App running.
pause
