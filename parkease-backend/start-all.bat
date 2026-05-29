@echo off
REM ============================================================
REM  ParkEase - Start discovery server + all 9 backend microservices on Windows
REM  Double-click this file to launch everything.
REM  Each service opens in its own window. Leave them all open.
REM ============================================================

echo Starting ParkEase backend services...
echo Each service will open in its own window.
echo Wait until each window shows "Started ... Application".
echo.

start "ParkEase: discovery-server (8761)" cmd /k "cd discovery-server && mvn spring-boot:run"
echo Started discovery-server. Waiting 20 seconds...
timeout /t 20 /nobreak

start "ParkEase: auth-service (8081)" cmd /k "cd auth-service && mvn spring-boot:run"
echo Started auth-service. Waiting 20 seconds...
timeout /t 20 /nobreak

start "ParkEase: parkinglot-service (8082)" cmd /k "cd parkinglot-service && mvn spring-boot:run"
start "ParkEase: spot-service (8083)" cmd /k "cd spot-service && mvn spring-boot:run"
start "ParkEase: vehicle-service (8087)" cmd /k "cd vehicle-service && mvn spring-boot:run"
start "ParkEase: payment-service (8085)" cmd /k "cd payment-service && mvn spring-boot:run"
start "ParkEase: notification-service (8086)" cmd /k "cd notification-service && mvn spring-boot:run"
start "ParkEase: analytics-service (8088)" cmd /k "cd analytics-service && mvn spring-boot:run"
echo Started 6 core services. Waiting 20 seconds...
timeout /t 20 /nobreak

start "ParkEase: booking-service (8084)" cmd /k "cd booking-service && mvn spring-boot:run"
echo Started booking-service. Waiting 20 seconds...
timeout /t 20 /nobreak

start "ParkEase: parkease-web GATEWAY (8080)" cmd /k "cd parkease-web && mvn spring-boot:run"

echo.
echo ============================================================
echo  Discovery server and all 9 services are launching in separate windows.
echo  Wait ~1-2 minutes for all of them to fully start.
echo.
echo  Eureka dashboard: http://localhost:8761
echo  Then check: http://localhost:8080/api/v1/health
echo  Expected:   {"status":"UP", ...}
echo.
echo  To stop everything: close all the service windows.
echo ============================================================
echo.
pause
