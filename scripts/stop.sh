#!/bin/bash

# Stop and clean up services

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR"

echo "Stopping Personal Dashboard..."

if command -v docker-compose &> /dev/null; then
    docker-compose down
    echo "✓ Docker containers stopped"
elif command -v podman-compose &> /dev/null; then
    podman-compose down
    echo "✓ Podman containers stopped"
else
    # Kill native processes
    pkill -f "node src/index.js" || true
    pkill -f "react-scripts start" || true
    echo "✓ Services stopped"
fi

echo "Done."
