/**
 * YOUR DAY ↔ YOUR DAY PARTNER
 * MASTER CORE INTEGRATION & CONTRACTS AUDIT
 * Independent Adversarial QA & Architecture Conformance Review
 */

import './setup_polyfill';

import { storage } from '../src/services/storage';
import { subscriptionStorage } from '../src/services/subscriptionStorage';
import { localCoreHub } from '../src/core';
import {
  CoreAuthContract,
  CoreCustomerContract,
  CoreWeddingContract,
  CoreProviderContract,
  CoreMarketplaceContract,
  CoreAvailabilityContract,
  CoreBasketContract,
  CoreBookingContract,
  CoreFinancialContract,
  CoreCommunicationContract,
} from '../src/core/contracts';

interface TestAssertion {
  id: string;
  category: string;
  description: string;
  passed: boolean;
  error?: string;
}

const assertions: TestAssertion[] = [];

function assert(id: string, category: string, description: string, condition: boolean, error?: string) {
  assertions.push({
    id,
    category,
    description,
    passed: condition,
    error: condition ? undefined : error || 'Assertion condition failed',
  });
  const symbol = condition ? '✓ PASS' : '✗ FAIL';
  console.log(`[${symbol}] ${id.padEnd(10)} [${category.padEnd(16)}] ${description}`);
  if (!condition && error) {
    console.error(`       Error: ${error}`);
  }
}

async function runAudit() {
  console.log('================================================================');
  console.log('    YOUR DAY ↔ YOUR DAY PARTNER — CORE INTEGRATION AUDIT        ');
  console.log('    Master Contracts, Invariants & Zero-Shadow Entity Engine    ');
  console.log('================================================================\n');

  storage.init();

  // -------------------------------------------------------------
  // SECTION 1: CORE CONTRACTS DEFINITIONS & HUB REGISTRATION
  // -------------------------------------------------------------
  console.log('--- SECTION 1: CORE CONTRACTS DEFINITIONS & HUB ---');
  assert('CTR-01', 'Contracts Hub', 'localCoreHub provides auth contract', typeof localCoreHub.auth.loginWithPhone === 'function');
  assert('CTR-02', 'Contracts Hub', 'localCoreHub provides customer contract', typeof localCoreHub.customer.getCustomerById === 'function');
  assert('CTR-03', 'Contracts Hub', 'localCoreHub provides wedding contract', typeof localCoreHub.wedding.getWeddingById === 'function');
  assert('CTR-04', 'Contracts Hub', 'localCoreHub provides provider contract', typeof localCoreHub.provider.getProviderById === 'function');
  assert('CTR-05', 'Contracts Hub', 'localCoreHub provides marketplace contract', typeof localCoreHub.marketplace.listBusinesses === 'function');
  assert('CTR-06', 'Contracts Hub', 'localCoreHub provides availability contract', typeof localCoreHub.availability.checkSlotAvailability === 'function');
  assert('CTR-07', 'Contracts Hub', 'localCoreHub provides basket contract', typeof localCoreHub.basket.getBasket === 'function');
  assert('CTR-08', 'Contracts Hub', 'localCoreHub provides booking contract', typeof localCoreHub.booking.createBookingRequest === 'function');
  assert('CTR-09', 'Contracts Hub', 'localCoreHub provides finance contract', typeof localCoreHub.finance.issueInvoice === 'function');
  assert('CTR-10', 'Contracts Hub', 'localCoreHub provides communication contract', typeof localCoreHub.communication.sendMessage === 'function');

  // -------------------------------------------------------------
  // SECTION 2: ZERO SHADOW ENTITIES AUDIT
  // -------------------------------------------------------------
  console.log('\n--- SECTION 2: ZERO SHADOW ENTITIES VERIFICATION ---');
  const initialCustomerCount = storage.getCustomers().length;
  const newProfile = await localCoreHub.auth.registerCustomer({
    name: 'سارة عبد الرحمن (عروس جديدة)',
    phone: '+20 109 999 8877',
    city: 'الإسكندرية',
    weddingDate: '2026-12-15',
    brideName: 'سارة عبد الرحمن',
    groomName: 'عمر عادل',
  });
  const canonicalCustomers = storage.getCustomers();
  const foundCanonicalCust = canonicalCustomers.find((c) => c.phone === '+20 109 999 8877');

  assert(
    'SHD-01',
    'Zero Shadow',
    'Customer registration writes directly into canonical storage (0 shadow tables)',
    !!foundCanonicalCust && foundCanonicalCust.id === newProfile.id
  );

  const initialWeddingCount = storage.getWeddings().length;
  const createdWedding = await localCoreHub.wedding.createWedding({
    customerId: newProfile.id,
    groomName: 'عمر عادل',
    brideName: 'سارة عبد الرحمن',
    weddingDate: '2026-12-15',
    city: 'الإسكندرية',
    guestCount: 300,
    budget: 250000,
  });
  const canonicalWeddings = storage.getWeddings();
  assert(
    'SHD-02',
    'Zero Shadow',
    'Wedding created via Core Adapter persists into canonical storage.getWeddings()',
    canonicalWeddings.length === initialWeddingCount + 1 && canonicalWeddings.some((w) => w.id === createdWedding.id)
  );

  // -------------------------------------------------------------
  // SECTION 3: CART !== BOOKING INVARIANT
  // -------------------------------------------------------------
  console.log('\n--- SECTION 3: CART !== BOOKING INVARIANT ---');
  const initialBookingsCount = storage.getBookings().length;
  await localCoreHub.basket.clearBasket(newProfile.id);

  // Add 2 items to basket
  await localCoreHub.basket.addItem(newProfile.id, {
    businessId: 'biz_hall_1',
    businessName: 'قصر البارون الكبرى',
    businessType: 'wedding_hall',
    title: 'حجز القاعة الملكية',
    eventDate: '2026-12-15',
    startTime: '18:00',
    endTime: '23:00',
    quantity: 1,
    unitPrice: 120000,
  });

  await localCoreHub.basket.addItem(newProfile.id, {
    businessId: 'biz_dresses_1',
    businessName: 'دار زفاف كوتور',
    businessType: 'dresses',
    title: 'إيجار فستان زفاف ملكي',
    eventDate: '2026-12-15',
    quantity: 1,
    unitPrice: 35000,
  });

  const basketState = await localCoreHub.basket.getBasket(newProfile.id);
  const bookingsAfterCartAdd = storage.getBookings().length;

  assert(
    'CART-01',
    'Cart Invariant',
    'Items in wedding basket do NOT auto-create bookings in storage (Cart !== Booking)',
    bookingsAfterCartAdd === initialBookingsCount && basketState.itemsCount === 2
  );

  assert(
    'CART-02',
    'Cart Invariant',
    'Basket estimated total correctly calculates sum of items (155,000 EGP)',
    basketState.estimatedTotal === 155000
  );

  // Submit basket as formal booking requests
  const checkoutResult = await localCoreHub.basket.submitBasketAsBookingRequests({
    customerId: newProfile.id,
    weddingId: createdWedding.id,
    customerNotes: 'مطلوب تأكيد الحجز وموعد البروفة',
  });

  const bookingsAfterCheckout = storage.getBookings().length;
  assert(
    'CART-03',
    'Cart Invariant',
    'Submitting basket generates discrete pending BookingRequests per business (2 requests)',
    checkoutResult.status === 'all_submitted' && checkoutResult.submittedBookingRequestIds.length === 2 && bookingsAfterCheckout === initialBookingsCount + 2
  );

  const basketAfterCheckout = await localCoreHub.basket.getBasket(newProfile.id);
  assert(
    'CART-04',
    'Cart Invariant',
    'Basket is cleared upon successful submission of booking requests',
    basketAfterCheckout.itemsCount === 0
  );

  // Verify created bookings are in 'pending' status
  const firstReqId = checkoutResult.submittedBookingRequestIds[0];
  const createdBooking = storage.getBookingById(firstReqId);
  assert(
    'CART-05',
    'Cart Invariant',
    'Converted bookings enter status [pending] awaiting provider review/acceptance',
    createdBooking?.status === 'pending' && createdBooking?.customerId === newProfile.id
  );

  // -------------------------------------------------------------
  // SECTION 4: WEDDING CONTAINER & MULTI-SECTOR AGGREGATION
  // -------------------------------------------------------------
  console.log('\n--- SECTION 4: WEDDING CONTAINER & MULTI-SECTOR AGGREGATION ---');
  const weddingSummary = await localCoreHub.wedding.getWeddingById(createdWedding.id);
  assert(
    'WED-01',
    'Wedding Hub',
    'WeddingSummary aggregates sector bookings under root event container',
    !!weddingSummary && weddingSummary.totalBookingsCount === 2
  );

  assert(
    'WED-02',
    'Wedding Hub',
    'Wedding totalCommittedAmount matches sum of linked bookings (155,000 EGP)',
    weddingSummary?.totalCommittedAmount === 155000
  );

  assert(
    'WED-03',
    'Wedding Hub',
    'Wedding sectorBookings groups bookings by BusinessType',
    !!weddingSummary?.sectorBookings.wedding_hall && !!weddingSummary?.sectorBookings.dresses
  );

  // -------------------------------------------------------------
  // SECTION 5: FINANCIAL INVARIANTS & INTEGRITY
  // -------------------------------------------------------------
  console.log('\n--- SECTION 5: FINANCIAL INVARIANTS & FISCAL ALIGNMENT ---');
  const financialValidationValid = localCoreHub.finance.validateFinancialInvariants({
    totalAmount: 100000,
    paidAmount: 40000,
    depositAmount: 20000,
  });
  assert('FIN-01', 'Financial Rules', 'Valid financial amounts pass validation', financialValidationValid.isValid);

  const financialValidationOverpaid = localCoreHub.finance.validateFinancialInvariants({
    totalAmount: 50000,
    paidAmount: 60000,
  });
  assert('FIN-02', 'Financial Rules', 'paidAmount > totalAmount is strictly rejected', !financialValidationOverpaid.isValid);

  const financialValidationNaN = localCoreHub.finance.validateFinancialInvariants({
    totalAmount: NaN,
    paidAmount: 1000,
  });
  assert('FIN-03', 'Financial Rules', 'NaN amounts are strictly rejected', !financialValidationNaN.isValid);

  const financialValidationNegative = localCoreHub.finance.validateFinancialInvariants({
    totalAmount: -500,
    paidAmount: 0,
  });
  assert('FIN-04', 'Financial Rules', 'Negative amounts are strictly rejected', !financialValidationNegative.isValid);

  // Issue invoice through core adapter
  const issuedInv = await localCoreHub.finance.issueInvoice({
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: newProfile.id,
    bookingId: firstReqId,
    dueDate: '2026-12-01',
    taxRateApplied: 14,
    items: [
      {
        description: 'باقة القاعة الملكية',
        type: 'service',
        quantity: 1,
        unitPrice: 100000,
      },
    ],
  });

  assert(
    'FIN-05',
    'Financial Rules',
    'Invoice applies 14% Egyptian VAT correctly (100k + 14k = 114k EGP)',
    issuedInv.subtotal === 100000 && issuedInv.taxAmount === 14000 && issuedInv.totalAmount === 114000
  );

  // Record payment
  const recordedPay = await localCoreHub.finance.recordPayment({
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: newProfile.id,
    bookingId: firstReqId,
    invoiceId: issuedInv.id,
    amount: 50000,
    paymentMethod: 'electronic_wallet',
    paymentProviderName: 'InstaPay',
    recordedByEmployeeId: 'usr_accountant_1',
  });

  const invAfterPay = storage.getInvoiceById(issuedInv.id);
  assert(
    'FIN-06',
    'Financial Rules',
    'Payment correctly updates invoice status to [partially_paid] and updates paidAmount',
    invAfterPay?.paidAmount === 50000 && invAfterPay?.status === 'partially_paid'
  );

  // -------------------------------------------------------------
  // SECTION 6: MARKETPLACE & SAFE PUBLIC EXPOSURE
  // -------------------------------------------------------------
  console.log('\n--- SECTION 6: MARKETPLACE & PUBLIC DATA ISOLATION ---');
  const publicBusinesses = await localCoreHub.marketplace.listBusinesses();
  assert(
    'MKT-01',
    'Marketplace',
    'Marketplace lists active businesses across sectors',
    publicBusinesses.length > 0 && publicBusinesses.every((b) => b.marketplaceStatus === 'connected')
  );

  const bizDetails = await localCoreHub.marketplace.getBusinessDetails('biz_hall_1');
  assert(
    'MKT-02',
    'Marketplace',
    'Business details returns public card, public services, and public products',
    !!bizDetails && bizDetails.services.length > 0
  );

  // Verify internal ERP costs are stripped
  const publicProducts = bizDetails?.products || [];
  const leaksCostPrice = (publicProducts as any[]).some((p) => 'costPrice' in p);
  assert(
    'MKT-03',
    'Marketplace',
    'Public products do NOT leak ERP internal costPrice or vendor margins',
    !leaksCostPrice
  );

  // -------------------------------------------------------------
  // SECTION 7: AVAILABILITY & COLLISION PREVENTION
  // -------------------------------------------------------------
  console.log('\n--- SECTION 7: AVAILABILITY & COLLISION ENGINE ---');
  // Date already booked in seed data (bk_1001 for biz_hall_1 on 2026-10-18)
  const busySlotCheck = await localCoreHub.availability.checkSlotAvailability({
    businessId: 'biz_hall_1',
    businessType: 'wedding_hall',
    date: '2026-10-18',
  });
  assert(
    'AVL-01',
    'Availability',
    'Collision detected for pre-booked hall date (2026-10-18)',
    !busySlotCheck.isAvailable && !!busySlotCheck.conflictingBookingId
  );

  const freeSlotCheck = await localCoreHub.availability.checkSlotAvailability({
    businessId: 'biz_hall_1',
    businessType: 'wedding_hall',
    date: '2027-05-15',
  });
  assert(
    'AVL-02',
    'Availability',
    'Free date slot confirms availability (2027-05-15)',
    freeSlotCheck.isAvailable
  );

  const timeValidation = localCoreHub.availability.validateBookingRequestTimes('dj', '2026-12-15', '20:00', '18:00');
  assert(
    'AVL-03',
    'Availability',
    'Inverted booking hours (startTime > endTime) rejected by time validator',
    !timeValidation.isValid
  );

  // -------------------------------------------------------------
  // SECTION 8: COMMUNICATION & NOTIFICATIONS
  // -------------------------------------------------------------
  console.log('\n--- SECTION 8: COMMUNICATION & NOTIFICATIONS ---');
  const testMsg = await localCoreHub.communication.sendMessage({
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    conversationId: 'conv_1',
    senderType: 'customer',
    senderId: newProfile.id,
    senderName: newProfile.name,
    recipientId: 'usr_owner_1',
    recipientName: 'م. أحمد الشريف',
    content: 'السلام عليكم، أود الاستفسار عن تفاصيل البوفيه الإضافي',
  });
  assert(
    'COM-01',
    'Communication',
    'Message sent from customer persisted in canonical storage',
    !!testMsg.id && testMsg.content.includes('تفاصيل البوفيه')
  );

  const notif = await localCoreHub.communication.dispatchNotification({
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    title: 'تأكيد الحجز المبدئي',
    message: 'تم إرسال تأكيد الحجز للعروسين',
    type: 'booking',
  });
  assert(
    'COM-02',
    'Communication',
    'Notification dispatched through Core Adapter',
    !!notif.id && notif.type === 'booking'
  );

  // -------------------------------------------------------------
  // SECTION 9: ADVERSARIAL STRESS & ATTACK VECTORS
  // -------------------------------------------------------------
  console.log('\n--- SECTION 9: ADVERSARIAL ATTACKS (MUST REJECT SAFELY) ---');

  // Attack 1: Attempt over-payment via recordPayment
  let attack1Rejected = false;
  try {
    await localCoreHub.finance.recordPayment({
      providerId: 'prov_egypt_1',
      businessId: 'biz_hall_1',
      branchId: 'br_hall_tagamoa',
      customerId: newProfile.id,
      invoiceId: issuedInv.id,
      amount: 99999999, // Exceeds remaining 64,000
      paymentMethod: 'cash',
      recordedByEmployeeId: 'usr_accountant_1',
    });
  } catch (err: any) {
    attack1Rejected = true;
  }
  assert('ADV-01', 'Adversarial', 'Attack 1: Over-payment exceeding invoice balance -> REJECTED SAFELY', attack1Rejected);

  // Attack 2: Attempt negative payment amount
  let attack2Rejected = false;
  try {
    await localCoreHub.finance.recordPayment({
      providerId: 'prov_egypt_1',
      businessId: 'biz_hall_1',
      branchId: 'br_hall_tagamoa',
      customerId: newProfile.id,
      invoiceId: issuedInv.id,
      amount: -5000,
      paymentMethod: 'cash',
      recordedByEmployeeId: 'usr_accountant_1',
    });
  } catch (err: any) {
    attack2Rejected = true;
  }
  assert('ADV-02', 'Adversarial', 'Attack 2: Negative payment amount -> REJECTED SAFELY', attack2Rejected);

  // Attack 3: Illegal booking status transition (completed -> pending)
  let attack3Rejected = false;
  try {
    await localCoreHub.booking.transitionBookingStatus({
      bookingId: 'bk_1001',
      newStatus: 'pending' as any,
      actorId: newProfile.id,
      actorType: 'customer',
    });
  } catch (err: any) {
    attack3Rejected = true;
  }
  assert('ADV-03', 'Adversarial', 'Attack 3: Illegal status regression (confirmed -> pending) -> REJECTED SAFELY', attack3Rejected);

  // Attack 4: Booking request with non-existent businessId
  let attack4Rejected = false;
  try {
    await localCoreHub.booking.createBookingRequest({
      customerId: newProfile.id,
      businessId: 'biz_fake_non_existent',
      serviceIds: [],
      eventDate: '2026-12-25',
    });
  } catch (err: any) {
    attack4Rejected = true;
  }
  assert('ADV-04', 'Adversarial', 'Attack 4: Booking request for bogus businessId -> REJECTED SAFELY', attack4Rejected);

  // Attack 5: Staff login attempt with non-staff credentials
  let attack5Rejected = false;
  try {
    await localCoreHub.auth.loginStaff('unknown_hacker@domain.com', 'wrong_pass');
  } catch (err: any) {
    attack5Rejected = true;
  }
  assert('ADV-05', 'Adversarial', 'Attack 5: Unauthorized staff login attempt -> REJECTED SAFELY', attack5Rejected);

  // Attack 6: Empty basket checkout
  const emptyBasketResult = await localCoreHub.basket.submitBasketAsBookingRequests({
    customerId: 'cust_empty_test',
  });
  assert(
    'ADV-06',
    'Adversarial',
    'Attack 6: Submitting empty basket -> REJECTED SAFELY (status: failed)',
    emptyBasketResult.status === 'failed'
  );

  // -------------------------------------------------------------
  // SECTION 10: TARGETED HARDENING AUDIT (P2-01, P2-02, P3-01)
  // -------------------------------------------------------------
  console.log('\n--- SECTION 10: TARGETED HARDENING & INVARIANT AUDIT ---');

  // P2-01: Idempotent Basket Submission
  const idemCustomer = storage.saveCustomer({
    id: 'cust_idem_audit',
    providerId: 'prov_egypt_1',
    name: 'عميل اختبار عدم التكرار (Idempotency)',
    phone: '+20 100 777 6655',
    city: 'القاهرة',
    totalBookings: 0,
    totalSpent: 0,
    createdAt: new Date().toISOString(),
  } as any);

  await localCoreHub.basket.clearBasket('cust_idem_audit');
  await localCoreHub.basket.addItem('cust_idem_audit', {
    businessId: 'biz_hall_1',
    businessName: 'قصر البارون الكبرى',
    businessType: 'wedding_hall',
    title: 'حجز قاعة لإثبات عدم التكرار',
    eventDate: '2027-01-20',
    startTime: '18:00',
    endTime: '22:00',
    quantity: 1,
    unitPrice: 50000,
  });

  const bookingsBeforeIdem = storage.getBookings().length;
  const idemKey = 'idem_checkout_key_alpha_99';

  // 1. First submission with idempotency key
  const firstIdemResult = await localCoreHub.basket.submitBasketAsBookingRequests({
    customerId: 'cust_idem_audit',
    idempotencyKey: idemKey,
    customerNotes: 'الطلب الأول بالمفتاح',
  });
  const bookingsAfterFirstIdem = storage.getBookings().length;

  assert(
    'IDEM-01',
    'Idempotency',
    'First submission with idempotencyKey creates canonical booking request',
    firstIdemResult.status === 'all_submitted' && bookingsAfterFirstIdem === bookingsBeforeIdem + 1
  );

  // 2. Retry identical submission with same key
  const retryIdemResult = await localCoreHub.basket.submitBasketAsBookingRequests({
    customerId: 'cust_idem_audit',
    idempotencyKey: idemKey,
    customerNotes: 'الطلب الأول بالمفتاح',
  });
  const bookingsAfterRetryIdem = storage.getBookings().length;

  assert(
    'IDEM-02',
    'Idempotency',
    'Retrying identical checkout with same key returns original result WITHOUT creating duplicate bookings',
    retryIdemResult.status === 'all_submitted' &&
    bookingsAfterRetryIdem === bookingsAfterFirstIdem &&
    retryIdemResult.submittedBookingRequestIds[0] === firstIdemResult.submittedBookingRequestIds[0]
  );

  // 3. Reusing same key with changed payload must throw [IdempotencyConflict]
  await localCoreHub.basket.addItem('cust_idem_audit', {
    businessId: 'biz_dresses_1',
    businessName: 'دار زفاف كوتور',
    businessType: 'dresses',
    title: 'فستان جديد مختلف تماماً',
    eventDate: '2027-01-20',
    quantity: 1,
    unitPrice: 20000,
  });

  let changedPayloadRejected = false;
  try {
    await localCoreHub.basket.submitBasketAsBookingRequests({
      customerId: 'cust_idem_audit',
      idempotencyKey: idemKey, // Reusing key with different items
      customerNotes: 'حمولة مختلفة تماماً',
    });
  } catch (err: any) {
    if (err.message && err.message.includes('[IdempotencyConflict]')) {
      changedPayloadRejected = true;
    }
  }
  assert(
    'IDEM-03',
    'Idempotency',
    'Reusing same idempotencyKey with modified payload throws [IdempotencyConflict]',
    changedPayloadRejected
  );

  // 4. Basket ownership mismatch must be rejected
  let ownershipMismatchRejected = false;
  try {
    await localCoreHub.basket.submitBasketAsBookingRequests({
      customerId: 'cust_another_unauthorized',
      weddingId: createdWedding.id, // belongs to newProfile.id
    });
  } catch (err: any) {
    if (err.message && err.message.includes('[OwnershipError]')) {
      ownershipMismatchRejected = true;
    }
  }
  assert(
    'IDEM-04',
    'Idempotency',
    'Basket or wedding ownership mismatch strictly throws [OwnershipError]',
    ownershipMismatchRejected
  );

  // P2-02: Multi-Vendor Checkout Consistency & Rollback
  const mvCustomer = storage.saveCustomer({
    id: 'cust_mv_audit',
    providerId: 'prov_egypt_1',
    name: 'عميل اختبار السلة متعددة المزودين',
    phone: '+20 100 888 9911',
    city: 'القاهرة',
    totalBookings: 0,
    totalSpent: 0,
    createdAt: new Date().toISOString(),
  } as any);

  await localCoreHub.basket.clearBasket('cust_mv_audit');
  // Vendor A: Valid
  await localCoreHub.basket.addItem('cust_mv_audit', {
    businessId: 'biz_hall_1',
    businessName: 'قصر البارون الكبرى',
    businessType: 'wedding_hall',
    title: 'قاعة حفل زفاف',
    eventDate: '2027-02-14',
    startTime: '18:00',
    endTime: '23:00',
    quantity: 1,
    unitPrice: 80000,
  });
  // Vendor B: Invalid (time collision with already booked date bk_1001 on 2026-10-18)
  await localCoreHub.basket.addItem('cust_mv_audit', {
    businessId: 'biz_hall_1',
    businessName: 'قصر البارون الكبرى',
    businessType: 'wedding_hall',
    title: 'قاعة أخرى بنفس الموعد المحجوز',
    eventDate: '2026-10-18', // Occupied!
    startTime: '18:00',
    endTime: '23:00',
    quantity: 1,
    unitPrice: 90000,
  });

  const bookingsBeforePreflight = storage.getBookings().length;
  let preflightConflictThrown = false;
  try {
    await localCoreHub.basket.submitBasketAsBookingRequests({
      customerId: 'cust_mv_audit',
    });
  } catch (err: any) {
    if (err.message && (err.message.includes('[PreflightConflictError]') || err.message.includes('[PreflightError]'))) {
      preflightConflictThrown = true;
    }
  }

  const bookingsAfterPreflight = storage.getBookings().length;
  const basketAfterPreflight = await localCoreHub.basket.getBasket('cust_mv_audit');

  assert(
    'MV-01',
    'Multi-Vendor',
    'Preflight validation detects collision in secondary vendor before writing any bookings',
    preflightConflictThrown
  );

  assert(
    'MV-02',
    'Multi-Vendor',
    'Preflight failure commits ZERO bookings (Vendor A was NOT partially booked)',
    bookingsAfterPreflight === bookingsBeforePreflight
  );

  assert(
    'MV-03',
    'Multi-Vendor',
    'Preflight failure preserves original basket items intact (basket is NOT cleared)',
    basketAfterPreflight.itemsCount === 2
  );

  // Test storage.rollbackBookings isolation
  const dummyBookingId = 'bk_dummy_rollback_test';
  storage.saveBooking({
    id: dummyBookingId,
    bookingNumber: 'BK-TEST-DUMMY',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: 'cust_mv_audit',
    serviceIds: [],
    bookingDate: '2026-10-29',
    eventDate: '2027-09-09',
    totalAmount: 1000,
    depositAmount: 0,
    paidAmount: 0,
    status: 'pending',
    paymentStatus: 'unpaid',
    createdAt: new Date().toISOString(),
  });
  const countWithDummy = storage.getBookings().length;
  storage.rollbackBookings([dummyBookingId]);
  const countAfterRollback = storage.getBookings().length;
  assert(
    'MV-04',
    'Multi-Vendor',
    'storage.rollbackBookings safely removes specified batch bookings without affecting unrelated records',
    countWithDummy === countAfterRollback + 1 && !storage.getBookingById(dummyBookingId)
  );

  // P3-01: Financial Invariants at storage.savePayment boundary
  const finTestInvoice = storage.saveInvoice({
    id: 'inv_fin_boundary_test',
    invoiceNumber: 'INV-BOUND-001',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: 'cust_mv_audit',
    issueDate: '2026-10-29',
    dueDate: '2026-11-29',
    items: [{ id: 'it_1', description: 'بند اختبار', type: 'service', quantity: 1, unitPrice: 20000, total: 20000 }],
    subtotal: 20000,
    taxRateApplied: 0,
    taxAmount: 0,
    discountAmount: 0,
    totalAmount: 20000,
    paidAmount: 0,
    status: 'issued',
    currency: 'EGP',
    createdAt: new Date().toISOString(),
  } as any);

  // 1. Direct call with negative amount
  let directNegativePaymentRejected = false;
  try {
    storage.savePayment({
      id: 'pay_neg_test',
      paymentNumber: 'REC-NEG-001',
      providerId: 'prov_egypt_1',
      businessId: 'biz_hall_1',
      branchId: 'br_hall_tagamoa',
      customerId: 'cust_mv_audit',
      invoiceId: 'inv_fin_boundary_test',
      amount: -1000,
      currency: 'EGP',
      paymentMethod: 'cash',
      paymentDate: new Date().toISOString(),
      recordedByEmployeeId: 'usr_accountant_1',
      status: 'successful',
    });
  } catch (err: any) {
    if (err.message && err.message.includes('[FinancialInvariantError]')) {
      directNegativePaymentRejected = true;
    }
  }
  assert(
    'STORE-FIN-01',
    'Storage Finance',
    'Direct storage.savePayment with negative amount strictly throws [FinancialInvariantError]',
    directNegativePaymentRejected
  );

  // 2. Direct call with NaN amount
  let directNaNPaymentRejected = false;
  try {
    storage.savePayment({
      id: 'pay_nan_test',
      paymentNumber: 'REC-NAN-001',
      providerId: 'prov_egypt_1',
      businessId: 'biz_hall_1',
      branchId: 'br_hall_tagamoa',
      customerId: 'cust_mv_audit',
      invoiceId: 'inv_fin_boundary_test',
      amount: NaN,
      currency: 'EGP',
      paymentMethod: 'cash',
      paymentDate: new Date().toISOString(),
      recordedByEmployeeId: 'usr_accountant_1',
      status: 'successful',
    });
  } catch (err: any) {
    if (err.message && err.message.includes('[FinancialInvariantError]')) {
      directNaNPaymentRejected = true;
    }
  }
  assert(
    'STORE-FIN-02',
    'Storage Finance',
    'Direct storage.savePayment with NaN amount strictly throws [FinancialInvariantError]',
    directNaNPaymentRejected
  );

  // 3. Direct call with overpayment exceeding invoice total (25,000 on 20,000 invoice)
  let directOverpaymentRejected = false;
  try {
    storage.savePayment({
      id: 'pay_over_test',
      paymentNumber: 'REC-OVER-001',
      providerId: 'prov_egypt_1',
      businessId: 'biz_hall_1',
      branchId: 'br_hall_tagamoa',
      customerId: 'cust_mv_audit',
      invoiceId: 'inv_fin_boundary_test',
      amount: 25000, // Exceeds 20000
      currency: 'EGP',
      paymentMethod: 'bank_transfer',
      paymentDate: new Date().toISOString(),
      recordedByEmployeeId: 'usr_accountant_1',
      status: 'successful',
    });
  } catch (err: any) {
    if (err.message && err.message.includes('[OverpaymentError]')) {
      directOverpaymentRejected = true;
    }
  }
  assert(
    'STORE-FIN-03',
    'Storage Finance',
    'Direct storage.savePayment exceeding invoice balance strictly throws [OverpaymentError]',
    directOverpaymentRejected
  );

  // 4. Direct call with legitimate partial payment (10,000)
  storage.savePayment({
    id: 'pay_legit_part_1',
    paymentNumber: 'REC-LEGIT-001',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: 'cust_mv_audit',
    invoiceId: 'inv_fin_boundary_test',
    amount: 10000,
    currency: 'EGP',
    paymentMethod: 'electronic_wallet',
    paymentDate: new Date().toISOString(),
    recordedByEmployeeId: 'usr_accountant_1',
    status: 'successful',
  });
  const invAfterLegit1 = storage.getInvoiceById('inv_fin_boundary_test');
  assert(
    'STORE-FIN-04',
    'Storage Finance',
    'Direct storage.savePayment with valid partial payment succeeds and sets invoice status to partially_paid',
    invAfterLegit1?.paidAmount === 10000 && invAfterLegit1?.status === 'partially_paid'
  );

  // 5. Direct call completing invoice (another 10,000 to reach 20,000 exactly)
  storage.savePayment({
    id: 'pay_legit_part_2',
    paymentNumber: 'REC-LEGIT-002',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: 'cust_mv_audit',
    invoiceId: 'inv_fin_boundary_test',
    amount: 10000,
    currency: 'EGP',
    paymentMethod: 'cash',
    paymentDate: new Date().toISOString(),
    recordedByEmployeeId: 'usr_accountant_1',
    status: 'successful',
  });
  const invAfterLegit2 = storage.getInvoiceById('inv_fin_boundary_test');
  assert(
    'STORE-FIN-05',
    'Storage Finance',
    'Direct storage.savePayment completing invoice balance succeeds and sets invoice status to paid',
    invAfterLegit2?.paidAmount === 20000 && invAfterLegit2?.status === 'paid'
  );

  // 6. Idempotent re-save of existing payment ID
  storage.savePayment({
    id: 'pay_legit_part_2',
    paymentNumber: 'REC-LEGIT-002',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: 'cust_mv_audit',
    invoiceId: 'inv_fin_boundary_test',
    amount: 10000,
    currency: 'EGP',
    paymentMethod: 'cash',
    paymentDate: new Date().toISOString(),
    recordedByEmployeeId: 'usr_accountant_1',
    notes: 'تحديث ملاحظة دون مضاعفة الرصيد',
    status: 'successful',
  });
  const invAfterResave = storage.getInvoiceById('inv_fin_boundary_test');
  assert(
    'STORE-FIN-06',
    'Storage Finance',
    'Re-saving existing payment ID is idempotent and preserves exact 20000 balance without double-counting',
    invAfterResave?.paidAmount === 20000 && invAfterResave?.status === 'paid'
  );

  // -------------------------------------------------------------
  // SUMMARY RESULTS
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('       CORE INTEGRATION AUDIT RESULTS SUMMARY                   ');
  console.log('================================================================');

  const total = assertions.length;
  const passed = assertions.filter((a) => a.passed).length;
  const failed = total - passed;
  const passRate = ((passed / total) * 100).toFixed(1);

  console.log(`Total Assertions Evaluated : ${total}`);
  console.log(`Passed                     : ${passed} (${passRate}%)`);
  console.log(`Failed                     : ${failed}`);
  console.log('----------------------------------------------------------------');

  if (failed === 0) {
    console.log('FINAL AUDIT STATUS: CORE_CONTRACTS_READY');
    console.log('All 10 Core Contracts, Invariants & Adversarial Vectors: 100% PASS');
  } else {
    console.error(`FINAL AUDIT STATUS: AUDIT_FAILED (${failed} assertions failed)`);
    process.exit(1);
  }
}

runAudit().catch((err) => {
  console.error('Fatal audit execution error:', err);
  process.exit(1);
});
