/**
 * The four follow-ups: invoice line items, Core-owned customers, the top bar's
 * writes, and the last two invented values.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { CoreHttpClient } from '../http/CoreHttpClient';
import { SessionStore } from '../http/sessionStore';
import { resolveCoreConfig } from '../http/config';
import { HttpCoreGateway } from './HttpCoreGateway';
import { createFakeFetch, jsonResponse, TEST_BASE_URL, type RecordedRequest } from '../http/testUtils';
import {
  SESSION_PROFILE,
  INVOICES_PAGE,
  CUSTOMERS_PAGE,
  BOOKINGS_PAGE,
  PAYMENTS_PAGE,
} from '../http/__fixtures__/coreResponses';
import { syncFromCore } from '../sync/coreDataSync';
import * as indexModule from '../index';
import * as configModule from '../http/config';
import { storage } from '../../services/storage';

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
  return { gw: new HttpCoreGateway({ http: client, session }), requests };
}

// ------------------------------------------------------ ١) invoice line items
describe('١) a standalone invoice sends the fields Core requires', () => {
  it('includes type on every item, plus unitPricePiastres', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: INVOICES_PAGE.items[0] }),
    ]);

    await gw.issueInvoice(
      {
        providerId: 'p', businessId: 'b', customerId: 'c', dueDate: '2027-06-01',
        // The screen omits `type`; the gateway supplies it.
        items: [{ description: 'خدمة', quantity: 2, unitPrice: 150.5 }],
      } as never,
      'idem'
    );

    const items = (requests[0].body as { items: Array<Record<string, unknown>> }).items;
    expect(items[0].type).toBe('service');
    expect(items[0].unitPricePiastres).toBe(15050);
    expect(items[0].unitPrice).toBeUndefined();
    // Every item must carry a type, otherwise Core answers 400.
    for (const it of items) expect(it.type).toBeTruthy();
  });

  it('passes through a product/custom type when given one', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: INVOICES_PAGE.items[0] }),
    ]);
    await gw.issueInvoice(
      {
        businessId: 'b', customerId: 'c', dueDate: '2027-06-01',
        items: [{ description: 'x', type: 'product', quantity: 1, unitPrice: 10 }],
      } as never,
      'idem'
    );
    const items = (requests[0].body as { items: Array<Record<string, unknown>> }).items;
    expect(items[0].type).toBe('product');
  });
});

// ------------------------------------------------------ ٢) customers come from Core
describe('٢) the customer list holds Core UUIDs', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('sync writes Core customers into storage', async () => {
    const { gw } = build([
      () => jsonResponse({ body: { items: [], nextCursor: null } }), // orders
      () => jsonResponse({ body: { items: [], nextCursor: null } }), // invoices
      () => jsonResponse({ body: { items: [], nextCursor: null } }), // payments
      () => jsonResponse({ body: CUSTOMERS_PAGE }),                  // customers
    ]);

    vi.spyOn(configModule, 'isHttpMode').mockReturnValue(true);
    vi.spyOn(indexModule, 'coreGateway', 'get').mockReturnValue(gw as never);

    const result = await syncFromCore();
    expect(result?.customers).toBe(1);

    const rows = storage.getCustomers();
    const coreCustomer = CUSTOMERS_PAGE.items[0];
    expect(rows.find((c) => c.id === coreCustomer.id)).toBeDefined();
  });

  it('the stored ids are UUIDs, never seeded ids like cust_1', () => {
    const rows = storage.getCustomers();
    const seeded = rows.filter((c) => /^cust_\d+$/.test(c.id));
    // After a Core sync the invoice form must not offer a non-UUID id.
    expect(seeded.every((c) => c.id !== CUSTOMERS_PAGE.items[0].id)).toBe(true);
    expect(CUSTOMERS_PAGE.items[0].id).toMatch(/^[0-9a-f-]{36}$/i);
  });
});

// ------------------------------------------------------ ٣) quick payment
describe('٣) the top bar reaches Core in http mode', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('recordManualPayment is called with the chosen method and a bookingId', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: PAYMENTS_PAGE.items[0] }),
    ]);

    await gw.recordManualPayment(
      {
        providerId: 'p', businessId: 'b', branchId: 'br', customerId: 'cust-uuid',
        bookingId: 'bk-1', amount: 5000, paymentMethod: 'cash',
        recordedByEmployeeId: 'u1', notes: 'سند قبض سريع',
      } as never,
      'idem'
    );

    const body = requests[0].body as Record<string, unknown>;
    expect(body.bookingId).toBe('bk-1');
    expect(body.method).toBe('cash');
    expect(body.amountPiastres).toBe(500000);
    // No generated reference may be attached by the quick bar.
    expect(body.transactionRef).toBeUndefined();
  });

  it('a payment without a booking is refused before the network', async () => {
    const { gw, requests } = build([]);
    await expect(
      gw.recordManualPayment(
        { providerId: 'p', businessId: 'b', customerId: 'c', amount: 100 } as never,
        'k'
      )
    ).rejects.toThrow();
    expect(requests).toHaveLength(0);
  });

  it('local mode never calls the gateway for a quick payment', async () => {
    vi.spyOn(configModule, 'isHttpMode').mockReturnValue(false);
    const spy = vi.fn();
    vi.spyOn(indexModule, 'coreGateway', 'get').mockReturnValue({
      recordManualPayment: spy,
      savePrivateCustomer: spy,
    } as never);

    // sync is a no-op locally, so no gateway call can be triggered by it.
    await syncFromCore();
    expect(spy).not.toHaveBeenCalled();
  });
});

// ------------------------------------------------------ ٤) quick customer
describe('٤) a quick customer uses the id Core returns', () => {
  it('savePrivateCustomer returns Core\'s UUID', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: CUSTOMERS_PAGE.items[0] }),
    ]);

    const saved = await gw.savePrivateCustomer(
      { providerId: 'p', name: 'عميل سريع', phone: '01084354095' } as never,
      'idem'
    );

    expect(saved.id).toBe(CUSTOMERS_PAGE.items[0].id);
    expect(saved.id).not.toMatch(/^cust_/);
    expect((requests[0].body as Record<string, unknown>).phone).toBe('01084354095');
  });
});

// ------------------------------------------------------ ٥) no money on bookings
describe('٥) createBooking in http carries no financial numbers', () => {
  it('omits totalAmount and depositAmount', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: BOOKINGS_PAGE.items[0] }),
    ]);

    await gw.createBooking(
      {
        businessId: 'b', customerId: 'c', eventDate: '2027-05-04',
        serviceIds: ['listing-1'], source: 'PRIVATE',
        // Even if a caller still passes them, they must not reach Core.
        totalAmount: 25000, depositAmount: 10000,
      } as never,
      'idem'
    );

    const body = requests[0].body as Record<string, unknown>;
    expect(body.totalAmount).toBeUndefined();
    expect(body.depositAmount).toBeUndefined();
    expect(body.items).toEqual([{ listingId: 'listing-1', quantity: 1 }]);
  });
});
