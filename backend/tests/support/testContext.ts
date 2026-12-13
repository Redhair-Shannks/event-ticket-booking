import type { Express } from 'express';
import { createApp } from '../../src/app.js';
import type { AppConfig } from '../../src/config.js';
import { openDatabase, type Database } from '../../src/db/database.js';
import type { Clock } from '../../src/domain/clock.js';

/** "Now" for every test, so date-based rules are deterministic. */
export const TEST_NOW = new Date('2030-01-15T12:00:00.000Z');

export const TEST_CONFIG: AppConfig = {
  port: 0,
  databaseFile: ':memory:',
  jwtSecret: 'test-secret',
  jwtExpiresIn: '1h',
  // Low cost factor keeps password hashing fast in tests.
  bcryptRounds: 4,
  corsOrigin: '*',
};

/** A clock tests can move forward to simulate time passing. */
export class FixedClock implements Clock {
  constructor(private current: Date) {}

  now(): Date {
    return new Date(this.current);
  }

  set(date: Date): void {
    this.current = new Date(date);
  }
}

export interface TestContext {
  app: Express;
  db: Database;
  clock: FixedClock;
}

/** A fresh app backed by its own in-memory SQLite database. */
export function createTestContext(): TestContext {
  const db = openDatabase(':memory:');
  const clock = new FixedClock(TEST_NOW);
  const app = createApp({ db, clock, config: TEST_CONFIG });
  return { app, db, clock };
}
