#!/bin/bash
set -e

# Build and run with Docker

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "Building dashboard with Docker..."

cd "$PROJECT_DIR"

# Build images
echo "Building backend image..."
docker build -f infra/Dockerfile.backend -t dashboard-backend:latest .

echo "Building frontend image..."
docker build -f infra/Dockerfile.frontend -t dashboard-frontend:latest .

# Start containers
echo "Starting containers..."
docker-compose up -d

echo "Waiting for services to be healthy..."
sleep 5

# Check status
if docker ps | grep -q "dashboard-backend" && docker ps | grep -q "dashboard-frontend"; then
    echo ""
    echo "✓ Dashboard started successfully!"
    echo ""
    echo "Frontend: http://localhost:3000"
    echo "Backend:  http://localhost:5000"
    echo ""
    echo "View logs: docker-compose logs -f"
    echo "Stop:      docker-compose down"
else
    echo "Error: Services failed to start"
    docker-compose logs
    exit 1
fi
