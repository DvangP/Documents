const { logger } = require('../utils/logger');

function notFound(req, res) {
  res.status(404).json({
    error: 'Not Found',
    path: req.path,
    method: req.method,
  });
}

function errorHandler(err, req, res, next) {
  logger.error('Error:', err);

  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(status).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

module.exports = {
  notFound,
  errorHandler,
};
