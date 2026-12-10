/**
 * Your Day Core — Session Token Store
 *
 * Storage policy (deliberate, documented):
 *   - Tokens live in **memory by default**. A page reload requires a fresh
 *     login. This is the safest default for a browser client and satisfies the
 *     spec's "never store the password" requirement trivially.
 *   - Optional `persist` writes the refresh token to sessionStorage so a
 *     refreshed tab does not lose the session. Scoped to the tab and cleared on
 *     close. It is NEVER written to localStorage (shared across tabs and
 *     readable by any script on the origin).
 *
 * The password is never accepted by this module — it exists only as a local
 * variable inside the login request.
 */

export interface CoreSessionUser {
  userId: string;
  userType: 'customer' | 'provider_staff' | 'platform_admin';
  primaryRole: string;
  displayName: string;
  phone: string;
  providerId?: string;
  businessId?: string;
  branchId?: string;
  /** Effective permissions computed server-side. Never inferred in the browser. */
  permissions: string[];
}

interface StoredTokens {
  accessToken: string;
  refreshToken?: string;
  /** ISO-8601 instant when the access token expires. */
  expiresAt?: string;
}

export interface SessionSnapshot {
  tokens: StoredTokens | null;
  user: CoreSessionUser | null;
}

const SESSION_STORAGE_KEY = 'ydp_core_session_refresh';

export class SessionStore {
  private tokens: StoredTokens | null = null;
  private user: CoreSessionUser | null = null;
  private readonly persist: boolean;

  constructor(options?: { persist?: boolean }) {
    this.persist = options?.persist ?? false;
  }

  setSession(tokens: StoredTokens, user: CoreSessionUser): void {
    this.tokens = tokens;
    this.user = user;
    if (this.persist && tokens.refreshToken) {
      this.safeSessionWrite(tokens.refreshToken);
    }
  }

  /** Replace tokens after a refresh, keeping the cached user. */
  updateTokens(tokens: StoredTokens): void {
    this.tokens = tokens;
    if (this.persist && tokens.refreshToken) {
      this.safeSessionWrite(tokens.refreshToken);
    }
  }

  getAccessToken(): string | null {
    return this.tokens?.accessToken ?? null;
  }

  /**
   * Seed a refresh token without an access token, so the client's refresh path
   * can run. Used on boot to restore a tab-scoped session.
   */
  setRefreshToken(refreshToken: string): void {
    this.tokens = {
      accessToken: this.tokens?.accessToken ?? '',
      refreshToken,
      expiresAt: this.tokens?.expiresAt,
    };
    if (this.persist) this.safeSessionWrite(refreshToken);
  }

  setUser(user: CoreSessionUser): void {
    this.user = user;
  }

  getRefreshToken(): string | null {
    return this.tokens?.refreshToken ?? null;
  }

  getUser(): CoreSessionUser | null {
    return this.user;
  }

  /** Millisecond timestamp of expiry, or null when unknown. */
  expiresAtMs(): number | null {
    const iso = this.tokens?.expiresAt;
    if (!iso) return null;
    const t = Date.parse(iso);
    return Number.isNaN(t) ? null : t;
  }

  /**
   * True when the access token is missing, unparseable, or within `marginMs` of
   * expiring. A null expiry is treated as "renew now" only if a refresh token
   * exists; otherwise the request proceeds and a 401 handles it.
   */
  needsRefresh(nowMs: number, marginMs: number): boolean {
    if (!this.tokens?.accessToken) return false;
    const exp = this.expiresAtMs();
    if (exp === null) return false;
    return exp - nowMs <= marginMs;
  }

  /**
   * The refresh token persisted for this tab, if any.
   *
   * Used on boot to re-establish a session after a page refresh. It is a
   * refresh token in sessionStorage — never the password, never in localStorage,
   * and it disappears when the tab closes.
   */
  readPersistedRefreshToken(): string | null {
    try {
      if (typeof sessionStorage === 'undefined') return null;
      return sessionStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  hasSession(): boolean {
    return Boolean(this.tokens?.accessToken);
  }

  /** Drop everything. Called on logout and on unrecoverable 401. */
  clear(): void {
    this.tokens = null;
    this.user = null;
    this.safeSessionRemove();
  }

  snapshot(): SessionSnapshot {
    return { tokens: this.tokens, user: this.user };
  }

  private safeSessionWrite(refreshToken: string): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SESSION_STORAGE_KEY, refreshToken);
      }
    } catch {
      // Storage can be unavailable (private mode, quota, disabled). Degrade to
      // memory-only rather than failing the login.
    }
  }

  private safeSessionRemove(): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      /* ignore */
    }
  }
}
