import { z } from 'zod';
import { INVALID_TICKETS_MESSAGE } from '../../domain/booking.js';
import { positiveWholeNumber } from './common.js';

/** Body of POST /api/events/:id/book. */
export const bookTicketsSchema = z.object({
  tickets: positiveWholeNumber(INVALID_TICKETS_MESSAGE),
});
