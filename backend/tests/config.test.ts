import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('falls back to sensible local-development defaults', () => {
    const config = loadConfig({});

    expect(config).toMatchObject({
      port: 4000,
      databaseFile: './data/app.db',
      jwtExpiresIn: '1d',
      bcryptRounds: 10,
      corsOrigin: 'http://localhost:5173',
    });
  });

  it('reads overrides from the environment', () => {
    const config = loadConfig({
      PORT: '5050',
      DATABASE_FILE: '/tmp/events.db',
      JWT_SECRET: 'super-secret',
      JWT_EXPIRES_IN: '2h',
      BCRYPT_ROUNDS: '12',
      CORS_ORIGIN: 'https://tickets.example.com',
    });

    expect(config).toEqual({
      port: 5050,
      databaseFile: '/tmp/events.db',
      jwtSecret: 'super-secret',
      jwtExpiresIn: '2h',
      bcryptRounds: 12,
      corsOrigin: 'https://tickets.example.com',
    });
  });

  it('refuses to start in production with the development JWT secret', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow('JWT_SECRET must be set');
  });
});
