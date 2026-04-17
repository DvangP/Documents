require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initializeDatabase } = require('./database/db');
const { logger } = require('./utils/logger');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const metricsRoutes = require('./routes/metrics');
const notesRoutes = require('./routes/notes');
const todosRoutes = require('./routes/todos');
const calendarRoutes = require('./routes/calendar');
const projectsRoutes = require('./routes/projects');
const healthRoutes = require('./routes/health');
const systemRoutes = require('./routes/system');
const { verifyToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;
// Normalize the allowlist once at startup so every request uses the same CORS policy.
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
// Hold startup until the database schema is ready; route handlers wait on this promise.
const appReady = initializeDatabase()
  .then(() => {
    logger.info('Database initialized successfully');
  })
  .catch((error) => {
    logger.error('Database initialization failed:', error);
    throw error;
  });

app.set('trust proxy', 1);
app.disable('x-powered-by');

// Block request handling until startup work completes. This avoids serving traffic
// before the database exists, but it also means a failed init will fail all requests.
app.use(async (req, res, next) => {
  try {
    await appReady;
    next();
  } catch (error) {
    next(error);
  }
});

app.use(cors({
  origin(origin, callback) {
    // Allow non-browser requests with no Origin header, then enforce the configured allowlist.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Public routes
app.use('/api/auth', authRoutes);
app.use('/api/health', healthRoutes);

// Protected routes share the same JWT middleware so every feature route receives req.user.
app.use('/api/system-info', verifyToken, systemRoutes);
app.use('/api/metrics', verifyToken, metricsRoutes);
app.use('/api/notes', verifyToken, notesRoutes);
app.use('/api/todos', verifyToken, todosRoutes);
app.use('/api/calendar', verifyToken, calendarRoutes);
app.use('/api/projects', verifyToken, projectsRoutes);

// Health check endpoint (unprotected, for load balancers)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use(notFound);

// Error handler
app.use(errorHandler);

// Initialize database and start server
async function startServer() {
  try {
    await appReady;

    app.listen(PORT, () => {
      logger.info(`Dashboard backend running on http://localhost:${PORT}`);
      logger.info(`CORS enabled for: ${allowedOrigins.join(', ')}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
