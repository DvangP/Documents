// backend/src/routes/auth.test.js
const request = require('supertest');
const app = require('../index');
const { get, run } = require('../database/db');

describe('Authentication Routes', () => {
  afterAll(async () => {
    // Cleanup
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser',
          password: 'testpass123',
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.username).toBe('testuser');
    });

    it('should reject duplicate username', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'dupuser',
          password: 'testpass123',
        });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'dupuser',
          password: 'testpass123',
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
      expect(res.body.error).toContain('at least 6 characters');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeAll(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'loginuser',
          password: 'testpass123',
        });
    });

    it('should login valid user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'loginuser',
          password: 'testpass123',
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
      expect(res.body.error).toBe('Invalid credentials');
    });

    it('should reject nonexistent user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'nonexistent',
          password: 'testpass123',
        });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/verify', () => {
    let token;

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'verifyuser',
          password: 'testpass123',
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
      expect(res.body.valid).toBe(false);
    });
  });
});
