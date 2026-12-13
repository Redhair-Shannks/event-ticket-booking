import { describe, expect, it } from 'vitest';
import type { Booking, EventItem } from '../api/types';
import { bookingAvailability, canCancel, hasStarted, seatsLabel } from './eventRules';

const NOW = new Date('2030-01-15T12:00:00Z');

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: 'ROCK',
  name: 'Rock Night',
  venue: 'Arena',
  category: 'concert',
  startsAt: '2030-03-01T19:30:00.000Z',
  price: 50,
  seatsAvailable: 10,
  ...overrides,
});

const booking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 7,
  userId: 1,
  eventId: 1,
  tickets: 2,
  unitPrice: 50,
  totalPrice: 100,
  status: 'confirmed',
  bookedAt: '2030-01-10T10:00:00.000Z',
  cancelledAt: null,
  event: event(),
  ...overrides,
});

describe('hasStarted', () => {
  it('is false before the start time and true from the start time on', () => {
    expect(hasStarted(event({ startsAt: '2030-01-15T12:00:01Z' }), NOW)).toBe(false);
    expect(hasStarted(event({ startsAt: '2030-01-15T12:00:00Z' }), NOW)).toBe(true);
    expect(hasStarted(event({ startsAt: '2029-12-31T12:00:00Z' }), NOW)).toBe(true);
  });
});

describe('bookingAvailability', () => {
  it('allows booking up to the seats available for a future event', () => {
    expect(bookingAvailability(event({ seatsAvailable: 4 }), NOW)).toEqual({
      bookable: true,
      maxTickets: 4,
    });
  });

  it('blocks a sold-out event', () => {
    expect(bookingAvailability(event({ seatsAvailable: 0 }), NOW)).toEqual({
      bookable: false,
      reason: 'Sold out',
    });
  });

  it('blocks an event that has started, even if seats remain', () => {
    expect(bookingAvailability(event({ startsAt: '2030-01-01T10:00:00Z' }), NOW)).toEqual({
      bookable: false,
      reason: 'Event started',
    });
  });
});

describe('canCancel', () => {
  it('allows cancelling a confirmed booking before the event starts', () => {
    expect(canCancel(booking(), NOW)).toBe(true);
  });

  it('does not allow cancelling a booking that is already cancelled', () => {
    expect(canCancel(booking({ status: 'cancelled' }), NOW)).toBe(false);
  });

  it('does not allow cancelling once the event has started', () => {
    expect(canCancel(booking({ event: event({ startsAt: '2030-01-15T11:00:00Z' }) }), NOW)).toBe(false);
  });
});

describe('seatsLabel', () => {
  it.each([
    [0, 'Sold out'],
    [1, '1 seat left'],
    [37, '37 seats left'],
    [1200, '1,200 seats left'],
  ])('describes %i seats as "%s"', (seats, label) => {
    expect(seatsLabel(seats)).toBe(label);
  });
});
