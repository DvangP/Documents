const windows = new Map();

function createRateLimiter({ windowMs, maxRequests, keyFn }) {
  return (req, res, next) => {
    // Tests skip rate limiting so repeated requests do not cause false negatives.
    if (process.env.NODE_ENV === 'test') {
      return next();
    }

    const now = Date.now();
    const key = keyFn ? keyFn(req) : req.ip;
    // Bucket per route and client key so a burst on one auth endpoint does not block others.
    const bucketKey = `${req.path}:${key}`;
    const entry = windows.get(bucketKey);

    if (!entry || entry.resetAt <= now) {
      windows.set(bucketKey, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    windows.set(bucketKey, entry);

    if (entry.count > maxRequests) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      // This limiter is process-local, so counts reset if the server restarts or scales horizontally.
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'Too many requests, please try again later' });
    }

    return next();
  };
}

module.exports = {
  createRateLimiter,
};
