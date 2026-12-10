import { describe, expect, it } from 'vitest';
import {
  SESSION_PROFILE, LOGIN_RESPONSE, BOOKINGS_PAGE, PROJECTION, PAYMENTS_PAGE,
  INVOICES_PAGE, CUSTOMERS_PAGE, RESOURCES, PRICE_PREVIEW, ERROR_PHONE_TAKEN,
} from './coreResponses';

const amount = (a: { amountPiastres: number }) => a.amountPiastres;

describe('الجلسة', () => {
  it('GET /auth/session ملف مسطّح — لا غلاف user', () => {
    expect(SESSION_PROFILE.userId).toBeTruthy();
    expect('user' in SESSION_PROFILE).toBe(false);
    expect('session' in SESSION_PROFILE).toBe(false);
    expect(Array.isArray(SESSION_PROFILE.permissions)).toBe(true);
  });
  it('login وحده مغلّف بـuser وفيه الرموز', () => {
    expect(LOGIN_RESPONSE.user.userId).toBe(SESSION_PROFILE.userId);
    expect(LOGIN_RESPONSE.refreshToken).toBeTruthy();
  });
});

describe('القوائم مغلّفة', () => {
  const unwrapPage = <T,>(body: unknown): T[] =>
    Array.isArray(body) ? (body as T[]) : ((body as { items?: T[] })?.items ?? []);
  it('كل قائمة { items, nextCursor }', () => {
    for (const page of [BOOKINGS_PAGE, PAYMENTS_PAGE, INVOICES_PAGE, CUSTOMERS_PAGE]) {
      expect(Array.isArray(page)).toBe(false);
      expect(page.nextCursor).toBeNull();
    }
  });
  it('unwrapPage يحوّل كل الأشكال إلى مصفوفة', () => {
    expect(unwrapPage(BOOKINGS_PAGE)).toHaveLength(1);
    expect(unwrapPage([])).toHaveLength(0);
    expect(unwrapPage(null)).toHaveLength(0);
  });
});

describe('المال كائن لا رقم', () => {
  it('الحجز: كل مبلغ { amountPiastres, currency }', () => {
    expect(amount(BOOKINGS_PAGE.items[0].pricing.gross)).toBe(1000000);
    expect(amount(BOOKINGS_PAGE.items[0].paid)).toBe(0);
  });
  it('المدفوعة: amount.amountPiastres', () => {
    expect(amount(PAYMENTS_PAGE.items[0].amount)).toBe(100000);
  });
  it('الإسقاط بلا commission، والحجز به', () => {
    expect('commission' in PROJECTION.pricing).toBe(false);
    expect('commission' in BOOKINGS_PAGE.items[0].pricing).toBe(true);
  });
});

describe('التسعير والإتاحة', () => {
  it('price-preview من سلة، وبلا commission', () => {
    expect(amount(PRICE_PREVIEW.pricing.gross)).toBe(1000000);
    expect('commission' in PRICE_PREVIEW.pricing).toBe(false);
  });
  it('resourceId يُطابَق بـlistingId ولا يساويه', () => {
    const listingId = BOOKINGS_PAGE.items[0].items[0].listingId;
    const resource = RESOURCES.find((r) => r.listingId === listingId);
    expect(resource?.id).toBe('44444444-4444-4444-4444-444444444444');
    expect(resource?.id).not.toBe(listingId);
  });
});

describe('الأخطاء', () => {
  it('phone_already_registered ليست SLOT_CONFLICT', () => {
    expect(ERROR_PHONE_TAKEN.code).toBe('phone_already_registered');
  });
});
