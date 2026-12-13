export const ROLES = ['user', 'admin'] as const;
export type Role = (typeof ROLES)[number];

/** A user's public profile – safe to return from the API. */
export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

/** A user together with the secret needed to check their password. */
export interface UserCredentials extends User {
  passwordHash: string;
}

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

/** Persistence port for users; implemented by the SQLite adapter. */
export interface UserRepository {
  /** @throws ConflictError if the email is already taken. */
  create(user: NewUser): User;
  findById(id: number): User | undefined;
  findCredentialsByEmail(email: string): UserCredentials | undefined;
}

export const DUPLICATE_EMAIL_MESSAGE = 'An account with this email already exists';

/** Emails are compared case-insensitively, so they are stored normalised. */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}
