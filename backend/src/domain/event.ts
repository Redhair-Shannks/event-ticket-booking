export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'comedy',
  'festival',
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** Something people can buy tickets for. */
export interface Event {
  id: number;
  /** Human-friendly unique code, stored upper-case (e.g. `ROCK-2030`). */
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  priceCents: number;
  seatsAvailable: number;
}

/** Everything about an event except its database id. */
export type EventDetails = Omit<Event, 'id'>;

export interface EventSearchCriteria {
  /** Case-insensitive substring of the event name. */
  name?: string;
  /** Case-insensitive substring of the venue. */
  venue?: string;
  category?: EventCategory;
  /** Inclusive lower bound on the start time. */
  startsFrom?: Date;
  /** Inclusive upper bound on the start time. */
  startsTo?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
}

/** Persistence port for events; implemented by the SQLite adapter. */
export interface EventRepository {
  /** @throws ConflictError if the code is already taken. */
  create(details: EventDetails): Event;
  findById(id: number): Event | undefined;
  findByCode(code: string): Event | undefined;
  /** Matching events ordered by start time, soonest first. */
  search(criteria: EventSearchCriteria): Event[];
  /**
   * Applies the given changes; returns undefined if the event does not exist.
   * @throws ConflictError if the new code is already taken.
   */
  update(id: number, changes: Partial<EventDetails>): Event | undefined;
  /** Returns false if there was nothing to delete. */
  delete(id: number): boolean;
  /**
   * Takes `count` seats in one atomic step, only if that many are left.
   * Returns false (and changes nothing) otherwise.
   */
  reserveSeats(id: number, count: number): boolean;
  /** Adds `count` seats; returns undefined if the event does not exist. */
  addSeats(id: number, count: number): Event | undefined;
}

export const EVENT_STARTED_MESSAGE = 'This event has already started and can no longer be booked';
export const INVALID_SEATS_MESSAGE = 'Seats must be a whole number of at least 1';

export function eventNotFoundMessage(id: number): string {
  return `Event ${id} not found`;
}

/** Codes are unique regardless of case, so they are stored normalised. */
export function normaliseEventCode(code: string): string {
  return code.trim().toUpperCase();
}

export function duplicateCodeMessage(code: string): string {
  return `An event with code ${code} already exists`;
}

/** An event has started once its start time is reached. */
export function hasStarted(event: Pick<Event, 'startsAt'>, now: Date): boolean {
  return event.startsAt.getTime() <= now.getTime();
}
