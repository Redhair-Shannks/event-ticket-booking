import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { bearer, signUpUser } from './support/fixtures.js';
import { createTestContext, TEST_CONFIG, type TestContext } from './support/testContext.js';

describe('Authentication middleware (via GET /api/auth/me)', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  const me = () => request(ctx.app).get('/api/auth/me');

  it('returns the current user for a valid bearer token', async () => {
    const { token, user } = await signUpUser(ctx, 'Carol');

    const response = await me().set(bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual(user);
  });

  it('rejects a request without an Authorization header', async () => {
    const response = await me();

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Authentication required');
  });

  it.each(['Token abc', 'Bearer', 'Bearer    '])(
    'rejects a malformed Authorization header (%s)',
    async (header) => {
      const response = await me().set('Authorization', header);

      expect(response.status).toBe(401);
    },
  );

  it('rejects a token signed with a different secret', async () => {
    const forged = jwt.sign({ role: 'admin' }, 'not-the-secret', { subject: '1' });

    const response = await me().set(bearer(forged));

    expect(response.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const { user } = await signUpUser(ctx);
    const expired = jwt.sign({ role: 'user' }, TEST_CONFIG.jwtSecret, {
      subject: String(user.id),
      expiresIn: -10,
    });

    const response = await me().set(bearer(expired));

    expect(response.status).toBe(401);
    expect(response.body.error.message).toMatch(/expired/);
  });

  it('rejects a valid token whose user no longer exists', async () => {
    const ghost = jwt.sign({ role: 'user' }, TEST_CONFIG.jwtSecret, { subject: '9999' });

    const response = await me().set(bearer(ghost));

    expect(response.status).toBe(401);
  });
});
