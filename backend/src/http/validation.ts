import type { ZodType } from 'zod';
import { ValidationError, type ErrorDetail } from '../domain/errors.js';

/**
 * Validates untrusted input against a schema and returns the parsed value.
 * Every problem is listed in `details`; the top-level message joins them so
 * clients can show it directly.
 *
 * @throws ValidationError when the input does not match the schema.
 */
export function parseInput<T>(schema: ZodType<T>, input: unknown): T {
  // Express 5 leaves req.body undefined when no body is sent.
  const result = schema.safeParse(input ?? {});
  if (result.success) {
    return result.data;
  }

  const details: ErrorDetail[] = result.error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
  throw new ValidationError(details.map((detail) => detail.message).join('. '), details);
}
