#!/bin/bash

# Quick start for local development

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "Starting Personal Dashboard (Development Mode)"
echo ""

cd "$PROJECT_DIR"

# Start backend
echo "Starting backend on port 5000..."
cd backend
npm install --silent 2>/dev/null || true
node src/index.js &
BACKEND_PID=$!

cd ..

# Wait for backend to start
sleep 2

# Start frontend
echo "Starting frontend on port 3000..."
cd frontend
npm install --silent 2>/dev/null || true
npm start &
FRONTEND_PID=$!

cd ..

sleep 3

echo ""
echo "✓ Dashboard is running!"
echo ""
echo "Frontend: http://localhost:3000"
echo "Backend:  http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop"

trap "kill $BACKEND_PID $FRONTEND_PID" EXIT

wait
