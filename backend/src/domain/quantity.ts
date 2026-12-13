import { ValidationError } from './errors.js';

/**
 * Ticket and seat counts share one rule: a whole number of at least 1.
 * @throws ValidationError naming `field` with `message` otherwise.
 */
export function assertPositiveWholeNumber(value: number, field: string, message: string): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new ValidationError(message, [{ field, message }]);
  }
}
