import type { Role } from './user.js';

/** What an access token proves about its bearer. */
export interface AccessTokenClaims {
  userId: number;
  role: Role;
}

/** Issues and checks access tokens (JWT in production). */
export interface TokenService {
  issue(claims: AccessTokenClaims): string;
  /** @throws UnauthorizedError if the token is invalid or expired. */
  verify(token: string): AccessTokenClaims;
}

/** One-way password hashing (bcrypt in production). */
export interface PasswordHasher {
  hash(plainText: string): Promise<string>;
  verify(plainText: string, hash: string): Promise<boolean>;
}
