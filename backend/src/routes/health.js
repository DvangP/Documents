const express = require('express');
const os = require('os');
const { run, query, get } = require('../database/db');
const { v4: uuidv4 } = require('uuid');
const { logger } = require('../utils/logger');

const router = express.Router();
// Track app uptime from process start, which is different from full system uptime.
const startTime = Date.now();

// GET health status
router.get('/', async (req, res) => {
  try {
    const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);
    const osUptime = Math.floor(os.uptime());

    // Every health probe is written to the database so the history route can show a simple uptime log.
    // This is useful for diagnostics, but frequent load balancer checks can grow the table over time.
    const logId = uuidv4();
    await run(
      'INSERT INTO health_logs (id, uptime_seconds, timestamp) VALUES (?, ?, ?)',
      [logId, uptimeSeconds, new Date().toISOString()]
    );

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: {
        app: uptimeSeconds,
        system: osUptime,
      },
      environment: process.env.NODE_ENV || 'development',
    });
  } catch (error) {
    logger.error('Health check error:', error);
    res.status(500).json({
      status: 'unhealthy',
      error: error.message,
    });
  }
});

// GET health history
router.get('/history', async (req, res) => {
  try {
    // The query string is passed directly to sqlite as the LIMIT value.
    // sqlite will coerce it, but explicit numeric validation would be cleaner.
    const limit = req.query.limit || 100;
    const logs = await query(
      'SELECT * FROM health_logs ORDER BY timestamp DESC LIMIT ?',
      [limit]
    );

    res.json({
      count: logs.length,
      logs,
    });
  } catch (error) {
    logger.error('Health history error:', error);
    res.status(500).json({ error: 'Failed to fetch health history' });
  }
});

module.exports = router;
