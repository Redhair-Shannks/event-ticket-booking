import cors from 'cors';
import express, { type Express } from 'express';
import type { AppConfig } from './config.js';
import { buildServices } from './container.js';
import type { Database } from './db/database.js';
import { systemClock, type Clock } from './domain/clock.js';
import { authenticate } from './http/authentication.js';
import { errorHandler, notFoundHandler } from './http/errorHandler.js';
import { authRoutes } from './http/routes/authRoutes.js';
import { bookingRoutes } from './http/routes/bookingRoutes.js';
import { eventRoutes } from './http/routes/eventRoutes.js';

export interface AppDependencies {
  db: Database;
  config: AppConfig;
  clock?: Clock;
}

/**
 * Builds the Express application. Kept free of process-level concerns
 * (ports, env vars) so tests can create isolated instances.
 */
export function createApp({ db, config, clock = systemClock }: AppDependencies): Express {
  const services = buildServices(db, config, clock);
  const requireAuth = authenticate(services.tokens, services.users);

  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(services.auth, requireAuth));
  app.use('/api', bookingRoutes(services.bookings, requireAuth));
  app.use('/api/events', eventRoutes(services.events, requireAuth));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
