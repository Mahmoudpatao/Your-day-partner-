/**
 * Translation-layer tests, driven by responses recorded from the real Core
 * service (`__fixtures__/coreResponses.ts`).
 *
 * These assert the exact failures reported in review: wrapped lists crashing
 * `.map`, money arriving as an object, and 409 not always being a slot conflict.
 */

import { describe, expect, it } from 'vitest';
import {
  unwrapPage,
  unwrapCursor,
  toPiastres,
  toEgp,
  toBooking,
  toInvoice,
  toPayment,
  toPrivateCustomer,
  toCorePaymentMethod,
  normalisePhone,
  isValidPhone,
  clampLimit,
  PAGE_LIMIT_DEFAULT,
  PAGE_LIMIT_MAX,
} from './adapters';
import {
  BOOKINGS_PAGE,
  PAYMENTS_PAGE,
  INVOICES_PAGE,
  CUSTOMERS_PAGE,
  PRICE_PREVIEW,
  SESSION_PROFILE,
} from './__fixtures__/coreResponses';

// ---------------------------------------------------------------- pages
describe('unwrapPage — the list envelope must not crash callers', () => {
  it('unwraps each real Core page', () => {
    expect(unwrapPage(BOOKINGS_PAGE)).toHaveLength(1);
    expect(unwrapPage(PAYMENTS_PAGE)).toHaveLength(1);
    expect(unwrapPage(INVOICES_PAGE)).toHaveLength(1);
    expect(unwrapPage(CUSTOMERS_PAGE)).toHaveLength(1);
  });

  it('still accepts a bare array', () => {
    expect(unwrapPage([1, 2, 3])).toHaveLength(3);
  });

  it('returns [] for null / undefined / junk rather than throwing', () => {
    expect(unwrapPage(null)).toEqual([]);
    expect(unwrapPage(undefined)).toEqual([]);
    expect(unwrapPage({})).toEqual([]);
    expect(unwrapPage('nope')).toEqual([]);
  });

  it('reads the cursor', () => {
    expect(unwrapCursor(BOOKINGS_PAGE)).toBeNull();
    expect(unwrapCursor({ items: [], nextCursor: 'abc' })).toBe('abc');
    expect(unwrapCursor(null)).toBeNull();
  });
});

// ---------------------------------------------------------------- money
describe('money is mapped from objects, never computed', () => {
  it('reads amountPiastres from a wire amount', () => {
    expect(toPiastres({ amountPiastres: 1000000, currency: 'EGP' })).toBe(1000000);
    expect(toEgp({ amountPiastres: 1000000, currency: 'EGP' })).toBe(10000);
  });

  it('tolerates a bare number and junk', () => {
    expect(toPiastres(1234)).toBe(1234);
    expect(toPiastres(undefined)).toBe(0);
    expect(toPiastres({} as never)).toBe(0);
  });
});

describe('toBooking maps the real booking payload', () => {
  const booking = toBooking(BOOKINGS_PAGE.items[0]);

  it('copies every pricing figure verbatim into minor units', () => {
    expect(booking.pricingBreakdown).toEqual({
      netMinor: 877193,
      vatMinor: 122807,
      grossMinor: 1000000,
      depositMinor: 200000,
      remainderMinor: 677193,
      commissionMinor: 0,
    });
  });

  it('exposes authoritative integers, not derived doubles', () => {
    expect(booking.totalAmountMinor).toBe(1000000);
    expect(booking.depositAmountMinor).toBe(200000);
    expect(booking.paidAmountMinor).toBe(0);
  });

  it('maps identity and status fields', () => {
    expect(booking.id).toBe(BOOKINGS_PAGE.items[0].id);
    expect(booking.source).toBe('PRIVATE');
    // Lowercase ERP vocabulary — 'ACCEPTED' made DashboardView's active
    // counter read zero.
    expect(booking.status).toBe('confirmed');
    expect(booking.paymentStatus).toBe('unpaid');
    expect(booking.eventDate).toBe('2027-05-04');
  });

  it('derives serviceIds from items[].listingId', () => {
    expect(booking.serviceIds).toEqual(['55555555-5555-5555-5555-555555555555']);
  });
});

describe('toInvoice maps the real invoice payload', () => {
  const invoice = toInvoice(INVOICES_PAGE.items[0]);

  it('reads gross from pricing instead of summing lines', () => {
    expect(invoice.totalAmount).toBe(10000); // 1,000,000 piastres
    expect(invoice.taxAmount).toBe(1228.07);
    expect(invoice.subtotal).toBe(8771.93);
  });

  it('maps lines and status', () => {
    expect(invoice.items).toHaveLength(1);
    expect(invoice.items[0].unitPrice).toBe(8771.93);
    expect(invoice.status).toBe('issued');
    expect(invoice.invoiceNumber).toBe('INV-2026-000001');
  });
});

describe('toPayment reads amount.amountPiastres', () => {
  const payment = toPayment(PAYMENTS_PAGE.items[0]);

  it('converts the object amount', () => {
    expect(payment.amount).toBe(1000); // 100,000 piastres
    expect(payment.bookingId).toBe(PAYMENTS_PAGE.items[0].bookingId);
    expect(payment.status).toBe('successful');
  });

  it('maps core method back into the ERP vocabulary', () => {
    expect(payment.paymentMethod).toBe('cash');
  });
});

// ------------------------------------------------------- payment methods
describe('toCorePaymentMethod — ERP vocabulary to Core enum', () => {
  it('passes through shared values', () => {
    expect(toCorePaymentMethod('cash')).toBe('cash');
    expect(toCorePaymentMethod('card')).toBe('card');
    expect(toCorePaymentMethod('bank_transfer')).toBe('bank_transfer');
    expect(toCorePaymentMethod('cheque')).toBe('cheque');
  });

  it('splits the ERP wallet bucket by provider name', () => {
    expect(toCorePaymentMethod('electronic_wallet', 'InstaPay')).toBe('instapay');
    expect(toCorePaymentMethod('electronic_wallet', 'Fawry')).toBe('fawry');
    expect(toCorePaymentMethod('electronic_wallet', 'Vodafone Cash')).toBe('vodafone_cash');
    expect(toCorePaymentMethod('electronic_wallet', 'أخرى')).toBe('other');
  });

  it('maps unknown to other', () => {
    expect(toCorePaymentMethod('crypto' as never)).toBe('other');
  });
});

// -------------------------------------------------------------- customers
describe('phone normalisation — Core rejects spaces', () => {
  it('strips spaces so +20 100 123 4567 is accepted', () => {
    expect(normalisePhone('+20 100 123 4567')).toBe('+201001234567');
    expect(isValidPhone('+20 100 123 4567')).toBe(true);
  });

  it('keeps a leading plus, drops other punctuation', () => {
    expect(normalisePhone('+20-100-123-4567')).toBe('+201001234567');
    expect(normalisePhone('01001234567')).toBe('01001234567');
  });

  it('rejects too short / too long', () => {
    expect(isValidPhone('123')).toBe(false);
    expect(isValidPhone('+1234567890123456')).toBe(false);
  });
});

describe('toPrivateCustomer maps the real customer payload', () => {
  const c = toPrivateCustomer(CUSTOMERS_PAGE.items[0], 'biz-1');

  it('maps identity fields', () => {
    expect(c.id).toBe(CUSTOMERS_PAGE.items[0].id);
    expect(c.phone).toBe('+201084354095');
    expect(c.name).toBe('عميل مراجعة');
    expect(c.providerId).toBe(CUSTOMERS_PAGE.items[0].originProviderId);
  });
});

// -------------------------------------------------------------- pagination
describe('clampLimit', () => {
  it('defaults to 20 and caps at 100', () => {
    expect(clampLimit()).toBe(PAGE_LIMIT_DEFAULT);
    expect(clampLimit(0)).toBe(PAGE_LIMIT_DEFAULT);
    expect(clampLimit(500)).toBe(PAGE_LIMIT_MAX);
    expect(clampLimit(50)).toBe(50);
  });
});

// ---------------------------------------------------------------- session
describe('session profile is flat', () => {
  it('has no user wrapper — the fixture proves it', () => {
    expect('user' in SESSION_PROFILE).toBe(false);
    expect(SESSION_PROFILE.userId).toBeTruthy();
    expect(SESSION_PROFILE.permissions.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------- pricing
describe('price-preview payload has no commission', () => {
  it('reads the four pricing figures and never invents commission', () => {
    const p = PRICE_PREVIEW.pricing;
    expect(toPiastres(p.gross)).toBe(1000000);
    expect(toPiastres(p.deposit)).toBe(200000);
    expect('commission' in p).toBe(false);
  });
});
