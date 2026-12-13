import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, TEST_CONFIG, type TestContext } from './support/testContext.js';

const alice = { name: 'Alice Doe', email: 'alice@example.com', password: 'Secret123!' };

describe('Auth API', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  const register = (body: object) => request(ctx.app).post('/api/auth/register').send(body);
  const login = (body: object) => request(ctx.app).post('/api/auth/login').send(body);

  describe('POST /api/auth/register', () => {
    it('creates a user and returns a token with the public profile', async () => {
      const response = await register(alice);

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toEqual({
        id: expect.any(Number),
        name: 'Alice Doe',
        email: 'alice@example.com',
        role: 'user',
      });
    });

    it('never returns the password or its hash', async () => {
      const response = await register(alice);

      expect(JSON.stringify(response.body)).not.toContain(alice.password);
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('stores a bcrypt hash instead of the plain password', async () => {
      await register(alice);

      const row = ctx.db
        .prepare('SELECT password_hash FROM users WHERE email = ?')
        .get(alice.email) as { password_hash: string };
      expect(row.password_hash).not.toBe(alice.password);
      expect(await bcrypt.compare(alice.password, row.password_hash)).toBe(true);
    });

    it('normalises the email to lower case and trims whitespace', async () => {
      const response = await register({ ...alice, email: '  Alice@Example.COM ' });

      expect(response.status).toBe(201);
      expect(response.body.user.email).toBe('alice@example.com');
    });

    it('ignores any attempt to self-assign the admin role', async () => {
      const response = await register({ ...alice, role: 'admin' });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('user');
    });

    it('rejects an email that is already registered, ignoring case', async () => {
      await register(alice);

      const response = await register({ ...alice, email: 'ALICE@example.com' });

      expect(response.status).toBe(409);
      expect(response.body.error.message).toBe('An account with this email already exists');
    });

    it.each([
      ['missing name', { email: alice.email, password: alice.password }, 'name'],
      ['blank name', { ...alice, name: '   ' }, 'name'],
      ['invalid email', { ...alice, email: 'not-an-email' }, 'email'],
      ['short password', { ...alice, password: 'short' }, 'password'],
    ])('rejects %s with a 400 naming the field', async (_case, body, field) => {
      const response = await register(body);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field })]),
      );
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await register(alice);
    });

    it('returns a signed token identifying the user and their role', async () => {
      const response = await login({ email: alice.email, password: alice.password });

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe(alice.email);
      const claims = jwt.verify(response.body.token, TEST_CONFIG.jwtSecret) as jwt.JwtPayload;
      expect(claims.sub).toBe(String(response.body.user.id));
      expect(claims.role).toBe('user');
    });

    it('accepts the email in any letter case', async () => {
      const response = await login({ email: 'ALICE@EXAMPLE.COM', password: alice.password });

      expect(response.status).toBe(200);
    });

    it('rejects a wrong password without revealing which part was wrong', async () => {
      const response = await login({ email: alice.email, password: 'WrongPass1!' });

      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe('Invalid email or password');
    });

    it('rejects an unknown email with the same message', async () => {
      const response = await login({ email: 'nobody@example.com', password: alice.password });

      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe('Invalid email or password');
    });

    it('rejects a request without credentials', async () => {
      const response = await login({});

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
