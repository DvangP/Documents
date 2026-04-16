#!/bin/bash
# setup-letsencrypt.sh - Setup Let's Encrypt SSL certificates using Certbot

set -e

DOMAIN="${1:-}"

if [ -z "$DOMAIN" ]; then
    echo "Usage: ./scripts/setup-letsencrypt.sh example.com"
    echo ""
    echo "This script will:"
    echo "  1. Generate Let's Encrypt SSL certificates using Certbot"
    echo "  2. Configure Nginx to use the certificates"
    echo "  3. Set up automatic renewal"
    exit 1
fi

echo "🔐 Setting up Let's Encrypt for domain: $DOMAIN"
echo ""

# Check if certbot is installed
if ! command -v certbot &> /dev/null; then
    echo "⚠️  Certbot not found. Installing..."
    sudo apt-get update
    sudo apt-get install -y certbot python3-certbot-nginx
fi

# Check if certificate already exists
CERT_DIR="/etc/letsencrypt/live/$DOMAIN"
if [ -d "$CERT_DIR" ]; then
    echo "✓ Certificate already exists for $DOMAIN"
    echo "  Location: $CERT_DIR"
    echo ""
    echo "To renew: sudo certbot renew"
    exit 0
fi

echo "Generating certificate for $DOMAIN..."
echo "(Make sure port 80 is accessible and DNS points to this server)"
echo ""

# Generate certificate
sudo certbot certonly --standalone \
    -d "$DOMAIN" \
    -d "www.$DOMAIN" \
    --non-interactive \
    --agree-tos \
    --email admin@"$DOMAIN"

echo ""
echo "✓ Certificate generated successfully!"
echo ""
echo "Next steps:"
echo "  1. Update nginx-reverse-proxy-ssl.conf with:"
echo "     - ssl_certificate /etc/letsencrypt/live/$DOMAIN/fullchain.pem;"
echo "     - ssl_certificate_key /etc/letsencrypt/live/$DOMAIN/privkey.pem;"
echo ""
echo "  2. Restart Nginx:"
echo "     docker-compose restart nginx-proxy"
echo ""
echo "  3. Auto-renewal runs daily. Check with:"
echo "     sudo certbot renew --dry-run"
echo ""
echo "⚡ Certificate valid for 90 days and auto-renews at 30 days remaining"
