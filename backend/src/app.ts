import cors from 'cors';
import express, { type Express } from 'express';
import type { AppConfig } from './config.js';
import type { Database } from './db/database.js';
import { SqliteTransactionRunner } from './db/SqliteTransactionRunner.js';
import { systemClock, type Clock } from './domain/clock.js';
import { authenticate } from './http/authentication.js';
import { errorHandler, notFoundHandler } from './http/errorHandler.js';
import { authRoutes } from './http/routes/authRoutes.js';
import { bookingRoutes } from './http/routes/bookingRoutes.js';
import { eventRoutes } from './http/routes/eventRoutes.js';
import { SqliteBookingRepository } from './repositories/SqliteBookingRepository.js';
import { SqliteEventRepository } from './repositories/SqliteEventRepository.js';
import { SqliteUserRepository } from './repositories/SqliteUserRepository.js';
import { BcryptPasswordHasher } from './security/BcryptPasswordHasher.js';
import { JwtTokenService } from './security/JwtTokenService.js';
import { AuthService } from './services/AuthService.js';
import { BookingService } from './services/BookingService.js';
import { EventService } from './services/EventService.js';

export interface AppDependencies {
  db: Database;
  config: AppConfig;
  clock?: Clock;
}

/**
 * Composition root: wires repositories, services and routes together.
 * Kept free of process-level concerns (ports, env vars) so tests can create
 * isolated instances.
 */
export function createApp({ db, config, clock = systemClock }: AppDependencies): Express {
  const users = new SqliteUserRepository(db);
  const events = new SqliteEventRepository(db);
  const bookings = new SqliteBookingRepository(db);
  const tokens = new JwtTokenService(config.jwtSecret, config.jwtExpiresIn);

  const authService = new AuthService(users, new BcryptPasswordHasher(config.bcryptRounds), tokens);
  const eventService = new EventService(events, clock);
  const bookingService = new BookingService(
    events,
    bookings,
    new SqliteTransactionRunner(db),
    clock,
  );
  const requireAuth = authenticate(tokens, users);

  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(authService, requireAuth));
  app.use('/api', bookingRoutes(bookingService, requireAuth));
  app.use('/api/events', eventRoutes(eventService, requireAuth));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
