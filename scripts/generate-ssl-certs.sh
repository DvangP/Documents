#!/bin/bash
# generate-ssl-certs.sh - Generate self-signed SSL certificates for HTTPS

set -e

SSL_DIR="${SSL_DIR:-/home/devang/Documents/personal-dashboard-secrets/ssl}"
CERT_FILE="$SSL_DIR/cert.pem"
KEY_FILE="$SSL_DIR/key.pem"
DAYS=365

echo "Generating SSL certificates..."

# Create SSL directory if it doesn't exist
mkdir -p "$SSL_DIR"

# Check if certificates already exist
if [ -f "$CERT_FILE" ] && [ -f "$KEY_FILE" ]; then
    echo "SSL certificates already exist at $SSL_DIR"
    echo "  Cert: $CERT_FILE"
    echo "  Key: $KEY_FILE"
    exit 0
fi

# Generate self-signed certificate
openssl req -x509 -newkey rsa:4096 -keyout "$KEY_FILE" -out "$CERT_FILE" -days $DAYS -nodes \
    -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"

echo "SSL certificates generated successfully!"
echo ""
echo "Certificate details:"
echo "  Valid for: $DAYS days"
echo "  Location: $SSL_DIR"
echo ""
echo "NOTE: These are self-signed certificates for development/internal use"
echo "   For production, use Let's Encrypt or a trusted CA"
echo ""
echo "Next steps:"
echo "  1. Restart docker-compose: docker-compose restart"
echo "  2. Access dashboard at: https://YOUR_SERVER_IP"
echo "  3. Accept the self-signed certificate warning in your browser"
