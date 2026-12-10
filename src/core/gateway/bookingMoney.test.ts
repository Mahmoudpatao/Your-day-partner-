/**
 * ٤) and ٥) — no money is invented in the browser.
 *
 * The three defects this locks down:
 *   - a generated 'INSTA-xxxxxx' transfer reference stored as if real;
 *   - every deposit recorded as InstaPay regardless of how it was collected;
 *   - a hard-coded 25,000 EGP shown as the expected total and sent to Core.
 */

import { describe, expect, it } from 'vitest';
import { CoreHttpClient } from '../http/CoreHttpClient';
import { SessionStore } from '../http/sessionStore';
import { resolveCoreConfig } from '../http/config';
import { HttpCoreGateway } from './HttpCoreGateway';
import { createFakeFetch, jsonResponse, TEST_BASE_URL, type RecordedRequest } from '../http/testUtils';
import { SESSION_PROFILE, PAYMENTS_PAGE, PRICE_PREVIEW } from '../http/__fixtures__/coreResponses';
import { expectedTotalDisplay } from './bookingUiPolicy';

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

// ---------------------------------------------------------------- ٤) payments
describe('٤) a manual payment carries no invented data', () => {
  it('sends no transactionRef when the user typed none', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: PAYMENTS_PAGE.items[0] }),
    ]);

    await gw.recordManualPayment(
      {
        providerId: 'p', businessId: 'b', branchId: 'br', customerId: 'c',
        bookingId: 'bk-1', amount: 1000, paymentMethod: 'cash',
        recordedByEmployeeId: '',
      } as never,
      'idem'
    );

    const body = requests[0].body as Record<string, unknown>;
    expect(body.transactionRef).toBeUndefined();
    // Nothing resembling a generated reference may appear anywhere.
    expect(JSON.stringify(body)).not.toMatch(/INSTA-/);
  });

  it('forwards the method the user chose (cash stays cash)', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: PAYMENTS_PAGE.items[0] }),
    ]);

    await gw.recordManualPayment(
      {
        providerId: 'p', businessId: 'b', branchId: 'br', customerId: 'c',
        bookingId: 'bk-1', amount: 500, paymentMethod: 'cash',
        recordedByEmployeeId: 'u1',
      } as never,
      'idem'
    );

    const body = requests[0].body as Record<string, unknown>;
    expect(body.method).toBe('cash');
    expect(body.method).not.toBe('instapay');
  });

  it('uses only a reference the user actually supplied', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: PAYMENTS_PAGE.items[0] }),
    ]);

    await gw.recordManualPayment(
      {
        providerId: 'p', businessId: 'b', branchId: 'br', customerId: 'c',
        bookingId: 'bk-1', amount: 500, paymentMethod: 'bank_transfer',
        transactionRef: 'TRX-2026-0031',
        recordedByEmployeeId: 'u1',
      } as never,
      'idem'
    );

    expect((requests[0].body as Record<string, unknown>).transactionRef).toBe('TRX-2026-0031');
  });
});

// ---------------------------------------------------------------- ٥) pricing
describe('٥) the expected total is Core\'s number, or nothing', () => {
  it('reads grossPiastres from price-preview', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: PRICE_PREVIEW })]);

    const breakdown = await gw.calculateOrderPricing({
      eventDate: '2027-08-01',
      items: [{ listingId: 'l1', quantity: 1 }],
    });

    expect(requests[0].url).toBe(`${TEST_BASE_URL}/basket/price-preview`);
    expect(breakdown.grossPiastres).toBe(1000000);
    expect(expectedTotalDisplay({ mode: 'http', grossPiastres: 1000000 })).toBe(10000);
  });

  it('shows «—» for an empty basket instead of a placeholder price', () => {
    expect(expectedTotalDisplay({ mode: 'http', grossPiastres: null })).toBe('—');
    expect(expectedTotalDisplay({ mode: 'http', grossPiastres: undefined })).toBe('—');
  });

  it('never displays 25,000 for an unpriced basket in http mode', () => {
    const shown = expectedTotalDisplay({ mode: 'http', grossPiastres: null });
    expect(shown).not.toBe(25000);
    expect(String(shown)).not.toContain('25');
  });

  it('local mode keeps its previous display behaviour', () => {
    // Local has no catalogue pricing endpoint; unchanged by this batch.
    expect(expectedTotalDisplay({ mode: 'local', localTotal: 0 })).toBe(25000);
    expect(expectedTotalDisplay({ mode: 'local', localTotal: 12000 })).toBe(12000);
  });
});
