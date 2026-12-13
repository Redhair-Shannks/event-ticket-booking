import { describe, expect, it } from 'vitest';
import {
  dateBadge,
  dayBoundaryToIso,
  formatDateTime,
  formatPrice,
  fromDateTimeLocal,
  toDateTimeLocal,
} from './format';

// Tests run with TZ=UTC (see vite.config.ts).

describe('formatPrice', () => {
  it('shows free events as "Free"', () => {
    expect(formatPrice(0)).toBe('Free');
  });

  it('formats whole rupee amounts without decimals, with Indian digit grouping', () => {
    expect(formatPrice(1499)).toBe('₹1,499');
    expect(formatPrice(250000)).toBe('₹2,50,000');
  });

  it('keeps two decimals for amounts with paise', () => {
    expect(formatPrice(49.5)).toBe('₹49.50');
  });
});

describe('formatDateTime', () => {
  it('includes weekday, date, month, year and time', () => {
    expect(formatDateTime('2030-03-01T19:30:00Z')).toMatch(/Fri, 1 Mar 2030.*7:30\s?pm/i);
  });
});

describe('dateBadge', () => {
  it('splits a date into the parts shown on an event card', () => {
    expect(dateBadge('2030-03-01T19:30:00Z')).toEqual({ month: 'MAR', day: '1', weekday: 'Fri' });
  });
});

describe('datetime-local conversion', () => {
  it('turns an ISO string into a datetime-local input value in local time', () => {
    expect(toDateTimeLocal('2030-03-01T19:30:00.000Z')).toBe('2030-03-01T19:30');
  });

  it('turns a datetime-local input value back into an ISO string', () => {
    expect(fromDateTimeLocal('2030-03-01T19:30')).toBe('2030-03-01T19:30:00.000Z');
  });
});

describe('dayBoundaryToIso', () => {
  it('maps a calendar date to the start or end of that local day', () => {
    expect(dayBoundaryToIso('2030-03-01', 'start')).toBe('2030-03-01T00:00:00.000Z');
    expect(dayBoundaryToIso('2030-03-01', 'end')).toBe('2030-03-01T23:59:59.999Z');
  });
});
