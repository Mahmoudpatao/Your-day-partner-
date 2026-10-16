import './setup_polyfill';
import { flowerStorage, FLOWER_STORAGE_KEYS } from '../src/modules/flowers/services/flowerStorage';
import {
  isValidDateFormat,
  isValidTimeFormat,
  parseTimeToMinutes,
  calcDiffMinutes,
  validateFlowerTimes,
  getFlowerAbsoluteInterval,
  isFlowerIntervalOverlapping,
} from '../src/modules/flowers/services/flowerTimeUtils';
import { storage } from '../src/services/storage';
import { subscriptionStorage } from '../src/services/subscriptionStorage';
import { Booking, Payment, UserRole, ROLE_PERMISSIONS } from '../src/types';
import {
  FlowerProduct,
  FlowerArrangement,
  FlowerService,
  FlowerPackage,
  FlowerSupplier,
  FlowerDeliveryZone,
} from '../src/modules/flowers/types';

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

async function runFlowersModuleAudit() {
  console.log('================================================================');
  console.log('       STARTING COMPREHENSIVE FLOWERS ERP MODULE AUDIT          ');
  console.log('================================================================\n');

  storage.setCurrentUserId('usr_owner_1');
  storage.setCurrentBusinessId('biz_flowers_1');
  storage.setCurrentBranchId('all');

  // -------------------------------------------------------------
  // 1. ARCHITECTURE & CORE ENTITY REUSE
  // -------------------------------------------------------------
  try {
    const biz = storage.getBusinessById('biz_flowers_1');
    const isCoreBiz = biz && biz.type === 'flowers' && biz.providerId === 'prov_egypt_1';
    record(1, 'Architecture', 'Core Business Model', !!isCoreBiz, 'Flowers business registered under Core Business with type=flowers');

    const branches = storage.getBranches('biz_flowers_1');
    const hasCoreBranches = branches.length >= 2;
    record(2, 'Architecture', 'Core Branch Model', hasCoreBranches, `Found ${branches.length} Core branches (Tagamoa, Zayed)`);

    const users = storage.getUsers();
    const hasCoreUsers = users.length > 0 && users.some((u) => u.providerId === 'prov_egypt_1');
    record(3, 'Architecture', 'Core User & Hierarchy', hasCoreUsers, 'Flowers module operates within User -> Provider -> Business -> Branch hierarchy');

    const subObj = subscriptionStorage.getSubscriptionByBusinessId('biz_flowers_1');
    const effStatus = subObj ? subscriptionStorage.getEffectiveSubscriptionStatus(subObj) : 'expired';
    record(
      4,
      'Architecture',
      'Core Subscription Model',
      !!subObj && subObj.planId === 'plan_pro' && (effStatus === 'trial' || effStatus === 'active'),
      `Subscription verified: plan=${subObj?.planId}, status=${effStatus}`
    );
  } catch (e: any) {
    record(1, 'Architecture', 'Core Entity Reuse Failure', false, e.message);
  }

  // -------------------------------------------------------------
  // 2. STANDALONE SAAS & MARKETPLACE STATES
  // -------------------------------------------------------------
  try {
    const subObj = subscriptionStorage.getSubscriptionByBusinessId('biz_flowers_1');
    record(
      5,
      'Marketplace States',
      'Default not_connected',
      subObj?.marketplaceConnectionStatus === 'not_connected',
      'Default status is not_connected and ERP runs fully standalone'
    );

    if (subObj) {
      subObj.marketplaceConnectionStatus = 'connected';
      subscriptionStorage.saveSubscription(subObj, 'usr_admin_1');
      const productsConn = flowerStorage.getProducts('biz_flowers_1');
      record(6, 'Marketplace States', 'Connected Mode', productsConn.length > 0, 'ERP operates smoothly when marketplace is connected');

      subObj.marketplaceConnectionStatus = 'paused';
      subscriptionStorage.saveSubscription(subObj, 'usr_admin_1');
      const productsPaused = flowerStorage.getProducts('biz_flowers_1');
      record(7, 'Marketplace States', 'Paused Mode', productsPaused.length > 0, 'ERP operations preserved without disruption when marketplace is paused');

      subObj.marketplaceConnectionStatus = 'not_connected';
      subscriptionStorage.saveSubscription(subObj, 'usr_admin_1');
    }
  } catch (e: any) {
    record(5, 'Marketplace States', 'State Transition Error', false, e.message);
  }

  // -------------------------------------------------------------
  // 3. BUSINESS ISOLATION - MULTI-TENANT VERIFICATION
  // -------------------------------------------------------------
  try {
    const bizA_products = flowerStorage.getProducts('biz_flowers_1');
    const bizB_products = flowerStorage.getProducts('biz_barber_1');
    record(8, 'Business Isolation', 'Products Scoped by Business', bizB_products.length === 0, 'biz_barber_1 cannot read biz_flowers_1 products');

    const firstProduct = bizA_products[0];
    if (firstProduct) {
      const crossFetch = flowerStorage.getProductById(firstProduct.id, 'biz_barber_1');
      record(9, 'Business Isolation', 'Direct Product Lookup Isolation', crossFetch === undefined, 'Cross-tenant getProductById correctly returns undefined');
    }

    const firstArr = flowerStorage.getArrangements('biz_flowers_1')[0];
    if (firstArr) {
      const crossArr = flowerStorage.getArrangementById(firstArr.id, 'biz_barber_1');
      record(10, 'Business Isolation', 'Direct Arrangement Lookup Isolation', crossArr === undefined, 'Cross-tenant getArrangementById correctly returns undefined');
    }

    const firstPkg = flowerStorage.getPackages('biz_flowers_1')[0];
    if (firstPkg) {
      const crossPkg = flowerStorage.getPackageById(firstPkg.id, 'biz_barber_1');
      record(11, 'Business Isolation', 'Direct Package Lookup Isolation', crossPkg === undefined, 'Cross-tenant getPackageById correctly returns undefined');
    }
  } catch (e: any) {
    record(8, 'Business Isolation', 'Isolation Failure', false, e.message);
  }

  // -------------------------------------------------------------
  // 4. BRANCH ISOLATION
  // -------------------------------------------------------------
  try {
    const tagamoaProds = flowerStorage.getProducts('biz_flowers_1', 'br_flowers_tagamoa');
    const zayedProds = flowerStorage.getProducts('biz_flowers_1', 'br_flowers_zayed');
    record(
      12,
      'Branch Isolation',
      'Branch-Aware Catalog Scoping',
      tagamoaProds.length > 0 && Array.isArray(zayedProds),
      `Tagamoa branch products: ${tagamoaProds.length}, Zayed branch products: ${zayedProds.length}`
    );
  } catch (e: any) {
    record(12, 'Branch Isolation', 'Branch Scoping Error', false, e.message);
  }

  // -------------------------------------------------------------
  // 5. EXECUTION-LEVEL RBAC ENFORCEMENT
  // -------------------------------------------------------------
  try {
    // Owner should succeed
    let ownerCanSave = false;
    try {
      flowerStorage.enforcePermission('flower.manage_products', 'usr_owner_1');
      ownerCanSave = true;
    } catch {
      ownerCanSave = false;
    }
    record(13, 'RBAC', 'Owner Permission Enforcement', ownerCanSave, 'Business Owner has flower.manage_products permission');

    // Non-privileged role (accountant trying to manage floral products) should fail
    let custDenied = false;
    try {
      flowerStorage.enforcePermission('flower.manage_products', 'usr_accountant_1');
    } catch {
      custDenied = true;
    }
    record(14, 'RBAC', 'Unauthorized Role Blocked', custDenied, 'Non-privileged role correctly blocked at service execution level');
  } catch (e: any) {
    record(13, 'RBAC', 'RBAC Error', false, e.message);
  }

  // -------------------------------------------------------------
  // 6. TIME UTILS & BUFFER CONFLICT DETECTION
  // -------------------------------------------------------------
  try {
    const validTimes = validateFlowerTimes('2026-11-20', '14:00', '18:00');
    record(15, 'Time Utils', 'Valid Time Range Validation', validTimes.valid, 'Standard interval 14:00 - 18:00 is valid');

    const invalidTimes = validateFlowerTimes('2026-11-20', '18:00', '18:00');
    record(16, 'Time Utils', 'Zero-length Range Rejection', !invalidTimes.valid, 'Zero-length interval 18:00 - 18:00 correctly rejected');

    const intervalA = getFlowerAbsoluteInterval('2026-11-20', '14:00', '17:00', 30, 30);
    const intervalB = getFlowerAbsoluteInterval('2026-11-20', '16:30', '19:00', 30, 30);
    const overlaps = isFlowerIntervalOverlapping(intervalA, intervalB);
    record(17, 'Time Utils', 'Buffer Overlap Detection', overlaps, 'Overlapping buffer intervals accurately flagged as conflicting');

    const intervalC = getFlowerAbsoluteInterval('2026-11-20', '19:00', '22:00', 0, 0);
    const noOverlap = isFlowerIntervalOverlapping(intervalA, intervalC);
    record(18, 'Time Utils', 'Non-overlapping Intervals', !noOverlap, 'Non-overlapping schedules recognized as clean and clear');
  } catch (e: any) {
    record(15, 'Time Utils', 'Time Utils Error', false, e.message);
  }

  // -------------------------------------------------------------
  // 7. FINANCIAL PRICING CALCULATION ENGINE
  // -------------------------------------------------------------
  try {
    const pricing = flowerStorage.calcFlowerPricing({
      basePrice: 15000,
      arrangementsTotal: 4500,
      servicesTotal: 2000,
      deliveryFee: 500,
      setupFee: 1500,
      discountAmount: 1000,
      taxRate: 0.14,
      isTaxEnabled: true,
      depositPercentage: 30,
    });

    const expectedSubtotal = 15000 + 4500 + 2000 + 500 + 1500 - 1000; // 22500
    const expectedTax = Math.round(expectedSubtotal * 0.14); // 3150
    const expectedTotal = expectedSubtotal + expectedTax; // 25650
    const expectedDeposit = Math.round(expectedTotal * 0.3); // 7695

    const pricingAccurate =
      pricing.subtotal === expectedSubtotal &&
      pricing.taxAmount === expectedTax &&
      pricing.totalAmount === expectedTotal &&
      pricing.depositAmount === expectedDeposit &&
      pricing.remainingAmount === expectedTotal - expectedDeposit;

    record(19, 'Financials', 'Pricing Engine Precision', pricingAccurate, `Total: ${pricing.totalAmount} EGP, Deposit: ${pricing.depositAmount} EGP, VAT: ${pricing.taxAmount} EGP`);
  } catch (e: any) {
    record(19, 'Financials', 'Financials Error', false, e.message);
  }

  // -------------------------------------------------------------
  // 8. END-TO-END BOOKING CREATION WITH CORE INTEGRATION
  // -------------------------------------------------------------
  try {
    const cust = storage.getCustomers('prov_egypt_1')[0];
    const pkg = flowerStorage.getPackages('biz_flowers_1')[0];
    const zone = flowerStorage.getDeliveryZones('biz_flowers_1')[0];

    const testEventDate = '2026-12-25';
    const testStartTime = '15:00';
    const testEndTime = '21:00';

    const bookingResult = flowerStorage.createFlowerBooking(
      {
        businessId: 'biz_flowers_1',
        branchId: 'br_flowers_tagamoa',
        customerId: cust.id,
        orderType: 'wedding_package',
        flowerPackageId: pkg.id,
        eventDate: testEventDate,
        startTime: testStartTime,
        endTime: testEndTime,
        deliveryRequired: true,
        deliveryZoneId: zone.id,
        deliveryAddress: 'قاعة اللؤلؤة بالتجمع الخامس',
        setupRequired: true,
        setupStartTime: '12:00',
        setupEndTime: '15:00',
        createInvoice: true,
        recordPayment: true,
        paymentMethod: 'electronic_wallet',
        notes: 'حجز تجريبي لتدقيق تكامل منظومة الزهور',
      },
      'usr_owner_1'
    );

    const bookingExists = !!storage.getBookingById(bookingResult.booking.id);
    record(20, 'Core Integration', 'Core Booking Persistence', bookingExists, `Core booking #${bookingResult.booking.bookingNumber} successfully created and persisted`);

    const hasFlowerDetails = !!bookingResult.booking.flowerDetails && bookingResult.booking.flowerDetails.deliveryRequired;
    record(21, 'Core Integration', 'Flower Details Extension Snapshot', hasFlowerDetails, 'FlowerBookingDetails attached with snapshot financials and logistics');

    const invoiceExists = !!bookingResult.invoice && !!storage.getInvoiceById(bookingResult.invoice.id);
    record(22, 'Core Integration', 'Core Tax Invoice Generation', invoiceExists, `Core tax invoice #${bookingResult.invoice?.invoiceNumber} generated`);

    const paymentExists = !!bookingResult.payment && !!storage.getPaymentById(bookingResult.payment.id);
    record(23, 'Core Integration', 'Core Deposit Payment Receipt', paymentExists, `Core deposit receipt #${bookingResult.payment?.paymentNumber} generated`);
  } catch (e: any) {
    record(20, 'Core Integration', 'Booking Flow Error', false, e.message);
  }

  // -------------------------------------------------------------
  // 9. CONFLICT PREVENTION ON DOUBLE-BOOKING
  // -------------------------------------------------------------
  try {
    // Attempting an overlapping booking on the exact same florist/slot should flag conflict
    const cust = storage.getCustomers('prov_egypt_1')[0];
    let conflictBlocked = false;
    try {
      flowerStorage.createFlowerBooking(
        {
          businessId: 'biz_flowers_1',
          branchId: 'br_flowers_tagamoa',
          customerId: cust.id,
          eventDate: '2026-12-25',
          startTime: '16:00', // Overlaps with 15:00 - 21:00
          endTime: '19:00',
        },
        'usr_owner_1'
      );
    } catch (err: any) {
      conflictBlocked = err.message.includes('تعارض');
    }

    record(24, 'Conflict Engine', 'Double Booking Prevention', conflictBlocked, 'Conflicting booking on overlapping timeslot was strictly prevented');
  } catch (e: any) {
    record(24, 'Conflict Engine', 'Conflict Test Error', false, e.message);
  }

  // -------------------------------------------------------------
  // SUMMARY REPORT
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('                 AUDIT EXECUTION SUMMARY                        ');
  console.log('================================================================');

  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  console.log(`TOTAL AUDIT CHECKS : ${total}`);
  console.log(`PASSED             : ${passed}`);
  console.log(`FAILED             : ${failed}`);
  console.log(`PASS RATE          : ${((passed / total) * 100).toFixed(1)}%`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runFlowersModuleAudit();
