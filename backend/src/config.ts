/** Runtime settings, read once from the environment at start-up. */
export interface AppConfig {
  port: number;
  /** Path to the SQLite file. `:memory:` is only meant for tests. */
  databaseFile: string;
  jwtSecret: string;
  /** Token lifetime in `ms` notation, e.g. `1d` or `12h`. */
  jwtExpiresIn: string;
  bcryptRounds: number;
  corsOrigin: string;
}

const DEV_ONLY_JWT_SECRET = 'dev-only-secret-change-me';

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const jwtSecret = env.JWT_SECRET ?? DEV_ONLY_JWT_SECRET;
  if (env.NODE_ENV === 'production' && jwtSecret === DEV_ONLY_JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production');
  }

  return {
    port: Number(env.PORT ?? 4000),
    databaseFile: env.DATABASE_FILE ?? './data/app.db',
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '1d',
    bcryptRounds: Number(env.BCRYPT_ROUNDS ?? 10),
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}
