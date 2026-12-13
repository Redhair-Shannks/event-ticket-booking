import jwt, { type SignOptions } from 'jsonwebtoken';
import type { AccessTokenClaims, TokenService } from '../domain/auth.js';
import { UnauthorizedError } from '../domain/errors.js';
import { ROLES, type Role } from '../domain/user.js';

const ALGORITHM = 'HS256';

/** Stateless access tokens: the user id travels as `sub`, the role as a claim. */
export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  issue({ userId, role }: AccessTokenClaims): string {
    return jwt.sign({ role }, this.secret, {
      algorithm: ALGORITHM,
      subject: String(userId),
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    });
  }

  verify(token: string): AccessTokenClaims {
    let payload: string | jwt.JwtPayload;
    try {
      payload = jwt.verify(token, this.secret, { algorithms: [ALGORITHM] });
    } catch {
      throw new UnauthorizedError('Your session is invalid or has expired. Please log in again.');
    }

    const userId = Number(typeof payload === 'object' ? payload.sub : undefined);
    const role = typeof payload === 'object' ? payload.role : undefined;
    if (!Number.isInteger(userId) || !ROLES.includes(role as Role)) {
      throw new UnauthorizedError('Your session is invalid or has expired. Please log in again.');
    }
    return { userId, role: role as Role };
  }
}
