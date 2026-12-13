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
  /** A user's bookings, most recently booked first. */
  listByUser(userId: number): Booking[];
  /**
   * Flips a confirmed booking to cancelled in one atomic step.
   * Returns false (and changes nothing) if it was not confirmed.
   */
  markCancelled(id: number, cancelledAt: Date): boolean;
}

export function bookingNotFoundMessage(id: number): string {
  return `Booking ${id} not found`;
}

export const INVALID_TICKETS_MESSAGE = 'Tickets must be a whole number of at least 1';
export const ALREADY_CANCELLED_MESSAGE = 'This booking is already cancelled';
export const CANCEL_AFTER_START_MESSAGE =
  'This booking can no longer be cancelled because the event has started';

/** Message for a request that asks for more seats than are left. */
export function notEnoughSeatsMessage(seatsAvailable: number): string {
  if (seatsAvailable === 0) {
    return 'This event is sold out';
  }
  return seatsAvailable === 1
    ? 'Only 1 seat is available for this event'
    : `Only ${seatsAvailable} seats are available for this event`;
}
