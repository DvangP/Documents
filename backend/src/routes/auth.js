const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { generateToken, verifyToken, attachAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { get, run } = require('../database/db');
const { logger } = require('../utils/logger');
const { createRateLimiter } = require('../middleware/rateLimit');

const router = express.Router();
const MIN_PASSWORD_LENGTH = 12;
// Rate limits are intentionally tighter on registration than token verification.
const registrationLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, maxRequests: 5 });
const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 10 });
const verifyLimiter = createRateLimiter({ windowMs: 5 * 60 * 1000, maxRequests: 30 });

function isStrongPassword(password) {
  // Keep the policy simple enough for users while still blocking trivial passwords.
  return password.length >= MIN_PASSWORD_LENGTH
    && /[A-Za-z]/.test(password)
    && /\d/.test(password);
}

async function isRegistrationEnabled() {
  const countRow = await get('SELECT COUNT(*) AS count FROM users');
  // First-run bootstrap is allowed automatically so the app can create its first account.
  return process.env.ALLOW_REGISTRATION === 'true' || !countRow || countRow.count === 0;
}

router.get('/settings', async (req, res) => {
  try {
    res.json({ registrationEnabled: await isRegistrationEnabled() });
  } catch (error) {
    logger.error('Auth settings error:', error);
    res.status(500).json({ error: 'Failed to fetch auth settings' });
  }
});

// Register
router.post('/register', registrationLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    if (!(await isRegistrationEnabled())) {
      return res.status(403).json({ error: 'Registration is currently disabled' });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters and include letters and numbers`,
      });
    }

    // Enforce unique usernames before spending time hashing the password.
    const existing = await get('SELECT id FROM users WHERE username = ?', [username]);
    if (existing) {
      return res.status(409).json({ error: 'User already exists' });
    }

    const userId = uuidv4();
    const passwordHash = await bcrypt.hash(password, 10);

    await run(
      'INSERT INTO users (id, username, password_hash, role) VALUES (?, ?, ?, ?)',
      [userId, username, passwordHash, 'user']
    );

    const token = generateToken(userId, username, 'user');
    attachAuthCookie(res, token);

    logger.info(`User registered: ${username}`);
    res.status(201).json({
      message: 'User registered successfully',
      // The token is returned for compatibility, although the browser session uses the cookie.
      token,
      user: { userId, username, role: 'user' },
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const user = await get('SELECT * FROM users WHERE username = ?', [username]);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user.id, user.username, user.role);
    attachAuthCookie(res, token);

    logger.info(`User logged in: ${username}`);
    res.json({
      message: 'Login successful',
      // This mirrors register() so the frontend receives a consistent response shape.
      token,
      user: {
        userId: user.id,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Verify token
router.post('/verify', verifyLimiter, verifyToken, (req, res) => {
  // verifyToken has already parsed and validated the session at this point.
  res.json({ valid: true, user: req.user });
});

router.post('/logout', (req, res) => {
  // Logout is stateless here: clearing the cookie is enough because tokens are not server-tracked.
  clearAuthCookie(res);
  res.json({ message: 'Logout successful' });
});

module.exports = router;
