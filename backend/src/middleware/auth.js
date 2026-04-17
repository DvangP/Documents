const jwt = require('jsonwebtoken');
const { logger } = require('../utils/logger');

const JWT_SECRET = process.env.JWT_SECRET;
const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || 'dashboard_session';
const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be set');
}

function parseCookies(req) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) {
    return {};
  }

  // This lightweight parser is enough for simple key/value cookies used by the app.
  // If cookie formats become more complex, a dedicated parser would be safer.
  return cookieHeader.split(';').reduce((cookies, item) => {
    const [rawKey, ...rawValue] = item.trim().split('=');
    if (!rawKey) {
      return cookies;
    }

    cookies[rawKey] = decodeURIComponent(rawValue.join('='));
    return cookies;
  }, {});
}

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    // Accept Bearer tokens first so API clients can authenticate without cookies.
    return authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
  }

  // Browsers use the HttpOnly auth cookie set during login.
  const cookies = parseCookies(req);
  return cookies[AUTH_COOKIE_NAME] || null;
}

function attachAuthCookie(res, token) {
  // The token is still also returned in the JSON payload for compatibility with older clients.
  // That is redundant when using HttpOnly cookies and is worth revisiting later.
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: TOKEN_MAX_AGE_MS,
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
}

function verifyToken(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    logger.warn('No authorization token or auth cookie provided');
    return res.status(401).json({ error: 'No authorization token provided' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    // Attach the JWT payload so downstream routes can scope data to the logged-in user.
    req.user = decoded;
    next();
  } catch (error) {
    logger.warn('Invalid token:', error.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function generateToken(userId, username, role = 'user') {
  return jwt.sign(
    // Keep the payload intentionally small because it is echoed back on every request.
    { userId, username, role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

module.exports = {
  verifyToken,
  generateToken,
  JWT_SECRET,
  AUTH_COOKIE_NAME,
  attachAuthCookie,
  clearAuthCookie,
};
