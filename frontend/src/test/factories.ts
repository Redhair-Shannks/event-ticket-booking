import type { Booking, EventItem, User } from '../api/types';

/** "Now" for component tests: well before the sample events. */
export const NOW = new Date('2030-01-15T12:00:00Z');

export function anEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    code: 'NEON-NIGHTS',
    name: 'Neon Nights Live',
    venue: 'Skyline Arena, Mumbai',
    category: 'concert',
    startsAt: '2030-03-01T19:30:00.000Z',
    price: 1499,
    seatsAvailable: 250,
    ...overrides,
  };
}

export function aBooking(overrides: Partial<Booking> = {}): Booking {
  const event = anEvent();
  return {
    id: 10,
    userId: 1,
    eventId: event.id,
    tickets: 2,
    unitPrice: 1499,
    totalPrice: 2998,
    status: 'confirmed',
    bookedAt: '2030-01-10T10:00:00.000Z',
    cancelledAt: null,
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
    },
    ...overrides,
  };
}

export function aUser(overrides: Partial<User> = {}): User {
  return { id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'user', ...overrides };
}
