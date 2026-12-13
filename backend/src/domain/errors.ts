/**
 * Domain errors describe *what* went wrong in business terms. They know nothing
 * about HTTP; the web layer maps each {@link ErrorCode} to a status code.
 */
export type ErrorCode = 'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT';

/** A single field-level problem, used to explain validation failures. */
export interface ErrorDetail {
  field: string;
  message: string;
}

export abstract class DomainError extends Error {
  abstract readonly code: ErrorCode;

  constructor(
    message: string,
    readonly details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** The request is malformed or breaks an input rule (e.g. tickets must be ≥ 1). */
export class ValidationError extends DomainError {
  readonly code = 'VALIDATION_ERROR';
}

/** The caller is not authenticated, or their credentials are wrong. */
export class UnauthorizedError extends DomainError {
  readonly code = 'UNAUTHORIZED';
}

/** The caller is authenticated but not allowed to perform the action. */
export class ForbiddenError extends DomainError {
  readonly code = 'FORBIDDEN';
}

/** The requested resource does not exist. */
export class NotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';
}

/** The request conflicts with the current state (duplicate code, sold out, ...). */
export class ConflictError extends DomainError {
  readonly code = 'CONFLICT';
}
