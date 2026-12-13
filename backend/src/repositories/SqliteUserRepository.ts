import { isUniqueConstraintError, type Database } from '../db/database.js';
import { ConflictError } from '../domain/errors.js';
import {
  DUPLICATE_EMAIL_MESSAGE,
  type NewUser,
  type Role,
  type User,
  type UserCredentials,
  type UserRepository,
} from '../domain/user.js';

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  password_hash: string;
}

export class SqliteUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  create(user: NewUser): User {
    try {
      const result = this.db
        .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
        .run(user.name, user.email, user.passwordHash, user.role);
      return this.findById(Number(result.lastInsertRowid))!;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictError(DUPLICATE_EMAIL_MESSAGE);
      }
      throw error;
    }
  }

  findById(id: number): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row && toUser(row);
  }

  findCredentialsByEmail(email: string): UserCredentials | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | UserRow
      | undefined;
    return row && { ...toUser(row), passwordHash: row.password_hash };
  }
}

function toUser(row: UserRow): User {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}
