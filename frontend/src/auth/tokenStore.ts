const STORAGE_KEY = 'encore.token';

/** Fired on `window` when the API rejects our token (expired or revoked). */
export const SESSION_EXPIRED_EVENT = 'encore:session-expired';

/** Persists the access token across page reloads. */
export const tokenStore = {
  get(): string | null {
    return localStorage.getItem(STORAGE_KEY);
  },
  set(token: string): void {
    localStorage.setItem(STORAGE_KEY, token);
  },
  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  },
};
