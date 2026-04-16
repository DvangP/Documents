# DEPLOYMENT GUIDE

Complete step-by-step guide for deploying Personal Dashboard to production.

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Linux Server Setup](#linux-server-setup)
3. [Docker Deployment](#docker-deployment)
4. [Podman Deployment](#podman-deployment)
5. [Native Deployment](#native-deployment)
6. [Nginx Reverse Proxy](#nginx-reverse-proxy)
7. [SSL/HTTPS Configuration](#ssl-https-configuration)
8. [Monitoring & Maintenance](#monitoring--maintenance)
9. [Troubleshooting](#troubleshooting)

## Pre-Deployment Checklist

- [ ] Update `JWT_SECRET` in backend `.env`
- [ ] Review `CORS_ORIGIN` settings
- [ ] Backup any existing data
- [ ] Update `REACT_APP_API_URL` if needed
- [ ] Configure firewall rules
- [ ] Set up monitoring/alerting
- [ ] Test on staging environment first
- [ ] Have rollback plan ready

## Linux Server Setup

### Initial Server Setup

1. **Update system packages**:
```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y curl wget git build-essential
```

2. **Create dashboard user** (optional but recommended):
```bash
sudo useradd -m -s /bin/bash dashboard
sudo usermod -aG sudo dashboard
```

3. **Create application directory**:
```bash
sudo mkdir -p /opt/dashboard
sudo chown -R dashboard:dashboard /opt/dashboard
```

4. **Clone application** (as dashboard user):
```bash
cd /opt/dashboard
git clone <your-repo-url> .
```

## Docker Deployment

### 1. Install Docker Engine

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add user to docker group (optional)
sudo usermod -aG docker $USER
newgrp docker
```

### 2. Install Docker Compose

```bash
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
docker-compose --version
```

### 3. Configure Application

```bash
cd /opt/dashboard

# Create .env for backend
cp backend/.env.example backend/.env
nano backend/.env

# Update critical values:
# - JWT_SECRET (use `openssl rand -base64 32` to generate)
# - NODE_ENV=production
# - CORS_ORIGIN=https://your-domain.com
```

### 4. Build and Start

```bash
# Build images
docker-compose build

# Start in background
docker-compose up -d

# View logs
docker-compose logs -f
```

### 5. Verify Deployment

```bash
# Check containers running
docker ps | grep dashboard

# Test backend health
curl http://localhost:5000/api/health

# Test frontend
curl http://localhost:3000
```

### 6. Create Backup Volume

```bash
docker volume create dashboard-backup

# Backup database regularly:
docker run --rm -v dashboard-data:/data -v dashboard-backup:/backup \
  alpine tar czf /backup/dashboard-$(date +%Y%m%d).tar.gz -C /data .
```

## Podman Deployment

### 1. Install Podman

```bash
sudo apt update
sudo apt install -y podman podman-compose
podman --version
```

### 2. Configure Application

```bash
cd /opt/dashboard

# Create .env file
cp backend/.env.example backend/.env
nano backend/.env

# Update:
# - JWT_SECRET
# - CORS_ORIGIN
```

### 3. Enable Rootless Mode (Recommended)

```bash
# Setup rootless podman
podman system migrate
loginctl enable-linger $(whoami)
```

### 4. Build and Start

```bash
# Build using Podman Compose
podman-compose build

# Start services
podman-compose up -d

# View logs
podman-compose logs -f
```

## Native Deployment

For small deployments or testing without containers:

### 1. Install Dependencies

```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Python (for some native modules)
sudo apt install -y python3 build-essential
```

### 2. Install Backend Dependencies

```bash
cd /opt/dashboard/backend
npm ci --only=production
```

### 3. Install Frontend Dependencies & Build

```bash
cd /opt/dashboard/frontend
npm ci --only=production
npm run build

# Output in build/ directory
```

### 4. Set Up Systemd Service for Backend

Create `/etc/systemd/system/dashboard-backend.service`:

```ini
[Unit]
Description=Dashboard Backend
After=network.target

[Service]
Type=simple
User=dashboard
WorkingDirectory=/opt/dashboard/backend
EnvironmentFile=/opt/dashboard/backend/.env
ExecStart=/usr/bin/node src/index.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable dashboard-backend.service
sudo systemctl start dashboard-backend.service
```

### 5. Set Up Nginx for Frontend

Create `/etc/nginx/sites-available/dashboard`:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /opt/dashboard/frontend/build;
    
    # Serve built files
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
    }
    
    # Proxy API
    location /api/ {
        proxy_pass http://localhost:5000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    # SPA routing
    location / {
        try_files $uri /index.html;
    }
}
```

Enable:
```bash
sudo ln -s /etc/nginx/sites-available/dashboard /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Nginx Reverse Proxy

For advanced routing setup:

### 1. Install Nginx

```bash
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

### 2. Configure Reverse Proxy

Create `/etc/nginx/sites-available/dashboard-proxy`:

```nginx
upstream backend {
    server localhost:5000;
}

upstream frontend {
    server localhost:3000;
}

server {
    listen 80;
    server_name your-domain.com;
    
    # Redirect HTTP to HTTPS (after SSL setup)
    return 301 https://$server_name$request_uri;
}

# HTTP/2 with HTTPS
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # API proxy
    location /api/ {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Frontend proxy
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

Enable:
```bash
sudo ln -s /etc/nginx/sites-available/dashboard-proxy /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## SSL/HTTPS Configuration

### 1. Install Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
```

### 2. Obtain Certificate

```bash
sudo certbot certonly --nginx -d your-domain.com -d www.your-domain.com
```

Or standalone:
```bash
sudo certbot certonly --standalone -d your-domain.com
```

### 3. Auto-Renewal

```bash
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# Test renewal
sudo certbot renew --dry-run
```

### 4. Update Nginx Configuration

Update `/etc/nginx/sites-available/dashboard-proxy` with:

```nginx
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers HIGH:!aNULL:!MD5;
ssl_prefer_server_ciphers on;
ssl_session_cache shared:SSL:10m;
ssl_session_timeout 10m;
```

## Monitoring & Maintenance

### 1. Health Checks

```bash
# Manual health check
curl https://your-domain.com/api/health

# Check logs (Docker)
docker-compose logs -f

# Check logs (Systemd)
sudo journalctl -u dashboard-backend -f
```

### 2. Automatic Backups

Create `/opt/dashboard/scripts/backup.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/backups/dashboard"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Backup database
docker exec dashboard-backend cp /data/dashboard.db \
  /tmp/dashboard-$TIMESTAMP.db

docker cp dashboard-backend:/tmp/dashboard-$TIMESTAMP.db \
  $BACKUP_DIR/

# Keep only last 7 days
find $BACKUP_DIR -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/dashboard-$TIMESTAMP.db"
```

Make executable:
```bash
chmod +x /opt/dashboard/scripts/backup.sh
```

Add to crontab:
```bash
crontab -e

# Add:
0 2 * * * /opt/dashboard/scripts/backup.sh
```

### 3. Resource Monitoring

```bash
# Monitor Docker containers
watch -n 1 'docker stats --no-stream dashboard-backend dashboard-frontend'

# Monitor processes
top -p $(pidof node)

# Monitor disk usage
du -sh /opt/dashboard/data/*
```

### 4. Log Rotation

Create `/etc/logrotate.d/dashboard`:

```
/var/log/dashboard/*.log {
    daily
    rotate 7
    compress
    delaycompress
    notifempty
    create 0640 dashboard dashboard
    sharedscripts
}
```

## Troubleshooting

### Port Conflicts

```bash
# Find what's using port 80/443
sudo lsof -i :80
sudo lsof -i :443

# Change ports in docker-compose.yml if needed
```

### Database Locked

```bash
# Restart database connection
docker-compose restart backend

# Or reset database (WARNING: data loss)
docker exec dashboard-backend rm /data/dashboard.db
docker-compose restart backend
```

### Out of Disk Space

```bash
# Check disk usage
df -h

# Clean Docker unused resources
docker system prune -a --volumes

# Clean logs
docker system prune --filter until=24h
```

### High Memory Usage

```bash
# Check memory usage
docker stats

# Restart service
docker-compose restart backend

# Increase Node.js memory limit
# In docker-compose.yml:
# environment:
#   NODE_OPTIONS: --max-old-space-size=2048
```

### SSL Certificate Issues

```bash
# Check certificate expiration
openssl x509 -in /etc/letsencrypt/live/your-domain.com/fullchain.pem -text -noout | grep -A 2 "Validity"

# Renew immediately if needed
sudo certbot renew --force-renewal

# Check Nginx SSL configuration
sudo nginx -T
```

## Rollback Procedure

If something goes wrong:

```bash
# 1. Stop services
docker-compose down

# 2. Restore database from backup
cp /backups/dashboard/dashboard-YYYYMMDD.db data/dashboard.db

# 3. Checkout previous version
git checkout <previous-tag>

# 4. Rebuild and restart
docker-compose build
docker-compose up -d

# 5. Verify
curl https://your-domain.com/api/health
```

## Success Indicators

After deployment, verify:

- [ ] Frontend loads at https://your-domain.com
- [ ] Can login/register successfully
- [ ] API endpoints respond with valid data
- [ ] Metrics widget shows system stats
- [ ] Notes/todos/calendar fully functional
- [ ] Database persists data after restart
- [ ] SSL certificate valid and auto-renewed
- [ ] Logs show no errors
- [ ] Backups running on schedule

---

For additional help, check main README.md or run:
```bash
docker-compose logs -f
```
