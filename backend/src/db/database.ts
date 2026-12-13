import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA } from './schema.js';

export type Database = DatabaseSync;

const IN_MEMORY = ':memory:';

/**
 * Opens (creating if needed) the SQLite database and applies the schema.
 * Uses Node's built-in `node:sqlite` driver, so no native add-on is required.
 */
export function openDatabase(file: string): Database {
  if (file !== IN_MEMORY) {
    mkdirSync(dirname(file), { recursive: true });
  }

  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  if (file !== IN_MEMORY) {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec(SCHEMA);
  return db;
}

/** SQLite extended result code for a violated UNIQUE constraint. */
const SQLITE_CONSTRAINT_UNIQUE = 2067;

export function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'errcode' in error &&
    error.errcode === SQLITE_CONSTRAINT_UNIQUE
  );
}
