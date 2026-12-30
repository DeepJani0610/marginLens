import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const healthy = createApp({ checkDatabase: async () => {} });

describe('API foundation', () => {
  it('reports a connected database', async () => {
    const res = await request(healthy).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });

  it('reports an unavailable database without details', async () => {
    const app = createApp({
      checkDatabase: async () => { throw new Error('secret-password'); },
    });
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'degraded', database: 'unavailable' });
  });

  it('returns JSON for unknown routes', async () => {
    const res = await request(healthy).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Route not found');
  });

  it('returns 400 JSON for malformed bodies', async () => {
    const res = await request(healthy).post('/api/health')
      .set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Request body is not valid JSON');
  });
});
