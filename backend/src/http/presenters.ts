/**
 * Presenters shape domain objects into API responses, so the wire format is
 * decided in one place and internal fields never leak by accident.
 */
import type { Booking } from '../domain/booking.js';
import type { Event } from '../domain/event.js';
import { fromCents } from '../domain/money.js';
import type { User } from '../domain/user.js';
import type { AuthResult } from '../services/AuthService.js';

export function presentUser(user: User) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function presentAuthResult(result: AuthResult) {
  return { token: result.token, user: presentUser(result.user) };
}

export function presentEvent(event: Event) {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    price: fromCents(event.priceCents),
    seatsAvailable: event.seatsAvailable,
  };
}

export function presentBooking(booking: Booking) {
  const { event } = booking;
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    unitPrice: fromCents(booking.unitPriceCents),
    totalPrice: fromCents(booking.totalPriceCents),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt.toISOString(),
    },
  };
}
