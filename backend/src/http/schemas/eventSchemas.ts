import { z } from 'zod';
import {
  EVENT_CATEGORIES,
  INVALID_SEATS_MESSAGE,
  type EventDetails,
  type EventSearchCriteria,
} from '../../domain/event.js';
import { hasWholeCents, toCents } from '../../domain/money.js';

const requiredText = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, { error: `${label} is required` })
    .max(max, { error: `${label} must be at most ${max} characters` });

const code = z
  .string({ error: 'Event code is required' })
  .trim()
  .regex(/^[A-Za-z0-9-]{3,20}$/, {
    error: 'Event code must be 3–20 letters, digits or dashes',
  });

const category = z.enum(EVENT_CATEGORIES, {
  error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
});

/** ISO-8601 with an explicit offset, so "19:30" is never ambiguous. */
const startsAt = z
  .iso.datetime({
    offset: true,
    error: 'Date and time must be ISO 8601 with a time zone, e.g. 2030-03-01T19:30:00Z',
  })
  .transform((value) => new Date(value));

/** Decimal amount in the API, integer cents inside the app. */
const priceInCents = z
  .number({ error: 'Price must be a number' })
  .min(0, { error: 'Price cannot be negative' })
  .max(100_000, { error: 'Price must be at most 100000' })
  .refine(hasWholeCents, { error: 'Price can have at most two decimal places' })
  .transform(toCents);

const seats = z
  .number({ error: 'Seats available must be a number' })
  .int({ error: 'Seats available must be a whole number' })
  .min(0, { error: 'Seats available cannot be negative' })
  .max(1_000_000, { error: 'Seats available must be at most 1000000' });

/** An event as clients send it (`price` is already converted to cents). */
const eventBody = z.object({
  code,
  name: requiredText('Name', 120),
  venue: requiredText('Venue', 120),
  category,
  startsAt,
  price: priceInCents,
  seatsAvailable: seats,
});

/** Request body for creating an event, mapped to the domain's `EventDetails`. */
export const createEventSchema = eventBody.transform(
  ({ price, ...rest }): EventDetails => ({ ...rest, priceCents: price }),
);

/** Body of POST /api/events/:id/add-seats. */
export const addSeatsSchema = z.object({
  seats: z
    .number({ error: INVALID_SEATS_MESSAGE })
    .int({ error: INVALID_SEATS_MESSAGE })
    .min(1, { error: INVALID_SEATS_MESSAGE }),
});

/** Query strings send empty values for blank form fields; treat them as absent. */
const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A search bound: either a calendar date (YYYY-MM-DD, read as UTC and
 * widened to the start or end of that day) or an ISO date-time.
 */
const dateBound = (label: string, edge: 'start' | 'end') =>
  z.preprocess(
    blankToUndefined,
    z
      .union([z.iso.date(), z.iso.datetime({ offset: true })], {
        error: `${label} must be a date (YYYY-MM-DD) or an ISO 8601 date-time`,
      })
      .transform((value) => {
        if (!DATE_ONLY.test(value)) return new Date(value);
        return new Date(`${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`);
      })
      .optional(),
  );

const priceBound = (label: string) =>
  z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: `${label} must be a number` })
      .min(0, { error: `${label} cannot be negative` })
      .transform(toCents)
      .optional(),
  );

const searchText = z.preprocess(blankToUndefined, z.string().trim().max(120).optional());

/** Query string for GET /api/events/search, mapped to `EventSearchCriteria`. */
export const searchEventsSchema = z
  .object({
    name: searchText,
    venue: searchText,
    category: z.preprocess(blankToUndefined, category.optional()),
    from: dateBound('from', 'start'),
    to: dateBound('to', 'end'),
    minPrice: priceBound('minPrice'),
    maxPrice: priceBound('maxPrice'),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    error: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    error: 'from cannot be later than to',
    path: ['from'],
  })
  .transform(
    (q): EventSearchCriteria => ({
      name: q.name,
      venue: q.venue,
      category: q.category,
      startsFrom: q.from,
      startsTo: q.to,
      minPriceCents: q.minPrice,
      maxPriceCents: q.maxPrice,
    }),
  );

/** Request body for updating an event: any non-empty subset of the fields. */
export const updateEventSchema = eventBody
  .partial()
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to update',
  })
  .transform(
    ({ price, ...rest }): Partial<EventDetails> => ({
      ...rest,
      ...(price !== undefined && { priceCents: price }),
    }),
  );
