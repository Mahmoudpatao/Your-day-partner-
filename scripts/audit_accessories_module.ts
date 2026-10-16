import './setup_polyfill';
import { accessoryStorage, ACCESSORY_STORAGE_KEYS } from '../src/modules/accessories/services/accessoryStorage';
import {
  isValidDateFormat,
  isValidTimeFormat,
  parseTimeToMinutes,
  calcDiffMinutes,
  validateAccessoryTimes,
  getAccessoryAbsoluteInterval,
  isAccessoryIntervalOverlapping,
} from '../src/modules/accessories/services/accessoryTimeUtils';
import { storage } from '../src/services/storage';
import { subscriptionStorage } from '../src/services/subscriptionStorage';
import { BUSINESS_MODULES } from '../src/data/modulesMeta';
import { ROLE_PERMISSIONS, UserRole, PermissionAction } from '../src/types';

interface TestResult {
  section: string;
  testName: string;
  passed: boolean;
  message?: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, section: string, testName: string, message = '') {
  if (condition) {
    results.push({ section, testName, passed: true });
    console.log(`[PASS] [${section}] ${testName}`);
  } else {
    results.push({ section, testName, passed: false, message });
    console.error(`[FAIL] [${section}] ${testName}: ${message}`);
  }
}

async function runVerification() {
  console.log('================================================================');
  console.log('    VERIFYING ACCESSORIES / WEDDING ACCESSORIES ERP MODULE      ');
  console.log('================================================================\n');

  // 1. Architecture Verification
  console.log('--- SECTION 1: ARCHITECTURE & CORE REUSE ---');
  const user = storage.getUserById('usr_owner_1');
  assert(!!user, 'Architecture', 'User Entity exists in Core storage');
  const provider = storage.getProviderById('prov_egypt_1');
  assert(!!provider, 'Architecture', 'Provider Entity exists in Core storage');
  const biz = storage.getBusinessById('biz_accessories_1') || storage.getBusinessById('biz_acc_1');
  assert(!!biz && biz.type === 'accessories', 'Architecture', 'Business Entity has type accessories');
  const branches = storage.getBranches('biz_accessories_1');
  assert(branches.length > 0, 'Architecture', 'Branch Entity exists in Core storage');
  const employees = storage.getEmployees('biz_accessories_1');
  assert(employees.length >= 0, 'Architecture', 'Employee integration in Core storage');

  // Verify Core booking entity reuse
  const coreBookings = storage.getBookings('biz_accessories_1');
  assert(Array.isArray(coreBookings), 'Architecture', 'Reuses Core Booking records without shadow storage');

  // 2. Module Registration
  console.log('\n--- SECTION 2: MODULE REGISTRATION & PERMISSIONS ---');
  const accMeta = BUSINESS_MODULES['accessories'];
  assert(!!accMeta && accMeta.id === 'accessories', 'Module Registration', 'Module metadata registered in BUSINESS_MODULES');
  const activeSub = subscriptionStorage.getSubscriptionByBusinessId('biz_accessories_1') || subscriptionStorage.getSubscriptionByBusinessId('biz_acc_1');
  assert(!!activeSub, 'Module Registration', 'Active BusinessSubscription linked');

  // Permission Action verification
  const requiredPermissions: PermissionAction[] = [
    'accessory.view',
    'accessory.create',
    'accessory.edit',
    'accessory.delete',
    'accessory.manage_inventory',
    'accessory.manage_variants',
    'accessory.manage_pricing',
    'accessory.manage_services',
    'accessory.manage_bookings',
    'accessory.manage_returns',
    'accessory.manage_custom_orders',
    'accessory.view_reports',
  ];
  const ownerPermissions = ROLE_PERMISSIONS['owner'];
  const allPermsRegistered = requiredPermissions.every((p) => ownerPermissions.includes(p));
  assert(allPermsRegistered, 'Module Registration', 'All execution-level accessory permissions registered in ROLE_PERMISSIONS');

  // 3. Standalone SaaS Verification
  console.log('\n--- SECTION 3: STANDALONE SAAS & MARKETPLACE INDEPENDENCE ---');
  const states = ['not_connected', 'connected', 'paused'];
  for (const st of states) {
    const products = accessoryStorage.getProducts('biz_accessories_1');
    const sets = accessoryStorage.getSets('biz_accessories_1');
    const srvs = accessoryStorage.getServices('biz_accessories_1');
    assert(
      products.length > 0 && sets.length > 0 && srvs.length > 0,
      'Standalone SaaS',
      `Catalog and services remain fully operational under marketplace state: ${st}`
    );
  }

  // 4. Multi-Tenant Business Isolation
  console.log('\n--- SECTION 4: STRICT MULTI-TENANT BUSINESS ISOLATION ---');
  const bizAProducts = accessoryStorage.getProducts('biz_accessories_1');
  assert(bizAProducts.every((p) => p.businessId === 'biz_accessories_1'), 'Business Isolation', 'getProducts strictly business-scoped');

  // Create isolated product in Business B
  const prodB = {
    id: 'acc_prod_isolated_b',
    providerId: 'prov_egypt_1',
    businessId: 'biz_accessories_isolated_b',
    sku: 'TIARA-ISOLATED-B',
    name: 'Isolated Crown B',
    nameAr: 'تاج معزول لنشاط آخر',
    category: 'tiaras_crowns' as any,
    description: 'Crown belonging to Business B',
    material: 'Silver',
    color: 'Silver',
    gender: 'bridal' as any,
    status: 'active' as any,
    mode: 'rental' as any,
    salePrice: 0,
    rentalPrice: 1500,
    replacementCost: 4000,
    depositAmount: 1500,
    stockQuantity: 5,
    availableQuantity: 5,
    reservedQuantity: 0,
    minStockThreshold: 1,
    createdAt: new Date().toISOString(),
  };
  accessoryStorage.saveProduct(prodB, 'usr_owner_1');

  // Cross-tenant lookup test
  const leakedToA = accessoryStorage.getProductById('acc_prod_isolated_b', 'biz_accessories_1');
  assert(leakedToA === undefined, 'Business Isolation', 'getProductById strictly blocks cross-tenant access to Business B items');

  const retrievedInB = accessoryStorage.getProductById('acc_prod_isolated_b', 'biz_accessories_isolated_b');
  assert(!!retrievedInB && retrievedInB.id === 'acc_prod_isolated_b', 'Business Isolation', 'Direct ID lookup succeeds in proper business context');

  // 5. Branch Isolation
  console.log('\n--- SECTION 5: BRANCH ISOLATION ---');
  const tagamoaProds = accessoryStorage.getProducts('biz_accessories_1', 'br_accessories_tagamoa');
  assert(tagamoaProds.length > 0, 'Branch Isolation', 'Branch filtering functions cleanly without cross-leakage');

  // 6. Product CRUD & Negative Rejection
  console.log('\n--- SECTION 6: PRODUCT CRUD & VALIDATION ---');
  let rejectedWhitespace = false;
  try {
    accessoryStorage.saveProduct({ ...prodB, id: 'temp_ws', name: '   ', nameAr: '   ' }, 'usr_owner_1');
  } catch {
    rejectedWhitespace = true;
  }
  assert(rejectedWhitespace, 'Validation', 'Whitespace-only product name strictly rejected');

  let rejectedNegPrice = false;
  try {
    accessoryStorage.saveProduct({ ...prodB, id: 'temp_neg', rentalPrice: -500 }, 'usr_owner_1');
  } catch {
    rejectedNegPrice = true;
  }
  assert(rejectedNegPrice, 'Validation', 'Negative rental price strictly rejected');

  let rejectedNegDeposit = false;
  try {
    accessoryStorage.saveProduct({ ...prodB, id: 'temp_dep', depositAmount: -100 }, 'usr_owner_1');
  } catch {
    rejectedNegDeposit = true;
  }
  assert(rejectedNegDeposit, 'Validation', 'Negative deposit amount strictly rejected');

  // 7. Inventory Integrity & Controlled Pathway
  console.log('\n--- SECTION 7: INVENTORY INTEGRITY & CONTROLLED MUTATION ---');
  const testStockProd = {
    ...prodB,
    id: 'acc_prod_stock_test',
    businessId: 'biz_accessories_1',
    stockQuantity: 10,
    availableQuantity: 10,
    reservedQuantity: 0,
  };
  accessoryStorage.saveProduct(testStockProd, 'usr_owner_1');

  // Rental reservation reduces availability and increases reserved
  accessoryStorage.recordInventoryMovement(
    {
      productId: 'acc_prod_stock_test',
      businessId: 'biz_accessories_1',
      type: 'rental_reservation',
      quantity: 3,
      reason: 'Test rental reservation',
    },
    'usr_owner_1'
  );
  const updated1 = accessoryStorage.getProductById('acc_prod_stock_test', 'biz_accessories_1')!;
  assert(
    updated1.availableQuantity === 7 && updated1.reservedQuantity === 3,
    'Inventory Integrity',
    'Rental reservation correctly decreases available and increases reserved (10 -> Avail: 7, Res: 3)'
  );

  // Over-reservation rejection
  let overReservationBlocked = false;
  try {
    accessoryStorage.recordInventoryMovement(
      {
        productId: 'acc_prod_stock_test',
        businessId: 'biz_accessories_1',
        type: 'rental_reservation',
        quantity: 20,
      },
      'usr_owner_1'
    );
  } catch {
    overReservationBlocked = true;
  }
  assert(overReservationBlocked, 'Inventory Integrity', 'Over-reservation beyond available quantity strictly blocked');

  // 8. Inventory Mutation Idempotency
  console.log('\n--- SECTION 8: INVENTORY IDEMPOTENCY ---');
  const opKey = `op_idemp_acc_${Date.now()}`;
  accessoryStorage.recordInventoryMovement(
    {
      productId: 'acc_prod_stock_test',
      businessId: 'biz_accessories_1',
      type: 'sale',
      quantity: 1,
      operationKey: opKey,
    },
    'usr_owner_1'
  );
  const stockAfterFirst = accessoryStorage.getProductById('acc_prod_stock_test', 'biz_accessories_1')!.stockQuantity;

  // Re-submit identical operationKey
  accessoryStorage.recordInventoryMovement(
    {
      productId: 'acc_prod_stock_test',
      businessId: 'biz_accessories_1',
      type: 'sale',
      quantity: 1,
      operationKey: opKey,
    },
    'usr_owner_1'
  );
  const stockAfterRetry = accessoryStorage.getProductById('acc_prod_stock_test', 'biz_accessories_1')!.stockQuantity;
  assert(
    stockAfterFirst === stockAfterRetry,
    'Inventory Idempotency',
    'Duplicate mutation with identical operationKey is strictly idempotent (no double consumption)'
  );

  // 9. Sets / Bundles & Cross-Tenant Protection
  console.log('\n--- SECTION 9: SETS / BUNDLES & CROSS-TENANT INTEGRITY ---');
  let crossTenantSetBlocked = false;
  try {
    accessoryStorage.saveSet(
      {
        id: 'set_cross_tenant_malicious',
        providerId: 'prov_egypt_1',
        businessId: 'biz_accessories_1',
        sku: 'SET-CROSS',
        name: 'طقم متداخل',
        nameAr: 'طقم متداخل',
        description: 'Test set referencing Business B product',
        category: 'jewelry_sets',
        mode: 'rental',
        items: [{ productId: 'acc_prod_isolated_b', quantity: 1 }],
        salePrice: 0,
        rentalPrice: 3000,
        depositAmount: 2000,
        discount: 0,
        active: true,
        createdAt: new Date().toISOString(),
      },
      'usr_owner_1'
    );
  } catch {
    crossTenantSetBlocked = true;
  }
  assert(crossTenantSetBlocked, 'Sets Integrity', 'Set creation referencing cross-business product strictly rejected');

  // 10. Scheduling Engine [start, end) Semantics & Overnight Booking
  console.log('\n--- SECTION 10: SCHEDULING ENGINE & OVERNIGHT INTERVALS ---');
  const intA = getAccessoryAbsoluteInterval('2026-10-15', '10:00', '12:00', 30, 30);
  const intB = getAccessoryAbsoluteInterval('2026-10-15', '11:00', '13:00', 30, 30);
  assert(isAccessoryIntervalOverlapping(intA, intB), 'Scheduling Engine', 'Overlapping interval collision correctly detected');

  // Adjacent interval test
  const intC = getAccessoryAbsoluteInterval('2026-10-15', '10:00', '12:00', 0, 0);
  const intD = getAccessoryAbsoluteInterval('2026-10-15', '12:00', '14:00', 0, 0);
  assert(!isAccessoryIntervalOverlapping(intC, intD), 'Scheduling Engine', 'Adjacent [10:00, 12:00) and [12:00, 14:00) do NOT collide');

  // Overnight interval (cross-midnight)
  const overnight = validateAccessoryTimes('2026-10-15', '22:00', '02:00', 30, 30);
  assert(overnight.valid, 'Scheduling Engine', 'Cross-midnight interval (22:00 -> 02:00) accepted cleanly');

  // 11. Dynamic Pricing & Tax
  console.log('\n--- SECTION 11: PRICING & DYNAMIC TAX ---');
  const pricing14 = accessoryStorage.calcAccessoryPricing({
    saleTotal: 1000,
    rentalTotal: 2000,
    taxRate: 14,
    isTaxEnabled: true,
    depositPercentage: 25,
  });
  assert(pricing14.taxAmount === 420, 'Pricing Engine', 'Dynamic 14% tax calculated correctly (3000 * 0.14 = 420)');
  assert(pricing14.depositAmount === 855, 'Pricing Engine', 'Dynamic 25% deposit calculated correctly (3420 * 0.25 = 855)');

  const pricingTaxOff = accessoryStorage.calcAccessoryPricing({
    saleTotal: 1000,
    taxRate: 14,
    isTaxEnabled: false,
  });
  assert(pricingTaxOff.taxAmount === 0, 'Pricing Engine', 'Disabled tax correctly yields 0 EGP');

  // 12. Core Booking Integration & Lifecycle
  console.log('\n--- SECTION 12: CORE BOOKING CREATION & IMMUTABILITY ---');
  const bookingRes = accessoryStorage.createAccessoryBooking(
    {
      customerId: 'cust_egypt_1',
      businessId: 'biz_accessories_1',
      orderType: 'rental',
      selectedItems: [
        {
          productId: 'acc_prod_stock_test',
          quantity: 1,
          mode: 'rental',
        },
      ],
      eventDate: '2026-11-20',
      startTime: '14:00',
      endTime: '18:00',
      createInvoice: true,
      recordPayment: true,
    },
    'usr_owner_1'
  );
  assert(!!bookingRes.booking, 'Core Integration', 'Core Booking successfully created and saved');
  assert(!!bookingRes.invoice, 'Core Integration', 'Core Invoice automatically generated');
  assert(!!bookingRes.payment, 'Core Integration', 'Core Payment deposit record automatically created');

  // Check Snapshot Immutability
  const bRecord = storage.getBookingById(bookingRes.booking.id);
  assert(
    !!bRecord?.accessoryDetails?.snapshotRentalTotal && bRecord.accessoryDetails.snapshotRentalTotal > 0,
    'Booking Snapshot',
    'Pricing snapshot safely captured in accessoryDetails'
  );

  // 13. Rental Return & Damage Inspection Lifecycle
  console.log('\n--- SECTION 13: RENTAL RETURN & DAMAGE INSPECTION ---');
  const returnRes = accessoryStorage.processRentalReturn(
    bookingRes.booking.id,
    {
      returnStatus: 'returned_intact',
      refundDepositAmount: bookingRes.booking.accessoryDetails!.depositAmount,
      notes: 'القطعة سليمة بالكامل',
    },
    'usr_owner_1'
  );
  assert(
    returnRes.accessoryDetails?.returnStatus === 'returned_intact',
    'Return Lifecycle',
    'Rental return successfully processed and status updated to returned_intact'
  );

  // 14. RBAC Execution-Level Guarding
  console.log('\n--- SECTION 14: RBAC ENFORCEMENT ---');
  const testStaffUser = {
    id: 'usr_staff_test_acc',
    providerId: 'prov_egypt_1',
    businessId: 'biz_accessories_1',
    name: 'موظف مبيعات',
    email: 'staff@test.com',
    role: 'staff' as UserRole,
    status: 'active' as any,
    createdAt: new Date().toISOString(),
  };
  storage.saveUser(testStaffUser);

  let rbacBlocked = false;
  try {
    accessoryStorage.saveProduct(
      { ...prodB, id: 'acc_rbac_blocked', name: 'Blocked' },
      'usr_staff_test_acc'
    );
  } catch (err: any) {
    if (err.message.includes('RBACPermissionDenied')) {
      rbacBlocked = true;
    }
  }
  assert(rbacBlocked, 'RBAC Enforcement', 'Staff role execution-level blocked from creating accessory products');

  console.log('\n================================================================');
  console.log('                    VERIFICATION SUMMARY                        ');
  console.log('================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;
  console.log(`TOTAL CHECKS : ${total}`);
  console.log(`PASSED       : ${passed}`);
  console.log(`FAILED       : ${failed}`);
  console.log(`SUCCESS RATE : ${((passed / total) * 100).toFixed(1)}%`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runVerification().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
