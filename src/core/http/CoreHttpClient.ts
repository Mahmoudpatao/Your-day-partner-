/**
 * Your Day Core — HTTP Transport
 *
 * Responsibilities, and nothing else:
 *   - attach `authorization` and `idempotency-key`
 *   - 15s timeout via AbortController
 *   - proactive refresh when the access token is close to expiry
 *   - single reactive refresh + retry on 401, **reusing the same idempotency key**
 *   - map every failure through errorMapper so callers never see raw errors
 *
 * Explicit non-responsibilities: no business logic, no local caching, no
 * fallback to local data (that would fabricate Core state).
 */

import { CoreError } from './errors';
import { errorMapper } from './errorMapper';
import type { CoreClientConfig } from './config';
import type { SessionStore } from './sessionStore';

export interface RequestOptions {
  /** Explicit key for operations that must be replay-safe across retries. */
  idempotencyKey?: string;
  /** Suppress proactive/reactive refresh (used by auth endpoints themselves). */
  skipAuth?: boolean;
  /** Suppress the automatic retry after a successful refresh. */
  skipRetry?: boolean;
}

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface CoreHttpClientDeps {
  config: CoreClientConfig;
  session: SessionStore;
  /** Injected for tests. Defaults to globalThis.fetch. */
  fetchImpl?: typeof fetch;
  /** Cancellation hook invoked when the session is unrecoverable. */
  onSessionExpired?: () => void;
  /** Clock seam for tests. */
  now?: () => number;
}

interface InternalRequest {
  method: HttpMethod;
  path: string;
  body?: unknown;
  options?: RequestOptions;
  /** Set on the retry pass so we never loop. */
  isRetry?: boolean;
}

export class CoreHttpClient {
  private readonly config: CoreClientConfig;
  private readonly session: SessionStore;
  private readonly fetchImpl: typeof fetch;
  private readonly onSessionExpired?: () => void;
  private readonly now: () => number;
  private refreshInFlight: Promise<boolean> | null = null;

  constructor(deps: CoreHttpClientDeps) {
    this.config = deps.config;
    this.session = deps.session;
    this.fetchImpl = deps.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.onSessionExpired = deps.onSessionExpired;
    this.now = deps.now ?? (() => Date.now());
  }

  // -------------------------------------------------------------------
  // Public verbs. Each mutating verb REQUIRES an idempotency key.
  // -------------------------------------------------------------------

  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.send<T>({ method: 'GET', path, options });
  }

  async post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.send<T>({ method: 'POST', path, body, options });
  }

  async patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.send<T>({ method: 'PATCH', path, body, options });
  }

  async delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.send<T>({ method: 'DELETE', path, options });
  }

  // -------------------------------------------------------------------
  // Core send loop
  // -------------------------------------------------------------------

  private async send<T>(req: InternalRequest): Promise<T> {
    // Proactive refresh: avoid a guaranteed 401 when we can see expiry coming.
    if (!req.options?.skipAuth && this.shouldRefreshProactively()) {
      await this.refreshOnce();
    }

    let response: Response;
    try {
      response = await this.dispatch(req);
    } catch (err) {
      // rethrow already-classified errors; classify raw transport failures.
      if (err instanceof CoreError) throw err;
      throw errorMapper.fromNetworkFailure(err);
    }

    // ---- 401: refresh once, then replay the SAME request -------------
    if (response.status === 401 && !req.options?.skipAuth && !req.isRetry && !req.options?.skipRetry) {
      const renewed = await this.refreshOnce();
      if (!renewed) {
        this.handleUnrecoverableSession();
        throw errorMapper.sessionExpired();
      }
      // Retry with `isRetry` set so a second 401 cannot loop. Crucially the
      // idempotencyKey in `req` is untouched: this is the *same* logical
      // operation, so the server must dedupe rather than create a duplicate.
      return this.send<T>({ ...req, isRetry: true });
    }

    if (response.status === 401) {
      // A 401 on an unauthenticated request (login) is a *credential* failure,
      // not an expired session. Map it through the catalog so the server's
      // `invalid_credentials` / `account_locked` entry is honoured. Treating it
      // as session-expiry would tell a user with a wrong password to sign in
      // again — which they just did.
      if (req.options?.skipAuth) {
        const body = await this.readBody(response);
        throw errorMapper.fromHttp({
          status: response.status,
          body,
          requestIdHeader: response.headers?.get?.('x-request-id') ?? null,
        });
      }
      this.handleUnrecoverableSession();
      throw errorMapper.sessionExpired();
    }

    if (!response.ok) {
      const body = await this.readBody(response);
      throw errorMapper.fromHttp({
        status: response.status,
        body,
        requestIdHeader: response.headers?.get?.('x-request-id') ?? null,
      });
    }

    // 204 / empty body -> null (spec: never {}).
    if (response.status === 204) return null as T;

    const body = await this.readBody(response);
    if (body === null || body === undefined || body === '') return null as T;
    return body as T;
  }

  /** Perform one network round-trip with timeout and headers. */
  private async dispatch(req: InternalRequest): Promise<Response> {
    const url = `${this.config.baseUrl}${req.path}`;
    const headers: Record<string, string> = {
      accept: 'application/json',
    };

    if (req.body !== undefined) {
      headers['content-type'] = 'application/json';
    }

    if (!req.options?.skipAuth) {
      const token = this.session.getAccessToken();
      if (token) headers.authorization = `Bearer ${token}`;
    }

    // idempotency-key on every mutating verb (except auth endpoints, which the
    // caller marks with skipAuth and which never pass a key).
    if (this.requiresIdempotencyKey(req.method) && !req.options?.skipAuth) {
      if (!req.options?.idempotencyKey) {
        throw new CoreError({
          code: 'VALIDATION_FAILED',
          behavior: 'fatal',
          messageAr: 'خطأ برمجي: عملية تعديل بدون مفتاح عدم تكرار.',
          details: { path: req.path, method: req.method },
        });
      }
      headers['idempotency-key'] = req.options.idempotencyKey;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const res = await this.fetchImpl(url, {
        method: req.method,
        headers,
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
        signal: controller.signal,
        // Core sets CORS_ORIGINS server-side; the browser must not try to
        // work around it. No credentials mode: we use bearer tokens only.
        credentials: 'omit',
      });
      return res;
    } catch (err) {
      // AbortError => timeout, surfaced as a retryable classified error.
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
        throw errorMapper.fromTimeout(this.config.timeoutMs);
      }
      throw err; // let send() classify as network failure
    } finally {
      clearTimeout(timer);
    }
  }

  private requiresIdempotencyKey(method: HttpMethod): boolean {
    return method === 'POST' || method === 'PATCH' || method === 'DELETE';
  }

  private shouldRefreshProactively(): boolean {
    if (!this.session.hasSession()) return false;
    if (!this.session.getRefreshToken()) return false;
    return this.session.needsRefresh(this.now(), this.config.refreshMarginMs);
  }

  /**
   * Refresh at most once concurrently. Returns false when renewal is
   * impossible (no refresh token) or was rejected by Core.
   */
  private refreshOnce(): Promise<boolean> {
    if (this.refreshInFlight) return this.refreshInFlight;

    this.refreshInFlight = (async () => {
      const refreshToken = this.session.getRefreshToken();
      if (!refreshToken) return false;

      try {
        const res = await this.dispatch({
          method: 'POST',
          path: '/auth/refresh',
          body: { refreshToken },
          options: { skipAuth: true },
        });

        if (!res.ok) return false;

        const payload = (await this.readBody(res)) as {
          accessToken?: string;
          refreshToken?: string;
          expiresAt?: string;
        } | null;

        if (!payload?.accessToken) return false;

        this.session.updateTokens({
          accessToken: payload.accessToken,
          // Rotate: keep the newly issued refresh token when present.
          refreshToken: payload.refreshToken ?? refreshToken,
          expiresAt: payload.expiresAt,
        });
        return true;
      } catch {
        // Any transport failure during refresh is treated as "could not renew".
        return false;
      } finally {
        this.refreshInFlight = null;
      }
    })();

    return this.refreshInFlight;
  }

  private handleUnrecoverableSession(): void {
    this.session.clear();
    this.onSessionExpired?.();
  }

  private async readBody(response: Response): Promise<unknown> {
    // 204 and HEAD have no body; calling .json() would throw.
    if (response.status === 204) return null;
    const text = await response.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      // Non-JSON error page (proxy, gateway). Keep it opaque: the mapper will
      // select a message by status. Returning a marker avoids leaking HTML.
      return { code: null };
    }
  }
}
