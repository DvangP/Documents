# Personal Dashboard

A secure, production-quality personal dashboard application running locally on Linux. Complete with system metrics, notes, todos, calendar, and more.

## 🎯 Features

- **System Metrics**: Real-time CPU, memory, and disk monitoring
- **Notes Widget**: Quick notes with timestamps
- **Todo List**: Task management with priority and due dates
- **Calendar**: Local event management
- **Health Monitoring**: Application uptime and status tracking
- **Authentication**: HttpOnly cookie-backed session auth with JWT validation
- **Dark/Light Mode**: Theme toggle for comfortable viewing
- **Responsive Design**: Works on desktop and mobile
- **Containerized**: Docker & Podman support
- **Secure**: Local-only, no external data leaks

## 📋 Quick Start

### Option 1: Docker (Recommended)

```bash
cd personal-dashboard
chmod +x scripts/*.sh
./scripts/setup.sh
```

Then select Docker when prompted.

### Option 2: Podman

```bash
cd personal-dashboard
chmod +x scripts/*.sh
./scripts/setup.sh
```

Then select Podman when prompted.

### Option 3: Native (Development)

```bash
cd personal-dashboard
chmod +x scripts/*.sh
./scripts/dev-start.sh
```

## 🚀 Access Points

Once running:

- **Dashboard**: https://localhost
- **Backend Health Check**: http://localhost/health
- **API**: https://localhost/api

## 🧭 Architecture

For a full system design overview (runtime topology, auth flow, data flow, deployment, and security boundaries), see:

- [ARCHITECTURE.md](/home/devang/Documents/personal-dashboard/ARCHITECTURE.md)

## 🔐 First Login

On a fresh database, registration is available only for the first user bootstrap.
After the first account is created, open registration is disabled unless you explicitly re-enable it in the environment.

Use a strong password with at least 12 characters and both letters and numbers.

## 📦 Project Structure

```
personal-dashboard/
├── backend/                 # Express.js API server
│   ├── src/
│   │   ├── index.js        # Main server
│   │   ├── routes/         # API endpoints
│   │   ├── database/       # SQLite abstraction
│   │   ├── middleware/     # Auth, error handling
│   │   └── utils/          # Logging, helpers
│   ├── package.json
│   └── .env.example        # Environment variables
│
├── frontend/               # React.js dashboard
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── services/       # API client
│   │   ├── styles/         # CSS modules
│   │   └── index.js        # Entry point
│   ├── public/
│   └── package.json
│
├── infra/                  # Infrastructure configs
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   ├── nginx.conf          # Frontend routing
│   ├── nginx-reverse-proxy.conf
│   ├── dashboard.service   # Systemd service
│   └── podman-compose.yml
│
├── scripts/                # Deployment scripts
│   ├── setup.sh            # Interactive setup
│   ├── docker-start.sh     # Start with Docker
│   ├── dev-start.sh        # Development mode
│   ├── install-systemd.sh  # Install as service
│   └── stop.sh             # Stop services
│
├── docker-compose.yml      # Docker Compose config
└── README.md               # This file
```

## 🛠️ Installation Guide

### Prerequisites

- **Docker** (18.09+) OR **Podman** (3.0+) OR **Node.js** (16+)
- **Linux** (Ubuntu 20.04+ recommended)
- **Git**
- At least 2GB free disk space

### Step-by-Step Docker Installation

1. **Clone or extract the repository**:
```bash
cd personal-dashboard
```

2. **Make scripts executable**:
```bash
chmod +x scripts/*.sh
```

3. **Run setup script**:
```bash
./scripts/setup.sh
```

4. **Select Docker** when prompted

5. **Wait for containers to build and start** (first run takes 1-2 minutes)

6. **Access dashboard**: http://localhost:3000

### Step-by-Step Native Installation

1. **Install Node.js** (if not already installed):
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

2. **Navigate to project**:
```bash
cd personal-dashboard
```

3. **Install backend dependencies**:
```bash
cd backend
npm install
cd ..
```

4. **Install frontend dependencies**:
```bash
cd frontend
npm install
cd ..
```

5. **Create data directory**:
```bash
mkdir -p data
```

6. **Start backend** (in terminal 1):
```bash
cd backend
npm start
```

7. **Start frontend** (in terminal 2):
```bash
cd frontend
npm start
```

8. **Access dashboard**: http://localhost:3000

## 📖 API Documentation

### Authentication

All protected endpoints require JWT token in header:
```
Authorization: Bearer <your-token>
```

### Public Endpoints

#### Register
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "user",
  "password": "password"
}

Response:
{
  "token": "eyJhbGc...",
  "user": {
    "userId": "uuid",
    "username": "user",
    "role": "user"
  }
}
```

#### Login
```
POST /api/auth/login
Content-Type: application/json

{
  "username": "user",
  "password": "password"
}
```

#### Health Check
```
GET /api/health

Response:
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": {
    "app": 3600,
    "system": 86400
  }
}
```

### Protected Endpoints

#### Get Metrics
```
GET /api/metrics
Authorization: Bearer <token>

Response:
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "cpu": { "cores": 8, "usedPercentage": 45 },
  "memory": { "total": 16000000000, "used": 8000000000, "usedPercentage": 50 },
  "disk": { "total": 500000000000, "used": 200000000000, "usedPercentage": 40 },
  "network": { "ipv4": "192.168.1.100", "hostname": "myhost" },
  "uptime": 3600
}
```

#### Create Note
```
POST /api/notes
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "My Note",
  "content": "Note content"
}
```

#### Get All Notes
```
GET /api/notes
Authorization: Bearer <token>
```

#### Create Todo
```
POST /api/todos
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Task Title",
  "description": "Task description",
  "priority": "high",
  "due_date": "2024-01-20"
}
```

#### Update Todo
```
PUT /api/todos/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "completed": true
}
```

#### Create Calendar Event
```
POST /api/calendar
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Event Title",
  "description": "Event details",
  "date": "2024-01-20",
  "time": "14:30",
  "duration_minutes": 60
}
```

## 🐳 Docker Commands

### Start Services
```bash
docker-compose up -d
```

### View Logs
```bash
docker-compose logs -f

# Backend only
docker-compose logs -f backend

# Frontend only
docker-compose logs -f frontend
```

### Stop Services
```bash
docker-compose down
```

### Rebuild Images
```bash
docker-compose build --no-cache
docker-compose up -d
```

### Execute Commands in Container
```bash
# Backend shell
docker exec -it dashboard-backend sh

# Frontend shell
docker exec -it dashboard-frontend sh
```

### View Container Status
```bash
docker ps | grep dashboard
```

## 🐳 Podman Commands

All Docker commands work with Podman by replacing `docker` with `podman`:

```bash
# Start services
podman-compose up -d

# View logs
podman-compose logs -f

# Stop services
podman-compose down
```

## 🔧 Environment Variables

### Backend (.env)

```bash
NODE_ENV=production
PORT=5000
JWT_SECRET=your-super-secret-key-change-this
DB_PATH=/data/dashboard.db
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=info
```

**Important**: Change `JWT_SECRET` in production!

### Frontend

Set `REACT_APP_API_URL` if backend is on different host:

```bash
REACT_APP_API_URL=http://your-backend:5000/api
```

## 🔒 Security Considerations

1. **Change JWT Secret**: In production, update `JWT_SECRET` in `.env`
2. **Use HTTPS**: Configure Nginx reverse proxy with SSL certificate
3. **Database Backup**: Regularly backup the `/data/dashboard.db` file
4. **Network Security**: Use a firewall to restrict access to ports 3000 and 5000
5. **Keep Updated**: Regularly update dependencies:
   ```bash
   cd backend && npm update
   cd ../frontend && npm update
   ```

## 📊 System Requirements

- **Memory**: 512MB minimum, 2GB recommended
- **Disk**: 1GB free space
- **CPU**: Dual-core or better
- **OS**: Linux (Ubuntu 20.04+ recommended)
- **Network**: Stable local connection

## 🐛 Troubleshooting

### Port Already in Use

If ports 3000 or 5000 are in use:

```bash
# Kill process using port 3000
lsof -i :3000
kill -9 <PID>

# Kill process using port 5000
lsof -i :5000
kill -9 <PID>
```

Or change ports in `docker-compose.yml`:

```yaml
ports:
  - "3001:3000"  # Frontend
  - "5001:5000"  # Backend
```

### Backend Connection Error

1. Check backend is running: `docker ps | grep backend`
2. View logs: `docker-compose logs backend`
3. Verify API responds: `curl http://localhost:5000/api/health`

### Database Issues

Reset database (warning: deletes all data):

```bash
rm data/dashboard.db
docker-compose restart backend
```

### Frontend Won't Load

1. Clear browser cache (Ctrl+Shift+Delete)
2. Check frontend logs: `docker-compose logs frontend`
3. Verify frontend running: `curl http://localhost:3000`

### Authentication Fails

1. Clear localStorage: Open DevTools → Application → Storage → Clear all
2. Restart browser
3. Check backend logs for JWT errors

## 📝 Development

### Local Development Setup

```bash
./scripts/dev-start.sh
```

This starts both services without Docker for faster development.

### Backend Development

```bash
cd backend
npm install
npm run dev    # Starts with nodemon auto-reload
npm test       # Run tests
```

### Frontend Development

```bash
cd frontend
npm install
npm start      # Starts dev server with hot reload
npm test       # Run tests
npm run build  # Build for production
```

### Adding Features

1. **New API Route**: Create in `backend/src/routes/`
2. **New Widget**: Create React component in `frontend/src/components/`
3. **New Service**: Create in `frontend/src/services/`
4. **Database Changes**: Update schema in `backend/src/database/db.js`

## 🚀 Production Deployment

### Using Systemd Service

1. **Install system-wide**:
```bash
sudo chmod +x scripts/install-systemd.sh
sudo scripts/install-systemd.sh
```

2. **Manage service**:
```bash
sudo systemctl start dashboard
sudo systemctl stop dashboard
sudo systemctl status dashboard
sudo journalctl -u dashboard -f  # View logs
```

### Using Nginx Reverse Proxy

1. **Copy Nginx config**:
```bash
sudo cp infra/nginx-reverse-proxy.conf /etc/nginx/sites-available/dashboard
sudo ln -s /etc/nginx/sites-available/dashboard /etc/nginx/sites-enabled/
```

2. **Test and reload**:
```bash
sudo nginx -t
sudo systemctl reload nginx
```

3. **Access via**:
```
http://your-server/      # Frontend
http://your-server/api/  # Backend API
```

### With SSL/HTTPS

1. **Obtain certificate** (Let's Encrypt):
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot certonly --standalone -d your-domain.com
```

2. **Update Nginx config** with SSL paths
3. **Enable HSTS** in config

## 📜 License

MIT License - Feel free to use for personal or commercial projects

## 🤝 Support

For issues and questions:

1. Check troubleshooting section above
2. Review logs: `docker-compose logs -f`
3. Verify all services running: `docker ps`
4. Check port availability: `lsof -i :3000` and `lsof -i :5000`

## 📚 Additional Resources

- [Node.js Documentation](https://nodejs.org/docs/)
- [React Documentation](https://react.dev/)
- [Express.js Guide](https://expressjs.com/)
- [Docker Documentation](https://docs.docker.com/)
- [Podman Documentation](https://docs.podman.io/)
- [SQLite Documentation](https://www.sqlite.org/docs.html)

## 🎯 Roadmap

Future enhancements:

- [ ] PostgreSQL support (abstract DB layer ready)
- [ ] Plugin system for custom widgets
- [ ] Email notifications
- [ ] Data export (PDF, CSV)
- [ ] Multi-user dashboard
- [ ] Mobile app version
- [ ] Weather widget
- [ ] Custom API integrations


---

**Version**: 1.0.0  
**Last Updated**: 2024-01-15  
**Maintainer**: Devang Patel

Happy dashboarding! 🎉
