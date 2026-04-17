const LOG_LEVEL = process.env.LOG_LEVEL || 'info';

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const colors = {
  error: '\x1b[31m', // Red
  warn: '\x1b[33m',  // Yellow
  info: '\x1b[36m',  // Cyan
  debug: '\x1b[35m', // Magenta
  reset: '\x1b[0m',
};

function shouldLog(level) {
  return levels[level] <= levels[LOG_LEVEL];
}

function formatTime() {
  return new Date().toISOString();
}

function log(level, message, data = null) {
  if (!shouldLog(level)) return;

  const timestamp = formatTime();
  const color = colors[level];
  const reset = colors.reset;
  const prefix = `${color}[${timestamp}] [${level.toUpperCase()}]${reset}`;

  if (data) {
    // Pass structured data separately so Node prints objects without manual JSON stringifying.
    console.log(`${prefix} ${message}`, data);
  } else {
    console.log(`${prefix} ${message}`);
  }
}

module.exports = {
  logger: {
    error: (msg, data) => log('error', msg, data),
    warn: (msg, data) => log('warn', msg, data),
    info: (msg, data) => log('info', msg, data),
    debug: (msg, data) => log('debug', msg, data),
  },
};
