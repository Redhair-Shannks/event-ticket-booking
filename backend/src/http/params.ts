import { ValidationError } from '../domain/errors.js';

/**
 * Parses a numeric route parameter such as `:id`.
 * @throws ValidationError unless the value is a positive whole number.
 */
export function parseIdParam(value: string | undefined, label = 'id'): number {
  if (value === undefined || !/^[1-9]\d*$/.test(value)) {
    const message = `${label} must be a positive whole number`;
    throw new ValidationError(message, [{ field: label, message }]);
  }
  return Number(value);
}
