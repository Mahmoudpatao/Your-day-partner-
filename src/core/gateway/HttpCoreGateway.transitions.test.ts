/**
 * The three defects that made Core's state invisible to the UI, plus the
 * write payload corrections. Each test maps to a numbered review item.
 */

import { describe, expect, it } from 'vitest';
import { CoreHttpClient } from '../http/CoreHttpClient';
import { SessionStore } from '../http/sessionStore';
import { resolveCoreConfig } from '../http/config';
import { HttpCoreGateway } from './HttpCoreGateway';
import { createFakeFetch, jsonResponse, TEST_BASE_URL, type RecordedRequest } from '../http/testUtils';
import { toBookingStatus, toPaymentStatus, toPayment, toBooking } from '../http/adapters';
import { BOOKINGS_PAGE, PAYMENTS_PAGE, SESSION_PROFILE } from '../http/__fixtures__/coreResponses';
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
  return { gw: new HttpCoreGateway({ http: client, session }), requests, session };
}

// ---------------------------------------------- ١ · booking status vocabulary
describe('١) booking status maps to the ERP vocabulary', () => {
  it('ACCEPTED → confirmed (so DashboardView counts it)', () => {
    expect(toBookingStatus('ACCEPTED')).toBe('confirmed');
  });
  it('SUBMITTED → pending', () => {
    expect(toBookingStatus('SUBMITTED')).toBe('pending');
  });
  it('covers the whole Core machine', () => {
    expect(toBookingStatus('IN_PROGRESS')).toBe('in_progress');
    expect(toBookingStatus('REJECTED')).toBe('rejected');
    expect(toBookingStatus('COMPLETED')).toBe('completed');
    expect(toBookingStatus('CANCELLED')).toBe('cancelled');
  });
  it('is already lowercase on the mapped booking', () => {
    expect(toBooking(BOOKINGS_PAGE.items[0]).status).toBe('confirmed');
  });
});

// ------------------------------------------------ ٢ · payment status fidelity
describe('٢) a failed payment is not revenue', () => {
  it('failed stays failed', () => {
    expect(toPaymentStatus('failed')).toBe('failed');
  });
  it('succeeded remains successful', () => {
    expect(toPaymentStatus('succeeded')).toBe('successful');
  });
  it('refund_pending is not folded into successful', () => {
    expect(toPaymentStatus('refund_pending')).toBe('refund_pending');
  });
  it('refunded, pending map to themselves', () => {
    expect(toPaymentStatus('refunded')).toBe('refunded');
    expect(toPaymentStatus('pending')).toBe('pending');
  });
  it('a failed wire payment does not become successful', () => {
    const p = toPayment({ ...PAYMENTS_PAGE.items[0], status: 'failed' });
    expect(p.status).toBe('failed');
  });
});

// ------------------------------------------- ٤ · status change calls Core first
describe('٤) handleUpdateStatus-equivalent calls Core before touching storage', () => {
  it('confirmed issues POST /bookings/{id}/accept with an idempotency key', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: BOOKINGS_PAGE.items[0] })]);
    await gw.acceptOrder('bk-1', 'idem-accept');

    const req = requests[0];
    expect(req.url).toBe(`${TEST_BASE_URL}/bookings/bk-1/accept`);
    expect(req.method).toBe('POST');
    expect(req.headers['idempotency-key']).toBe('idem-accept');
  });

  it('a 409 booking_state changes nothing in storage', async () => {
    const { gw } = build([() => jsonResponse({ status: 409, body: { code: 'booking_state' } })]);

    const before = storage.getBookings();
    let threw = false;
    try {
      await gw.acceptOrder('bk-1', 'idem');
    } catch {
      threw = true;
    }
    const after = storage.getBookings();

    expect(threw).toBe(true);
    expect(after).toEqual(before);
  });

  it('reject sends reasonCode + details from the enum', async () => {
    const { gw, requests } = build([() => jsonResponse({ body: BOOKINGS_PAGE.items[0] })]);
    await gw.rejectOrder('bk-1', 'OTHER', 'رفض من لوحة المزوّد', 'k');
    const body = requests[0].body as Record<string, unknown>;
    expect(body.reasonCode).toBe('OTHER');
    expect(body.details).toBe('رفض من لوحة المزوّد');
  });

  it('complete and cancel hit their own endpoints', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ body: BOOKINGS_PAGE.items[0] }),
      () => jsonResponse({ body: BOOKINGS_PAGE.items[0] }),
    ]);
    await gw.completeOrder('bk-1', 'k1');
    await gw.cancelOrder('bk-1', 'إلغاء', 'k2');
    expect(requests[0].url).toBe(`${TEST_BASE_URL}/bookings/bk-1/complete`);
    expect(requests[1].url).toBe(`${TEST_BASE_URL}/bookings/bk-1/cancel`);
  });
});

// -------------------------------------- ٣د · endTime and weddingId are forwarded
describe('٣د) createBooking forwards endTime and weddingId', () => {
  it('sends both when present', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: BOOKINGS_PAGE.items[0] }),
    ]);
    await gw.createBooking(
      {
        businessId: 'b', customerId: 'c', eventDate: '2027-05-04',
        serviceIds: ['listing-1'],
        startTime: '18:00', endTime: '02:00', weddingId: 'wed-9',
        source: 'PRIVATE',
      } as never,
      'k'
    );
    const body = requests[0].body as Record<string, unknown>;
    expect(body.endTime).toBe('02:00');
    expect(body.weddingId).toBe('wed-9');
    expect(body.startTime).toBe('18:00');
  });

  it('omits them when absent rather than sending undefined', async () => {
    const { gw, requests } = build([
      () => jsonResponse({ status: 201, body: BOOKINGS_PAGE.items[0] }),
    ]);
    await gw.createBooking(
      { businessId: 'b', customerId: 'c', eventDate: '2027-05-04', serviceIds: ['l'] } as never,
      'k'
    );
    const body = requests[0].body as Record<string, unknown>;
    expect('endTime' in body).toBe(false);
    expect('weddingId' in body).toBe(false);
  });
});

// ------------------------------------------- ٣ج · availability shape is explicit
describe('٣ج) checkAvailability converts Core alternatives', () => {
  it('maps alternatives → alternativeSlots and echoes businessType from the request', async () => {
    const { gw } = build([
      () =>
        jsonResponse({
          body: {
            isAvailable: false,
            conflictReason: 'القاعة محجوزة',
            conflictingBookingId: 'bk-1',
            // Core names this `alternatives`, and sends no businessType.
            alternatives: [{ date: '2027-05-05', startTime: '18:00', endTime: '02:00' }],
          },
        }),
    ]);

    const res = await gw.checkAvailability({
      businessId: 'b', businessType: 'wedding_hall', date: '2027-05-04',
      startTime: '18:00', endTime: '02:00',
    } as never);

    expect(res.isAvailable).toBe(false);
    expect(res.businessType).toBe('wedding_hall');
    expect(res.alternativeSlots).toEqual([
      { date: '2027-05-05', startTime: '18:00', endTime: '02:00' },
    ]);
    expect(res.conflictReason).toBe('القاعة محجوزة');
  });

  it('omits alternativeSlots when Core sends none', async () => {
    const { gw } = build([() => jsonResponse({ body: { isAvailable: true } })]);
    const res = await gw.checkAvailability({
      businessId: 'b', businessType: 'wedding_hall', date: '2027-05-04',
    } as never);
    expect(res.isAvailable).toBe(true);
    expect(res.alternativeSlots).toBeUndefined();
  });
});
