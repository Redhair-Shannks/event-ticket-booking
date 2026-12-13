import { BOOKING_STATUSES } from '../domain/booking.js';
import { EVENT_CATEGORIES } from '../domain/event.js';

const sqlList = (values: readonly string[]) => values.map((value) => `'${value}'`).join(', ');

/**
 * Database schema. Statements are idempotent so they can run on every start.
 * Timestamps are stored as ISO-8601 UTC strings, which sort chronologically.
 * Money is stored in integer cents.
 */
export const SCHEMA = /* sql */ `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS events (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code            TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    name            TEXT    NOT NULL,
    venue           TEXT    NOT NULL,
    category        TEXT    NOT NULL CHECK (category IN (${sqlList(EVENT_CATEGORIES)})),
    starts_at       TEXT    NOT NULL,
    price_cents     INTEGER NOT NULL CHECK (price_cents >= 0),
    seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
    created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events (starts_at);

  CREATE TABLE IF NOT EXISTS bookings (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id           INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_id          INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    tickets           INTEGER NOT NULL CHECK (tickets >= 1),
    unit_price_cents  INTEGER NOT NULL CHECK (unit_price_cents >= 0),
    total_price_cents INTEGER NOT NULL CHECK (total_price_cents = unit_price_cents * tickets),
    status            TEXT    NOT NULL DEFAULT 'confirmed'
                              CHECK (status IN (${sqlList(BOOKING_STATUSES)})),
    booked_at         TEXT    NOT NULL,
    cancelled_at      TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id, booked_at);
  CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings (event_id);
`;
