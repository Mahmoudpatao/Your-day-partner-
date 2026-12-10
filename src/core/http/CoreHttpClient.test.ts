/**
 * Integration-spec test suite — CoreHttpClient + HttpCoreGateway.
 *
 * Covers the nine required scenarios plus the session/permission behaviour that
 * must not be inferred client-side.
 */

import { describe, it, expect, vi } from 'vitest';
import { CoreHttpClient } from './CoreHttpClient';
import { SessionStore } from './sessionStore';
import { resolveCoreConfig } from './config';
import { CoreError, CoreNotImplementedError } from './errors';
import { HttpCoreGateway } from '../gateway/HttpCoreGateway';
import { createFakeFetch, jsonResponse, TEST_BASE_URL, type RecordedRequest } from './testUtils';

const USER = {
  userId: 'u1',
  userType: 'provider_staff' as const,
  primaryRole: 'owner',
  displayName: 'Owner',
  phone: '+201000000000',
  providerId: 'p1',
  businessId: 'b1',
  branchId: 'br1',
  permissions: ['manage_bookings', 'view_reports'],
};

function makeClient(handlers: Array<(r: RecordedRequest) => Response | Promise<Response>>, opts?: {
  now?: () => number;
}) {
  const { fetchImpl, requests } = createFakeFetch(handlers);
  const session = new SessionStore();
  const config = resolveCoreConfig({ mode: 'http', baseUrl: TEST_BASE_URL });
  const client = new CoreHttpClient({ config, session, fetchImpl, now: opts?.now });
  return { client, session, requests, config };
}

function seeded(handlers: Parameters<typeof makeClient>[0]) {
  const ctx = makeClient(handlers);
  ctx.session.setSession(
    { accessToken: 'tok-1', refreshToken: 'ref-1', expiresAt: new Date(Date.now() + 3_600_000).toISOString() },
    USER
  );
  return ctx;
}

// ---------------------------------------------------------------- 1
describe('1. getOrders sends authorization and returns a list', () => {
  it('attaches the bearer token and parses the array', async () => {
    const { client, requests } = seeded([
      () => jsonResponse({ body: [{ id: 'bk1', status: 'SUBMITTED' }] }),
    ]);

    const orders = await client.get<Array<{ id: string }>>('/bookings');

    expect(orders).toHaveLength(1);
    expect(orders[0].id).toBe('bk1');
    expect(requests[0].headers.authorization).toBe('Bearer tok-1');
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/bookings`);
  });
});

// ---------------------------------------------------------------- 2
describe('2. acceptOrder sends idempotency-key and 204 yields null', () => {
  it('includes the key and maps 204 to null', async () => {
    const { client, requests } = seeded([() => jsonResponse({ status: 204 })]);

    const result = await client.post('/bookings/bk1/accept', undefined, { idempotencyKey: 'key-1' });

    expect(result).toBeNull();
    expect(requests[0].headers['idempotency-key']).toBe('key-1');
    expect(requests[0].method).toBe('POST');
  });

  it('refuses a mutating request with no idempotency key', async () => {
    const { client } = seeded([]);
    await expect(client.post('/bookings/bk1/accept')).rejects.toBeInstanceOf(CoreError);
  });
});

// ---------------------------------------------------------------- 3
describe('3. 401 refreshes once and replays the SAME key', () => {
  it('retries with an unchanged idempotency key', async () => {
    const { client, requests } = seeded([
      () => jsonResponse({ status: 401, body: { code: 'token_expired' } }),
      () => jsonResponse({ body: { accessToken: 'tok-2', refreshToken: 'ref-2', expiresAt: new Date(Date.now() + 3_600_000).toISOString() } }),
      () => jsonResponse({ body: { id: 'bk1' } }),
    ]);

    const booking = await client.post<{ id: string }>('/bookings', { a: 1 }, { idempotencyKey: 'same-key' });

    expect(booking.id).toBe('bk1');
    expect(requests).toHaveLength(3);
    // request 0 = original, 1 = refresh, 2 = replay
    expect(requests[1].url).toBe(`${TEST_BASE_URL}/auth/refresh`);
    expect(requests[2].headers['idempotency-key']).toBe('same-key');
    expect(requests[2].headers.authorization).toBe('Bearer tok-2');
  });
});

// ---------------------------------------------------------------- 4
describe('4. a second 401 clears the session and raises session-expired', () => {
  it('does not loop and clears tokens', async () => {
    const { client, session } = seeded([
      () => jsonResponse({ status: 401, body: { code: 'token_expired' } }),
      () => jsonResponse({ body: { accessToken: 'tok-2', refreshToken: 'ref-2' } }),
      () => jsonResponse({ status: 401, body: { code: 'unauthorized' } }),
    ]);

    const err = await client.post('/bookings', {}, { idempotencyKey: 'k' }).catch((e) => e);

    expect(err).toBeInstanceOf(CoreError);
    expect((err as CoreError).code).toBe('AUTH_SESSION_EXPIRED');
    expect((err as CoreError).behavior).toBe('reauth');
    expect(session.hasSession()).toBe(false);
  });

  it('calls the onSessionExpired hook exactly once', async () => {
    const onExpired = vi.fn();
    const { fetchImpl } = createFakeFetch([
      () => jsonResponse({ status: 401 }),
      () => jsonResponse({ status: 401 }),
    ]);
    const session = new SessionStore();
    session.setSession({ accessToken: 't', refreshToken: 'r' }, USER);
    const client = new CoreHttpClient({
      config: resolveCoreConfig({ mode: 'http', baseUrl: TEST_BASE_URL }),
      session,
      fetchImpl,
      onSessionExpired: onExpired,
    });

    await client.get('/bookings').catch(() => undefined);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------- 5
describe('5. 409 maps to reload_availability with Arabic copy', () => {
  it('uses the catalog message, not server text', async () => {
    const { client } = seeded([
      () => jsonResponse({
        status: 409,
        body: { code: 'slot_taken', messageEn: 'SLOT TAKEN RAW SERVER TEXT' },
      }),
    ]);

    const err = (await client.post('/availability/query', {}, { idempotencyKey: 'k' }).catch((e) => e)) as CoreError;

    expect(err.behavior).toBe('reload_availability');
    expect(err.code).toBe('SLOT_CONFLICT');
    expect(err.messageAr).toContain('لم يعد متاحًا');
    expect(err.messageAr).not.toContain('RAW SERVER TEXT');
  });
});

// ---------------------------------------------------------------- 6
describe('6. 5xx retries with the same key; 4xx is inline', () => {
  it('marks 500 as retryable', async () => {
    const { client } = seeded([() => jsonResponse({ status: 500, body: { code: 'internal_error' } })]);
    const err = (await client.get('/bookings').catch((e) => e)) as CoreError;
    expect(err.behavior).toBe('retry_same_key');
    expect(err.retryable).toBe(true);
  });

  it('marks 422 as inline_field and non-retryable', async () => {
    const { client } = seeded([() => jsonResponse({ status: 422, body: { code: 'validation_failed' } })]);
    const err = (await client.post('/bookings', {}, { idempotencyKey: 'k' }).catch((e) => e)) as CoreError;
    expect(err.behavior).toBe('inline_field');
    expect(err.retryable).toBe(false);
  });
});

// ---------------------------------------------------------------- 7
describe('7. network failure is classified, not rethrown raw', () => {
  it('rethrows a retryable CoreError', async () => {
    const { client } = seeded([
      () => {
        throw new TypeError('Failed to fetch');
      },
    ]);

    const err = (await client.get('/bookings').catch((e) => e)) as CoreError;
    expect(err).toBeInstanceOf(CoreError);
    expect(err.code).toBe('NETWORK_ERROR');
    expect(err.retryable).toBe(true);
    expect(err.behavior).toBe('retry_same_key');
  });

  it('classifies an abort as a timeout', async () => {
    const { client } = makeClient([
      () => {
        const e = new Error('aborted');
        e.name = 'AbortError';
        throw e;
      },
    ]);
    const err = (await client.get('/bookings').catch((e) => e)) as CoreError;
    expect(err.code).toBe('TIMEOUT');
    expect(err.retryable).toBe(true);
  });
});

// ---------------------------------------------------------------- 8
describe('8. http mode without a base URL throws at startup', () => {
  it('raises CoreConfigError from resolveCoreConfig', () => {
    expect(() => resolveCoreConfig({ mode: 'http' })).toThrow(/VITE_CORE_BASE_URL/);
  });

  it('rejects a non-http base URL', () => {
    expect(() => resolveCoreConfig({ mode: 'http', baseUrl: 'core.local' })).toThrow(/http/);
  });

  it('accepts local mode with no base URL', () => {
    const cfg = resolveCoreConfig({ mode: 'local' });
    expect(cfg.mode).toBe('local');
  });

  it('rejects an unknown mode', () => {
    expect(() => resolveCoreConfig({ mode: 'cloud' })).toThrow(/غير صالحة/);
  });
});

// ---------------------------------------------------------------- 9
describe('9. the six methods are wired to Core (superseded NOT_IMPLEMENTED)', () => {
  // Previously these threw CoreNotImplementedError. Core now exposes the
  // endpoints, so they must issue a request. Detailed body/route assertions
  // live in src/core/gateway/HttpCoreGateway.test.ts; this checks the wiring.
  function build() {
    const { client, session, requests } = seeded([]);
    return { gw: new HttpCoreGateway({ http: client, session }), requests };
  }

  it.each([
    ['getInvoices', (gw: HttpCoreGateway) => gw.getInvoices()],
    ['getPayments', (gw: HttpCoreGateway) => gw.getPayments()],
    ['getCustomerProjection', (gw: HttpCoreGateway) => gw.getCustomerProjection('bk1')],
    ['getPrivateCustomers', (gw: HttpCoreGateway) => gw.getPrivateCustomers('p1')],
    ['getPrivateCustomerById', (gw: HttpCoreGateway) => gw.getPrivateCustomerById('c1')],
    ['savePrivateCustomer', (gw: HttpCoreGateway) => gw.savePrivateCustomer({} as never, 'k')],
  ])('%s issues a request instead of throwing', async (_name, call) => {
    const { gw, requests } = build();
    // No handler is queued, so the fake fetch throws; the point is that a
    // request was attempted at all (previously zero requests and a hard throw).
    const err = await call(gw).catch((e) => e);
    expect(err).not.toBeInstanceOf(CoreNotImplementedError);
    expect(requests.length).toBeGreaterThan(0);
  });
});

// ------------------------------------------------- extra gateway coverage
describe('gateway: permissions are read from Core, never inferred', () => {
  it('grants only what Core returned', async () => {
    const { client, session } = seeded([]);
    const gw = new HttpCoreGateway({ http: client, session });

    expect(await gw.checkPermission('manage_bookings')).toBe(true);
    expect(await gw.checkPermission('manage_settings')).toBe(false);
  });

  it('returns false with no session', async () => {
    const { client } = makeClient([]);
    const gw = new HttpCoreGateway({ http: client, session: new SessionStore() });
    expect(await gw.checkPermission('manage_bookings')).toBe(false);
  });
});

describe('gateway: login stores the session and never leaks the password', () => {
  it('posts identifier + password once and keeps them out of headers', async () => {
    const { client, session, requests } = makeClient([
      () => jsonResponse({ body: { accessToken: 'a1', refreshToken: 'r1', user: USER } }),
    ]);
    const gw = new HttpCoreGateway({ http: client, session });

    await gw.loginStaff('owner@yourday.test', 'Secret#123');

    expect(requests[0].url).toBe(`${TEST_BASE_URL}/auth/staff/login`);
    expect(requests[0].body).toEqual({ identifier: 'owner@yourday.test', password: 'Secret#123' });
    // Password must never appear in a header or the URL.
    expect(JSON.stringify(requests[0].headers)).not.toContain('Secret#123');
    expect(requests[0].url).not.toContain('Secret');
    expect(session.getAccessToken()).toBe('a1');
  });

  it('maps 429 account_locked to the catalog message', async () => {
    const { client, session } = makeClient([
      () => jsonResponse({ status: 429, body: { code: 'account_locked' } }),
    ]);
    const gw = new HttpCoreGateway({ http: client, session });

    const err = (await gw.loginStaff('x@y.z', 'bad').catch((e) => e)) as CoreError;
    expect(err.code).toBe('ACCOUNT_LOCKED');
    expect(err.messageAr).toContain('قفل');
  });
});

describe('client: proactive refresh near expiry', () => {
  it('refreshes before sending when within the margin', async () => {
    const now = Date.now();
    const { client, requests } = makeClient(
      [
        () => jsonResponse({ body: { accessToken: 'tok-new', refreshToken: 'ref-new' } }),
        () => jsonResponse({ body: [] }),
      ],
      { now: () => now }
    );
    // token expires in 30s, margin is 60s -> must refresh first
    const session = new SessionStore();
    session.setSession(
      { accessToken: 'tok-old', refreshToken: 'ref-old', expiresAt: new Date(now + 30_000).toISOString() },
      USER
    );
    const cfg = resolveCoreConfig({ mode: 'http', baseUrl: TEST_BASE_URL });
    const c2 = new CoreHttpClient({ config: cfg, session, fetchImpl: (client as never as { fetchImpl: typeof fetch }).fetchImpl, now: () => now });

    await c2.get('/bookings');

    expect(requests[0].url).toBe(`${TEST_BASE_URL}/auth/refresh`);
    expect(requests[1].headers.authorization).toBe('Bearer tok-new');
  });
});

// ------------------------------------------------- regression: login 401
describe('regression: a 401 on login is a credential failure, not session expiry', () => {
  it('surfaces the catalog credential message and does NOT say "session expired"', async () => {
    const { client, session } = makeClient([
      () => jsonResponse({ status: 401, body: { code: 'invalid_credentials', messageEn: 'RAW' } }),
    ]);
    const gw = new HttpCoreGateway({ http: client, session });

    const err = (await gw.loginStaff('a@b.c', 'wrong').catch((e) => e)) as CoreError;

    expect(err.code).toBe('AUTH_INVALID_CREDENTIALS');
    expect(err.behavior).toBe('inline_field');
    expect(err.messageAr).toContain('بيانات الدخول');
    expect(err.messageAr).not.toContain('انتهت الجلسة');
    expect(err.messageAr).not.toContain('RAW');
    // A failed login must not attempt a refresh (there is nothing to refresh).
    expect(session.hasSession()).toBe(false);
  });
});
