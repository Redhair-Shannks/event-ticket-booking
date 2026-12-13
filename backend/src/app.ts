import express, { type Express } from 'express';
import { errorHandler, notFoundHandler } from './http/errorHandler.js';

/**
 * Builds the Express application. Kept free of process-level concerns
 * (ports, env vars) so tests can create isolated instances.
 */
export function createApp(): Express {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
