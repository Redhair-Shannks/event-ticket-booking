import { Router, type RequestHandler } from 'express';
import type { EventService } from '../../services/EventService.js';
import { requireRole } from '../authentication.js';
import { presentEvent } from '../presenters.js';
import { createEventSchema } from '../schemas/eventSchemas.js';
import { parseInput } from '../validation.js';

/** Every event route needs a logged-in user; mutations also need an admin. */
export function eventRoutes(events: EventService, requireAuth: RequestHandler): Router {
  const router = Router();
  const adminOnly = requireRole('admin');
  router.use(requireAuth);

  router.get('/', (_req, res) => {
    res.json(events.listUpcoming().map(presentEvent));
  });

  router.post('/', adminOnly, (req, res) => {
    const details = parseInput(createEventSchema, req.body);
    res.status(201).json(presentEvent(events.create(details)));
  });

  return router;
}
