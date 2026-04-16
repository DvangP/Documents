const express = require('express');
const os = require('os');
const fs = require('fs').promises;
const path = require('path');
const { logger } = require('../utils/logger');

const router = express.Router();

// Get CPU metrics
function getCPUMetrics() {
  const cpus = os.cpus();
  const totalMemory = os.totalmem();
  const freeMemory = os.freemem();
  const usedMemory = totalMemory - freeMemory;

  return {
    cores: cpus.length,
    model: cpus[0]?.model || 'Unknown',
    usedPercentage: Math.round((usedMemory / totalMemory) * 100),
  };
}

// Get memory metrics
function getMemoryMetrics() {
  const totalMemory = os.totalmem();
  const freeMemory = os.freemem();
  const usedMemory = totalMemory - freeMemory;

  return {
    total: totalMemory,
    used: usedMemory,
    free: freeMemory,
    usedPercentage: Math.round((usedMemory / totalMemory) * 100),
  };
}

// Get disk metrics (Linux specific)
async function getDiskMetrics() {
  try {
    const { execSync } = require('child_process');
    const output = execSync('df -B1 /').toString();
    const lines = output.trim().split('\n');
    const data = lines[1].split(/\s+/);

    const total = parseInt(data[1]);
    const used = parseInt(data[2]);
    const free = parseInt(data[3]);

    return {
      total,
      used,
      free,
      usedPercentage: Math.round((used / total) * 100),
    };
  } catch (error) {
    logger.warn('Could not get disk metrics:', error.message);
    return { total: 0, used: 0, free: 0, usedPercentage: 0, error: 'N/A' };
  }
}

// Get network info
function getNetworkMetrics() {
  const interfaces = os.networkInterfaces();
  const ipv4 = [];
  const ipv6 = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!name.includes('lo')) {
      for (const addr of addrs) {
        if (addr.family === 'IPv4') {
          ipv4.push(addr.address);
        } else if (addr.family === 'IPv6' && !addr.address.startsWith('fe80')) {
          ipv6.push(addr.address);
        }
      }
    }
  }

  return {
    ipv4: ipv4[0] || 'N/A',
    ipv6: ipv6[0] || 'N/A',
    hostname: os.hostname(),
  };
}

// GET all metrics
router.get('/', async (req, res) => {
  try {
    const [cpu, memory, disk, network] = await Promise.all([
      Promise.resolve(getCPUMetrics()),
      Promise.resolve(getMemoryMetrics()),
      getDiskMetrics(),
      Promise.resolve(getNetworkMetrics()),
    ]);

    res.json({
      timestamp: new Date().toISOString(),
      cpu,
      memory,
      disk,
      network,
      uptime: Math.floor(os.uptime()),
    });
  } catch (error) {
    logger.error('Metrics fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

// GET CPU metrics only
router.get('/cpu', (req, res) => {
  try {
    const metrics = getCPUMetrics();
    res.json(metrics);
  } catch (error) {
    logger.error('CPU metrics error:', error);
    res.status(500).json({ error: 'Failed to fetch CPU metrics' });
  }
});

// GET memory metrics only
router.get('/memory', (req, res) => {
  try {
    const metrics = getMemoryMetrics();
    res.json(metrics);
  } catch (error) {
    logger.error('Memory metrics error:', error);
    res.status(500).json({ error: 'Failed to fetch memory metrics' });
  }
});

// GET disk metrics only
router.get('/disk', async (req, res) => {
  try {
    const metrics = await getDiskMetrics();
    res.json(metrics);
  } catch (error) {
    logger.error('Disk metrics error:', error);
    res.status(500).json({ error: 'Failed to fetch disk metrics' });
  }
});

// GET network metrics only
router.get('/network', (req, res) => {
  try {
    const metrics = getNetworkMetrics();
    res.json(metrics);
  } catch (error) {
    logger.error('Network metrics error:', error);
    res.status(500).json({ error: 'Failed to fetch network metrics' });
  }
});

module.exports = router;
