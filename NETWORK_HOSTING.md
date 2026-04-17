# Network Hosting & HTTPS Setup Guide

## 🚀 Quick Start (Production Network Hosting)

Your dashboard now has:
- ✅ Nginx reverse proxy (ports 80/443)
- ✅ Self-signed SSL certificates (1 year valid)
- ✅ Internal Docker networking
- ✅ Security headers configured

## 📡 Access Your Dashboard

### Get Your Server IP
```bash
hostname -I
# Or
ip addr show | grep "inet " | grep -v 127.0.0.1
```

### Access Points (Using Your IP)
```
HTTP:  http://YOUR_IP       (redirects to HTTPS)
HTTPS: https://YOUR_IP      (secure, with warning on self-signed cert)
API:   https://YOUR_IP/api
```

**Example:** If your IP is `192.168.1.100`:
- Dashboard: `https://192.168.1.100`
- API: `https://192.168.1.100/api`

## 🔐 SSL Certificate Options

### Option 1: Self-Signed (Current - Development/Internal)
Already set up! Valid for 1 year.

**Pros:**
- Fast setup
- No external dependencies
- Good for internal networks

**Cons:**
- Browser shows security warning
- Not trusted by browsers
- Fine for internal/development use

### Option 2: Let's Encrypt (Production Recommended)

```bash
# Setup with your domain
./scripts/setup-letsencrypt.sh yourdomain.com

# Or manually
sudo certbot certonly --standalone -d yourdomain.com

# Update nginx-reverse-proxy-ssl.conf with the paths provided
# Then restart: docker-compose restart nginx-proxy
```

**Pros:**
- Free, trusted SSL
- Auto-renewal
- Production-ready
- No browser warnings

**Cons:**
- Requires public domain + DNS setup
- Requires port 80 accessible

### Option 3: Commercial SSL Certificate

If using a commercial certificate:

1. Obtain cert.pem and key.pem from your provider
2. Place them in an external directory such as `/home/devang/Documents/personal-dashboard-secrets/ssl/`
3. Restart Nginx: `docker-compose restart nginx-proxy`

## 🔒 Security Checklist

- [x] SSL/TLS enabled
- [x] Security headers configured
- [x] HTTP → HTTPS redirect
- [x] Use external `JWT_SECRET` via `.env`
- [ ] Update `CORS_ORIGINS` if needed
- [ ] Restrict firewall to authorized IPs
- [ ] Setup regular database backups
- [ ] Monitor logs: `docker-compose logs -f`

### Change JWT Secret (Important!)
```bash
# Update .env with a strong random value:
JWT_SECRET=$(openssl rand -base64 32)

# Then restart:
docker-compose restart backend
```

## 🛡️ Firewall Setup (Ubuntu/Debian)

```bash
# Allow HTTPS traffic
sudo ufw allow 443/tcp
sudo ufw allow 80/tcp

# Restrict to specific IPs (optional)
sudo ufw allow from 192.168.1.0/24 to any port 443
```

## 🔗 Nginx Reverse Proxy Routes

The Nginx proxy automatically routes:

```
https://YOUR_IP/          → Frontend (React)
https://YOUR_IP/api/*     → Backend API (Express)
https://YOUR_IP/health    → Health check
```

All traffic is:
- Encrypted with SSL/TLS
- Proxied internally through Docker network
- Secured with CSP and HSTS headers

## 📊 Monitoring & Logs

```bash
# View all service logs
docker-compose logs -f

# View Nginx logs only
docker-compose logs -f nginx-proxy

# View backend logs
docker-compose logs -f backend

# View frontend logs
docker-compose logs -f frontend

# Check SSL certificate details
openssl x509 -in /home/devang/Documents/personal-dashboard-secrets/ssl/cert.pem -text -noout
```

## 🔄 Update Reverse Proxy Config

Edit `infra/nginx-reverse-proxy-ssl.conf` and restart:

```bash
docker-compose restart nginx-proxy
```

## 🚀 Performance Tips

1. **Enable caching:** Uncomment cache headers in nginx-reverse-proxy-ssl.conf
2. **Monitor resources:** `docker stats`
3. **Optimize images:** Keep `node:18-alpine` base (small size)
4. **Use CDN:** For static assets (optional)

## 🆘 Troubleshooting

**"Certificate error" in browser?**
- Self-signed certs show warnings - this is normal
- Click "Advanced" and proceed
- Or use Let's Encrypt for trusted certs

**Can't access dashboard?**
```bash
# Check services running
docker ps | grep dashboard

# Check logs
docker-compose logs nginx-proxy

# Test connectivity
curl -k https://localhost/health
```

**API calls failing?**
```bash
# Check backend health
curl http://localhost:5000/health

# Check Nginx routing
docker-compose logs nginx-proxy | grep "api"
```

**Port already in use?**
```bash
# Find process using port 443 or 80
sudo lsof -i :443
sudo lsof -i :80

# Stop conflicting service
sudo systemctl stop apache2  # or nginx, etc
```

## 📚 Key Files

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Service definitions with Nginx proxy |
| `infra/nginx-reverse-proxy-ssl.conf` | Nginx SSL configuration |
| `/home/devang/Documents/personal-dashboard-secrets/ssl/cert.pem` | SSL certificate |
| `/home/devang/Documents/personal-dashboard-secrets/ssl/key.pem` | SSL private key |
| `scripts/generate-ssl-certs.sh` | Generate self-signed certs |
| `scripts/setup-letsencrypt.sh` | Setup Let's Encrypt |

## 🔄 Docker Compose Services

```yaml
backend     - Express.js API (port 5000, internal)
frontend    - React app (port 3000, internal)
nginx-proxy - Reverse proxy (ports 80/443, public)
```

All backend/frontend traffic is internal through Docker network.
Only Nginx is exposed to the internet.

## 🎯 Next Steps

1. ✅ Services running with HTTPS
2. Get your IP: `hostname -I`
3. Test: `https://YOUR_IP`
4. For production: Setup Let's Encrypt
5. Update JWT_SECRET in docker-compose.yml
6. Setup automated backups
7. Configure firewall rules

---

**Your dashboard is now production-ready for network hosting!** 🎉
