import { Router, type RequestHandler } from 'express';
import type { EventService } from '../../services/EventService.js';
import { requireRole } from '../authentication.js';
import { parseIdParam } from '../params.js';
import { presentEvent } from '../presenters.js';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../schemas/eventSchemas.js';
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

  // Registered before /:id so "search" is not mistaken for an id.
  router.get('/search', (req, res) => {
    const criteria = parseInput(searchEventsSchema, req.query);
    res.json(events.search(criteria).map(presentEvent));
  });

  router.get('/:id', (req, res) => {
    res.json(presentEvent(events.getById(parseIdParam(req.params.id))));
  });

  router.put('/:id', adminOnly, (req, res) => {
    const id = parseIdParam(req.params.id);
    const changes = parseInput(updateEventSchema, req.body);
    res.json(presentEvent(events.update(id, changes)));
  });

  router.delete('/:id', adminOnly, (req, res) => {
    events.delete(parseIdParam(req.params.id));
    res.status(204).end();
  });

  router.post('/:id/add-seats', adminOnly, (req, res) => {
    const id = parseIdParam(req.params.id);
    const { seats } = parseInput(addSeatsSchema, req.body);
    res.json(presentEvent(events.addSeats(id, seats)));
  });

  return router;
}
