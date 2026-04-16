require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initializeDatabase } = require('./database/db');
const { logger } = require('./utils/logger');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const metricsRoutes = require('./routes/metrics');
const notesRoutes = require('./routes/notes');
const todosRoutes = require('./routes/todos');
const calendarRoutes = require('./routes/calendar');
const healthRoutes = require('./routes/health');
const systemRoutes = require('./routes/system');
const { verifyToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// Middleware
app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Public routes
app.use('/api/auth', authRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/system-info', systemRoutes);

// Protected routes (require JWT)
app.use('/api/metrics', verifyToken, metricsRoutes);
app.use('/api/notes', verifyToken, notesRoutes);
app.use('/api/todos', verifyToken, todosRoutes);
app.use('/api/calendar', verifyToken, calendarRoutes);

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
    await initializeDatabase();
    logger.info('Database initialized successfully');

    app.listen(PORT, () => {
      logger.info(`Dashboard backend running on http://localhost:${PORT}`);
      logger.info(`CORS enabled for: ${CORS_ORIGIN}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
