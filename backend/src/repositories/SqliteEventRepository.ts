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

/** Column for each updatable field. Fixed here, so never built from user input. */
const COLUMN_BY_FIELD: Record<keyof EventDetails, string> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  startsAt: 'starts_at',
  priceCents: 'price_cents',
  seatsAvailable: 'seats_available',
};

const NOW_SQL = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`;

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
    const where_ = (condition: string, value: SQLInputValue) => {
      conditions.push(condition);
      params.push(value);
    };

    // LIKE is case-insensitive for ASCII in SQLite; wildcards in user text are escaped.
    if (criteria.name) where_(`name LIKE ? ESCAPE '\\'`, containsPattern(criteria.name));
    if (criteria.venue) where_(`venue LIKE ? ESCAPE '\\'`, containsPattern(criteria.venue));
    if (criteria.category) where_('category = ?', criteria.category);
    if (criteria.startsFrom) where_('starts_at >= ?', criteria.startsFrom.toISOString());
    if (criteria.startsTo) where_('starts_at <= ?', criteria.startsTo.toISOString());
    if (criteria.minPriceCents !== undefined) where_('price_cents >= ?', criteria.minPriceCents);
    if (criteria.maxPriceCents !== undefined) where_('price_cents <= ?', criteria.maxPriceCents);

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${where} ORDER BY starts_at ASC, id ASC`)
      .all(...params) as unknown as EventRow[];
    return rows.map(toEvent);
  }

  update(id: number, changes: Partial<EventDetails>): Event | undefined {
    const fields = (Object.keys(changes) as (keyof EventDetails)[]).filter(
      (field) => changes[field] !== undefined,
    );
    const assignments = [...fields.map((field) => `${COLUMN_BY_FIELD[field]} = ?`), `updated_at = ${NOW_SQL}`];
    const values = fields.map((field) => toSqlValue(changes[field]!));

    try {
      const result = this.db
        .prepare(`UPDATE events SET ${assignments.join(', ')} WHERE id = ?`)
        .run(...values, id);
      return result.changes === 0 ? undefined : this.findById(id);
    } catch (error) {
      if (isUniqueConstraintError(error) && changes.code) {
        throw new ConflictError(duplicateCodeMessage(changes.code));
      }
      throw error;
    }
  }

  delete(id: number): boolean {
    return this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes > 0;
  }
}

/** `%text%` with LIKE's own wildcards (`%`, `_`) and the escape char escaped. */
function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function toSqlValue(value: EventDetails[keyof EventDetails]): SQLInputValue {
  return value instanceof Date ? value.toISOString() : value;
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
