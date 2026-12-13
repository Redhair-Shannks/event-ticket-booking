import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/client';
import { errorMessage } from './errors';

describe('errorMessage', () => {
  it("shows the API's own message", () => {
    expect(errorMessage(new ApiError(409, 'This event is sold out'))).toBe('This event is sold out');
  });

  it('hides unexpected errors behind a generic message', () => {
    expect(errorMessage(new TypeError('x is undefined'))).toBe('Something went wrong. Please try again.');
  });
});
