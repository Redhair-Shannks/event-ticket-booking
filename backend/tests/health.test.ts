import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestContext } from './support/testContext.js';

describe('GET /api/health', () => {
  it('reports that the API is up', async () => {
    const { app } = createTestContext();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers unknown API routes with a JSON 404', async () => {
    const { app } = createTestContext();

    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('rejects a malformed JSON body with a 400', async () => {
    const { app } = createTestContext();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/not valid JSON/);
  });
});
