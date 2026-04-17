const express = require('express');
const os = require('os');
const fs = require('fs');
const { logger } = require('../utils/logger');

const router = express.Router();
let previousCpuSnapshot = null;
let previousNetworkSnapshot = null;

function readText(path) {
  try {
    return fs.readFileSync(path, 'utf8').trim();
  } catch (error) {
    return null;
  }
}

function getPerCoreCpuMetrics() {
  const cpus = os.cpus();
  const now = Date.now();

  if (!previousCpuSnapshot) {
    // The first request has no baseline yet, so return zeroed usage and store a snapshot.
    previousCpuSnapshot = {
      timestamp: now,
      cpus: cpus.map((cpu) => ({ ...cpu.times })),
    };

    return cpus.map((cpu, index) => ({
      core: index,
      model: cpu.model,
      usagePercentage: 0,
    }));
  }

  const elapsed = now - previousCpuSnapshot.timestamp;
  const perCore = cpus.map((cpu, index) => {
    const prev = previousCpuSnapshot.cpus[index];
    const current = cpu.times;
    const totalDelta = ['user', 'nice', 'sys', 'idle', 'irq']
      .reduce((sum, key) => sum + (current[key] - prev[key]), 0);
    const idleDelta = current.idle - prev.idle;
    // CPU usage is derived from the change between two snapshots, not a point-in-time OS value.
    const busyPercentage = totalDelta > 0
      ? Math.round(((totalDelta - idleDelta) / totalDelta) * 100)
      : 0;

    return {
      core: index,
      model: cpu.model,
      usagePercentage: busyPercentage,
      sampleWindowMs: elapsed,
    };
  });

  previousCpuSnapshot = {
    timestamp: now,
    cpus: cpus.map((cpu) => ({ ...cpu.times })),
  };

  return perCore;
}

// Get CPU metrics
function getCPUMetrics() {
  const cpus = os.cpus();
  const loadAverage = os.loadavg();
  const perCore = getPerCoreCpuMetrics();
  const averageUsage = perCore.length
    ? Math.round(perCore.reduce((sum, core) => sum + core.usagePercentage, 0) / perCore.length)
    : 0;

  return {
    cores: cpus.length,
    model: cpus[0]?.model || 'Unknown',
    usedPercentage: averageUsage,
    loadAverage: {
      '1m': Number(loadAverage[0]?.toFixed(2) || 0),
      '5m': Number(loadAverage[1]?.toFixed(2) || 0),
      '15m': Number(loadAverage[2]?.toFixed(2) || 0),
    },
    perCore,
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

function getSwapMetrics() {
  try {
    // /proc/meminfo is Linux-specific, which matches the current container host environment.
    const meminfo = fs.readFileSync('/proc/meminfo', 'utf8');
    const fields = meminfo.split('\n').reduce((acc, line) => {
      const match = line.match(/^(\w+):\s+(\d+)/);
      if (match) {
        acc[match[1]] = parseInt(match[2], 10) * 1024;
      }
      return acc;
    }, {});

    const total = fields.SwapTotal || 0;
    const free = fields.SwapFree || 0;
    const used = Math.max(total - free, 0);

    return {
      total,
      used,
      free,
      usedPercentage: total > 0 ? Math.round((used / total) * 100) : 0,
    };
  } catch (error) {
    logger.warn('Could not get swap metrics:', error.message);
    return { total: 0, used: 0, free: 0, usedPercentage: 0, error: 'N/A' };
  }
}

function getCpuTemperatureMetrics() {
  // This reads the common Linux thermal zone path; some hosts expose different sensors or none at all.
  const sensorsOutput = readText('/sys/class/thermal/thermal_zone0/temp');
  const packageType = readText('/sys/class/thermal/thermal_zone0/type');
  const zoneTemperature = sensorsOutput ? Number(sensorsOutput) / 1000 : null;

  return {
    packageCelsius: zoneTemperature,
    source: packageType || 'unknown',
  };
}

function getProcessMetrics() {
  try {
    const entries = fs.readdirSync('/proc', { withFileTypes: true });
    // In a container this reflects the container's process namespace, not necessarily the full host.
    const count = entries.filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name)).length;
    return { count };
  } catch (error) {
    logger.warn('Could not get process metrics:', error.message);
    return { count: 0, error: 'N/A' };
  }
}

// Get disk metrics (Linux specific)
async function getDiskMetrics() {
  try {
    const { execSync } = require('child_process');
    // df is simple and widely available, but shelling out on every refresh is less efficient than native APIs.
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

async function getInodeMetrics() {
  try {
    const { execSync } = require('child_process');
    const output = execSync('df -i /').toString();
    const lines = output.trim().split('\n');
    const data = lines[1].split(/\s+/);

    const total = parseInt(data[1], 10);
    const used = parseInt(data[2], 10);
    const free = parseInt(data[3], 10);

    return {
      total,
      used,
      free,
      usedPercentage: total > 0 ? Math.round((used / total) * 100) : 0,
    };
  } catch (error) {
    logger.warn('Could not get inode metrics:', error.message);
    return { total: 0, used: 0, free: 0, usedPercentage: 0, error: 'N/A' };
  }
}

function getNetworkMetrics() {
  try {
    const lines = fs.readFileSync('/proc/net/dev', 'utf8').trim().split('\n').slice(2);
    const now = Date.now();
    const stats = lines.reduce((acc, line) => {
      const [ifaceRaw, valuesRaw] = line.split(':');
      const iface = ifaceRaw.trim();
      // Ignore loopback so the widget reflects externally meaningful traffic.
      if (iface === 'lo') {
        return acc;
      }

      const values = valuesRaw.trim().split(/\s+/);
      acc.interfaces.push({
        name: iface,
        rxBytes: parseInt(values[0], 10),
        txBytes: parseInt(values[8], 10),
      });
      acc.rxBytes += parseInt(values[0], 10);
      acc.txBytes += parseInt(values[8], 10);
      return acc;
    }, { rxBytes: 0, txBytes: 0, interfaces: [] });

    let rxBytesPerSecond = 0;
    let txBytesPerSecond = 0;

    if (previousNetworkSnapshot) {
      const elapsedSeconds = (now - previousNetworkSnapshot.timestamp) / 1000;
      if (elapsedSeconds > 0) {
        // Throughput is approximate because it depends on how often the dashboard polls this route.
        rxBytesPerSecond = Math.max(0, Math.round((stats.rxBytes - previousNetworkSnapshot.rxBytes) / elapsedSeconds));
        txBytesPerSecond = Math.max(0, Math.round((stats.txBytes - previousNetworkSnapshot.txBytes) / elapsedSeconds));
      }
    }

    previousNetworkSnapshot = {
      timestamp: now,
      rxBytes: stats.rxBytes,
      txBytes: stats.txBytes,
    };

    return {
      interfaces: stats.interfaces,
      rxBytes: stats.rxBytes,
      txBytes: stats.txBytes,
      rxBytesPerSecond,
      txBytesPerSecond,
    };
  } catch (error) {
    logger.warn('Could not get network metrics:', error.message);
    return {
      interfaces: [],
      rxBytes: 0,
      txBytes: 0,
      rxBytesPerSecond: 0,
      txBytesPerSecond: 0,
      error: 'N/A',
    };
  }
}

// GET all metrics
router.get('/', async (req, res) => {
  try {
    // Collect the independent metrics in parallel, then fill in the cheaper sync values.
    const [cpu, memory, disk, inodes] = await Promise.all([
      Promise.resolve(getCPUMetrics()),
      Promise.resolve(getMemoryMetrics()),
      getDiskMetrics(),
      getInodeMetrics(),
    ]);
    const swap = getSwapMetrics();
    const thermal = getCpuTemperatureMetrics();
    const processes = getProcessMetrics();
    const network = getNetworkMetrics();

    res.json({
      timestamp: new Date().toISOString(),
      cpu,
      memory,
      swap,
      disk,
      inodes,
      thermal,
      processes,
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

module.exports = router;
