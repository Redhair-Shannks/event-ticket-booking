import request from 'supertest';
import type { User } from '../../src/domain/user.js';
import { SqliteUserRepository } from '../../src/repositories/SqliteUserRepository.js';
import { BcryptPasswordHasher } from '../../src/security/BcryptPasswordHasher.js';
import { TEST_CONFIG, type TestContext } from './testContext.js';

export interface Session {
  token: string;
  user: User;
}

let sequence = 0;

/** Registers a fresh ordinary user through the API and returns their session. */
export async function signUpUser(ctx: TestContext, name = 'Test User'): Promise<Session> {
  sequence += 1;
  const response = await request(ctx.app)
    .post('/api/auth/register')
    .send({ name, email: `user${sequence}@example.com`, password: 'Password123!' });
  return response.body as Session;
}

/**
 * Admins cannot self-register, so the admin is inserted directly into the
 * database (as the seed script does) and then logs in through the API.
 */
export async function signInAdmin(ctx: TestContext): Promise<Session> {
  sequence += 1;
  const email = `admin${sequence}@example.com`;
  const password = 'AdminPass123!';
  const passwordHash = await new BcryptPasswordHasher(TEST_CONFIG.bcryptRounds).hash(password);
  new SqliteUserRepository(ctx.db).create({ name: 'Admin', email, passwordHash, role: 'admin' });

  const response = await request(ctx.app).post('/api/auth/login').send({ email, password });
  return response.body as Session;
}

export function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}
