import type { Event } from './event.js';

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** The event fields a booking is shown with. */
export type EventSummary = Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;

/** A user's purchase of tickets for one event. */
export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price when the booking was made; later price changes don't affect it. */
  unitPriceCents: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: EventSummary;
}

export type NewBooking = Pick<
  Booking,
  'userId' | 'eventId' | 'tickets' | 'unitPriceCents' | 'totalPriceCents' | 'bookedAt'
>;

/** Persistence port for bookings; implemented by the SQLite adapter. */
export interface BookingRepository {
  create(booking: NewBooking): Booking;
  findById(id: number): Booking | undefined;
}

export const INVALID_TICKETS_MESSAGE = 'Tickets must be a whole number of at least 1';

export function isValidTicketCount(tickets: number): boolean {
  return Number.isInteger(tickets) && tickets >= 1;
}

/** Message for a request that asks for more seats than are left. */
export function notEnoughSeatsMessage(seatsAvailable: number): string {
  if (seatsAvailable === 0) {
    return 'This event is sold out';
  }
  return seatsAvailable === 1
    ? 'Only 1 seat is available for this event'
    : `Only ${seatsAvailable} seats are available for this event`;
}
