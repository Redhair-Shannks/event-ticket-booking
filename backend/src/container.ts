import type { AppConfig } from './config.js';
import type { Database } from './db/database.js';
import { SqliteTransactionRunner } from './db/SqliteTransactionRunner.js';
import type { PasswordHasher, TokenService } from './domain/auth.js';
import type { Clock } from './domain/clock.js';
import type { UserRepository } from './domain/user.js';
import { SqliteBookingRepository } from './repositories/SqliteBookingRepository.js';
import { SqliteEventRepository } from './repositories/SqliteEventRepository.js';
import { SqliteUserRepository } from './repositories/SqliteUserRepository.js';
import { BcryptPasswordHasher } from './security/BcryptPasswordHasher.js';
import { JwtTokenService } from './security/JwtTokenService.js';
import { AuthService } from './services/AuthService.js';
import { BookingService } from './services/BookingService.js';
import { EventService } from './services/EventService.js';

export interface Services {
  users: UserRepository;
  passwords: PasswordHasher;
  tokens: TokenService;
  auth: AuthService;
  events: EventService;
  bookings: BookingService;
}

/**
 * The single place where concrete adapters are chosen and injected into
 * the services. Used by the HTTP app and by the seed script.
 */
export function buildServices(db: Database, config: AppConfig, clock: Clock): Services {
  const users = new SqliteUserRepository(db);
  const eventRepository = new SqliteEventRepository(db);
  const bookingRepository = new SqliteBookingRepository(db);
  const passwords = new BcryptPasswordHasher(config.bcryptRounds);
  const tokens = new JwtTokenService(config.jwtSecret, config.jwtExpiresIn);

  return {
    users,
    passwords,
    tokens,
    auth: new AuthService(users, passwords, tokens),
    events: new EventService(eventRepository, clock),
    bookings: new BookingService(
      eventRepository,
      bookingRepository,
      new SqliteTransactionRunner(db),
      clock,
    ),
  };
}
