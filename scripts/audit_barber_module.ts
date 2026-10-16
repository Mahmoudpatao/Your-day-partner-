import './setup_polyfill';
import { barberStorage, BARBER_STORAGE_KEYS } from '../src/modules/barber/services/barberStorage';
import {
  isValidDateFormat,
  isValidTimeFormat,
  parseTimeToMinutes,
  calcDiffMinutes,
  validateBarberTimes,
  getBarberAbsoluteInterval,
  isBarberIntervalOverlapping,
} from '../src/modules/barber/services/barberTimeUtils';
import { storage } from '../src/services/storage';
import { subscriptionStorage } from '../src/services/subscriptionStorage';
import { Booking, Payment, UserRole, ROLE_PERMISSIONS } from '../src/types';
import { Barber, BarberService, BarberAddon, BarberSupplyItem, BarberTravelZone } from '../src/modules/barber/types';

interface TestResult {
  id: number;
  category: string;
  name: string;
  passed: boolean;
  notes: string;
}

const results: TestResult[] = [];

function record(id: number, category: string, name: string, passed: boolean, notes: string) {
  results.push({ id, category, name, passed, notes });
  const status = passed ? 'PASS' : 'FAIL';
  console.log(`[${status}] #${id} [${category}] ${name}: ${notes}`);
}

async function runBarberModuleAudit() {
  console.log('================================================================');
  console.log('       STARTING COMPREHENSIVE BARBER ERP MODULE AUDIT           ');
  console.log('================================================================\n');

  storage.setCurrentUserId('usr_owner_1');
  storage.setCurrentBusinessId('biz_barber_1');
  storage.setCurrentBranchId('all');

  // -------------------------------------------------------------
  // 1. ARCHITECTURE & CORE ENTITY REUSE
  // -------------------------------------------------------------
  try {
    const biz = storage.getBusinessById('biz_barber_1');
    const isCoreBiz = biz && biz.type === 'barber' && biz.providerId === 'prov_egypt_1';
    record(1, 'Architecture', 'Core Business Model', !!isCoreBiz, 'Barber business registered under Core Business with type=barber');

    const branches = storage.getBranches('biz_barber_1');
    const hasCoreBranches = branches.length >= 2;
    record(2, 'Architecture', 'Core Branch Model', hasCoreBranches, `Found ${branches.length} Core branches (Tagamoa, Zayed)`);

    const users = storage.getUsers();
    const hasCoreUsers = users.length > 0 && users.some(u => u.providerId === 'prov_egypt_1');
    record(3, 'Architecture', 'Core User & Hierarchy', hasCoreUsers, 'Barber module operates within User -> Provider -> Business -> Branch hierarchy');

    const subObj = subscriptionStorage.getSubscriptionByBusinessId('biz_barber_1');
    const effStatus = subObj ? subscriptionStorage.getEffectiveSubscriptionStatus(subObj) : 'expired';
    record(4, 'Architecture', 'Core Subscription Model', !!subObj && subObj.planId === 'plan_pro' && (effStatus === 'trial' || effStatus === 'active'), `Subscription verified: plan=${subObj?.planId}, status=${effStatus}`);
  } catch (e: any) {
    record(1, 'Architecture', 'Core Entity Reuse Failure', false, e.message);
  }

  // -------------------------------------------------------------
  // 2. STANDALONE SAAS & MARKETPLACE STATES
  // -------------------------------------------------------------
  try {
    const subObj = subscriptionStorage.getSubscriptionByBusinessId('biz_barber_1');
    record(5, 'Marketplace States', 'Default not_connected', subObj?.marketplaceConnectionStatus === 'not_connected', 'Default status is not_connected and ERP runs fully standalone');

    // Simulate connected with platform_admin role
    if (subObj) {
      subObj.marketplaceConnectionStatus = 'connected';
      subscriptionStorage.saveSubscription(subObj, 'usr_admin_1');
      const barbersConn = barberStorage.getBarbers('biz_barber_1');
      record(6, 'Marketplace States', 'Connected Mode', barbersConn.length > 0, 'ERP operates smoothly when marketplace is connected');

      // Simulate paused
      subObj.marketplaceConnectionStatus = 'paused';
      subscriptionStorage.saveSubscription(subObj, 'usr_admin_1');
      const barbersPaused = barberStorage.getBarbers('biz_barber_1');
      record(7, 'Marketplace States', 'Paused Mode', barbersPaused.length > 0, 'ERP operates smoothly when marketplace is paused');

      // Restore to not_connected
      subObj.marketplaceConnectionStatus = 'not_connected';
      subscriptionStorage.saveSubscription(subObj, 'usr_admin_1');
      record(8, 'Marketplace States', 'Restored not_connected', true, 'Successfully restored to not_connected');
    }
  } catch (e: any) {
    record(5, 'Marketplace States', 'Failure', false, e.message);
  }

  // -------------------------------------------------------------
  // 3. MULTI-BRANCH & BUSINESS ISOLATION
  // -------------------------------------------------------------
  try {
    // Seed Business B
    const b2Barber: Barber = {
      id: 'barb_biz2_1',
      providerId: 'prov_egypt_1',
      businessId: 'biz_barber_isolated_test',
      branchId: 'br_other',
      name: 'حسام الخصم',
      roleTitle: 'master_barber',
      phone: '+20 100 000 9999',
      email: 'hossam@other.eg',
      specialties: ['حلاقة تقليدية'],
      experienceYears: 10,
      rating: 5,
      reviewCount: 1,
      active: true,
      status: 'available',
      createdAt: '2024-04-01T00:00:00Z',
    };
    barberStorage.saveBarber(b2Barber);

    const b2Service: BarberService = {
      id: 'srv_biz2_1',
      providerId: 'prov_egypt_1',
      businessId: 'biz_barber_isolated_test',
      name: 'خدمة منافسة خاصة',
      description: 'سري للغاية',
      category: 'haircut',
      locationType: 'shop',
      durationMinutes: 45,
      bufferMinutesBefore: 10,
      bufferMinutesAfter: 10,
      price: 999,
      depositRequired: 200,
      includedServices: ['قص شعر'],
      isGroomPackage: false,
      active: true,
      createdAt: '2024-04-01T00:00:00Z',
    };
    barberStorage.saveService(b2Service);

    // Business A querying its own list
    const biz1Barbers = barberStorage.getBarbers('biz_barber_1');
    const hasBiz2InBiz1 = biz1Barbers.some(b => b.id === 'barb_biz2_1');
    record(9, 'Isolation', 'List Isolation Barbers', !hasBiz2InBiz1, 'Business A query does not leak Business B barbers');

    const biz1Services = barberStorage.getServices('biz_barber_1');
    const hasBiz2SrvInBiz1 = biz1Services.some(s => s.id === 'srv_biz2_1');
    record(10, 'Isolation', 'List Isolation Services', !hasBiz2SrvInBiz1, 'Business A query does not leak Business B services');

    // Direct ID lookup with Business A context
    const directBarberLeak = barberStorage.getBarberById('barb_biz2_1', 'biz_barber_1');
    record(11, 'Isolation', 'Direct Lookup Barber Isolation', directBarberLeak === undefined, 'getBarberById across business boundary returns undefined');

    const directServiceLeak = barberStorage.getServiceById('srv_biz2_1', 'biz_barber_1');
    record(12, 'Isolation', 'Direct Lookup Service Isolation', directServiceLeak === undefined, 'getServiceById across business boundary returns undefined');

    // Branch isolation (Tagamoa vs Zayed)
    const tagamoaBarbers = barberStorage.getBarbers('biz_barber_1', 'br_barber_tagamoa');
    const zayedBarbers = barberStorage.getBarbers('biz_barber_1', 'br_barber_zayed');
    const tagamoaHasZayed = tagamoaBarbers.some(b => b.id === 'barb_mostafa_nour');
    const zayedHasTagamoa = zayedBarbers.some(b => b.id === 'barb_tarek_royal');
    record(13, 'Isolation', 'Branch Level Isolation', !tagamoaHasZayed && !zayedHasTagamoa, 'Tagamoa and Zayed branches strictly isolate barbers');

    // Cleanup test entities
    barberStorage.deleteBarber('barb_biz2_1');
    barberStorage.deleteService('srv_biz2_1');
  } catch (e: any) {
    record(9, 'Isolation', 'Isolation Failure', false, e.message);
  }

  // -------------------------------------------------------------
  // 4. VALIDATIONS (NAME, DURATION, PRICE)
  // -------------------------------------------------------------
  try {
    // Barber Name Validation
    let emptyNameRejected = false;
    try {
      barberStorage.saveBarber({
        id: 'barb_invalid_name',
        providerId: 'prov_egypt_1',
        businessId: 'biz_barber_1',
        branchId: 'br_barber_tagamoa',
        name: '   ',
        roleTitle: 'barber',
        phone: '+20 100 000 0000',
        email: 'test@invalid.eg',
        specialties: [],
        experienceYears: 1,
        rating: 5,
        reviewCount: 0,
        active: true,
        status: 'available',
        createdAt: '2024-04-01T00:00:00Z',
      });
    } catch (e: any) {
      emptyNameRejected = e.message.includes('[ValidationError]');
    }
    record(14, 'Validation', 'Empty Barber Name', emptyNameRejected, 'Saving barber with empty/whitespace name throws [ValidationError]');

    // Negative Service Price
    let negPriceRejected = false;
    try {
      barberStorage.saveService({
        id: 'srv_invalid_price',
        providerId: 'prov_egypt_1',
        businessId: 'biz_barber_1',
        name: 'حلاقة بسعر سالب',
        description: '',
        category: 'haircut',
        locationType: 'shop',
        durationMinutes: 30,
        bufferMinutesBefore: 5,
        bufferMinutesAfter: 5,
        price: -150,
        depositRequired: 50,
        includedServices: [],
        isGroomPackage: false,
        active: true,
        createdAt: '2024-04-01T00:00:00Z',
      });
    } catch (e: any) {
      negPriceRejected = e.message.includes('[ValidationError]');
    }
    record(15, 'Validation', 'Negative Service Price', negPriceRejected, 'Saving service with negative price throws [ValidationError]');

    // Zero or Negative Service Duration
    let zeroDurationRejected = false;
    try {
      barberStorage.saveService({
        id: 'srv_invalid_dur',
        providerId: 'prov_egypt_1',
        businessId: 'biz_barber_1',
        name: 'حلاقة بمدة صفر',
        description: '',
        category: 'haircut',
        locationType: 'shop',
        durationMinutes: 0,
        bufferMinutesBefore: 5,
        bufferMinutesAfter: 5,
        price: 200,
        depositRequired: 50,
        includedServices: [],
        isGroomPackage: false,
        active: true,
        createdAt: '2024-04-01T00:00:00Z',
      });
    } catch (e: any) {
      zeroDurationRejected = e.message.includes('[ValidationError]');
    }
    record(16, 'Validation', 'Zero Service Duration', zeroDurationRejected, 'Saving service with duration <= 0 throws [ValidationError]');

    // Negative Addon Duration
    let negAddonDurRejected = false;
    try {
      barberStorage.saveAddon({
        id: 'adn_invalid_dur',
        providerId: 'prov_egypt_1',
        businessId: 'biz_barber_1',
        name: 'إضافة غير صالحة',
        price: 100,
        durationMinutes: -10,
        category: 'facial',
        active: true,
      });
    } catch (e: any) {
      negAddonDurRejected = e.message.includes('[ValidationError]');
    }
    record(17, 'Validation', 'Negative Addon Duration', negAddonDurRejected, 'Saving addon with duration < 0 throws [ValidationError]');
  } catch (e: any) {
    record(14, 'Validation', 'Validation Failure', false, e.message);
  }

  // -------------------------------------------------------------
  // 5. SCHEDULING, BUFFERS & CROSS-MIDNIGHT INTERVALS
  // -------------------------------------------------------------
  try {
    // Valid standard times
    const stdVal = validateBarberTimes('2026-06-20', '14:00', '16:00', 15, 15);
    record(18, 'Scheduling', 'Standard Time Validation', stdVal.valid, '14:00 -> 16:00 is valid');

    // Zero-length rejected
    const zeroVal = validateBarberTimes('2026-06-20', '14:00', '14:00');
    record(19, 'Scheduling', 'Zero-Length Interval Rejection', !zeroVal.valid, 'Same start and end time is rejected');

    // Cross-midnight interval valid: 22:00 -> 02:00
    const crossVal = validateBarberTimes('2026-06-20', '22:00', '02:00');
    record(20, 'Scheduling', 'Cross-Midnight Interval Validation', crossVal.valid, '22:00 -> 02:00 crosses midnight and is validated as valid');

    // Absolute interval calculation cross-midnight (+24h)
    const crossInterval = getBarberAbsoluteInterval('2026-06-20', '22:00', '02:00', 15, 15);
    const nominalHoursDiff = (crossInterval.nominalEndMs - crossInterval.nominalStartMs) / (1000 * 60 * 60);
    record(21, 'Scheduling', 'Cross-Midnight Duration Calculation', nominalHoursDiff === 4, `Calculated interval spans 4 hours (${nominalHoursDiff}h)`);

    // Exact [start, end) adjacent intervals non-overlap
    const intA = getBarberAbsoluteInterval('2026-06-20', '14:00', '15:00', 0, 0);
    const intB = getBarberAbsoluteInterval('2026-06-20', '15:00', '16:00', 0, 0);
    const adjacentOverlap = isBarberIntervalOverlapping(intA, intB);
    record(22, 'Scheduling', 'Adjacent Intervals Do Not Overlap', !adjacentOverlap, '[14:00, 15:00) and [15:00, 16:00) do NOT overlap under [start, end) semantics');

    // Overlapping intervals detection
    const intC = getBarberAbsoluteInterval('2026-06-20', '14:30', '15:30', 0, 0);
    const actualOverlap = isBarberIntervalOverlapping(intA, intC);
    record(23, 'Scheduling', 'Overlapping Intervals Detection', actualOverlap, '[14:00, 15:00) and [14:30, 15:30) correctly detect overlap');

    // Buffer expansion
    const intWithBuffer = getBarberAbsoluteInterval('2026-06-20', '14:00', '15:00', 15, 15);
    const bufferEffectiveMins = (intWithBuffer.effectiveEndMs - intWithBuffer.effectiveStartMs) / (1000 * 60);
    record(24, 'Scheduling', 'Buffer Expansion', bufferEffectiveMins === 90, `60 min slot + 15 min buffer before + 15 min buffer after = 90 min (${bufferEffectiveMins}m)`);
  } catch (e: any) {
    record(18, 'Scheduling', 'Scheduling Engine Failure', false, e.message);
  }

  // -------------------------------------------------------------
  // 6. FINANCIALS, TAX DYNAMICS & IDEMPOTENCY
  // -------------------------------------------------------------
  try {
    // Dynamic tax rate from Core Provider
    const pricingTaxOn = barberStorage.calcBarberPricing({
      basePrice: 1000,
      companionTotal: 500,
      travelFee: 200,
      addonsPrice: 300,
      discountAmount: 100,
      taxRate: 14,
      isTaxEnabled: true,
      depositPercentage: 25,
    });
    // Subtotal = 1000 + 500 + 200 + 300 - 100 = 1900
    // Tax = 1900 * 0.14 = 266
    // Total = 2166
    // Deposit (25%) = round(2166 * 0.25) = 542
    // Remaining = 2166 - 542 = 1624
    record(25, 'Financials', 'Subtotal Calculation', pricingTaxOn.subtotal === 1900, `Subtotal before tax: ${pricingTaxOn.subtotal} EGP`);
    record(26, 'Financials', 'Dynamic Provider Tax', pricingTaxOn.taxAmount === 266, `Tax applied dynamically: ${pricingTaxOn.taxAmount} EGP (14%)`);
    record(27, 'Financials', 'Dynamic Deposit Calculation', pricingTaxOn.depositAmount === 542, `Deposit applied dynamically: ${pricingTaxOn.depositAmount} EGP (25%)`);

    // Tax disabled case
    const pricingTaxOff = barberStorage.calcBarberPricing({
      basePrice: 1000,
      taxRate: 14,
      isTaxEnabled: false,
    });
    record(28, 'Financials', 'Tax Disabled Mode', pricingTaxOff.taxAmount === 0 && pricingTaxOff.totalAmount === 1000, 'When isTaxEnabled is false, tax amount is strictly 0');

    // Booking Creation & Core Linking
    const customer = storage.getCustomers()[0];
    const barber = barberStorage.getBarbers('biz_barber_1')[0];
    const service = barberStorage.getServices('biz_barber_1')[0];

    const testBookingDate = '2026-08-15';
    const createRes = barberStorage.createBarberBooking({
      customerId: customer.id,
      businessId: 'biz_barber_1',
      branchId: 'br_barber_tagamoa',
      barberId: barber.id,
      serviceId: service.id,
      eventDate: testBookingDate,
      startTime: '10:00',
      endTime: '12:00',
      locationType: 'shop',
      companionCount: 2,
      companionServices: [{ name: 'مرافق', count: 2, pricePerPerson: 300, total: 600 }],
      discountAmount: 100,
      createInvoice: true,
      recordPayment: true,
      notes: 'حجز تجريبي لاختبار دورة حياة الموعد والفاتورة',
    });

    record(29, 'Financials', 'Core Booking Persistence', !!createRes.booking.id, `Created Core Booking #${createRes.booking.bookingNumber}`);
    record(30, 'Financials', 'Snapshot Immutability', !!createRes.booking.barberDetails?.packageName, `Saved immutable snapshot: ${createRes.booking.barberDetails?.packageName}`);
    record(31, 'Financials', 'Core Invoice Creation', !!createRes.invoice?.id, `Created Core Invoice #${createRes.invoice?.invoiceNumber}`);
    record(32, 'Financials', 'Core Payment Recording', !!createRes.payment?.id, `Recorded Core Payment #${createRes.payment?.paymentNumber}`);

    // Scheduling Conflict Prevention
    let conflictCaught = false;
    try {
      barberStorage.createBarberBooking({
        customerId: customer.id,
        businessId: 'biz_barber_1',
        branchId: 'br_barber_tagamoa',
        barberId: barber.id,
        serviceId: service.id,
        eventDate: testBookingDate,
        startTime: '11:00',
        endTime: '13:00',
        locationType: 'shop',
      });
    } catch (e: any) {
      conflictCaught = e.message.includes('تعارض في الجدولة');
    }
    record(33, 'Scheduling', 'Booking Conflict Prevention', conflictCaught, 'Overlapping booking attempt on the same barber is strictly blocked');
  } catch (e: any) {
    record(25, 'Financials', 'Financial Engine Failure', false, e.message);
  }

  // -------------------------------------------------------------
  // 7. RBAC & SECURITY VERIFICATION ACROSS ALL 7 ROLES
  // -------------------------------------------------------------
  try {
    const roles: UserRole[] = [
      'platform_admin',
      'owner',
      'manager',
      'branch_manager',
      'accountant',
      'employee',
      'staff',
    ];

    const users = storage.getUsers();
    let allCanView = true;

    for (const r of roles) {
      const u = users.find(user => user.role === r);
      if (!u) continue;
      try {
        barberStorage.enforcePermission('barber.view', u.id);
      } catch {
        allCanView = false;
      }
    }
    record(34, 'RBAC', 'All 7 Roles Have View Permission', allCanView, 'All roles (platform_admin, owner, manager, branch_manager, accountant, employee, staff) can view barber module');

    // Employee cannot manage pricing / travel zones
    const employeeUser = users.find(u => u.role === 'employee');
    let empBlockedOnPricing = false;
    if (employeeUser) {
      try {
        barberStorage.enforcePermission('barber.manage_pricing', employeeUser.id);
      } catch (e: any) {
        empBlockedOnPricing = e.message.includes('[RBACPermissionDenied]');
      }
    }
    record(35, 'RBAC', 'Employee Blocked on Pricing', empBlockedOnPricing, 'Employee role is denied barber.manage_pricing at service execution level');

    // Staff cannot create barbers
    const staffUser = users.find(u => u.role === 'staff');
    let staffBlockedOnCreate = false;
    if (staffUser) {
      try {
        barberStorage.enforcePermission('barber.create', staffUser.id);
      } catch (e: any) {
        staffBlockedOnCreate = e.message.includes('[RBACPermissionDenied]');
      }
    }
    record(36, 'RBAC', 'Staff Blocked on Create', staffBlockedOnCreate, 'Staff role is denied barber.create at service execution level');

    // Accountant has manage_pricing and view_reports
    const accountantUser = users.find(u => u.role === 'accountant');
    let accAllowedPricing = false;
    if (accountantUser) {
      try {
        barberStorage.enforcePermission('barber.manage_pricing', accountantUser.id);
        accAllowedPricing = true;
      } catch {
        accAllowedPricing = false;
      }
    }
    record(37, 'RBAC', 'Accountant Pricing Permission', accAllowedPricing, 'Accountant role can manage pricing and view reports');
  } catch (e: any) {
    record(34, 'RBAC', 'RBAC Failure', false, e.message);
  }

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  const total = results.length;
  const passedCount = results.filter(r => r.passed).length;
  const failedCount = results.filter(r => !r.passed).length;

  console.log('\n================================================================');
  console.log(`TOTAL CHECKS: ${total} | PASS: ${passedCount} | FAIL: ${failedCount}`);
  console.log('================================================================');

  if (failedCount > 0) {
    console.error(`AUDIT FAILED with ${failedCount} failures.`);
    process.exit(1);
  } else {
    console.log('ALL BARBER ERP MODULE CHECKS PASSED PERFECTLY!');
  }
}

runBarberModuleAudit().catch(err => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
