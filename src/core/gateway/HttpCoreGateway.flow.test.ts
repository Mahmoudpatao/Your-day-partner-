/** End-to-end contract walk against a stub Core that behaves like the recorded fixture. */
import { describe, expect, it } from 'vitest';
import { CoreHttpClient } from '../http/CoreHttpClient';
import { SessionStore } from '../http/sessionStore';
import { resolveCoreConfig } from '../http/config';
import { HttpCoreGateway } from './HttpCoreGateway';
import { createFakeFetch, jsonResponse, TEST_BASE_URL, type RecordedRequest } from '../http/testUtils';
import {
  SESSION_PROFILE, BOOKINGS_PAGE, PAYMENTS_PAGE, CUSTOMERS_PAGE,
} from '../http/__fixtures__/coreResponses';

const FUTURE = new Date(Date.now() + 3_600_000).toISOString();

function setup() {
  const log: RecordedRequest[] = [];
  const { fetchImpl, requests } = createFakeFetch([
    // 1. resolved session
    () => jsonResponse({ body: SESSION_PROFILE }),
    // 2. create private customer
    () => jsonResponse({ status: 201, body: CUSTOMERS_PAGE.items[0] }),
    // 3. create booking — reject any money field like Core would
    (r) => {
      const b = r.body as Record<string, unknown>;
      if (b.totalAmount !== undefined || b.depositAmount !== undefined || b.serviceIds !== undefined) {
        return jsonResponse({ status: 400, body: { code: 'invalid_request', details: { errors: [{ path: 'body', message: 'additional properties' }] } } });
      }
      if (!Array.isArray(b.items) || !(b.items as any[])[0]?.listingId) {
        return jsonResponse({ status: 400, body: { code: 'invalid_request', details: { errors: [{ path: 'items', message: 'required' }] } } });
      }
      return jsonResponse({ status: 201, body: BOOKINGS_PAGE.items[0] });
    },
    // 4. cash payment
    () => jsonResponse({ status: 201, body: PAYMENTS_PAGE.items[0] }),
    // 5. list payments afterwards
    () => jsonResponse({ body: PAYMENTS_PAGE }),
  ]);
  const session = new SessionStore();
  const client = new CoreHttpClient({
    config: resolveCoreConfig({ mode: 'http', baseUrl: TEST_BASE_URL }), session, fetchImpl,
  });
  session.setSession({ accessToken: 't', refreshToken: 'r', expiresAt: FUTURE }, SESSION_PROFILE as never);
  return { gw: new HttpCoreGateway({ http: client, session }), requests, log };
}

describe('flow: session → customer → booking → cash → payments', () => {
  it('completes the whole screen walk with no rejected field', async () => {
    const { gw, requests } = setup();

    // 1. page refresh keeps the session (flat profile)
    const session = await gw.getCurrentSession();
    expect(session?.userId).toBe(SESSION_PROFILE.userId);

    // 2. the private customer needed for a PRIVATE booking
    const customer = await gw.savePrivateCustomer(
      { phone: '+20 108 435 4095', name: 'عميل مراجعة' } as never, 'idem-cust'
    );
    expect(customer.id).toBeTruthy();
    expect((requests[1].body as any).phone).toBe('+201084354095');

    // 3. booking referencing that customer
    const booking = await gw.createBooking({
      businessId: SESSION_PROFILE.businessId,
      customerId: customer.id,
      eventDate: '2027-05-04',
      serviceIds: ['55555555-5555-5555-5555-555555555555'],
      source: 'PRIVATE',
    } as never, 'idem-bk');
    expect(booking.id).toBe(BOOKINGS_PAGE.items[0].id);

    // 4. cash payment against it
    const payment = await gw.recordCashReceived(booking.id, 100000, 'دفعة نقدية', 'idem-pay');
    expect(payment.amount).toBe(1000);

    // 5. it appears in the payments list
    const list = await gw.getPayments();
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(PAYMENTS_PAGE.items[0].id);

    // Every request carried an idempotency key on mutations.
    const mutations = requests.filter((r) => r.method === 'POST');
    expect(mutations.length).toBe(3);
    for (const m of mutations) expect(m.headers['idempotency-key']).toBeTruthy();

    // No request body ever contained a financial number the browser computed.
    for (const r of requests) {
      const s = JSON.stringify(r.body ?? {});
      expect(s).not.toMatch(/totalAmount|depositAmount|commission/);
    }
  });
});
