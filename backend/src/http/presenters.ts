/**
 * Presenters shape domain objects into API responses, so the wire format is
 * decided in one place and internal fields never leak by accident.
 */
import type { User } from '../domain/user.js';
import type { AuthResult } from '../services/AuthService.js';

export function presentUser(user: User) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function presentAuthResult(result: AuthResult) {
  return { token: result.token, user: presentUser(result.user) };
}
