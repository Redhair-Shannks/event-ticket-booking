import type { Clock } from '../domain/clock.js';
import { ConflictError, ValidationError } from '../domain/errors.js';
import {
  duplicateCodeMessage,
  normaliseEventCode,
  type Event,
  type EventDetails,
  type EventRepository,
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
    return this.events.search({ startsFrom: this.clock.now() });
  }

  private assertInFuture(startsAt: Date): void {
    if (startsAt.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Event date and time must be in the future', [
        { field: 'startsAt', message: 'Event date and time must be in the future' },
      ]);
    }
  }

  private assertCodeIsFree(code: string): void {
    if (this.events.findByCode(code)) {
      throw new ConflictError(duplicateCodeMessage(code));
    }
  }
}
