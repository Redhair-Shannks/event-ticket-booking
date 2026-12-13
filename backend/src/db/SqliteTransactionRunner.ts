import type { TransactionRunner } from '../domain/transactions.js';
import type { Database } from './database.js';

/**
 * SQLite transactions. BEGIN IMMEDIATE takes the write lock up front, so
 * another process sharing the database file can't slip in between our
 * read and write. node:sqlite is synchronous, so within this process the
 * work can't interleave with other requests either.
 */
export class SqliteTransactionRunner implements TransactionRunner {
  constructor(private readonly db: Database) {}

  run<T>(work: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}
