import {
  INVALID_TICKETS_MESSAGE,
  isValidTicketCount,
  notEnoughSeatsMessage,
  type Booking,
  type BookingRepository,
} from '../domain/booking.js';
import type { Clock } from '../domain/clock.js';
import { ConflictError, NotFoundError, ValidationError } from '../domain/errors.js';
import {
  EVENT_STARTED_MESSAGE,
  eventNotFoundMessage,
  hasStarted,
  type EventRepository,
} from '../domain/event.js';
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
    if (!isValidTicketCount(tickets)) {
      throw new ValidationError(INVALID_TICKETS_MESSAGE, [
        { field: 'tickets', message: INVALID_TICKETS_MESSAGE },
      ]);
    }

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
}
