import { describe, expect, it } from 'vitest';
import { openDatabase } from '../../src/db/database.js';
import { ConflictError } from '../../src/domain/errors.js';
import { SqliteUserRepository } from '../../src/repositories/SqliteUserRepository.js';

describe('SqliteUserRepository', () => {
  const newUser = { name: 'Bob', email: 'bob@example.com', passwordHash: 'hash', role: 'user' as const };

  it('turns a duplicate email at the database level into a ConflictError', () => {
    // Guards against two registrations racing past the service-level check.
    const users = new SqliteUserRepository(openDatabase(':memory:'));
    users.create(newUser);

    expect(() => users.create({ ...newUser, email: 'BOB@example.com' })).toThrow(ConflictError);
  });

  it('returns undefined for an unknown user', () => {
    const users = new SqliteUserRepository(openDatabase(':memory:'));

    expect(users.findById(42)).toBeUndefined();
    expect(users.findCredentialsByEmail('nobody@example.com')).toBeUndefined();
  });
});
