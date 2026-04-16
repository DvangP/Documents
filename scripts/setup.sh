#!/bin/bash
set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Personal Dashboard - Setup Script${NC}"
echo -e "${BLUE}========================================${NC}"

# Check if running on Linux
if [[ "$OSTYPE" != "linux"* ]]; then
    echo -e "${RED}Error: This script is designed for Linux systems${NC}"
    exit 1
fi

# Check if Docker or Podman is installed
CONTAINER_RUNTIME=""
if command -v docker &> /dev/null; then
    CONTAINER_RUNTIME="docker"
    echo -e "${GREEN}✓ Docker found${NC}"
elif command -v podman &> /dev/null; then
    CONTAINER_RUNTIME="podman"
    echo -e "${GREEN}✓ Podman found${NC}"
else
    echo -e "${RED}Error: Neither Docker nor Podman is installed${NC}"
    echo "Please install Docker (https://docs.docker.com/install/) or Podman (https://podman.io/)"
    exit 1
fi

# Check if Docker Compose / Podman Compose is installed
COMPOSE_CMD=""
if [ "$CONTAINER_RUNTIME" = "docker" ] && command -v docker-compose &> /dev/null; then
    COMPOSE_CMD="docker-compose"
    echo -e "${GREEN}✓ Docker Compose found${NC}"
elif [ "$CONTAINER_RUNTIME" = "podman" ] && command -v podman-compose &> /dev/null; then
    COMPOSE_CMD="podman-compose"
    echo -e "${GREEN}✓ Podman Compose found${NC}"
else
    echo -e "${YELLOW}Warning: Compose tool not found, will attempt to use $CONTAINER_RUNTIME compose${NC}"
    COMPOSE_CMD="$CONTAINER_RUNTIME compose"
fi

# Check Node.js installation (for native mode)
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    echo -e "${GREEN}✓ Node.js $NODE_VERSION found${NC}"
fi

echo ""
echo -e "${BLUE}Select installation mode:${NC}"
echo "1) Docker (recommended)"
echo "2) Podman"
echo "3) Native (without containers)"
read -p "Enter choice (1-3): " MODE

case $MODE in
    1)
        CONTAINER_RUNTIME="docker"
        COMPOSE_CMD="docker-compose"
        ;;
    2)
        CONTAINER_RUNTIME="podman"
        COMPOSE_CMD="podman-compose"
        ;;
    3)
        MODE_NATIVE=1
        ;;
    *)
        echo -e "${RED}Invalid choice${NC}"
        exit 1
        ;;
esac

# Create data directory
echo ""
echo -e "${BLUE}Creating data directory...${NC}"
mkdir -p data
chmod 777 data
echo -e "${GREEN}✓ Data directory created${NC}"

# Backend setup
echo ""
echo -e "${BLUE}Setting up backend...${NC}"
cd backend

if [ ! -f ".env" ]; then
    cp .env.example .env
    echo -e "${GREEN}✓ .env file created${NC}"
fi

# Install or setup based on mode
if [ "$MODE_NATIVE" = "1" ]; then
    echo "Installing backend dependencies..."
    npm install
    echo -e "${GREEN}✓ Backend dependencies installed${NC}"
else
    # For Docker/Podman, we'll build inside containers
    echo -e "${GREEN}✓ Backend will be built in container${NC}"
fi

cd ..

# Frontend setup
echo ""
echo -e "${BLUE}Setting up frontend...${NC}"
cd frontend

if [ "$MODE_NATIVE" = "1" ]; then
    echo "Installing frontend dependencies..."
    npm install
    echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
else
    echo -e "${GREEN}✓ Frontend will be built in container${NC}"
fi

cd ..

# Start services
echo ""
echo -e "${BLUE}Starting services...${NC}"

if [ "$MODE_NATIVE" = "1" ]; then
    echo -e "${YELLOW}Starting backend...${NC}"
    cd backend
    npm start &
    BACKEND_PID=$!
    cd ..
    
    sleep 2
    
    echo -e "${YELLOW}Starting frontend...${NC}"
    cd frontend
    npm start &
    FRONTEND_PID=$!
    cd ..
    
    sleep 3
    
    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}✓ Dashboard is running!${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo -e "Frontend:  ${BLUE}http://localhost:3000${NC}"
    echo -e "Backend:   ${BLUE}http://localhost:5000${NC}"
    echo -e "Default credentials: ${BLUE}admin / admin${NC}"
    echo ""
    echo "Press Ctrl+C to stop services"
    
    wait

else
    echo "Building containers..."
    $COMPOSE_CMD build
    
    echo ""
    echo "Starting containers..."
    $COMPOSE_CMD up -d
    
    sleep 3
    
    # Check if containers are running
    if $CONTAINER_RUNTIME ps | grep -q "dashboard-backend" && $CONTAINER_RUNTIME ps | grep -q "dashboard-frontend"; then
        echo ""
        echo -e "${GREEN}========================================${NC}"
        echo -e "${GREEN}✓ Dashboard is running!${NC}"
        echo -e "${GREEN}========================================${NC}"
        echo ""
        echo -e "Frontend:  ${BLUE}http://localhost:3000${NC}"
        echo -e "Backend:   ${BLUE}http://localhost:5000${NC}"
        echo -e "Default credentials: ${BLUE}admin / admin${NC}"
        echo ""
        echo -e "To view logs:"
        echo -e "  ${YELLOW}$COMPOSE_CMD logs -f${NC}"
        echo ""
        echo -e "To stop:"
        echo -e "  ${YELLOW}$COMPOSE_CMD down${NC}"
    else
        echo -e "${RED}Error: Containers failed to start${NC}"
        $COMPOSE_CMD logs
        exit 1
    fi
fi
