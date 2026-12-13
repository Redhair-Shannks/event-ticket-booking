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
    const filter = buildSearchFilter(criteria);
    const rows = this.db
      .prepare(`SELECT * FROM events ${filter.whereClause} ORDER BY starts_at ASC, id ASC`)
      .all(...filter.params) as unknown as EventRow[];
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

  reserveSeats(id: number, count: number): boolean {
    // The WHERE guard makes check-and-decrement a single atomic statement.
    const result = this.db
      .prepare(
        `UPDATE events SET seats_available = seats_available - ?, updated_at = ${NOW_SQL}
         WHERE id = ? AND seats_available >= ?`,
      )
      .run(count, id, count);
    return result.changes === 1;
  }

  addSeats(id: number, count: number): Event | undefined {
    const result = this.db
      .prepare(
        `UPDATE events SET seats_available = seats_available + ?, updated_at = ${NOW_SQL}
         WHERE id = ?`,
      )
      .run(count, id);
    return result.changes === 0 ? undefined : this.findById(id);
  }
}

interface SqlFilter {
  whereClause: string;
  params: SQLInputValue[];
}

/** Translates search criteria into a parameterised WHERE clause. */
function buildSearchFilter(criteria: EventSearchCriteria): SqlFilter {
  const conditions: [sql: string, param: SQLInputValue][] = [];

  // LIKE is case-insensitive for ASCII in SQLite; wildcards in user text are escaped.
  if (criteria.name) conditions.push([`name LIKE ? ESCAPE '\\'`, containsPattern(criteria.name)]);
  if (criteria.venue) conditions.push([`venue LIKE ? ESCAPE '\\'`, containsPattern(criteria.venue)]);
  if (criteria.category) conditions.push(['category = ?', criteria.category]);
  if (criteria.startsFrom) conditions.push(['starts_at >= ?', criteria.startsFrom.toISOString()]);
  if (criteria.startsTo) conditions.push(['starts_at <= ?', criteria.startsTo.toISOString()]);
  if (criteria.minPriceCents !== undefined) {
    conditions.push(['price_cents >= ?', criteria.minPriceCents]);
  }
  if (criteria.maxPriceCents !== undefined) {
    conditions.push(['price_cents <= ?', criteria.maxPriceCents]);
  }

  return {
    whereClause:
      conditions.length > 0 ? `WHERE ${conditions.map(([sql]) => sql).join(' AND ')}` : '',
    params: conditions.map(([, param]) => param),
  };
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
