import type { PasswordHasher, TokenService } from '../domain/auth.js';
import { ConflictError, UnauthorizedError } from '../domain/errors.js';
import {
  DUPLICATE_EMAIL_MESSAGE,
  normaliseEmail,
  type User,
  type UserRepository,
} from '../domain/user.js';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: User;
  token: string;
}

const INVALID_CREDENTIALS = 'Invalid email or password';

/** Registration and login. New accounts are always ordinary users. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = normaliseEmail(input.email);
    if (this.users.findCredentialsByEmail(email)) {
      throw new ConflictError(DUPLICATE_EMAIL_MESSAGE);
    }

    const passwordHash = await this.hasher.hash(input.password);
    const user = this.users.create({ name: input.name.trim(), email, passwordHash, role: 'user' });
    return this.authenticated(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const credentials = this.users.findCredentialsByEmail(normaliseEmail(input.email));
    const passwordMatches =
      credentials !== undefined && (await this.hasher.verify(input.password, credentials.passwordHash));

    // Same message for unknown email and wrong password, so accounts can't be probed.
    if (!credentials || !passwordMatches) {
      throw new UnauthorizedError(INVALID_CREDENTIALS);
    }

    const { passwordHash: _secret, ...user } = credentials;
    return this.authenticated(user);
  }

  private authenticated(user: User): AuthResult {
    return { user, token: this.tokens.issue({ userId: user.id, role: user.role }) };
  }
}
