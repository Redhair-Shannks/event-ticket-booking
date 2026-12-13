import type { SQLInputValue } from 'node:sqlite';
import { isUniqueConstraintError, type Database } from '../db/database.js';
import { ConflictError } from '../domain/errors.js';
import {
  duplicateCodeMessage,
  type Event,
  type EventCategory,
  type EventDetails,
  type EventRepository,
  type EventSearchCriteria,
} from '../domain/event.js';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  price_cents: number;
  seats_available: number;
}

export class SqliteEventRepository implements EventRepository {
  constructor(private readonly db: Database) {}

  create(details: EventDetails): Event {
    try {
      const result = this.db
        .prepare(
          `INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          details.code,
          details.name,
          details.venue,
          details.category,
          details.startsAt.toISOString(),
          details.priceCents,
          details.seatsAvailable,
        );
      return this.findById(Number(result.lastInsertRowid))!;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictError(duplicateCodeMessage(details.code));
      }
      throw error;
    }
  }

  findById(id: number): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  search(criteria: EventSearchCriteria): Event[] {
    const conditions: string[] = [];
    const params: SQLInputValue[] = [];

    if (criteria.startsFrom) {
      conditions.push('starts_at >= ?');
      params.push(criteria.startsFrom.toISOString());
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${where} ORDER BY starts_at ASC, id ASC`)
      .all(...params) as unknown as EventRow[];
    return rows.map(toEvent);
  }
}

function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: new Date(row.starts_at),
    priceCents: row.price_cents,
    seatsAvailable: row.seats_available,
  };
}
