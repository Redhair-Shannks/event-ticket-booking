import { describe, expect, it } from 'vitest';
import { anEvent, NOW } from '../test/factories';
import {
  EMPTY_EVENT_FORM,
  eventToFormValues,
  parseEventForm,
  parseSeatsToAdd,
  toUpdatePayload,
  type EventFormValues,
} from './eventForm';

const valid: EventFormValues = {
  code: ' JAZZ-01 ',
  name: ' Jazz on the Terrace ',
  venue: ' Blue Frog, Pune ',
  category: 'concert',
  startsAt: '2030-02-01T20:00',
  price: '799.50',
  seatsAvailable: '120',
};

const errorsFor = (overrides: Partial<EventFormValues>) => {
  const result = parseEventForm({ ...valid, ...overrides }, NOW);
  return result.ok ? {} : result.errors;
};

describe('parseEventForm', () => {
  it('turns valid form values into an API payload', () => {
    expect(parseEventForm(valid, NOW)).toEqual({
      ok: true,
      input: {
        code: 'JAZZ-01',
        name: 'Jazz on the Terrace',
        venue: 'Blue Frog, Pune',
        category: 'concert',
        startsAt: '2030-02-01T20:00:00.000Z',
        price: 799.5,
        seatsAvailable: 120,
      },
    });
  });

  it('reports every missing field at once', () => {
    const result = parseEventForm(EMPTY_EVENT_FORM, NOW);

    expect(result).toEqual({
      ok: false,
      errors: {
        code: 'Code is required',
        name: 'Name is required',
        venue: 'Venue is required',
        startsAt: 'Choose a date and time',
        price: 'Enter a price',
        seatsAvailable: 'Enter the number of seats',
      },
    });
  });

  it.each([['AB'], ['has space'], ['A'.repeat(21)], ['emoji🎟']])('rejects the code %j', (code) => {
    expect(errorsFor({ code }).code).toBe('Use 3–20 letters, digits or dashes');
  });

  it('rejects a start time that is not in the future', () => {
    expect(errorsFor({ startsAt: '2030-01-15T12:00' }).startsAt).toBe('Choose a date in the future');
  });

  it.each([
    ['-1', 'Price can’t be negative'],
    ['10.999', 'Use at most two decimal places'],
    ['100001', 'Price can be at most ₹1,00,000'],
    ['abc', 'Enter a valid price'],
  ])('rejects the price %j', (price, message) => {
    expect(errorsFor({ price }).price).toBe(message);
  });

  it('accepts a free event', () => {
    expect(parseEventForm({ ...valid, price: '0' }, NOW)).toMatchObject({ ok: true, input: { price: 0 } });
  });

  it.each([
    ['2.5', 'Seats must be a whole number'],
    ['-3', 'Seats can’t be negative'],
    ['1000001', 'Seats can be at most 10,00,000'],
  ])('rejects the seat count %j', (seatsAvailable, message) => {
    expect(errorsFor({ seatsAvailable }).seatsAvailable).toBe(message);
  });
});

describe('eventToFormValues', () => {
  it('prefills the form from an event, in local time', () => {
    expect(eventToFormValues(anEvent())).toEqual({
      code: 'NEON-NIGHTS',
      name: 'Neon Nights Live',
      venue: 'Skyline Arena, Mumbai',
      category: 'concert',
      startsAt: '2030-03-01T19:30',
      price: '1499',
      seatsAvailable: '250',
    });
  });
});

describe('toUpdatePayload', () => {
  const original = anEvent({ seatsAvailable: 250 });
  const { id: _id, ...unchanged } = original;

  it('leaves seats out when they were not edited, so concurrent bookings are not overwritten', () => {
    expect(toUpdatePayload(original, { ...unchanged, name: 'New name' })).toEqual({
      code: 'NEON-NIGHTS',
      name: 'New name',
      venue: 'Skyline Arena, Mumbai',
      category: 'concert',
      startsAt: '2030-03-01T19:30:00.000Z',
      price: 1499,
    });
  });

  it('includes seats when the admin changed them', () => {
    expect(toUpdatePayload(original, { ...unchanged, seatsAvailable: 100 })).toMatchObject({ seatsAvailable: 100 });
  });
});

describe('parseSeatsToAdd', () => {
  it('accepts a whole number of at least 1', () => {
    expect(parseSeatsToAdd(' 50 ')).toEqual({ ok: true, seats: 50 });
  });

  it.each([[''], ['0'], ['-2'], ['1.5'], ['ten']])('rejects %j', (value) => {
    expect(parseSeatsToAdd(value)).toEqual({ ok: false, error: 'Enter a whole number of seats, at least 1' });
  });
});
