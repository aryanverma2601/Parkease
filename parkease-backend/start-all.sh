#!/bin/bash
# ParkEase — start all microservices
# Requires: MySQL running on localhost:3306, Maven, Java 17

set -e

echo "=== Starting ParkEase microservices ==="
mkdir -p logs

start() {
  local svc=$1
  local port=$2
  echo ">> Starting $svc on port $port ..."
  (cd "$svc" && mvn spring-boot:run > "../logs/$svc.log" 2>&1 &)
}

# Order matters because services register with Eureka first.
start discovery-server 8761
sleep 10
start auth-service 8081
sleep 5
start parkinglot-service 8082
start spot-service 8083
sleep 5
start vehicle-service 8087
start payment-service 8085
start notification-service 8086
start analytics-service 8088
sleep 5
start booking-service 8084
sleep 5
start parkease-web 8080

echo ""
echo "=== All services starting. Check logs/ for details. ==="
echo ""
echo "Services:"
echo "  discovery-server    : http://localhost:8761"
echo "  auth-service         : http://localhost:8081"
echo "  parkinglot-service   : http://localhost:8082"
echo "  spot-service         : http://localhost:8083"
echo "  booking-service      : http://localhost:8084"
echo "  payment-service      : http://localhost:8085"
echo "  notification-service : http://localhost:8086"
echo "  vehicle-service      : http://localhost:8087"
echo "  analytics-service    : http://localhost:8088"
echo "  parkease-web (GW)    : http://localhost:8080"
echo ""
echo "Each service exposes Swagger UI at /swagger-ui.html"
echo ""
echo "Wait ~30 seconds for all services to start then verify:"
echo "  curl http://localhost:8080/api/v1/health"
