import { Router, type RequestHandler } from 'express';
import type { BookingService } from '../../services/BookingService.js';
import { currentUser } from '../authentication.js';
import { parseIdParam } from '../params.js';
import { presentBooking } from '../presenters.js';
import { bookTicketsSchema } from '../schemas/bookingSchemas.js';
import { parseInput } from '../validation.js';

/**
 * Booking endpoints, mounted at /api. Authentication is applied per route
 * (not router-wide) because this router shares the /api prefix.
 */
export function bookingRoutes(bookings: BookingService, requireAuth: RequestHandler): Router {
  const router = Router();

  router.post('/events/:id/book', requireAuth, (req, res) => {
    const eventId = parseIdParam(req.params.id);
    const { tickets } = parseInput(bookTicketsSchema, req.body);
    const booking = bookings.book(currentUser(req).id, eventId, tickets);
    res.status(201).json(presentBooking(booking));
  });

  router.get('/bookings/me', requireAuth, (req, res) => {
    res.json(bookings.listForUser(currentUser(req).id).map(presentBooking));
  });

  router.post('/bookings/:id/cancel', requireAuth, (req, res) => {
    const bookingId = parseIdParam(req.params.id);
    res.json(presentBooking(bookings.cancel(currentUser(req).id, bookingId)));
  });

  return router;
}
