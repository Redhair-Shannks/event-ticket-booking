import type { Clock } from '../domain/clock.js';
import { ConflictError, NotFoundError, ValidationError } from '../domain/errors.js';
import {
  duplicateCodeMessage,
  eventNotFoundMessage,
  INVALID_SEATS_MESSAGE,
  normaliseEventCode,
  type Event,
  type EventDetails,
  type EventRepository,
  type EventSearchCriteria,
} from '../domain/event.js';

/** Business rules for managing and browsing events. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * @throws ValidationError if the event would start in the past.
   * @throws ConflictError if another event already uses the code.
   */
  create(details: EventDetails): Event {
    const code = normaliseEventCode(details.code);
    this.assertInFuture(details.startsAt);
    this.assertCodeIsFree(code);
    return this.events.create({ ...details, code });
  }

  /** Events that have not started yet, soonest first. */
  listUpcoming(): Event[] {
    return this.search({});
  }

  /**
   * Upcoming events matching every given criterion, soonest first.
   * A `startsFrom` in the past is raised to "now": started events can't be booked.
   */
  search(criteria: EventSearchCriteria): Event[] {
    const now = this.clock.now();
    const startsFrom = criteria.startsFrom && criteria.startsFrom > now ? criteria.startsFrom : now;
    return this.events.search({ ...criteria, startsFrom });
  }

  /** @throws NotFoundError if there is no such event. */
  getById(id: number): Event {
    const event = this.events.findById(id);
    if (!event) {
      throw new NotFoundError(eventNotFoundMessage(id));
    }
    return event;
  }

  /**
   * Applies a partial update under the same rules as creation.
   * @throws NotFoundError | ValidationError | ConflictError
   */
  update(id: number, changes: Partial<EventDetails>): Event {
    this.getById(id);

    const code = changes.code === undefined ? undefined : normaliseEventCode(changes.code);
    if (changes.startsAt) {
      this.assertInFuture(changes.startsAt);
    }
    if (code) {
      this.assertCodeIsFree(code, id);
    }

    return this.events.update(id, { ...changes, ...(code && { code }) })!;
  }

  /**
   * Releases more seats for sale.
   * @throws ValidationError unless `seats` is a whole number ≥ 1.
   * @throws NotFoundError if there is no such event.
   */
  addSeats(id: number, seats: number): Event {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError(INVALID_SEATS_MESSAGE, [
        { field: 'seats', message: INVALID_SEATS_MESSAGE },
      ]);
    }
    const event = this.events.addSeats(id, seats);
    if (!event) {
      throw new NotFoundError(eventNotFoundMessage(id));
    }
    return event;
  }

  /** @throws NotFoundError if there is no such event. */
  delete(id: number): void {
    if (!this.events.delete(id)) {
      throw new NotFoundError(eventNotFoundMessage(id));
    }
  }

  private assertInFuture(startsAt: Date): void {
    if (startsAt.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Event date and time must be in the future', [
        { field: 'startsAt', message: 'Event date and time must be in the future' },
      ]);
    }
  }

  /** @param ownId the event being updated, which may keep its own code. */
  private assertCodeIsFree(code: string, ownId?: number): void {
    const holder = this.events.findByCode(code);
    if (holder && holder.id !== ownId) {
      throw new ConflictError(duplicateCodeMessage(code));
    }
  }
}
