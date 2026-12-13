import {
  ALREADY_CANCELLED_MESSAGE,
  bookingNotFoundMessage,
  CANCEL_AFTER_START_MESSAGE,
  INVALID_TICKETS_MESSAGE,
  notEnoughSeatsMessage,
  type Booking,
  type BookingRepository,
} from '../domain/booking.js';
import type { Clock } from '../domain/clock.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../domain/errors.js';
import {
  EVENT_STARTED_MESSAGE,
  eventNotFoundMessage,
  hasStarted,
  type EventRepository,
} from '../domain/event.js';
import { assertPositiveWholeNumber } from '../domain/quantity.js';
import type { TransactionRunner } from '../domain/transactions.js';

/** Business rules for booking tickets. */
export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly transactions: TransactionRunner,
    private readonly clock: Clock,
  ) {}

  /**
   * Books `tickets` seats for `userId`. Seats are taken and the booking is
   * stored in one transaction, so a failure leaves seats untouched.
   *
   * @throws ValidationError if `tickets` is not a whole number ≥ 1.
   * @throws NotFoundError if the event does not exist.
   * @throws ConflictError if the event has started or has too few seats.
   */
  book(userId: number, eventId: number, tickets: number): Booking {
    assertPositiveWholeNumber(tickets, 'tickets', INVALID_TICKETS_MESSAGE);

    const event = this.events.findById(eventId);
    if (!event) {
      throw new NotFoundError(eventNotFoundMessage(eventId));
    }

    const now = this.clock.now();
    if (hasStarted(event, now)) {
      throw new ConflictError(EVENT_STARTED_MESSAGE);
    }
    if (tickets > event.seatsAvailable) {
      throw new ConflictError(notEnoughSeatsMessage(event.seatsAvailable));
    }

    return this.transactions.run(() => {
      // Re-checked atomically by the repository in case seats went meanwhile.
      if (!this.events.reserveSeats(eventId, tickets)) {
        const latest = this.events.findById(eventId);
        throw new ConflictError(notEnoughSeatsMessage(latest?.seatsAvailable ?? 0));
      }
      return this.bookings.create({
        userId,
        eventId,
        tickets,
        unitPriceCents: event.priceCents,
        totalPriceCents: event.priceCents * tickets,
        bookedAt: now,
      });
    });
  }

  /** The user's bookings (confirmed and cancelled), newest first. */
  listForUser(userId: number): Booking[] {
    return this.bookings.listByUser(userId);
  }

  /**
   * Cancels a booking and returns its tickets to the event, atomically.
   *
   * @throws NotFoundError if the booking does not exist.
   * @throws ForbiddenError if `userId` did not make the booking.
   * @throws ConflictError if it is already cancelled or the event has started.
   */
  cancel(userId: number, bookingId: number): Booking {
    const booking = this.bookings.findById(bookingId);
    if (!booking) {
      throw new NotFoundError(bookingNotFoundMessage(bookingId));
    }
    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }
    if (booking.status === 'cancelled') {
      throw new ConflictError(ALREADY_CANCELLED_MESSAGE);
    }

    const now = this.clock.now();
    if (hasStarted(booking.event, now)) {
      throw new ConflictError(CANCEL_AFTER_START_MESSAGE);
    }

    this.transactions.run(() => {
      // The status guard stops a concurrent second cancel returning seats twice.
      if (!this.bookings.markCancelled(bookingId, now)) {
        throw new ConflictError(ALREADY_CANCELLED_MESSAGE);
      }
      this.events.addSeats(booking.eventId, booking.tickets);
    });
    return this.bookings.findById(bookingId)!;
  }
}
