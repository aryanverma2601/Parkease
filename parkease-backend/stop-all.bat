@echo off
REM ============================================================
REM  ParkEase - Stop all backend services on Windows
REM  This kills any Java processes using the ParkEase ports.
REM ============================================================

echo Stopping all ParkEase backend services...

for %%P in (8080 8081 8082 8083 8084 8085 8086 8087 8088) do (
    for /f "tokens=5" %%T in ('netstat -ano ^| findstr :%%P ^| findstr LISTENING') do (
        echo Stopping process on port %%P (PID %%T)
        taskkill /F /PID %%T >nul 2>&1
    )
)

echo.
echo All ParkEase services stopped.
echo You may also simply close the individual service windows.
pause
