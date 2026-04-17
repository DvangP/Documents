# Personal Dashboard Architecture

## Stack Overview

- Frontend: React (`react-scripts` / CRA), Axios, Lucide icons
- Backend: Node.js + Express API
- Database: SQLite (`/data/dashboard.db`)
- Reverse Proxy / TLS: Nginx
- Deployment: Docker Compose (`frontend`, `backend`, `nginx-proxy`)

## Runtime Topology

```mermaid
flowchart LR
    U[User Browser]
    N[Nginx Reverse Proxy\n80/443]
    F[Frontend Container\nReact static build served by Nginx]
    B[Backend Container\nNode.js + Express API]
    D[(SQLite DB\n/data/dashboard.db\nDocker volume: dashboard-data)]

    U -->|HTTPS| N
    N -->|/| F
    N -->|/api/*| B
    B --> D
```

## Request Flow

1. Browser connects to `https://<host>` (localhost or LAN IP).
2. `nginx-proxy` terminates TLS and routes:
   - `/` to `dashboard-frontend`
   - `/api/*` to `dashboard-backend`
3. Backend validates session JWT cookie (`dashboard_session`) for protected routes.
4. Backend reads/writes application data in SQLite database mounted at `/data/dashboard.db`.

## Authentication Flow

```mermaid
sequenceDiagram
    participant Browser
    participant Nginx
    participant API as Backend API
    participant DB as SQLite

    Browser->>Nginx: POST /api/auth/login (username/password)
    Nginx->>API: Forward request
    API->>DB: Validate user + password hash
    DB-->>API: User record
    API-->>Browser: 200 + Set-Cookie dashboard_session (HttpOnly, Secure, SameSite=Strict)

    Browser->>Nginx: GET /api/projects (with cookie)
    Nginx->>API: Forward request
    API->>API: Verify JWT from cookie
    API->>DB: Query user-scoped data
    DB-->>API: Rows
    API-->>Browser: JSON response
```

## Data Persistence

- Main DB file path in backend container: `/data/dashboard.db`
- Host persistence via Docker volume: `dashboard-data`
- Backup scripts snapshot:
  - DB file
  - Compose config
  - Nginx config
  - Docker runtime state
  - Release log entry

## Deployment Model

- Compose file: `docker-compose.yml`
- Services:
  - `dashboard-backend`
  - `dashboard-frontend`
  - `dashboard-nginx-proxy`
- Health checks enabled for all three services.
- External cert/key mounted from `SSL_CERT_DIR` (outside repo).

## Security Posture (Current)

- Protected API routes require JWT auth.
- Session cookie is `HttpOnly` and `Secure` in production mode.
- CORS enforced by backend allowlist (`CORS_ORIGINS`).
- `/api/system-info` is protected.
- HTTPS enforced through reverse proxy with TLS certs.

## Ports and Exposure

- Public host ports: `80`, `443` (nginx-proxy)
- Internal container ports:
  - Frontend: `3000`
  - Backend: `5000`
- Frontend/backend are not directly published to host in hardened mode.

