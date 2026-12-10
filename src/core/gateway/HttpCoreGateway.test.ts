/**
 * Gateway-level tests against recorded Core fixtures.
 *
 * Purpose: prove the *request bodies* match Core's contract (the 400/404 source
 * in review) and that responses are translated rather than passed through raw.
 */

import { describe, expect, it } from 'vitest';
import { CoreHttpClient } from '../http/CoreHttpClient';
import { SessionStore } from '../http/sessionStore';
import { resolveCoreConfig } from '../http/config';
import { HttpCoreGateway } from './HttpCoreGateway';
import { CoreError } from '../http/errors';
import { createFakeFetch, jsonResponse, TEST_BASE_URL, type RecordedRequest } from '../http/testUtils';
import {
  SESSION_PROFILE,
  LOGIN_RESPONSE,
  BOOKINGS_PAGE,
  PAYMENTS_PAGE,
  INVOICES_PAGE,
  CUSTOMERS_PAGE,
  RESOURCES,
  PRICE_PREVIEW,
  ERROR_PHONE_TAKEN,
} from '../http/__fixtures__/coreResponses';

const FUTURE = new Date(Date.now() + 3_600_000).toISOString();

function build(handlers: Array<(r: RecordedRequest) => Response | Promise<Response>>) {
  const { fetchImpl, requests } = createFakeFetch(handlers);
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
  return { gw: new HttpCoreGateway({ http: client, session }), session, requests };
}

// ---------------------------------------------------------- a) blockers
describe('a) GET /auth/session returns a FLAT profile', () => {
  it('builds a session from a flat body with no `user` wrapper', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: SESSION_PROFILE })]);

    const session = await gw.getCurrentSession();

    expect(session).not.toBeNull();
    expect(session?.userId).toBe(SESSION_PROFILE.userId);
    expect(session?.providerId).toBe(SESSION_PROFILE.providerId);
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/auth/session`);
  });

  it('still accepts the wrapped login shape', async () => {
    const { gw } = build([() => jsonResponse({ body: LOGIN_RESPONSE })]);
    const session = await gw.getCurrentSession();
    expect(session?.userId).toBe(LOGIN_RESPONSE.user.userId);
  });

  it('returns null (not a crash) when unauthenticated', async () => {
    const { fetchImpl } = createFakeFetch([]);
    const session = new SessionStore();
    const client = new CoreHttpClient({
      config: resolveCoreConfig({ mode: 'http', baseUrl: TEST_BASE_URL }),
      session,
      fetchImpl,
    });
    const gw = new HttpCoreGateway({ http: client, session });
    expect(await gw.getCurrentSession()).toBeNull();
  });
});

describe('a) list endpoints are wrapped — must not crash', () => {
  it('getOrders unwraps { items } and maps each booking', async () => {
    const { gw } = build([() => jsonResponse({ body: BOOKINGS_PAGE })]);
    const orders = await gw.getOrders();
    expect(orders).toHaveLength(1);
    expect(orders[0].pricingBreakdown?.grossMinor).toBe(1000000);
  });

  it('getInvoices unwraps and maps', async () => {
    const { gw } = build([() => jsonResponse({ body: INVOICES_PAGE })]);
    const invoices = await gw.getInvoices();
    expect(invoices).toHaveLength(1);
    expect(invoices[0].totalAmount).toBe(10000);
  });

  it('getPayments unwraps and reads amount.amountPiastres', async () => {
    const { gw } = build([() => jsonResponse({ body: PAYMENTS_PAGE })]);
    const payments = await gw.getPayments();
    expect(payments).toHaveLength(1);
    expect(payments[0].amount).toBe(1000);
  });

  it('getPrivateCustomers uses the session businessId, not providerId', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: CUSTOMERS_PAGE })]);
    const list = await gw.getPrivateCustomers('provider-ignored');
    expect(list).toHaveLength(1);
    expect(requests[0].url).toContain(`/businesses/${SESSION_PROFILE.businessId}/customers`);
    expect(requests[0].url).not.toContain('provider-ignored');
  });

  it('sends limit and cursor', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: BOOKINGS_PAGE })]);
    await gw.getOrders({ limit: 500, cursor: 'c1' });
    expect(requests[0].url).toContain('limit=100');
    expect(requests[0].url).toContain('cursor=c1');
  });

  it('does NOT send branchId (not a Core filter)', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: BOOKINGS_PAGE })]);
    await gw.getOrders({ branchId: 'br-1', status: 'ACCEPTED', source: 'PRIVATE' });
    expect(requests[0].url).not.toContain('branchId');
    expect(requests[0].url).toContain('status=ACCEPTED');
    expect(requests[0].url).toContain('source=PRIVATE');
  });
});

describe('a) POST /payments/manual body', () => {
  it('sends bookingId + amountPiastres + method + collectionChannel-free shape', async () => {
    const { gw, requests } = build([() => jsonResponse({ status: 201, body: PAYMENTS_PAGE.items[0] })]);

    const payment = await gw.recordCashReceived('bk-1', 100000, 'ملاحظة', 'idem-pay');

    const body = requests[0].body as Record<string, unknown>;
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/payments/manual`);
    expect(body.bookingId).toBe('bk-1');
    expect(body.amountPiastres).toBe(100000);
    expect(body.method).toBe('cash');
    expect(body.notes).toBe('ملاحظة');
    // The rejected names must be gone.
    expect(body.orderId).toBeUndefined();
    expect(body.amountMinor).toBeUndefined();
    expect(payment.amount).toBe(1000);
  });

  it('maps an ERP wallet to a Core method value', async () => {
    const { gw, requests } = build([() => jsonResponse({ status: 201, body: PAYMENTS_PAGE.items[0] })]);
    await gw.recordManualPayment(
      {
        providerId: 'p', businessId: 'b', branchId: 'br', customerId: 'c',
        bookingId: 'bk-1', amount: 500, paymentMethod: 'electronic_wallet',
        paymentProviderName: 'InstaPay', recordedByEmployeeId: 'e',
      } as never,
      'idem-1'
    );
    expect((requests[0].body as Record<string, unknown>).method).toBe('instapay');
  });

  it('refuses a payment with no bookingId', async () => {
    const { gw, requests } = build([]);
    await expect(
      gw.recordManualPayment({ providerId: 'p', amount: 1 } as never, 'k')
    ).rejects.toBeInstanceOf(CoreError);
    expect(requests).toHaveLength(0);
  });
});

describe('a) POST /bookings body — items[] not serviceIds', () => {
  it('builds items[{listingId,quantity}] and omits money fields', async () => {
    const { gw, requests } = build([() => jsonResponse({ status: 201, body: BOOKINGS_PAGE.items[0] })]);

    await gw.createBooking(
      {
        customerId: 'c1', businessId: 'b1', eventDate: '2027-05-04',
        serviceIds: ['listing-1', 'listing-2'],
        totalAmount: 999999, depositAmount: 111111,
        source: 'PRIVATE',
      } as never,
      'idem-bk'
    );

    const body = requests[0].body as Record<string, unknown>;
    expect(body.items).toEqual([
      { listingId: 'listing-1', quantity: 1 },
      { listingId: 'listing-2', quantity: 1 },
    ]);
    expect(body.source).toBe('PRIVATE');
    expect(body.customerId).toBe('c1');
    // Money must never be sent — Core computes it.
    expect(body.totalAmount).toBeUndefined();
    expect(body.depositAmount).toBeUndefined();
    expect(body.serviceIds).toBeUndefined();
  });

  it('rejects a booking with no items before hitting the network', async () => {
    const { gw, requests } = build([]);
    await expect(
      gw.createBooking({ customerId: 'c', businessId: 'b', eventDate: '2027-05-04', serviceIds: [] } as never, 'k')
    ).rejects.toBeInstanceOf(CoreError);
    expect(requests).toHaveLength(0);
  });
});

// ------------------------------------------------------ b) silent drops
describe('b) field names Core actually reads', () => {
  it('rejectOrder sends `details`, not `reasonDetails`', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: BOOKINGS_PAGE.items[0] })]);
    await gw.rejectOrder('bk-1', 'DATE_UNAVAILABLE', 'القاعة محجوزة', 'idem');
    const body = requests[0].body as Record<string, unknown>;
    expect(body.details).toBe('القاعة محجوزة');
    expect(body.reasonDetails).toBeUndefined();
    expect(body.reasonCode).toBe('DATE_UNAVAILABLE');
  });

  it('checkAvailability sends listingId, not targetItemId, and no businessType', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: { isAvailable: true } })]);
    await gw.checkAvailability({
      businessId: 'b', businessType: 'wedding_hall', date: '2027-05-04',
      targetItemId: 'listing-9',
    } as never);
    const body = requests[0].body as Record<string, unknown>;
    expect(body.listingId).toBe('listing-9');
    expect(body.targetItemId).toBeUndefined();
    expect(body.businessType).toBeUndefined();
  });

  it('requestResourceBlock resolves resourceId from the resource list', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ body: RESOURCES }),
      () => jsonResponse({ body: { success: true, blockId: 'blk-1' } }),
    ]);

    await gw.requestResourceBlock(
      {
        businessId: SESSION_PROFILE.businessId,
        // A LISTING id is supplied on purpose — the old bug sent it directly.
        resourceId: '55555555-5555-5555-5555-555555555555',
        date: '2027-05-04',
        reason: 'صيانة',
        businessType: 'wedding_hall',
      } as never,
      'idem-blk'
    );

    expect(requests[0].url).toContain('/resources?businessId=');
    const body = requests[1].body as Record<string, unknown>;
    // The RESOURCE id, not the listing id.
    expect(body.resourceId).toBe('44444444-4444-4444-4444-444444444444');
    expect(body.resourceId).not.toBe('55555555-5555-5555-5555-555555555555');
  });

  it('requestResourceBlock fails clearly when no resource matches', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: RESOURCES })]);
    await expect(
      gw.requestResourceBlock(
        { businessId: 'b', resourceId: 'unknown', date: 'd', reason: 'r' } as never,
        'k'
      )
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(requests).toHaveLength(1); // only the resource lookup
  });

  it('issueInvoice with bookingId omits items', async () => {
    const { gw, requests } = build([() => jsonResponse({ status: 201, body: INVOICES_PAGE.items[0] })]);
    await gw.issueInvoice(
      {
        providerId: 'p', businessId: 'b', branchId: 'br', customerId: 'c',
        bookingId: 'bk-1', dueDate: '2027-06-01',
        items: [{ description: 'x', type: 'service', quantity: 1, unitPrice: 100 }],
      } as never,
      'idem-inv'
    );
    const body = requests[0].body as Record<string, unknown>;
    expect(body.bookingId).toBe('bk-1');
    expect(body.items).toBeUndefined();
  });

  it('issueInvoice without bookingId uses unitPricePiastres', async () => {
    const { gw, requests } = build([() => jsonResponse({ status: 201, body: INVOICES_PAGE.items[0] })]);
    await gw.issueInvoice(
      {
        providerId: 'p', businessId: 'b', branchId: 'br', customerId: 'c',
        dueDate: '2027-06-01',
        items: [{ description: 'خدمة', type: 'service', quantity: 2, unitPrice: 150.5 }],
      } as never,
      'idem-inv2'
    );
    const body = requests[0].body as Record<string, unknown>;
    const items = body.items as Array<Record<string, unknown>>;
    expect(items[0].unitPricePiastres).toBe(15050);
    expect(items[0].unitPrice).toBeUndefined();
  });
});

// -------------------------------------------------------------- c) pricing
describe('c) calculateOrderPricing is async and reads Core pricing', () => {
  it('posts a basket and returns Core figures', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: PRICE_PREVIEW })]);

    const breakdown = await gw.calculateOrderPricing({
      eventDate: '2027-08-01',
      items: [{ listingId: '55555555-5555-5555-5555-555555555555', quantity: 1 }],
    });

    const body = requests[0].body as Record<string, unknown>;
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/basket/price-preview`);
    expect(body.eventDate).toBe('2027-08-01');
    expect(body.items).toEqual([{ listingId: '55555555-5555-5555-5555-555555555555', quantity: 1 }]);

    expect(breakdown).toEqual({
      netPiastres: 877193,
      vatPiastres: 122807,
      grossPiastres: 1000000,
      depositPiastres: 200000,
      remainderPiastres: 677193,
      commissionPiastres: 0,
    });
  });
});

// ------------------------------------------------------------- d) errors
describe('d) 409 is not always a slot conflict', () => {
  it('phone_already_registered stays inline and is NOT a slot conflict', async () => {
    const { gw } = build([() => jsonResponse({ status: 409, body: ERROR_PHONE_TAKEN })]);

    const err = (await gw
      .savePrivateCustomer({ phone: '+201001234567', name: 'x' } as never, 'idem-c')
      .catch((e) => e)) as CoreError;

    expect(err.code).toBe('VALIDATION_FAILED');
    expect(err.behavior).toBe('inline_field');
    expect(err.messageAr).toContain('مسجَّل');
    expect(err.code).not.toBe('SLOT_CONFLICT');
  });

  it('booking_state reloads without claiming a slot clash', async () => {
    const { gw } = build([
      () => jsonResponse({ status: 409, body: { code: 'booking_state' } }),
    ]);
    const err = (await gw.acceptOrder('bk-1', 'k').catch((e) => e)) as CoreError;
    expect(err.behavior).toBe('reload_availability');
    expect(err.messageAr).toContain('تغيّرت');
  });

  it('an unknown 409 falls back to inline, never reload', async () => {
    const { gw } = build([() => jsonResponse({ status: 409, body: { code: 'weird_new_code' } })]);
    const err = (await gw.acceptOrder('bk-1', 'k').catch((e) => e)) as CoreError;
    expect(err.behavior).toBe('inline_field');
  });

  it('customer_not_related (403) surfaces the local-customer hint', async () => {
    const { gw } = build([
      () => jsonResponse({ status: 403, body: { code: 'customer_not_related' } }),
    ]);
    const err = (await gw
      .createBooking({ businessId: 'b', customerId: 'c', eventDate: 'd', serviceIds: ['l'] } as never, 'k')
      .catch((e) => e)) as CoreError;
    expect(err.code).toBe('FORBIDDEN');
    expect(err.messageAr).toContain('أنشئ عميلًا خاصًا');
  });
});

// --------------------------------------------------------- e) six methods
describe('e) the six former NOT_IMPLEMENTED methods now work', () => {
  it('getInvoices', async () => {
    const { gw } = build([() => jsonResponse({ body: INVOICES_PAGE })]);
    expect(await gw.getInvoices()).toHaveLength(1);
  });

  it('getPayments', async () => {
    const { gw } = build([() => jsonResponse({ body: PAYMENTS_PAGE })]);
    expect(await gw.getPayments()).toHaveLength(1);
  });

  it('getPrivateCustomers', async () => {
    const { gw } = build([() => jsonResponse({ body: CUSTOMERS_PAGE })]);
    expect(await gw.getPrivateCustomers()).toHaveLength(1);
  });

  it('getPrivateCustomerById', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: CUSTOMERS_PAGE.items[0] })]);
    const c = await gw.getPrivateCustomerById('cust-1');
    expect(c?.phone).toBe('+201084354095');
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/customers/cust-1`);
  });

  it('getPrivateCustomerById returns null on 404 (unrelated customer)', async () => {
    const { gw } = build([() => jsonResponse({ status: 404, body: { code: 'not_found' } })]);
    expect(await gw.getPrivateCustomerById('other')).toBeNull();
  });

  it('savePrivateCustomer normalises the phone', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: CUSTOMERS_PAGE.items[0] }),
    ]);
    await gw.savePrivateCustomer({ phone: '+20 100 123 4567', name: 'عميل' } as never, 'idem');
    const body = requests[0].body as Record<string, unknown>;
    expect(body.phone).toBe('+201001234567');
    expect(body.phone).not.toContain(' ');
  });

  it('savePrivateCustomer tolerates 200 (already exists = success)', async () => {
    const { gw } = build([() => jsonResponse({ status: 200, body: CUSTOMERS_PAGE.items[0] })]);
    const c = await gw.savePrivateCustomer({ phone: '+201001234567' } as never, 'idem');
    expect(c.id).toBe(CUSTOMERS_PAGE.items[0].id);
  });

  it('getCustomerProjection', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: BOOKINGS_PAGE.items[0] })]);
    const p = await gw.getCustomerProjection('bk-1');
    expect(p).not.toBeNull();
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/bookings/bk-1/projection`);
  });

  it('no method throws NOT_IMPLEMENTED any more', async () => {
    const { gw } = build([
      () => jsonResponse({ body: INVOICES_PAGE }),
      () => jsonResponse({ body: PAYMENTS_PAGE }),
      () => jsonResponse({ body: CUSTOMERS_PAGE }),
      () => jsonResponse({ body: CUSTOMERS_PAGE.items[0] }),
      () => jsonResponse({ body: CUSTOMERS_PAGE.items[0] }),
      () => jsonResponse({ body: BOOKINGS_PAGE.items[0] }),
    ]);
    const calls = [
      gw.getInvoices(), gw.getPayments(), gw.getPrivateCustomers(),
      gw.getPrivateCustomerById('c'), gw.savePrivateCustomer({ phone: '+201001234567' } as never, 'k'),
      gw.getCustomerProjection('b'),
    ];
    for (const p of calls) {
      const err = await p.catch((e) => e);
      expect(err).not.toBeInstanceOf(CoreError);
    }
  });
});
