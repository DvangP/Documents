const express = require('express');
const os = require('os');
const { logger } = require('../utils/logger');

const router = express.Router();

// GET system information
router.get('/', (req, res) => {
  try {
    // This route is intentionally broad because it powers a host/system overview panel.
    const systemInfo = {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      release: os.release(),
      type: os.type(),
      uptime: Math.floor(os.uptime()),
      loadavg: os.loadavg(),
      cpus: os.cpus().length,
      memory: {
        total: os.totalmem(),
        free: os.freemem(),
      },
      node_version: process.version,
      timestamp: new Date().toISOString(),
    };

    // The route is protected in index.js because this payload is useful for host reconnaissance.
    res.json(systemInfo);
  } catch (error) {
    logger.error('System info error:', error);
    res.status(500).json({ error: 'Failed to fetch system info' });
  }
});

module.exports = router;
