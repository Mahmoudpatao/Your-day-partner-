/**
 * The acceptance criterion that matters: a write must survive a page reload.
 *
 * This models a stateful Core (writes mutate the server's list) and asserts the
 * storage snapshot a freshly-loaded screen would read contains the record —
 * which is exactly what failed before: Core held the booking, storage did not.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { CoreHttpClient } from '../http/CoreHttpClient';
import { SessionStore } from '../http/sessionStore';
import { resolveCoreConfig } from '../http/config';
import { HttpCoreGateway } from './HttpCoreGateway';
import { TEST_BASE_URL } from '../http/testUtils';
import { SESSION_PROFILE, BOOKINGS_PAGE, PAYMENTS_PAGE } from '../http/__fixtures__/coreResponses';
import { syncFromCore } from '../sync/coreDataSync';
import * as indexModule from '../index';
import * as configModule from '../http/config';
import { storage } from '../../services/storage';

const FUTURE = new Date(Date.now() + 3_600_000).toISOString();

/** A tiny in-memory Core that routes by method+path and mutates state. */
function statefulCore() {
  const state = {
    bookings: [] as Array<Record<string, unknown>>,
    payments: [] as Array<Record<string, unknown>>,
  };

  /**
   * A routing fake fetch. `createFakeFetch` in testUtils is a sequential queue,
   * which cannot express "GET /bookings returns whatever was just created", so
   * this test brings its own router.
   */
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;

    const json = (status: number, payload: unknown) =>
      ({
        ok: status < 400,
        status,
        headers: new Headers({ 'content-type': 'application/json' }),
        text: async () => JSON.stringify(payload),
        json: async () => payload,
      }) as unknown as Response;

    if (method === 'POST' && url.endsWith('/bookings')) {
      const created = { ...BOOKINGS_PAGE.items[0], id: 'srv-bk-1', bookingNumber: 'YD-000042' };
      state.bookings.push(created as never);
      return json(201, created);
    }
    if (method === 'GET' && url.includes('/bookings?')) {
      return json(200, { items: state.bookings, nextCursor: null });
    }
    if (method === 'POST' && url.endsWith('/payments/manual')) {
      const created = { ...PAYMENTS_PAGE.items[0], id: 'srv-pay-1' };
      state.payments.push(created as never);
      return json(201, created);
    }
    if (method === 'GET' && url.includes('/payments?')) {
      return json(200, { items: state.payments, nextCursor: null });
    }
    if (method === 'GET' && url.includes('/invoices?')) {
      return json(200, { items: [], nextCursor: null });
    }
    // syncFromCore also pulls Core's customers into the snapshot.
    if (method === 'GET' && url.includes('/customers?')) {
      return json(200, { items: [], nextCursor: null });
    }
    return json(404, { code: 'not_found' });
  }) as typeof fetch;

  return {
    state,
    fetchImpl,
    addBooking(b: Record<string, unknown>) {
      state.bookings.push(b);
    },
  };
}

function build(fetchImpl: typeof fetch) {
  const session = new SessionStore();
  const client = new CoreHttpClient({
    config: resolveCoreConfig({ mode: 'http', baseUrl: TEST_BASE_URL }),
    session,
    fetchImpl,
  });
  session.setSession(
    { accessToken: 'tok', refreshToken: 'ref', expiresAt: FUTURE },
    SESSION_PROFILE as never
  );
  return { gw: new HttpCoreGateway({ http: client, session }), session };
}

describe('a write survives a reload', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('create booking → Core holds it → sync → storage shows it → "reload" reads it', async () => {
    const core = statefulCore();

    // GET /bookings?…

    const { gw } = build(core.fetchImpl);

    const created = await gw.createBooking(
      {
        businessId: SESSION_PROFILE.businessId,
        customerId: 'cust-1',
        eventDate: '2027-05-04',
        serviceIds: ['listing-1'],
        source: 'PRIVATE',
      } as never,
      'idem-1'
    );
    expect(created.bookingNumber).toBe('YD-000042');

    // Screen syncs after the write.
    vi.spyOn(configModule, 'isHttpMode').mockReturnValue(true);
    vi.spyOn(indexModule, 'coreGateway', 'get').mockReturnValue(gw as never);
    await syncFromCore();

    // What a reloaded screen reads from storage — the list the user sees.
    const afterReload = storage.getBookings(SESSION_PROFILE.businessId);
    const found = afterReload.find((b) => b.id === 'srv-bk-1');
    expect(found).toBeDefined();
    expect(found?.bookingNumber).toBe('YD-000042');
    expect(found?.status).toBe('confirmed');
  });

  it('records a cash payment and it appears in the payments list', async () => {
    const core = statefulCore();

    const { gw } = build(core.fetchImpl);
    await gw.recordCashReceived('srv-bk-1', 100000, undefined, 'idem-pay');

    vi.spyOn(configModule, 'isHttpMode').mockReturnValue(true);
    vi.spyOn(indexModule, 'coreGateway', 'get').mockReturnValue(gw as never);
    await syncFromCore();

    const payments = storage.getPayments(SESSION_PROFILE.businessId);
    expect(payments.find((p) => p.id === 'srv-pay-1')).toBeDefined();
  });

  it('sync replaces rather than merges — syncing twice does not duplicate', async () => {
    const core = statefulCore();
    core.addBooking({ ...BOOKINGS_PAGE.items[0], id: 'srv-bk-9' } as never);

    const { gw } = build(core.fetchImpl);
    vi.spyOn(configModule, 'isHttpMode').mockReturnValue(true);
    vi.spyOn(indexModule, 'coreGateway', 'get').mockReturnValue(gw as never);

    await syncFromCore();
    await syncFromCore();

    const rows = storage.getBookings(SESSION_PROFILE.businessId).filter((b) => b.id === 'srv-bk-9');
    expect(rows).toHaveLength(1);
  });
});
