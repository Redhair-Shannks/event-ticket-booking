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

/** A valid create-event request body, starting well after TEST_NOW. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: 'ROCK-2030',
    name: 'Rock Night',
    venue: 'Arena Hall',
    category: 'concert',
    startsAt: '2030-03-01T19:30:00.000Z',
    price: 49.99,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Creates an event through the API as `admin` and returns the response body. */
export async function createEvent(
  ctx: TestContext,
  admin: Session,
  overrides: Record<string, unknown> = {},
) {
  const response = await request(ctx.app)
    .post('/api/events')
    .set(bearer(admin.token))
    .send(eventPayload(overrides));
  if (response.status !== 201) {
    throw new Error(`createEvent failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body as { id: number; code: string; seatsAvailable: number; price: number };
}

/** Current seats available for an event, read through the API. */
export async function seatsLeft(ctx: TestContext, session: Session, eventId: number) {
  const response = await request(ctx.app).get(`/api/events/${eventId}`).set(bearer(session.token));
  return response.body.seatsAvailable as number;
}

/** Books tickets through the API and returns the raw response. */
export function book(ctx: TestContext, session: Session, eventId: number, body: object) {
  return request(ctx.app)
    .post(`/api/events/${eventId}/book`)
    .set(bearer(session.token))
    .send(body);
}
