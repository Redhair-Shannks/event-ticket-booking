import type { Database } from '../db/database.js';
import type { Booking, BookingRepository, BookingStatus, NewBooking } from '../domain/booking.js';
import type { EventCategory } from '../domain/event.js';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  unit_price_cents: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_starts_at: string;
}

/** Every booking is read together with a summary of its event. */
const SELECT_WITH_EVENT = /* sql */ `
  SELECT b.*,
         e.code      AS event_code,
         e.name      AS event_name,
         e.venue     AS event_venue,
         e.category  AS event_category,
         e.starts_at AS event_starts_at
  FROM bookings b
  JOIN events e ON e.id = b.event_id
`;

export class SqliteBookingRepository implements BookingRepository {
  constructor(private readonly db: Database) {}

  create(booking: NewBooking): Booking {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, unit_price_cents, total_price_cents, booked_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        booking.userId,
        booking.eventId,
        booking.tickets,
        booking.unitPriceCents,
        booking.totalPriceCents,
        booking.bookedAt.toISOString(),
      );
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): Booking | undefined {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id) as
      | BookingRow
      | undefined;
    return row && toBooking(row);
  }

  listByUser(userId: number): Booking[] {
    const rows = this.db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId) as unknown as BookingRow[];
    return rows.map(toBooking);
  }

  markCancelled(id: number, cancelledAt: Date): boolean {
    const result = this.db
      .prepare(
        `UPDATE bookings SET status = 'cancelled', cancelled_at = ?
         WHERE id = ? AND status = 'confirmed'`,
      )
      .run(cancelledAt.toISOString(), id);
    return result.changes === 1;
  }
}

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    unitPriceCents: row.unit_price_cents,
    totalPriceCents: row.total_price_cents,
    status: row.status,
    bookedAt: new Date(row.booked_at),
    cancelledAt: row.cancelled_at === null ? null : new Date(row.cancelled_at),
    event: {
      id: row.event_id,
      code: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      startsAt: new Date(row.event_starts_at),
    },
  };
}
