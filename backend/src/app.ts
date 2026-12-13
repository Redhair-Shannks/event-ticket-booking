import cors from 'cors';
import express, { type Express } from 'express';
import type { AppConfig } from './config.js';
import type { Database } from './db/database.js';
import { systemClock, type Clock } from './domain/clock.js';
import { authenticate } from './http/authentication.js';
import { errorHandler, notFoundHandler } from './http/errorHandler.js';
import { authRoutes } from './http/routes/authRoutes.js';
import { SqliteUserRepository } from './repositories/SqliteUserRepository.js';
import { BcryptPasswordHasher } from './security/BcryptPasswordHasher.js';
import { JwtTokenService } from './security/JwtTokenService.js';
import { AuthService } from './services/AuthService.js';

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
export function createApp({ db, config }: AppDependencies): Express {
  const users = new SqliteUserRepository(db);
  const tokens = new JwtTokenService(config.jwtSecret, config.jwtExpiresIn);
  const authService = new AuthService(users, new BcryptPasswordHasher(config.bcryptRounds), tokens);
  const requireAuth = authenticate(tokens, users);

  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(authService, requireAuth));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
