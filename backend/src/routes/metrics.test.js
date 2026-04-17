// backend/src/routes/metrics.test.js
const request = require('supertest');
const app = require('../index');

describe('Metrics Routes', () => {
  describe('GET /api/metrics', () => {
    it('should require authentication', async () => {
      // The aggregate metrics endpoint is protected like the rest of the dashboard data.
      const res = await request(app).get('/api/metrics');
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/metrics/cpu', () => {
    it('should require authentication', async () => {
      const res = await request(app).get('/api/metrics/cpu');
      expect(res.status).toBe(401);
    });

    it('should return CPU metrics with valid token', async () => {
      // Register first so the route can be exercised with a valid auth token.
      const loginRes = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'metricsuser',
          password: 'testpass1234',
        });

      const token = loginRes.body.token;

      const res = await request(app)
        .get('/api/metrics/cpu')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      // Tests assert the response shape rather than exact values because metrics vary by host.
      expect(res.body.cores).toBeDefined();
      expect(res.body.usedPercentage).toBeDefined();
    });
  });

  describe('GET /api/metrics/memory', () => {
    it('should return memory metrics', async () => {
      const loginRes = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'memuser',
          password: 'testpass1234',
        });

      const token = loginRes.body.token;

      const res = await request(app)
        .get('/api/metrics/memory')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.total).toBeDefined();
      expect(res.body.used).toBeDefined();
      expect(res.body.free).toBeDefined();
    });
  });
});
