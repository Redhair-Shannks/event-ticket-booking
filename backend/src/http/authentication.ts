import type { Request, RequestHandler } from 'express';
import type { TokenService } from '../domain/auth.js';
import { ForbiddenError, UnauthorizedError } from '../domain/errors.js';
import type { Role, User, UserRepository } from '../domain/user.js';

declare global {
  // Express merges this into its Request type.
  namespace Express {
    interface Request {
      /** Set by {@link authenticate} for the rest of the request. */
      user?: User;
    }
  }
}

const BEARER_PATTERN = /^Bearer\s+(\S+)$/;

/**
 * Resolves `Authorization: Bearer <token>` to the current user.
 * The user is reloaded from the database, so a deleted account or a role
 * change takes effect immediately rather than when the token expires.
 */
export function authenticate(tokens: TokenService, users: UserRepository): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header) {
      throw new UnauthorizedError('Authentication required');
    }

    const token = BEARER_PATTERN.exec(header)?.[1];
    if (!token) {
      throw new UnauthorizedError('Authorization header must be in the form "Bearer <token>"');
    }

    const user = users.findById(tokens.verify(token).userId);
    if (!user) {
      throw new UnauthorizedError('Your session is invalid or has expired. Please log in again.');
    }

    req.user = user;
    next();
  };
}

/** Lets the request through only if the authenticated user has `role`. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (req.user?.role !== role) {
      throw new ForbiddenError(`This action requires the ${role} role`);
    }
    next();
  };
}

/** The authenticated user, for handlers mounted behind {@link authenticate}. */
export function currentUser(req: Request): User {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user;
}
