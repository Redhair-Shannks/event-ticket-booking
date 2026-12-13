/**
 * Money is stored as integer cents so totals never suffer floating-point
 * rounding (0.1 + 0.2 !== 0.3). The API speaks decimal amounts; conversion
 * happens only at the edges.
 */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

/** True when `amount` has no more than two decimal places. */
export function hasWholeCents(amount: number): boolean {
  return Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;
}
