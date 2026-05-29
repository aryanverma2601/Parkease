#!/bin/bash
# ParkEase — stop all microservices

echo "Stopping all ParkEase services..."
for port in 8080 8081 8082 8083 8084 8085 8086 8087 8088; do
  pid=$(lsof -t -i:$port 2>/dev/null || true)
  if [ -n "$pid" ]; then
    echo "Killing PID $pid on port $port"
    kill -9 $pid 2>/dev/null || true
  fi
done
echo "All services stopped."
