// backend/src/routes/auth.test.js
const request = require('supertest');
const app = require('../index');

describe('Authentication Routes', () => {
  afterAll(async () => {
    // Placeholder for teardown if tests start creating external resources later.
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser',
          password: 'testpass1234',
        });

      expect(res.status).toBe(201);
      // Register returns both a token and the normalized user payload.
      expect(res.body.token).toBeDefined();
      expect(res.body.user.username).toBe('testuser');
    });

    it('should reject duplicate username', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'dupuser',
          password: 'testpass1234',
        });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'dupuser',
          password: 'testpass1234',
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('User already exists');
    });

    it('should reject short passwords', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'newuser',
          password: 'short',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('at least 12 characters');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeAll(async () => {
      // Seed the account once so the login tests only exercise login behavior.
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'loginuser',
          password: 'testpass1234',
        });
    });

    it('should login valid user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'loginuser',
          password: 'testpass1234',
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.username).toBe('loginuser');
    });

    it('should reject invalid password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'loginuser',
          password: 'wrongpass',
        });

      expect(res.status).toBe(401);
      // The API intentionally uses the same message for all credential failures.
      expect(res.body.error).toBe('Invalid credentials');
    });

    it('should reject nonexistent user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'nonexistent',
          password: 'testpass1234',
        });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/verify', () => {
    let token;

    beforeAll(async () => {
      // These tests use the raw token path instead of cookies to keep the request setup explicit.
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'verifyuser',
          password: 'testpass1234',
        });
      token = res.body.token;
    });

    it('should verify valid token', async () => {
      const res = await request(app)
        .post('/api/auth/verify')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.valid).toBe(true);
      expect(res.body.user).toBeDefined();
    });

    it('should reject invalid token', async () => {
      const res = await request(app)
        .post('/api/auth/verify')
        .set('Authorization', 'Bearer invalid.token.here');

      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });
  });
});
