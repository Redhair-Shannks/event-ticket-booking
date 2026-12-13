/**
 * Client-side mirrors of the backend booking rules. They drive what the UI
 * offers (enabled buttons, max tickets); the API still enforces the rules.
 */
import type { Booking, EventItem } from '../api/types';

export type BookingAvailability =
  | { bookable: true; maxTickets: number }
  | { bookable: false; reason: 'Sold out' | 'Event started' };

const seatCount = new Intl.NumberFormat('en-IN');

/** An event has started once its start time is reached. */
export function hasStarted(event: Pick<EventItem, 'startsAt'>, now: Date): boolean {
  return new Date(event.startsAt).getTime() <= now.getTime();
}

/** Whether the event can be booked now, and if so for how many tickets. */
export function bookingAvailability(event: EventItem, now: Date): BookingAvailability {
  if (hasStarted(event, now)) {
    return { bookable: false, reason: 'Event started' };
  }
  if (event.seatsAvailable < 1) {
    return { bookable: false, reason: 'Sold out' };
  }
  return { bookable: true, maxTickets: event.seatsAvailable };
}

/** Only confirmed bookings for events that haven't started can be cancelled. */
export function canCancel(booking: Booking, now: Date): boolean {
  return booking.status === 'confirmed' && !hasStarted(booking.event, now);
}

export function seatsLabel(seats: number): string {
  if (seats === 0) return 'Sold out';
  if (seats === 1) return '1 seat left';
  return `${seatCount.format(seats)} seats left`;
}
