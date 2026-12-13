import bcrypt from 'bcryptjs';
import type { PasswordHasher } from '../domain/auth.js';

export class BcryptPasswordHasher implements PasswordHasher {
  /** @param rounds bcrypt cost factor; 10+ in production, lower only in tests. */
  constructor(private readonly rounds: number) {}

  hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, this.rounds);
  }

  verify(plainText: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plainText, hash);
  }
}
