import { z } from 'zod';
import { INVALID_TICKETS_MESSAGE } from '../../domain/booking.js';

/** Body of POST /api/events/:id/book. One message covers every invalid form. */
export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: INVALID_TICKETS_MESSAGE })
    .int({ error: INVALID_TICKETS_MESSAGE })
    .min(1, { error: INVALID_TICKETS_MESSAGE }),
});
