#!/bin/bash
set -e

# Install as systemd service

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

if [ "$EUID" -ne 0 ]; then 
    echo "This script must be run as root (use sudo)"
    exit 1
fi

echo "Installing Personal Dashboard as systemd service..."

# Create dashboard user
if ! id "dashboard" &>/dev/null; then
    echo "Creating 'dashboard' user..."
    useradd -r -s /bin/bash -m dashboard
fi

# Copy project files
INSTALL_DIR="/opt/dashboard"
echo "Installing to $INSTALL_DIR..."

mkdir -p "$INSTALL_DIR"
cp -r "$PROJECT_DIR"/* "$INSTALL_DIR"

# Set permissions
chown -R dashboard:dashboard "$INSTALL_DIR"
chmod +x "$INSTALL_DIR/scripts"/*.sh

# Install systemd service
echo "Installing systemd service..."
cp "$PROJECT_DIR/infra/dashboard.service" /etc/systemd/system/

# Reload and enable
systemctl daemon-reload
systemctl enable dashboard.service

echo ""
echo "✓ Installation complete!"
echo ""
echo "Start service:   sudo systemctl start dashboard"
echo "Stop service:    sudo systemctl stop dashboard"
echo "View logs:       sudo journalctl -u dashboard -f"
echo ""
echo "Dashboard will be available at:"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:5000"
