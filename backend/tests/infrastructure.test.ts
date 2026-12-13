import express from 'express';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openDatabase } from '../src/db/database.js';
import { notEnoughSeatsMessage } from '../src/domain/booking.js';
import { systemClock } from '../src/domain/clock.js';
import { ConflictError, ValidationError } from '../src/domain/errors.js';
import type { EventDetails } from '../src/domain/event.js';
import { assertPositiveWholeNumber } from '../src/domain/quantity.js';
import { errorHandler } from '../src/http/errorHandler.js';
import { SqliteEventRepository } from '../src/repositories/SqliteEventRepository.js';

describe('openDatabase with a file', () => {
  let dir: string | undefined;

  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it('creates missing folders and keeps data between connections', () => {
    dir = mkdtempSync(join(tmpdir(), 'event-booking-'));
    const file = join(dir, 'nested', 'app.db');

    const first = openDatabase(file);
    first.prepare("INSERT INTO users (name, email, password_hash) VALUES ('A', 'a@x.io', 'h')").run();
    first.close();

    const second = openDatabase(file);
    expect(second.prepare('SELECT COUNT(*) AS n FROM users').get()).toEqual({ n: 1 });
    second.close();
  });
});

describe('SqliteEventRepository database-level guards', () => {
  const details: EventDetails = {
    code: 'DUP',
    name: 'Dup',
    venue: 'Hall',
    category: 'concert',
    startsAt: new Date('2030-05-01T10:00:00Z'),
    priceCents: 100,
    seatsAvailable: 1,
  };

  it('turns a duplicate code on insert into a ConflictError', () => {
    const events = new SqliteEventRepository(openDatabase(':memory:'));
    events.create(details);

    expect(() => events.create({ ...details, code: 'dup' })).toThrow(ConflictError);
  });

  it('turns a duplicate code on update into a ConflictError', () => {
    const events = new SqliteEventRepository(openDatabase(':memory:'));
    events.create(details);
    const other = events.create({ ...details, code: 'OTHER' });

    expect(() => events.update(other.id, { code: 'DUP' })).toThrow(ConflictError);
  });

  it('reports missing events on update and when adding seats', () => {
    const events = new SqliteEventRepository(openDatabase(':memory:'));

    expect(events.update(42, { name: 'Ghost' })).toBeUndefined();
    expect(events.addSeats(42, 5)).toBeUndefined();
  });
});

describe('domain helpers', () => {
  it('uses the singular for a single remaining seat', () => {
    expect(notEnoughSeatsMessage(1)).toBe('Only 1 seat is available for this event');
  });

  it.each([0, -1, 1.5, Number.NaN])('rejects %s as a positive whole number', (value) => {
    expect(() => assertPositiveWholeNumber(value, 'tickets', 'bad')).toThrow(ValidationError);
  });

  it('reads the real time from the system clock', () => {
    const before = Date.now();
    const now = systemClock.now().getTime();

    expect(now).toBeGreaterThanOrEqual(before);
  });
});

describe('errorHandler', () => {
  it('hides unexpected errors behind a generic 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = express();
    app.get('/boom', () => {
      throw new Error('database password is hunter2');
    });
    app.use(errorHandler);

    const response = await request(app).get('/boom');

    expect(response.status).toBe(500);
    expect(response.body.error).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Please try again.',
    });
    expect(JSON.stringify(response.body)).not.toContain('hunter2');
  });
});
