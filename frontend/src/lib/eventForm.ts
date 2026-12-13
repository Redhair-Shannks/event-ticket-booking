/**
 * The admin's event form: raw input strings in, a validated API payload out.
 * The rules mirror the API's so most mistakes are caught before a request.
 */
import type { EventInput, EventItem } from '../api/types';
import { fromDateTimeLocal, toDateTimeLocal } from './format';

/** Every field as the form holds it; `startsAt` is a datetime-local value. */
export type EventFormValues = Record<keyof EventInput, string>;
export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>;

export type ParseResult = { ok: true; input: EventInput } | { ok: false; errors: EventFormErrors };

export const EMPTY_EVENT_FORM: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  startsAt: '',
  price: '',
  seatsAvailable: '',
};

const CODE_PATTERN = /^[A-Za-z0-9-]{3,20}$/;
const MAX_PRICE = 100_000;
const MAX_SEATS = 1_000_000;

const hasAtMostTwoDecimals = (amount: number) =>
  Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;

type Check = (value: string) => string | undefined;

const checkCode: Check = (code) => {
  if (!code) return 'Code is required';
  if (!CODE_PATTERN.test(code)) return 'Use 3–20 letters, digits or dashes';
};

const required =
  (label: string): Check =>
  (value) =>
    value ? undefined : `${label} is required`;

const checkStartsAt =
  (now: Date): Check =>
  (value) => {
    if (!value) return 'Choose a date and time';
    const startsAt = new Date(value);
    if (Number.isNaN(startsAt.getTime())) return 'Choose a valid date and time';
    if (startsAt <= now) return 'Choose a date in the future';
  };

const checkPrice: Check = (value) => {
  if (!value) return 'Enter a price';
  const price = Number(value);
  if (Number.isNaN(price)) return 'Enter a valid price';
  if (price < 0) return 'Price can’t be negative';
  if (price > MAX_PRICE) return 'Price can be at most ₹1,00,000';
  if (!hasAtMostTwoDecimals(price)) return 'Use at most two decimal places';
};

const checkSeats: Check = (value) => {
  if (!value) return 'Enter the number of seats';
  const seats = Number(value);
  if (Number.isNaN(seats)) return 'Enter a valid number of seats';
  if (!Number.isInteger(seats)) return 'Seats must be a whole number';
  if (seats < 0) return 'Seats can’t be negative';
  if (seats > MAX_SEATS) return 'Seats can be at most 10,00,000';
};

/** Validates the whole form, returning every problem at once. */
export function parseEventForm(raw: EventFormValues, now: Date): ParseResult {
  const values = Object.fromEntries(
    Object.entries(raw).map(([field, value]) => [field, value.trim()]),
  ) as EventFormValues;

  const checks: Record<keyof EventFormValues, Check> = {
    code: checkCode,
    name: required('Name'),
    venue: required('Venue'),
    category: required('Category'),
    startsAt: checkStartsAt(now),
    price: checkPrice,
    seatsAvailable: checkSeats,
  };

  const errors: EventFormErrors = {};
  for (const field of Object.keys(checks) as (keyof EventFormValues)[]) {
    const problem = checks[field](values[field]);
    if (problem) errors[field] = problem;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    input: {
      code: values.code,
      name: values.name,
      venue: values.venue,
      category: values.category as EventInput['category'],
      startsAt: fromDateTimeLocal(values.startsAt),
      price: Number(values.price),
      seatsAvailable: Number(values.seatsAvailable),
    },
  };
}

/** Prefills the form for editing an existing event. */
export function eventToFormValues(event: EventItem): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toDateTimeLocal(event.startsAt),
    price: String(event.price),
    seatsAvailable: String(event.seatsAvailable),
  };
}

/**
 * The body for updating `original`. Seats are sent only when the admin
 * changed them: the count shown in the form may be stale, and sending it
 * back unchanged would undo bookings made while the form was open.
 */
export function toUpdatePayload(original: EventItem, input: EventInput): Partial<EventInput> {
  if (input.seatsAvailable !== original.seatsAvailable) return input;
  const { seatsAvailable: _unchanged, ...rest } = input;
  return rest;
}

export type SeatsToAddResult = { ok: true; seats: number } | { ok: false; error: string };

/** Validates the "add seats" input: a whole number of at least 1. */
export function parseSeatsToAdd(value: string): SeatsToAddResult {
  const trimmed = value.trim();
  const seats = Number(trimmed);
  if (!/^\d+$/.test(trimmed) || seats < 1) {
    return { ok: false, error: 'Enter a whole number of seats, at least 1' };
  }
  return { ok: true, seats };
}
