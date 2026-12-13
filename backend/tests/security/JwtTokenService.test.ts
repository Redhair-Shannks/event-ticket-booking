import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { UnauthorizedError } from '../../src/domain/errors.js';
import { JwtTokenService } from '../../src/security/JwtTokenService.js';

describe('JwtTokenService', () => {
  const secret = 'unit-test-secret';
  const tokens = new JwtTokenService(secret, '1h');

  it('round-trips the user id and role', () => {
    const token = tokens.issue({ userId: 7, role: 'admin' });

    expect(tokens.verify(token)).toEqual({ userId: 7, role: 'admin' });
  });

  it('rejects a token that is not a JWT', () => {
    expect(() => tokens.verify('garbage')).toThrow(UnauthorizedError);
  });

  it('rejects a token with an unknown role', () => {
    const token = jwt.sign({ role: 'superuser' }, secret, { subject: '7' });

    expect(() => tokens.verify(token)).toThrow(UnauthorizedError);
  });

  it('rejects a token without a numeric subject', () => {
    const token = jwt.sign({ role: 'user' }, secret, { subject: 'abc' });

    expect(() => tokens.verify(token)).toThrow(UnauthorizedError);
  });

  it('rejects an unsigned token even if the payload looks right', () => {
    const unsigned = jwt.sign({ role: 'admin' }, '', { subject: '7', algorithm: 'none' });

    expect(() => tokens.verify(unsigned)).toThrow(UnauthorizedError);
  });
});
