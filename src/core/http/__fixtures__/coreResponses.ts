/**
 * Recorded Core responses (dev-console seed).
 *
 * These are captured from the real service — every field name here is read from
 * Core, not guessed. They are the contract for the client-side translation layer.
 */

export const SESSION_PROFILE = {
  userId: 'eeeeeeee-1111-2222-3333-444444444444',
  userType: 'provider_staff',
  primaryRole: 'owner',
  displayName: 'مالك تجريبي',
  phone: '+201111111111',
  providerId: '11111111-1111-1111-1111-111111111111',
  businessId: '22222222-2222-2222-2222-222222222222',
  branchId: '33333333-3333-3333-3333-333333333333',
  // Exactly what fn_permissions issues an owner — nine names, in order.
  // `finance.read` used to sit here; Core has never issued it, and a fixture that
  // is not the contract tests nothing. The narrower roles live in
  // src/core/auth/permissions.ts (CORE_ROLE_PERMISSIONS).
  permissions: [
    'bookings.read',
    'bookings.write',
    'listings.write',
    'employees.write',
    'branches.write',
    'invoices.write',
    'ledger.read',
    'messages.write',
    'subscriptions.read',
  ],
} as const;

export const LOGIN_RESPONSE = {
  accessToken: 'eyJhbGciOiJIUzI1NiJ9.access',
  refreshToken: 'eyJhbGciOiJIUzI1NiJ9.refresh',
  expiresAt: '2026-12-10T07:00:00.000Z',
  user: SESSION_PROFILE,
} as const;

const AMOUNT = (amountPiastres: number) => ({ amountPiastres, currency: 'EGP' });

export const BOOKINGS_PAGE = {
  items: [
    {
      id: 'a866007c-f48a-4a34-a772-c3758b581047',
      bookingNumber: 'YD-2026-000003',
      providerId: '11111111-1111-1111-1111-111111111111',
      businessId: '22222222-2222-2222-2222-222222222222',
      businessName: 'قاعة الأفراح الكبرى',
      branchId: '33333333-3333-3333-3333-333333333333',
      customerId: 'b54b39cb-8a0e-448d-8662-f4e77ca52489',
      source: 'PRIVATE',
      eventDate: '2027-05-04',
      status: 'ACCEPTED',
      paymentStatus: 'UNPAID',
      paymentPolicy: 'prepaid',
      pricing: {
        net: AMOUNT(877193),
        vat: AMOUNT(122807),
        gross: AMOUNT(1000000),
        deposit: AMOUNT(200000),
        remainder: AMOUNT(677193),
        commission: AMOUNT(0),
      },
      paid: AMOUNT(0),
      items: [
        {
          id: '0d0e0f10-0000-0000-0000-000000000001',
          listingId: '55555555-5555-5555-5555-555555555555',
          name: 'إيجار قاعة الماسة',
          quantity: 1,
          unitPrice: AMOUNT(1000000),
          lineTotal: AMOUNT(1000000),
        },
      ],
      createdAt: '2026-12-10T06:31:20.000Z',
    },
  ],
  nextCursor: null,
} as const;

export const PAYMENTS_PAGE = {
  items: [
    {
      id: '7f2752c7-90f6-45b5-a68e-c48bfaf55b96',
      bookingId: 'a866007c-f48a-4a34-a772-c3758b581047',
      amount: AMOUNT(100000),
      method: 'cash',
      status: 'succeeded',
      recordedByEmployeeId: 'eeeeeeee-1111-2222-3333-444444444444',
      paidAt: '2026-12-10T06:32:10.000Z',
    },
  ],
  nextCursor: null,
} as const;

export const INVOICES_PAGE = {
  items: [
    {
      id: 'de307f23-f683-4695-86bc-5fc778ce1edb',
      invoiceNumber: 'INV-2026-000001',
      providerId: '11111111-1111-1111-1111-111111111111',
      businessId: '22222222-2222-2222-2222-222222222222',
      bookingId: 'a866007c-f48a-4a34-a772-c3758b581047',
      issueDate: '2026-12-10',
      status: 'ISSUED',
      items: [
        {
          id: 'aa000000-0000-0000-0000-000000000001',
          description: 'إيجار قاعة الماسة',
          quantity: 1,
          unitPrice: AMOUNT(877193),
          lineTotal: AMOUNT(877193),
        },
      ],
      pricing: { net: AMOUNT(877193), vat: AMOUNT(122807), gross: AMOUNT(1000000) },
    },
  ],
  nextCursor: null,
} as const;

export const CUSTOMERS_PAGE = {
  items: [
    {
      id: 'b54b39cb-8a0e-448d-8662-f4e77ca52489',
      phone: '+201084354095',
      name: 'عميل مراجعة',
      originProviderId: '11111111-1111-1111-1111-111111111111',
      createdAt: '2026-12-10T06:32:34.097Z',
    },
  ],
  nextCursor: null,
} as const;

export const RESOURCES = [
  {
    id: '44444444-4444-4444-4444-444444444444',
    businessId: '22222222-2222-2222-2222-222222222222',
    branchId: '33333333-3333-3333-3333-333333333333',
    listingId: '55555555-5555-5555-5555-555555555555',
    allocationModel: 'EXCLUSIVE_SLOT',
    timezone: 'Africa/Cairo',
  },
] as const;

export const PRICE_PREVIEW = {
  eventDate: '2027-08-01',
  lines: [
    {
      listingId: '55555555-5555-5555-5555-555555555555',
      businessId: '22222222-2222-2222-2222-222222222222',
      name: 'إيجار قاعة الماسة',
      quantity: 1,
      unitPrice: AMOUNT(1000000),
      lineTotal: AMOUNT(1000000),
    },
  ],
  pricing: {
    net: AMOUNT(877193),
    vat: AMOUNT(122807),
    gross: AMOUNT(1000000),
    deposit: AMOUNT(200000),
    remainder: AMOUNT(677193),
  },
} as const;

/** إسقاط الطلب: نفس الحجز بلا commission */
export const PROJECTION = (() => {
  const { commission, ...pricing } = BOOKINGS_PAGE.items[0].pricing;
  void commission;
  return { ...BOOKINGS_PAGE.items[0], pricing };
})();

export const ERROR_PHONE_TAKEN = {
  code: 'phone_already_registered',
  messageAr: 'الرقم مسجَّل عندنا بحساب آخر',
  requestId: '0d404ce00477',
} as const;

export const ERROR_INVALID_REQUEST = {
  code: 'invalid_request',
  messageAr: 'جسم الطلب لا يطابق العقد',
  details: {
    errors: [
      { path: '/', message: "must have required property 'bookingId'", keyword: 'required' },
      { path: '/', message: "must have required property 'amountPiastres'", keyword: 'required' },
    ],
  },
  requestId: 'd68dace6a897',
} as const;
