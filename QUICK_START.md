# Quick Reference Guide

## 🚀 Start Dashboard Immediately

### Docker (Recommended)
```bash
cd personal-dashboard
docker-compose up -d
# Access: http://localhost:3000
```

### Development Mode
```bash
./scripts/dev-start.sh
# Access: http://localhost:3000
```

## 📝 Default Test Credentials

Use these to test after first run:
- Username: `demo`
- Password: `demo123`

(Or create your own on registration)

## 📂 Project Structure Summary

```
personal-dashboard/
├── backend/              Express.js REST API
│   ├── src/
│   │   ├── routes/      API endpoints
│   │   ├── database/    SQLite abstraction layer
│   │   ├── middleware/  Auth & error handling
│   │   └── utils/       Logging helpers
│   └── package.json
│
├── frontend/            React.js dashboard UI
│   ├── src/
│   │   ├── components/ React widgets
│   │   ├── services/   API clients
│   │   ├── styles/     CSS modules
│   │   └── App.js      Main component
│   └── package.json
│
├── infra/              Docker & deployment
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   ├── nginx.conf
│   └── dashboard.service
│
├── scripts/            Automation scripts
│   ├── setup.sh
│   ├── docker-start.sh
│   └── dev-start.sh
│
├── docker-compose.yml  Container orchestration
├── README.md           Full documentation
└── DEPLOYMENT.md       Production setup guide
```

## 🔑 Key Files

| File | Purpose |
|------|---------|
| `backend/.env` | Backend configuration (JWT, port, DB path) |
| `backend/src/index.js` | Express server entry point |
| `frontend/src/App.js` | React main component |
| `docker-compose.yml` | Docker service definitions |
| `README.md` | Complete documentation |
| `DEPLOYMENT.md` | Production deployment guide |

## 💾 Important Locations

- **Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:5000/api`
- **Health Check**: `http://localhost:5000/health`
- **Database File**: `./data/dashboard.db` (persisted in volume)
- **Backend Logs**: `docker-compose logs backend`
- **Frontend Logs**: `docker-compose logs frontend`

## 🛠️ Common Commands

### Docker
```bash
# Start
docker-compose up -d

# Stop
docker-compose down

# View logs
docker-compose logs -f

# Rebuild
docker-compose build --no-cache
```

### Development
```bash
# Start backend only
cd backend && npm install && npm start

# Start frontend only (new terminal)
cd frontend && npm install && npm start
```

### Database
```bash
# Access SQLite database
sqlite3 data/dashboard.db

# Reset database (deletes all data)
rm data/dashboard.db && docker-compose restart backend
```

## 🔒 Security Checklist

- [ ] Change `JWT_SECRET` in `backend/.env` before production
- [ ] Update `CORS_ORIGIN` to your domain
- [ ] Use HTTPS/SSL in production (see DEPLOYMENT.md)
- [ ] Restrict firewall access to ports 3000 & 5000
- [ ] Backup database regularly
- [ ] Keep dependencies updated

## 📊 API Overview

### Authentication
- `POST /api/auth/register` - Create new user
- `POST /api/auth/login` - Get JWT token
- `POST /api/auth/verify` - Validate token

### Metrics (Protected)
- `GET /api/metrics` - All system metrics
- `GET /api/metrics/cpu` - CPU usage
- `GET /api/metrics/memory` - Memory usage
- `GET /api/metrics/disk` - Disk usage
- `GET /api/metrics/network` - Network info

### Notes (Protected)
- `GET /api/notes` - Get all notes
- `POST /api/notes` - Create note
- `PUT /api/notes/:id` - Update note
- `DELETE /api/notes/:id` - Delete note

### Todos (Protected)
- `GET /api/todos` - Get all todos
- `POST /api/todos` - Create todo
- `PUT /api/todos/:id` - Update todo
- `DELETE /api/todos/:id` - Delete todo

### Calendar (Protected)
- `GET /api/calendar` - Get all events
- `POST /api/calendar` - Create event
- `PUT /api/calendar/:id` - Update event
- `DELETE /api/calendar/:id` - Delete event

### Health (Public)
- `GET /api/health` - API health status
- `GET /health` - Load balancer health check

## 🚨 Troubleshooting

**Services won't start?**
```bash
# Check port availability
lsof -i :3000
lsof -i :5000

# View detailed logs
docker-compose logs -f
```

**Frontend shows "Failed to fetch"?**
```bash
# Verify backend is running
curl http://localhost:5000/health

# Check CORS settings in backend/.env
CORS_ORIGIN=http://localhost:3000
```

**Database locked?**
```bash
docker-compose restart backend
```

**Forgot login credentials?**
```bash
# Reset database (all data lost)
rm data/dashboard.db
docker-compose restart backend
```

## 📚 Full Documentation

- **README.md** - Complete feature docs and API reference
- **DEPLOYMENT.md** - Production deployment procedures
- **Backend code** - Well-commented source code

## 🔄 Update Procedure

```bash
# Stop services
docker-compose down

# Pull latest code
git pull origin main

# Rebuild images
docker-compose build --no-cache

# Start updated services
docker-compose up -d

# Verify health
curl http://localhost:5000/health
```

## 💡 Tips

1. **Development**: Use `./scripts/dev-start.sh` for hot-reload
2. **Testing**: Use browser DevTools to inspect API calls
3. **Debugging**: Add logs with `logger.info()` in backend
4. **Performance**: Monitor with `docker stats`
5. **Backup**: Copy `data/dashboard.db` regularly

## 📧 Support

- Check **README.md** for comprehensive docs
- Review **DEPLOYMENT.md** for production setup
- Inspect **docker-compose logs** for errors
- Run **docker ps** to verify services

---

**Happy dashboarding!** 🎉
