import { beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, type Database } from '../../src/db/database.js';
import { SqliteTransactionRunner } from '../../src/db/SqliteTransactionRunner.js';
import type { Booking, BookingRepository, NewBooking } from '../../src/domain/booking.js';
import { ConflictError } from '../../src/domain/errors.js';
import type { Event } from '../../src/domain/event.js';
import { SqliteBookingRepository } from '../../src/repositories/SqliteBookingRepository.js';
import { SqliteEventRepository } from '../../src/repositories/SqliteEventRepository.js';
import { BookingService } from '../../src/services/BookingService.js';
import { FixedClock, TEST_NOW } from '../support/testContext.js';

/** An event repository that always loses the race for seats. */
class LosingRaceEventRepository extends SqliteEventRepository {
  override reserveSeats(): boolean {
    return false;
  }
}

/** A booking repository whose writes fail, e.g. a full disk. */
class FailingBookingRepository extends SqliteBookingRepository {
  override create(_booking: NewBooking): Booking {
    throw new Error('disk full');
  }
}

describe('BookingService (paths HTTP tests cannot reach)', () => {
  let db: Database;
  let event: Event;

  beforeEach(() => {
    db = openDatabase(':memory:');
    event = new SqliteEventRepository(db).create({
      code: 'UNIT-1',
      name: 'Unit Test Live',
      venue: 'Lab',
      category: 'conference',
      startsAt: new Date('2030-06-01T10:00:00Z'),
      priceCents: 1000,
      seatsAvailable: 5,
    });
  });

  const serviceWith = (events: SqliteEventRepository, bookings: BookingRepository) =>
    new BookingService(events, bookings, new SqliteTransactionRunner(db), new FixedClock(TEST_NOW));

  it('reports a conflict when the seats are taken between the check and the reservation', () => {
    const service = serviceWith(new LosingRaceEventRepository(db), new SqliteBookingRepository(db));

    expect(() => service.book(1, event.id, 2)).toThrow(ConflictError);
  });

  it('does not return seats twice when a concurrent cancel got there first', () => {
    db.prepare("INSERT INTO users (name, email, password_hash) VALUES ('U', 'u@x.io', 'h')").run();
    const events = new SqliteEventRepository(db);
    const booking = serviceWith(events, new SqliteBookingRepository(db)).book(1, event.id, 2);

    class AlreadyCancelledRepository extends SqliteBookingRepository {
      override markCancelled(): boolean {
        return false;
      }
    }
    const service = serviceWith(events, new AlreadyCancelledRepository(db));

    expect(() => service.cancel(1, booking.id)).toThrow(ConflictError);
    expect(events.findById(event.id)?.seatsAvailable).toBe(3);
  });

  it('gives the seats back if the booking cannot be stored', () => {
    const events = new SqliteEventRepository(db);
    const service = serviceWith(events, new FailingBookingRepository(db));

    expect(() => service.book(1, event.id, 2)).toThrow('disk full');
    expect(events.findById(event.id)?.seatsAvailable).toBe(5);
  });
});
