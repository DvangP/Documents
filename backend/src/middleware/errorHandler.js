const { logger } = require('../utils/logger');

function notFound(req, res) {
  // Echo path and method to make debugging bad frontend routes easier.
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
    // Stack traces are only exposed in development to avoid leaking internals in production.
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

module.exports = {
  notFound,
  errorHandler,
};
