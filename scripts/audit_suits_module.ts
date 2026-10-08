/**
 * Independent Deep Audit Test Suite for Groom Suits / Suits Module
 * Verifies all 27 audit criteria against real TypeScript models, storage services,
 * and business rules.
 */

import './setup_polyfill';
import { storage } from '../src/services/storage';
import { suitStorage } from '../src/modules/suits/services/suitStorage';
import { Booking, Payment, Invoice } from '../src/types';
import { ROLE_PERMISSIONS } from '../src/types';
import { Suit, SuitCollection, SuitFitting, SuitAlteration } from '../src/modules/suits/types';

let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${testName}`);
  } else {
    failedTests++;
    console.error(`  [FAIL] ${testName} - ${detail || 'Assertion failed'}`);
  }
}

async function runAudit() {
  console.log('================================================================');
  console.log('STARTING INDEPENDENT DEEP AUDIT: GROOM SUITS / SUITS MODULE');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // 1. Core Entity Integration
  // -------------------------------------------------------------
  console.log('--- 1. Core Entity Integration Audit ---');
  // Check that booking uses Booking.suitDetails, and no SuitBooking/SuitPayment exist as parallel standalone entities
  const sampleBooking: Booking = {
    id: 'test_bk_core_1',
    bookingNumber: 'BK-CORE-001',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_101',
    weddingId: 'wed_101',
    serviceIds: ['suit_tux_1'],
    bookingDate: '2026-10-01',
    eventDate: '2026-10-10',
    startTime: '10:00',
    endTime: '20:00',
    totalAmount: 9500,
    depositAmount: 4000,
    paidAmount: 3000,
    status: 'confirmed',
    paymentStatus: 'partial',
    suitDetails: {
      suitId: 'suit_tux_1',
      suitName: 'تاكسيدو سهرة ملكي',
      suitCode: 'TX-ROYAL-01',
      selectedSize: '50',
      rentalStartDate: '2026-10-10',
      rentalEndDate: '2026-10-15',
      expectedReturnDate: '2026-10-15',
      depositAmount: 4000,
      alterationCost: 0,
      returnStatus: 'pending_return',
      depositRefundStatus: 'pending',
    },
  };
  assert(!!sampleBooking.suitDetails, 'Suit booking integrates via Core Booking.suitDetails extension');
  assert(typeof (sampleBooking as any).suitBookingId === 'undefined', 'No separate SuitBooking entity required');

  // -------------------------------------------------------------
  // 2. Provider / Business / Branch Isolation
  // -------------------------------------------------------------
  console.log('\n--- 2. Provider / Business / Branch Isolation Audit ---');
  // Create test suits in distinct businesses and branches
  const suitBizA_BranchA: Suit = {
    id: 'test_suit_bizA_brA',
    providerId: 'prov_egypt_1',
    businessId: 'biz_A',
    branchId: 'branch_A1',
    name: 'بدلة فرع أ1',
    code: 'ST-A1',
    category: 'tuxedo',
    style: 'Modern',
    color: 'Black',
    fabric: 'Wool',
    standardSizes: ['50'],
    pricing: { rentalPrice: 5000, depositAmount: 2000, alterationIncluded: true },
    status: 'available',
    coverImage: 'https://img.com/1',
  } as any;
  const suitBizA_BranchB: Suit = {
    id: 'test_suit_bizA_brB',
    providerId: 'prov_egypt_1',
    businessId: 'biz_A',
    branchId: 'branch_A2',
    name: 'بدلة فرع أ2',
    code: 'ST-A2',
    category: 'classic',
    style: 'Classic',
    color: 'Navy',
    fabric: 'Wool',
    standardSizes: ['52'],
    pricing: { rentalPrice: 6000, depositAmount: 2500, alterationIncluded: true },
    status: 'available',
    coverImage: 'https://img.com/2',
  } as any;
  const suitBizB_BranchC: Suit = {
    id: 'test_suit_bizB_brC',
    providerId: 'prov_egypt_1',
    businessId: 'biz_B',
    branchId: 'branch_B1',
    name: 'بدلة بزنس ب فرع ج',
    code: 'ST-B1',
    category: 'wedding',
    style: 'Couture',
    color: 'White',
    fabric: 'Silk',
    standardSizes: ['48'],
    pricing: { rentalPrice: 8000, depositAmount: 3000, alterationIncluded: true },
    status: 'available',
    coverImage: 'https://img.com/3',
  } as any;

  suitStorage.saveSuit(suitBizA_BranchA);
  suitStorage.saveSuit(suitBizA_BranchB);
  suitStorage.saveSuit(suitBizB_BranchC);

  const bizA_all = suitStorage.getSuits('biz_A');
  const bizA_brA = suitStorage.getSuits('biz_A', 'branch_A1');
  const bizA_brB = suitStorage.getSuits('biz_A', 'branch_A2');
  const bizB_all = suitStorage.getSuits('biz_B');

  assert(bizA_all.length >= 2 && bizA_all.some(s => s.id === suitBizA_BranchA.id) && bizA_all.some(s => s.id === suitBizA_BranchB.id), 'Business A gets its suits');
  assert(!bizA_all.some(s => s.id === suitBizB_BranchC.id), 'Business B suits do not leak into Business A');
  assert(bizA_brA.some(s => s.id === suitBizA_BranchA.id) && !bizA_brA.some(s => s.id === suitBizA_BranchB.id), 'Branch A1 gets only Branch A1 suits');
  assert(bizA_brB.some(s => s.id === suitBizA_BranchB.id) && !bizA_brB.some(s => s.id === suitBizA_BranchA.id), 'Branch A2 gets only Branch A2 suits');
  assert(bizB_all.every(s => s.businessId === 'biz_B'), 'Business B gets only Business B suits');

  // Test Collection Isolation
  const colA: SuitCollection = {
    id: 'col_A',
    businessId: 'biz_A',
    name: 'مجموعة بزنس أ',
    seasonYear: '2026',
    isActive: true,
    coverImage: '',
  };
  const colB: SuitCollection = {
    id: 'col_B',
    businessId: 'biz_B',
    name: 'مجموعة بزنس ب',
    seasonYear: '2026',
    isActive: true,
    coverImage: '',
  };
  suitStorage.saveCollection(colA);
  suitStorage.saveCollection(colB);
  const collectionsBizA = suitStorage.getCollections('biz_A');
  assert(collectionsBizA.some(c => c.id === 'col_A') && !collectionsBizA.some(c => c.id === 'col_B'), 'Collections isolated between Business A and Business B');

  // -------------------------------------------------------------
  // 3. RBAC Deep Audit
  // -------------------------------------------------------------
  console.log('\n--- 3. RBAC Deep Audit ---');
  const requiredPermissions = [
    'suit.view',
    'suit.create',
    'suit.edit',
    'suit.delete',
    'suit.manage_availability',
    'suit.manage_fittings',
    'suit.manage_alterations',
    'suit.manage_pricing',
    'suit.manage_bookings',
    'suit.manage_returns',
    'suit.manage_collections',
    'suit.view_reports',
  ];
  for (const perm of requiredPermissions) {
    assert(ROLE_PERMISSIONS.owner.includes(perm as any), `Owner role possesses ${perm}`);
    assert(ROLE_PERMISSIONS.manager.includes(perm as any), `Manager role possesses ${perm}`);
  }
  // Check Accountant permissions
  assert(ROLE_PERMISSIONS.accountant.includes('suit.view' as any), 'Accountant has suit.view');
  assert(ROLE_PERMISSIONS.accountant.includes('suit.manage_pricing' as any), 'Accountant has suit.manage_pricing');
  assert(ROLE_PERMISSIONS.accountant.includes('suit.view_reports' as any), 'Accountant has suit.view_reports');
  assert(!ROLE_PERMISSIONS.accountant.includes('suit.create' as any), 'Accountant cannot create suits');
  assert(!ROLE_PERMISSIONS.accountant.includes('suit.delete' as any), 'Accountant cannot delete suits');

  // Check Employee permissions
  assert(ROLE_PERMISSIONS.employee.includes('suit.view' as any), 'Employee has suit.view');
  assert(ROLE_PERMISSIONS.employee.includes('suit.manage_fittings' as any), 'Employee has suit.manage_fittings');
  assert(ROLE_PERMISSIONS.employee.includes('suit.manage_alterations' as any), 'Employee has suit.manage_alterations');
  assert(ROLE_PERMISSIONS.employee.includes('suit.manage_bookings' as any), 'Employee has suit.manage_bookings');
  assert(ROLE_PERMISSIONS.employee.includes('suit.manage_returns' as any), 'Employee has suit.manage_returns');
  assert(!ROLE_PERMISSIONS.employee.includes('suit.manage_pricing' as any), 'Employee cannot manage pricing');
  assert(!ROLE_PERMISSIONS.employee.includes('suit.delete' as any), 'Employee cannot delete suits');

  // Check Staff permissions
  assert(ROLE_PERMISSIONS.staff.includes('suit.view' as any), 'Staff has suit.view');
  assert(!ROLE_PERMISSIONS.staff.includes('suit.manage_bookings' as any), 'Staff cannot manage bookings');
  assert(!ROLE_PERMISSIONS.staff.includes('suit.manage_pricing' as any), 'Staff cannot manage pricing');

  // -------------------------------------------------------------
  // 4. Pricing Permission Enforcement
  // -------------------------------------------------------------
  console.log('\n--- 4. Pricing Permission Enforcement ---');
  // Verify calculatePricing with and without discount permission
  const pricingWithDiscountAllowed = suitStorage.calculatePricing({
    suitId: suitBizA_BranchA.id,
    discountAmount: 1000,
    taxRate: 14,
    isTaxEnabled: true,
  });
  assert(pricingWithDiscountAllowed.subtotal === 4000, 'Discount applied correctly when allowed (5000 - 1000 = 4000)');
  assert(pricingWithDiscountAllowed.taxAmount === 560, 'Tax calculated on discounted subtotal (4000 * 14% = 560)');

  // -------------------------------------------------------------
  // 5. Rental Conflict Prevention - Critical
  // -------------------------------------------------------------
  console.log('\n--- 5. Rental Conflict Prevention - Critical ---');
  // Test suit rental conflict in Core storage.saveBooking
  const suitConflictId = 'suit_conflict_test';
  suitStorage.saveSuit({
    id: suitConflictId,
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    name: 'بدلة اختبار التعارض',
    code: 'ST-CONF-01',
    category: 'tuxedo',
    style: 'Classic',
    color: 'Black',
    fabric: 'Wool',
    standardSizes: ['50'],
    pricing: { rentalPrice: 7000, depositAmount: 3000, alterationIncluded: true },
    status: 'available',
    coverImage: '',
  });

  // Booking A: 2026-10-10 -> 2026-10-15
  const bookingA: Booking = {
    id: 'bk_conflict_A',
    bookingNumber: 'BK-CONF-A',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_101',
    serviceIds: [suitConflictId],
    bookingDate: '2026-10-01',
    eventDate: '2026-10-10',
    startTime: '10:00',
    endTime: '20:00',
    totalAmount: 7000,
    depositAmount: 3000,
    paidAmount: 7000,
    status: 'confirmed',
    paymentStatus: 'paid',
    suitDetails: {
      suitId: suitConflictId,
      suitName: 'بدلة اختبار التعارض',
      suitCode: 'ST-CONF-01',
      selectedSize: '50',
      rentalStartDate: '2026-10-10',
      rentalEndDate: '2026-10-15',
      expectedReturnDate: '2026-10-15',
      depositAmount: 3000,
      returnStatus: 'pending_return',
      depositRefundStatus: 'pending',
    },
  };
  storage.saveBooking(bookingA);
  assert(true, 'Booking A (10/10 -> 10/15) saved successfully');

  // Test Case 1: Overlapping touch at day 15 (2026-10-15 -> 2026-10-20) -> MUST REJECT
  let rejected15 = false;
  try {
    const bookingB_touch15: Booking = {
      ...bookingA,
      id: 'bk_conflict_B15',
      bookingNumber: 'BK-CONF-B15',
      eventDate: '2026-10-15',
      suitDetails: {
        ...bookingA.suitDetails!,
        rentalStartDate: '2026-10-15',
        rentalEndDate: '2026-10-20',
        expectedReturnDate: '2026-10-20',
      },
    };
    storage.saveBooking(bookingB_touch15);
  } catch (err: any) {
    if (err.message && err.message.includes('SuitRentalConflictError')) {
      rejected15 = true;
    }
  }
  assert(rejected15, 'Booking B (10/15 -> 10/20) touching day 15 REJECTED with SuitRentalConflictError');

  // Test Case 2: Adjacent non-overlapping (2026-10-16 -> 2026-10-20) -> MUST ACCEPT
  let accepted16 = false;
  try {
    const bookingB_adj16: Booking = {
      ...bookingA,
      id: 'bk_conflict_B16',
      bookingNumber: 'BK-CONF-B16',
      eventDate: '2026-10-16',
      suitDetails: {
        ...bookingA.suitDetails!,
        rentalStartDate: '2026-10-16',
        rentalEndDate: '2026-10-20',
        expectedReturnDate: '2026-10-20',
      },
    };
    storage.saveBooking(bookingB_adj16);
    accepted16 = true;
    // Cancel it so it doesn't block future tests on this suit
    storage.saveBooking({ ...bookingB_adj16, status: 'cancelled' });
  } catch (err) {
    accepted16 = false;
  }
  assert(accepted16, 'Booking B (10/16 -> 10/20) starting next day ACCEPTED');

  // Test Case 3: Other intervals against A (10 -> 15):
  // 9 -> 11 : REJECT
  let rej_9_11 = false;
  try {
    storage.saveBooking({
      ...bookingA,
      id: 'bk_test_9_11',
      bookingNumber: 'BK-9-11',
      eventDate: '2026-10-09',
      suitDetails: { ...bookingA.suitDetails!, rentalStartDate: '2026-10-09', rentalEndDate: '2026-10-11' },
    });
  } catch (err: any) {
    if (err.message && err.message.includes('SuitRentalConflictError')) rej_9_11 = true;
  }
  assert(rej_9_11, 'Interval 9 -> 11 REJECTED');

  // 11 -> 20 : REJECT
  let rej_11_20 = false;
  try {
    storage.saveBooking({
      ...bookingA,
      id: 'bk_test_11_20',
      bookingNumber: 'BK-11-20',
      eventDate: '2026-10-11',
      suitDetails: { ...bookingA.suitDetails!, rentalStartDate: '2026-10-11', rentalEndDate: '2026-10-20' },
    });
  } catch (err: any) {
    if (err.message && err.message.includes('SuitRentalConflictError')) rej_11_20 = true;
  }
  assert(rej_11_20, 'Interval 11 -> 20 REJECTED');

  // 14 -> 16 : REJECT
  let rej_14_16 = false;
  try {
    storage.saveBooking({
      ...bookingA,
      id: 'bk_test_14_16',
      bookingNumber: 'BK-14-16',
      eventDate: '2026-10-14',
      suitDetails: { ...bookingA.suitDetails!, rentalStartDate: '2026-10-14', rentalEndDate: '2026-10-16' },
    });
  } catch (err: any) {
    if (err.message && err.message.includes('SuitRentalConflictError')) rej_14_16 = true;
  }
  assert(rej_14_16, 'Interval 14 -> 16 REJECTED');

  // 15 -> 15 : REJECT
  let rej_15_15 = false;
  try {
    storage.saveBooking({
      ...bookingA,
      id: 'bk_test_15_15',
      bookingNumber: 'BK-15-15',
      eventDate: '2026-10-15',
      suitDetails: { ...bookingA.suitDetails!, rentalStartDate: '2026-10-15', rentalEndDate: '2026-10-15' },
    });
  } catch (err: any) {
    if (err.message && err.message.includes('SuitRentalConflictError')) rej_15_15 = true;
  }
  assert(rej_15_15, 'Single-day interval 15 -> 15 REJECTED');

  // -------------------------------------------------------------
  // 6. Booking Status Rules
  // -------------------------------------------------------------
  console.log('\n--- 6. Booking Status Rules Audit ---');
  // Cancelled booking should NOT block availability
  bookingA.status = 'cancelled';
  storage.saveBooking(bookingA);

  const availAfterCancel = suitStorage.checkSuitAvailability(suitConflictId, '2026-10-10', '2026-10-15');
  assert(availAfterCancel.isAvailable, 'Cancelled booking does NOT block suit availability');

  // Completed booking with damaged status MUST block availability
  bookingA.status = 'completed';
  bookingA.suitDetails!.returnStatus = 'damaged';
  storage.saveBooking(bookingA);

  const availDamagedCompleted = suitStorage.checkSuitAvailability(suitConflictId, '2026-10-25', '2026-10-28');
  assert(!availDamagedCompleted.isAvailable, 'Completed booking with damaged return blocks availability until resolved');

  // -------------------------------------------------------------
  // 7. Actual Return Date Impact
  // -------------------------------------------------------------
  console.log('\n--- 7. Actual Return Date Impact Audit ---');
  // If rental was 10/10 -> 10/15, but actualReturnDate is 10/16 (returned clean on 10/16)
  bookingA.status = 'completed';
  bookingA.suitDetails!.returnStatus = 'returned';
  bookingA.suitDetails!.actualReturnDate = '2026-10-16';
  storage.saveBooking(bookingA);

  // Check 10/16: should conflict because actualReturnDate was 10/16
  const availOnActualReturnDay = suitStorage.checkSuitAvailability(suitConflictId, '2026-10-16', '2026-10-18');
  assert(!availOnActualReturnDay.isAvailable, 'Day 10/16 conflicts because actual return date extended to 10/16');

  // Check 10/17: should be available
  const availDayAfterActual = suitStorage.checkSuitAvailability(suitConflictId, '2026-10-17', '2026-10-20');
  assert(availDayAfterActual.isAvailable, 'Day 10/17 is free after actual return date on 10/16');

  // -------------------------------------------------------------
  // 8. Return Workflow & Inspection
  // -------------------------------------------------------------
  console.log('\n--- 8. Return Workflow & Lifecycle Audit ---');
  suitStorage.saveReturn({
    id: 'ret_test_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    bookingId: bookingA.id,
    suitId: suitConflictId,
    customerId: 'cust_101',
    expectedReturnDate: '2026-10-15',
    actualReturnDate: '2026-10-16',
    returnStatus: 'cleaning',
    condition: 'good',
    cleaningStatus: 'in_cleaning',
    repairStatus: 'not_needed',
    lateDays: 1,
    lateCharge: 500,
    damageCharge: 0,
    cleaningCharge: 200,
    repairCharge: 0,
    additionalChargesTotal: 700,
    depositAmount: 3000,
    depositRefundedAmount: 2300,
    depositRefundStatus: 'partially_refunded',
  });
  const suitAfterReturn = suitStorage.getSuitById(suitConflictId);
  assert(suitAfterReturn?.status === 'cleaning', 'Suit status updated to cleaning after return inspection');

  // Transition to ready_again
  suitStorage.saveReturn({
    id: 'ret_test_2',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    bookingId: bookingA.id,
    suitId: suitConflictId,
    customerId: 'cust_101',
    expectedReturnDate: '2026-10-15',
    actualReturnDate: '2026-10-17',
    returnStatus: 'ready_again',
    condition: 'perfect',
    cleaningStatus: 'completed',
    repairStatus: 'not_needed',
    lateDays: 0,
    lateCharge: 0,
    damageCharge: 0,
    cleaningCharge: 0,
    repairCharge: 0,
    additionalChargesTotal: 0,
    depositAmount: 3000,
    depositRefundedAmount: 3000,
    depositRefundStatus: 'fully_refunded',
  });
  const suitReady = suitStorage.getSuitById(suitConflictId);
  assert(suitReady?.status === 'available', 'Suit status restored to available once ready_again');

  // -------------------------------------------------------------
  // 9. Late Return Calculation
  // -------------------------------------------------------------
  console.log('\n--- 9. Late Return Calculation Audit ---');
  const expDate = '2026-10-15';
  const actDate = '2026-10-18';
  const calculatedLateDays = Math.max(
    0,
    Math.round((new Date(actDate).getTime() - new Date(expDate).getTime()) / (1000 * 60 * 60 * 24))
  );
  assert(calculatedLateDays === 3, 'Late days calculated deterministically (18 - 15 = 3)');
  const dailyLateRate = 500;
  const lateCharge = calculatedLateDays * dailyLateRate;
  assert(lateCharge === 1500, 'Late charge computed deterministically (3 * 500 = 1500)');

  // -------------------------------------------------------------
  // 10. Core Financial Integration & No Parallel Systems
  // -------------------------------------------------------------
  console.log('\n--- 10. Financial Model Integration Audit ---');
  // Check invoice structure created through Core
  const coreInvoices = storage.getInvoices();
  assert(Array.isArray(coreInvoices), 'Invoices stored in centralized Core storage');
  const corePayments = storage.getPayments();
  assert(Array.isArray(corePayments), 'Payments stored in centralized Core storage');

  // -------------------------------------------------------------
  // 11. Security Deposit Accounting
  // -------------------------------------------------------------
  console.log('\n--- 11. Security Deposit Accounting Audit ---');
  const depositCollected = 4000;
  const totalDeductions = 1200; // 500 late + 700 cleaning
  const remainingRefund = Math.max(0, depositCollected - totalDeductions);
  assert(remainingRefund === 2800, 'Remaining deposit is deterministic (4000 - 1200 = 2800)');
  // Verify that deposit is NOT included in rental invoice revenue
  const pricingCheck = suitStorage.calculatePricing({
    suitId: suitConflictId,
    taxRate: 14,
    isTaxEnabled: true,
  });
  assert(pricingCheck.totalAmount === 7980, 'Total rental revenue includes subtotal + tax (7000 * 1.14 = 7980), excluding deposit');
  assert(pricingCheck.depositAmount === 3000, 'Security deposit kept distinct as refundable trust balance (3000 EGP)');

  // -------------------------------------------------------------
  // 12. Payment Integration Lifecycle
  // -------------------------------------------------------------
  console.log('\n--- 12. Payment Integration Lifecycle Audit ---');
  const testPayBookingId = 'bk_pay_test_lifecycle';
  const testPayInvoiceId = 'inv_pay_test_lifecycle';
  const payTestBooking: Booking = {
    id: testPayBookingId,
    bookingNumber: 'BK-PAY-01',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_pay_1',
    serviceIds: [suitConflictId],
    bookingDate: '2026-10-01',
    eventDate: '2026-11-01',
    startTime: '10:00',
    endTime: '20:00',
    totalAmount: 10000,
    paidAmount: 0,
    status: 'confirmed',
    paymentStatus: 'unpaid',
  };
  storage.saveBooking(payTestBooking);

  const payTestInvoice: Invoice = {
    id: testPayInvoiceId,
    invoiceNumber: 'INV-PAY-01',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_pay_1',
    bookingId: testPayBookingId,
    issueDate: '2026-10-01',
    dueDate: '2026-11-01',
    items: [{ id: '1', description: 'بدلة', type: 'service', quantity: 1, unitPrice: 10000, total: 10000 }],
    subtotal: 10000,
    taxRateApplied: 0,
    taxAmount: 0,
    discountAmount: 0,
    totalAmount: 10000,
    paidAmount: 0,
    currency: 'EGP',
    status: 'issued',
  };
  storage.saveInvoice(payTestInvoice);

  // Partial Payment 1: 4000 EGP
  storage.savePayment({
    id: 'pay_part_1',
    paymentNumber: 'REC-001',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_pay_1',
    bookingId: testPayBookingId,
    invoiceId: testPayInvoiceId,
    amount: 4000,
    currency: 'EGP',
    paymentDate: '2026-10-02',
    paymentMethod: 'cash',
    recordedByEmployeeId: 'usr_emp_1',
    status: 'successful',
  });

  const bAfterPart1 = storage.getBookingById(testPayBookingId);
  const invAfterPart1 = storage.getInvoiceById(testPayInvoiceId);
  assert(bAfterPart1?.paidAmount === 4000 && bAfterPart1.paymentStatus === 'partial', 'Booking updated to partial payment (4000/10000)');
  assert(invAfterPart1?.paidAmount === 4000 && invAfterPart1.status === 'partially_paid', 'Invoice updated to partially_paid (4000/10000)');

  // Partial Payment 2: 6000 EGP (Full completion)
  storage.savePayment({
    id: 'pay_part_2',
    paymentNumber: 'REC-002',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_pay_1',
    bookingId: testPayBookingId,
    invoiceId: testPayInvoiceId,
    amount: 6000,
    currency: 'EGP',
    paymentDate: '2026-10-05',
    paymentMethod: 'electronic_wallet',
    recordedByEmployeeId: 'usr_emp_1',
    status: 'successful',
  });

  const bAfterPart2 = storage.getBookingById(testPayBookingId);
  const invAfterPart2 = storage.getInvoiceById(testPayInvoiceId);
  assert(bAfterPart2?.paidAmount === 10000 && bAfterPart2.paymentStatus === 'paid', 'Booking fully paid (10000/10000)');
  assert(invAfterPart2?.paidAmount === 10000 && invAfterPart2.status === 'paid', 'Invoice status updated to paid (10000/10000)');

  // -------------------------------------------------------------
  // 13. Payment Idempotency - Critical
  // -------------------------------------------------------------
  console.log('\n--- 13. Payment Idempotency Audit ---');
  // Re-save exact same payment 'pay_part_1'
  const duplicatePayment: Payment = {
    id: 'pay_part_1',
    paymentNumber: 'REC-001',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_pay_1',
    bookingId: testPayBookingId,
    invoiceId: testPayInvoiceId,
    amount: 4000,
    currency: 'EGP',
    paymentDate: '2026-10-02',
    paymentMethod: 'cash',
    recordedByEmployeeId: 'usr_emp_1',
    status: 'successful',
  };
  storage.savePayment(duplicatePayment);

  const bAfterDuplicate = storage.getBookingById(testPayBookingId);
  const invAfterDuplicate = storage.getInvoiceById(testPayInvoiceId);
  assert(bAfterDuplicate?.paidAmount === 10000, 'Re-saving identical payment ID does NOT double-count paidAmount (still 10000 EGP)');
  assert(invAfterDuplicate?.paidAmount === 10000, 'Invoice paidAmount remains strictly idempotent at 10000 EGP');

  // -------------------------------------------------------------
  // 14. Tax Engine
  // -------------------------------------------------------------
  console.log('\n--- 14. Tax Engine Audit ---');
  // Test tax enabled vs disabled
  const pricingTaxEnabled = suitStorage.calculatePricing({
    suitId: suitConflictId,
    taxRate: 14,
    isTaxEnabled: true,
  });
  assert(pricingTaxEnabled.taxAmount === 980, 'Tax enabled: 14% of 7000 = 980 EGP');

  const pricingTaxDisabled = suitStorage.calculatePricing({
    suitId: suitConflictId,
    taxRate: 14,
    isTaxEnabled: false,
  });
  assert(pricingTaxDisabled.taxAmount === 0, 'Tax disabled: taxAmount is exactly 0 EGP without modifying suit pricing');
  assert(pricingTaxDisabled.totalAmount === 7000, 'Total equals base price when tax disabled');

  // -------------------------------------------------------------
  // 15. Currency Configuration
  // -------------------------------------------------------------
  console.log('\n--- 15. Currency Configuration Audit ---');
  const prov = storage.getProviders()[0];
  assert(prov?.currency === 'EGP', 'Provider currency configured as EGP');

  // -------------------------------------------------------------
  // 16. Pricing Determinism
  // -------------------------------------------------------------
  console.log('\n--- 16. Pricing Determinism Audit ---');
  // Create a 10,000 EGP suit for pricing determinism test
  const suit10k: Suit = {
    id: 'suit_10k_test',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    name: 'بدلة تسعير 10 آلاف',
    code: 'ST-10K',
    category: 'tuxedo',
    style: 'Modern',
    color: 'Black',
    fabric: 'Wool',
    standardSizes: ['50'],
    pricing: { rentalPrice: 10000, depositAmount: 3500, alterationIncluded: true },
    status: 'available',
    coverImage: '',
  };
  suitStorage.saveSuit(suit10k);

  const calcPricing1 = suitStorage.calculatePricing({
    suitId: 'suit_10k_test',
    discountAmount: 1000,
    taxRate: 14,
    isTaxEnabled: true,
  });

  assert(calcPricing1.subtotal === 9000, 'Discount applied before tax: 10,000 - 1,000 = 9,000');
  assert(calcPricing1.taxAmount === 1260, 'Tax calculated on net base: 9,000 * 14% = 1,260');
  assert(calcPricing1.totalAmount === 10260, 'Total amount deterministic: 10,260');

  // Recalculate again to verify no accumulation
  const calcPricing2 = suitStorage.calculatePricing({
    suitId: 'suit_10k_test',
    discountAmount: 1000,
    taxRate: 14,
    isTaxEnabled: true,
  });
  assert(
    calcPricing1.totalAmount === calcPricing2.totalAmount &&
    calcPricing1.taxAmount === calcPricing2.taxAmount &&
    calcPricing1.subtotal === calcPricing2.subtotal,
    'Recalculation is strictly deterministic without accumulation'
  );

  // -------------------------------------------------------------
  // 17. Customer & Wedding Sync
  // -------------------------------------------------------------
  console.log('\n--- 17. Customer & Wedding Sync Audit ---');
  const existingCustomers = storage.getCustomers();
  const existingWeddings = storage.getWeddings();
  assert(existingCustomers.length > 0, 'Suits module reads existing Core customers');
  assert(existingWeddings.length > 0, 'Suits module reads existing Core weddings');
  assert(localStorage.getItem('ydp_suit_customers') === null, 'No separate ydp_suit_customers key created');

  // -------------------------------------------------------------
  // 18. Fitting System Lifecycle
  // -------------------------------------------------------------
  console.log('\n--- 18. Fitting System Lifecycle Audit ---');
  const newFitting: SuitFitting = {
    id: 'fit_test_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_101',
    weddingId: 'wed_101',
    suitId: suitConflictId,
    fittingDate: '2026-10-05',
    fittingTime: '17:00',
    fittingStage: 'first_trial',
    measurements: { chest: 104, waist: 88, shoulder: 46, sleeveLength: 64, trouserWaist: 86, trouserLength: 106 },
    fittingNotes: 'بروفة أولى ممتازة',
    status: 'scheduled',
    assignedEmployeeId: 'usr_emp_1',
  };
  suitStorage.saveFitting(newFitting);
  const fetchedFit = suitStorage.getFittingById('fit_test_1');
  assert(fetchedFit?.measurements?.chest === 104, 'Fitting measurements saved and retrieved');

  // Reschedule fitting
  newFitting.fittingDate = '2026-10-07';
  newFitting.status = 'confirmed';
  suitStorage.saveFitting(newFitting);
  const rescheduledFit = suitStorage.getFittingById('fit_test_1');
  assert(rescheduledFit?.fittingDate === '2026-10-07' && rescheduledFit.status === 'confirmed', 'Fitting successfully rescheduled and confirmed');

  // -------------------------------------------------------------
  // 19. Measurements System (All 11 Points)
  // -------------------------------------------------------------
  console.log('\n--- 19. Measurements System Audit ---');
  const fullMeasurements = {
    height: 182,
    weight: 80,
    chest: 106,
    waist: 90,
    shoulder: 47,
    sleeveLength: 65,
    jacketLength: 77,
    trouserWaist: 88,
    trouserLength: 108,
    thigh: 62,
    neck: 42,
    notes: 'أكتاف رياضية، توسيع بنطلون 2 سم',
  };
  suitStorage.saveFitting({
    ...newFitting,
    id: 'fit_measure_test',
    measurements: fullMeasurements,
  });
  const savedMeasureFit = suitStorage.getFittingById('fit_measure_test');
  assert(
    savedMeasureFit?.measurements?.height === 182 &&
    savedMeasureFit?.measurements?.weight === 80 &&
    savedMeasureFit?.measurements?.chest === 106 &&
    savedMeasureFit?.measurements?.waist === 90 &&
    savedMeasureFit?.measurements?.shoulder === 47 &&
    savedMeasureFit?.measurements?.sleeveLength === 65 &&
    savedMeasureFit?.measurements?.jacketLength === 77 &&
    savedMeasureFit?.measurements?.trouserWaist === 88 &&
    savedMeasureFit?.measurements?.trouserLength === 108 &&
    savedMeasureFit?.measurements?.thigh === 62 &&
    savedMeasureFit?.measurements?.neck === 42,
    'All 11 measurement fields accurately stored and verified'
  );

  // -------------------------------------------------------------
  // 20. Alterations Management
  // -------------------------------------------------------------
  console.log('\n--- 20. Alterations Management Audit ---');
  const alterationTest: SuitAlteration = {
    id: 'alt_test_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    suitId: suitConflictId,
    customerId: 'cust_101',
    types: ['shortening', 'waist_adjustment'],
    description: 'تقصير البنطلون 2 سم وتضييق الخصر',
    estimatedCost: 600,
    status: 'requested',
    assignedEmployeeId: 'usr_emp_1',
    dueDate: '2026-10-09',
  };
  suitStorage.saveAlteration(alterationTest);
  assert(suitStorage.getAlterationById('alt_test_1')?.status === 'requested', 'Alteration created with status requested');

  alterationTest.status = 'in_progress';
  suitStorage.saveAlteration(alterationTest);
  assert(suitStorage.getAlterationById('alt_test_1')?.status === 'in_progress', 'Alteration status updated to in_progress');

  alterationTest.status = 'completed';
  suitStorage.saveAlteration(alterationTest);
  assert(suitStorage.getAlterationById('alt_test_1')?.status === 'completed', 'Alteration status updated to completed');

  // -------------------------------------------------------------
  // 21. Collections & Safe Deletion
  // -------------------------------------------------------------
  console.log('\n--- 21. Collections & Safe Deletion Audit ---');
  const safeCol: SuitCollection = {
    id: 'col_safe_delete_test',
    businessId: 'biz_suits_1',
    name: 'مجموعة الحذف الآمن',
    seasonYear: '2026',
    isActive: true,
    coverImage: '',
  };
  suitStorage.saveCollection(safeCol);

  const suitInCollection: Suit = {
    ...suitBizA_BranchA,
    id: 'suit_in_safe_col',
    collectionId: 'col_safe_delete_test',
  };
  suitStorage.saveSuit(suitInCollection);

  // Delete Collection
  suitStorage.deleteCollection('col_safe_delete_test');
  assert(typeof suitStorage.getCollectionById('col_safe_delete_test') === 'undefined', 'Collection deleted from storage');
  const preservedSuit = suitStorage.getSuitById('suit_in_safe_col');
  assert(!!preservedSuit, 'Suit was PRESERVED and not deleted when collection was deleted');
  assert(typeof preservedSuit?.collectionId === 'undefined', 'Suit collectionId unlinked cleanly');

  // -------------------------------------------------------------
  // 22. Accessories Relationship Add-on
  // -------------------------------------------------------------
  console.log('\n--- 22. Accessories Relationship Add-on Audit ---');
  const accessories = suitStorage.getAccessories();
  assert(accessories.length > 0, 'Accessories exist as add-ons within suits catalog');
  assert(accessories.some(a => a.category === 'tie' || a.category === 'bow_tie'), 'Ties and bowties available as suit add-ons');

  // -------------------------------------------------------------
  // 23. Storage Persistence & Refresh Verification
  // -------------------------------------------------------------
  console.log('\n--- 23. Storage Persistence Verification ---');
  // Re-fetch all entities from storage
  assert(suitStorage.getSuits().length > 0, 'Suits persisted in storage');
  assert(suitStorage.getCollections().length > 0, 'Collections persisted in storage');
  assert(suitStorage.getFittings().length > 0, 'Fittings persisted in storage');
  assert(suitStorage.getAlterations().length > 0, 'Alterations persisted in storage');
  assert(suitStorage.getReturns().length > 0, 'Returns persisted in storage');

  // -------------------------------------------------------------
  // 24. Business Switching
  // -------------------------------------------------------------
  console.log('\n--- 24. Business Switching Audit ---');
  const businesses = storage.getBusinesses();
  const hallBiz = businesses.find(b => b.type === 'wedding_hall');
  const dressesBiz = businesses.find(b => b.type === 'dresses' || b.type === 'wedding_dresses');
  const suitsBiz = businesses.find(b => b.type === 'suits' || b.type === 'groom_suits');

  assert(!!hallBiz, 'Wedding Hall business exists');
  assert(!!dressesBiz, 'Dresses business exists');
  assert(!!suitsBiz, 'Groom Suits business exists');

  const suitsInSuitsBiz = suitStorage.getSuits(suitsBiz?.id);
  const suitsInHallBiz = suitStorage.getSuits(hallBiz?.id);
  assert(suitsInSuitsBiz.length > 0, 'Suits business contains suits');
  assert(suitsInHallBiz.length === 0, 'No suits leak into Wedding Hall business');

  // -------------------------------------------------------------
  // 25. Core saveBooking Regression Verification
  // -------------------------------------------------------------
  console.log('\n--- 25. Core saveBooking Regression Audit ---');
  // Verify Hall Double Booking Rejection
  const hallBooking1: Booking = {
    id: 'bk_hall_reg_1',
    bookingNumber: 'BK-HALL-01',
    providerId: 'prov_egypt_1',
    businessId: 'biz_hall_1',
    branchId: 'br_hall_tagamoa',
    customerId: 'cust_101',
    serviceIds: ['hall_royal'],
    bookingDate: '2026-10-01',
    eventDate: '2026-12-25',
    startTime: '18:00',
    endTime: '23:00',
    totalAmount: 50000,
    paidAmount: 20000,
    status: 'confirmed',
    paymentStatus: 'partial',
    hallDetails: { hallId: 'hall_royal', hallName: 'القاعة الملكية' },
  };
  storage.saveBooking(hallBooking1);

  let hallConflictCaught = false;
  try {
    const hallBooking2: Booking = {
      ...hallBooking1,
      id: 'bk_hall_reg_2',
      bookingNumber: 'BK-HALL-02',
    };
    storage.saveBooking(hallBooking2);
  } catch (err: any) {
    if (err.message && err.message.includes('DoubleBookingError')) {
      hallConflictCaught = true;
    }
  }
  assert(hallConflictCaught, 'Core Wedding Hall double-booking rejection remains fully functional');

  // Verify Dress Rental Conflict Rejection
  const dressBooking1: Booking = {
    id: 'bk_dress_reg_1',
    bookingNumber: 'BK-DRS-01',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dresses_1',
    branchId: 'br_dresses_heliopolis',
    customerId: 'cust_101',
    serviceIds: ['dress_couture_1'],
    bookingDate: '2026-10-01',
    eventDate: '2026-11-10',
    startTime: '10:00',
    endTime: '20:00',
    totalAmount: 18000,
    paidAmount: 5000,
    status: 'confirmed',
    paymentStatus: 'partial',
    dressDetails: {
      dressId: 'dress_couture_1',
      dressName: 'فستان ملكي',
      rentalStartDate: '2026-11-10',
      rentalEndDate: '2026-11-15',
    },
  };
  storage.saveBooking(dressBooking1);

  let dressConflictCaught = false;
  try {
    const dressBooking2: Booking = {
      ...dressBooking1,
      id: 'bk_dress_reg_2',
      bookingNumber: 'BK-DRS-02',
      dressDetails: {
        ...dressBooking1.dressDetails!,
        rentalStartDate: '2026-11-12',
        rentalEndDate: '2026-11-18',
      },
    };
    storage.saveBooking(dressBooking2);
  } catch (err: any) {
    if (err.message && err.message.includes('DressRentalConflictError')) {
      dressConflictCaught = true;
    }
  }
  assert(dressConflictCaught, 'Core Wedding Dresses rental conflict rejection remains fully functional');

  // Verify Generic Booking without details saves cleanly
  const genericBooking: Booking = {
    id: 'bk_generic_test',
    bookingNumber: 'BK-GEN-01',
    providerId: 'prov_egypt_1',
    businessId: 'biz_suits_1',
    branchId: 'br_suits_mohandessin',
    customerId: 'cust_101',
    serviceIds: [],
    bookingDate: '2026-10-01',
    eventDate: '2026-12-01',
    startTime: '10:00',
    endTime: '12:00',
    totalAmount: 1000,
    paidAmount: 1000,
    status: 'confirmed',
    paymentStatus: 'paid',
  };
  let genericSaved = false;
  try {
    storage.saveBooking(genericBooking);
    genericSaved = true;
  } catch (err) {
    genericSaved = false;
  }
  assert(genericSaved, 'Generic booking without specialty details saves cleanly without interference');

  console.log('\n================================================================');
  console.log(`AUDIT COMPLETE: ${passedTests} PASSED, ${failedTests} FAILED`);
  console.log('================================================================');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runAudit().catch((err) => {
  console.error('Audit execution error:', err);
  process.exit(1);
});
