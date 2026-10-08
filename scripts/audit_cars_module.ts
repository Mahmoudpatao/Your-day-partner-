import './setup_polyfill';
import { storage } from '../src/services/storage';
import { carStorage } from '../src/modules/cars/services/carStorage';
import {
  isValidTimeFormat,
  isValidDateFormat,
  validateCarTimes,
  getEventAbsoluteInterval,
  calcDiffMinutes,
} from '../src/modules/cars/services/carTimeUtils';
import { Vehicle, Driver, CarPackage, CarAddon, CarBookingDetails } from '../src/modules/cars/types';
import { Booking, Payment, Invoice, User } from '../src/types';

interface TestResult {
  name: string;
  category: string;
  passed: boolean;
  message?: string;
  details?: any;
}

const results: TestResult[] = [];

function assert(condition: boolean, name: string, category: string, failureDetails?: any) {
  if (condition) {
    results.push({ name, category, passed: true });
    console.log(`  ✅ [PASS] ${name}`);
  } else {
    results.push({
      name,
      category,
      passed: false,
      message: 'Assertion failed',
      details: failureDetails,
    });
    console.error(`  ❌ [FAIL] ${name}`, failureDetails ? failureDetails : '');
  }
}

function assertThrows(
  fn: () => void,
  name: string,
  category: string,
  expectedErrorSubstring?: string
) {
  try {
    fn();
    results.push({
      name,
      category,
      passed: false,
      message: 'Expected function to throw, but it succeeded.',
    });
    console.error(`  ❌ [FAIL] ${name}: Expected error was not thrown`);
  } catch (err: any) {
    if (expectedErrorSubstring && !err.message.includes(expectedErrorSubstring)) {
      results.push({
        name,
        category,
        passed: false,
        message: `Thrown error "${err.message}" did not contain "${expectedErrorSubstring}"`,
      });
      console.error(`  ❌ [FAIL] ${name}: Error message mismatch (${err.message})`);
    } else {
      results.push({ name, category, passed: true });
      console.log(`  ✅ [PASS] ${name}`);
    }
  }
}

async function runCarModuleAudit() {
  console.log('\n======================================================');
  console.log('🚀 STARTING COMPREHENSIVE WEDDING CARS MODULE AUDIT');
  console.log('======================================================\n');

  // Seed / Reset test state in localStorage
  localStorage.clear();

  // Setup test users for all roles
  const users: Record<string, User> = {
    owner: {
      id: 'usr_test_owner',
      name: 'مالك المنظومة',
      email: 'owner@test.eg',
      phone: '+201000000001',
      role: 'owner',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1'],
      accessibleBranchIds: ['all'],
      createdAt: '2024-01-01',
    },
    manager: {
      id: 'usr_test_manager',
      name: 'مدير العمليات',
      email: 'manager@test.eg',
      phone: '+201000000002',
      role: 'manager',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1'],
      accessibleBranchIds: ['all'],
      createdAt: '2024-01-01',
    },
    branch_manager: {
      id: 'usr_test_branch_mgr',
      name: 'مدير فرع القاهرة',
      email: 'bm@test.eg',
      phone: '+201000000003',
      role: 'branch_manager',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1'],
      accessibleBranchIds: ['br_cars_cairo'],
      createdAt: '2024-01-01',
    },
    accountant: {
      id: 'usr_test_accountant',
      name: 'المحاسب المالي',
      email: 'acc@test.eg',
      phone: '+201000000004',
      role: 'accountant',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1'],
      accessibleBranchIds: ['all'],
      createdAt: '2024-01-01',
    },
    employee: {
      id: 'usr_test_employee',
      name: 'منسق رحلات وزفاف',
      email: 'emp@test.eg',
      phone: '+201000000005',
      role: 'employee',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1'],
      accessibleBranchIds: ['br_cars_cairo'],
      createdAt: '2024-01-01',
    },
    staff: {
      id: 'usr_test_staff',
      name: 'سائق / موظف استقبال',
      email: 'staff@test.eg',
      phone: '+201000000006',
      role: 'staff',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1'],
      accessibleBranchIds: ['br_cars_cairo'],
      createdAt: '2024-01-01',
    },
  };

  const allUsersList = storage.getUsers();
  Object.values(users).forEach((u) => {
    if (!allUsersList.find((x) => x.id === u.id)) {
      allUsersList.push(u);
    }
  });
  localStorage.setItem('ydp_users', JSON.stringify(allUsersList));

  // -------------------------------------------------------------
  // SECTION 1: Core Entity Integration & Lifecycle
  // -------------------------------------------------------------
  console.log('\n--- SECTION 1: Core Entity Integration & Canonical Fields ---');

  const vehicles = carStorage.getVehicles('biz_cars_1');
  const drivers = carStorage.getDrivers('biz_cars_1');
  const packages = carStorage.getPackages('biz_cars_1');
  const addons = carStorage.getAddons('biz_cars_1');

  assert(vehicles.length >= 3, 'Initial Vehicles seeded and loaded', 'Core Entity');
  assert(drivers.length >= 3, 'Initial Drivers seeded and loaded', 'Core Entity');
  assert(packages.length >= 3, 'Initial Packages seeded and loaded', 'Core Entity');
  assert(addons.length >= 3, 'Initial Addons seeded and loaded', 'Core Entity');

  const testCarDetails: CarBookingDetails = {
    vehicleId: vehicles[0].id,
    vehicleName: `${vehicles[0].make} ${vehicles[0].model}`,
    vehiclePlate: vehicles[0].plateNumber,
    vehicleCategory: vehicles[0].category,
    driverId: drivers[0].id,
    driverName: drivers[0].name,
    driverPhone: drivers[0].phone,
    withDriver: true,
    packageId: packages[0].id,
    packageName: packages[0].name,
    pickupLocation: 'فندق ماريوت الزمالك',
    destinationLocation: 'قاعة الماسة - مدينة نصر',
    pickupTime: '16:00',
    eventDate: '2026-11-20',
    startTime: '16:00',
    endTime: '23:00',
    durationHours: 7,
    preparationBufferMinutes: 60,
    postTripBufferMinutes: 45,
    preparationStartTime: '15:00',
    postTripEndTime: '23:45',
    stops: [
      { id: 'stp_1', locationName: 'صالون العروسة بالمهندسين', order: 1 },
      { id: 'stp_2', locationName: 'جلسة تصوير حديقة الأندلس', order: 2 },
    ],
    selectedAddonIds: [addons[0].id],
    selectedAddons: [{ id: addons[0].id, name: addons[0].name, price: addons[0].price, quantity: 1 }],
    customNotes: 'طلب سائق ببدلة رسمية مع تزيين كبوت السيارة ببوكيه أبيض وبنفسجي',
  };

  const newCoreBooking: Booking = {
    id: 'bk_car_audit_01',
    bookingNumber: 'BK-CAR-2026-8801',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    customerId: 'cust_1',
    weddingId: 'wed_1',
    serviceIds: ['srv_car_wedding'],
    bookingDate: '2026-11-01',
    eventDate: '2026-11-20',
    startTime: '16:00',
    endTime: '23:00',
    totalAmount: 18500,
    depositAmount: 5000,
    paidAmount: 5000,
    status: 'confirmed',
    paymentStatus: 'partial',
    notes: 'حجز سيارة زفاف ليموزين مع سائق معتمد',
    carDetails: testCarDetails,
    createdAt: new Date().toISOString(),
  };

  storage.saveBooking(newCoreBooking);

  const retrievedBooking = storage.getBookingById('bk_car_audit_01');
  assert(!!retrievedBooking, 'Core Booking saved and retrieved via storage.getBookingById', 'Core Entity');
  assert(
    retrievedBooking?.carDetails?.vehicleId === vehicles[0].id,
    'Booking contains canonical carDetails.vehicleId',
    'Core Entity'
  );
  assert(
    retrievedBooking?.carDetails?.driverId === drivers[0].id,
    'Booking contains canonical carDetails.driverId',
    'Core Entity'
  );
  assert(
    retrievedBooking?.carDetails?.packageId === packages[0].id,
    'Booking contains canonical carDetails.packageId',
    'Core Entity'
  );

  // Core Invoice generation
  const coreInvoice: Invoice = {
    id: 'inv_car_audit_01',
    invoiceNumber: 'INV-CAR-2026-8801',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    customerId: 'cust_1',
    bookingId: newCoreBooking.id,
    issueDate: '2026-11-01',
    dueDate: '2026-11-20',
    items: [
      {
        id: 'item_1',
        description: `باقة زفاف: ${packages[0].name}`,
        type: 'service',
        quantity: 1,
        unitPrice: 15000,
        total: 15000,
      },
      {
        id: 'item_2',
        description: `إضافة تزيين: ${addons[0].name}`,
        type: 'custom',
        quantity: 1,
        unitPrice: addons[0].price,
        total: addons[0].price,
      },
    ],
    subtotal: 16200,
    taxRateApplied: 14,
    taxAmount: 2268,
    discountAmount: 0,
    totalAmount: 18468,
    paidAmount: 5000,
    status: 'partially_paid',
    currency: 'EGP',
    createdAt: new Date().toISOString(),
  };
  storage.saveInvoice(coreInvoice);
  const retrievedInvoice = storage.getInvoiceById('inv_car_audit_01');
  assert(!!retrievedInvoice && retrievedInvoice.bookingId === newCoreBooking.id, 'Core Invoice linked to Booking', 'Core Entity');

  // Core Payment recording
  const corePayment: Payment = {
    id: 'pay_car_audit_01',
    paymentNumber: 'RCP-CAR-2026-8801',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    invoiceId: coreInvoice.id,
    bookingId: newCoreBooking.id,
    customerId: 'cust_1',
    amount: 5000,
    currency: 'EGP',
    paymentMethod: 'electronic_wallet',
    paymentProviderName: 'InstaPay Egypt',
    transactionRef: 'IP-CAR-99120',
    paymentDate: '2026-11-01',
    recordedByEmployeeId: users.accountant.id,
    status: 'successful',
    notes: 'عربون حجز سيارة الزفاف عبر انستاباي',
  };
  storage.savePayment(corePayment);
  const retrievedPayment = storage.getPayments('biz_cars_1').find((p) => p.id === 'pay_car_audit_01');
  assert(!!retrievedPayment && retrievedPayment.bookingId === newCoreBooking.id, 'Core Payment linked to Booking & Invoice', 'Core Entity');

  // -------------------------------------------------------------
  // SECTION 2: Provider / Business / Branch Isolation
  // -------------------------------------------------------------
  console.log('\n--- SECTION 2: Provider / Business / Branch Isolation ---');

  // Filter by branch
  const cairoVehicles = carStorage.getVehicles('biz_cars_1', 'br_cars_cairo');
  const gizaVehicles = carStorage.getVehicles('biz_cars_1', 'br_cars_giza');
  assert(cairoVehicles.length > 0, 'Cairo branch returns vehicles', 'Isolation');
  assert(gizaVehicles.length > 0, 'Giza branch returns vehicles', 'Isolation');
  assert(
    !cairoVehicles.some((v) => v.branchId === 'br_cars_giza'),
    'Cairo branch does not leak Giza vehicles',
    'Isolation'
  );
  assert(
    !gizaVehicles.some((v) => v.branchId === 'br_cars_cairo'),
    'Giza branch does not leak Cairo vehicles',
    'Isolation'
  );

  // Business isolation: Other businesses (like biz_dj_1 or biz_halls_1) must not see cars data
  const otherBizVehicles = carStorage.getVehicles('biz_dj_1');
  assert(otherBizVehicles.length === 0, 'DJ business query returns zero cars vehicles', 'Isolation');

  // -------------------------------------------------------------
  // SECTION 3: RBAC Execution-Level Permissions
  // -------------------------------------------------------------
  console.log('\n--- SECTION 3: RBAC Execution-Level Protection ---');

  const testVehData: Vehicle = {
    id: 'veh_test_rbac_01',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    make: 'Audi',
    model: 'A8 L Luxury',
    year: 2025,
    color: 'White Pearl',
    plateNumber: 'أ ب ج 7788',
    category: 'luxury_sedan',
    capacity: 4,
    withDriverOnly: true,
    selfDriveAllowed: false,
    baseHourlyRate: 1500,
    baseTripRate: 9000,
    status: 'available',
    active: true,
    createdAt: new Date().toISOString(),
  };

  // Staff role attempts to create vehicle -> MUST FAIL
  assertThrows(
    () => carStorage.saveVehicle(testVehData, users.staff.id),
    'Staff cannot create vehicle (RBAC blocked)',
    'RBAC',
    'RBACPermissionDenied'
  );

  // Employee role attempts to create vehicle -> MUST FAIL
  assertThrows(
    () => carStorage.saveVehicle(testVehData, users.employee.id),
    'Employee cannot create vehicle (RBAC blocked)',
    'RBAC',
    'RBACPermissionDenied'
  );

  // Accountant role attempts to create vehicle -> MUST FAIL
  assertThrows(
    () => carStorage.saveVehicle(testVehData, users.accountant.id),
    'Accountant cannot create vehicle (RBAC blocked)',
    'RBAC',
    'RBACPermissionDenied'
  );

  // Manager creates vehicle -> MUST SUCCEED
  carStorage.saveVehicle(testVehData, users.manager.id);
  const createdVeh = carStorage.getVehicleById('veh_test_rbac_01');
  assert(!!createdVeh, 'Manager can create vehicle', 'RBAC');

  // Staff attempts to delete vehicle -> MUST FAIL
  assertThrows(
    () => carStorage.deleteVehicle('veh_test_rbac_01', users.staff.id),
    'Staff cannot delete vehicle',
    'RBAC',
    'RBACPermissionDenied'
  );

  // Branch Manager attempts to delete vehicle -> MUST FAIL (only manager/owner have cars.delete)
  assertThrows(
    () => carStorage.deleteVehicle('veh_test_rbac_01', users.branch_manager.id),
    'Branch Manager cannot delete vehicle',
    'RBAC',
    'RBACPermissionDenied'
  );

  // Owner deletes vehicle -> MUST SUCCEED
  carStorage.deleteVehicle('veh_test_rbac_01', users.owner.id);
  assert(!carStorage.getVehicleById('veh_test_rbac_01'), 'Owner can delete vehicle', 'RBAC');

  // Package Management RBAC:
  const testPkg: CarPackage = {
    id: 'pkg_test_rbac_01',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    name: 'باقة تجريبية للصلاحيات',
    vehicleCategory: 'luxury_sedan',
    durationHours: 6,
    includedHours: 6,
    basePrice: 12000,
    extraHourRate: 1000,
    includesDecoration: true,
    includesChauffeur: true,
    maxStops: 3,
    preparationBufferMinutes: 60,
    postTripBufferMinutes: 45,
    active: true,
  };

  // Branch manager cannot manage packages
  assertThrows(
    () => carStorage.savePackage(testPkg, users.branch_manager.id),
    'Branch Manager cannot manage packages (RBAC blocked)',
    'RBAC',
    'RBACPermissionDenied'
  );

  // Manager can manage packages
  carStorage.savePackage(testPkg, users.manager.id);
  assert(!!carStorage.getPackageById('pkg_test_rbac_01'), 'Manager can save package', 'RBAC');

  // Reports RBAC:
  // Staff cannot view reports
  assertThrows(
    () => carStorage.getCarReports('biz_cars_1', undefined, users.staff.id),
    'Staff cannot view car reports',
    'RBAC',
    'RBACPermissionDenied'
  );
  // Accountant can view reports
  const accReports = carStorage.getCarReports('biz_cars_1', undefined, users.accountant.id);
  assert(!!accReports, 'Accountant can view car reports', 'RBAC');

  // -------------------------------------------------------------
  // SECTION 4: Scheduling & Availability Conflicts (Critical Engine)
  // -------------------------------------------------------------
  console.log('\n--- SECTION 4: Vehicle & Driver Availability Engine ---');

  // Target Vehicle: veh_maybach_s680 (Already booked on 2026-10-25 from 15:00 to 01:00 by bk_1002)
  // Preparation: 60m (effective start: 14:00)
  // Post-trip: 45m (effective end: 01:45 next day)

  // Case A: Exact overlap on 2026-10-25 from 16:00 to 22:00 -> MUST BE REJECTED
  const checkOverlap = carStorage.checkVehicleAvailability(
    'veh_maybach_s680',
    '2026-10-25',
    '16:00',
    '22:00'
  );
  assert(
    !checkOverlap.isAvailable,
    'Case A: Overlapping vehicle booking correctly rejected',
    'Availability',
    checkOverlap
  );

  // Case B: Starts before and ends inside existing booking (12:00 to 17:00) -> MUST BE REJECTED
  const checkFrontOverlap = carStorage.checkVehicleAvailability(
    'veh_maybach_s680',
    '2026-10-25',
    '12:00',
    '17:00'
  );
  assert(
    !checkFrontOverlap.isAvailable,
    'Case B: Front overlapping vehicle booking correctly rejected',
    'Availability'
  );

  // Case C: Buffer violation - booking ends at 14:30 (with 45m post-trip buffer, effective end is 15:15 > 14:00) -> MUST BE REJECTED
  const checkBufferViolation = carStorage.checkVehicleAvailability(
    'veh_maybach_s680',
    '2026-10-25',
    '10:00',
    '13:30',
    60,
    45
  );
  // effective end of request: 13:30 + 45m = 14:15 > 14:00 (effective start of bk_1002)
  assert(
    !checkBufferViolation.isAvailable,
    'Case C: Post-trip buffer overlapping next booking prep buffer rejected',
    'Availability'
  );

  // Case D: Valid adjacent booking - well clear before prep buffer (08:00 to 12:00) -> MUST BE ALLOWED
  // Request: 08:00-12:00, prep 60m (07:00), post 45m (12:45). 12:45 < 14:00.
  const checkValidAdjacent = carStorage.checkVehicleAvailability(
    'veh_maybach_s680',
    '2026-10-25',
    '08:00',
    '12:00',
    60,
    45
  );
  assert(
    checkValidAdjacent.isAvailable,
    'Case D: Valid non-overlapping booking with clear buffers allowed',
    'Availability'
  );

  // Case E: Cross-midnight trip overlap detection
  // Create an overnight booking on 2026-11-15 (21:00 to 03:00 next day)
  const overnightBooking: Booking = {
    id: 'bk_car_overnight',
    bookingNumber: 'BK-CAR-NIGHT-01',
    providerId: 'prov_egypt_1',
    businessId: 'biz_cars_1',
    branchId: 'br_cars_cairo',
    customerId: 'cust_1',
    serviceIds: [],
    bookingDate: '2026-11-01',
    eventDate: '2026-11-15',
    startTime: '21:00',
    endTime: '03:00',
    totalAmount: 15000,
    depositAmount: 5000,
    paidAmount: 5000,
    status: 'confirmed',
    paymentStatus: 'partial',
    carDetails: {
      vehicleId: 'veh_maybach_s680',
      vehicleName: 'مرسيدس مايباخ',
      vehiclePlate: 'ق هـ ر 1984',
      vehicleCategory: 'luxury_sedan',
      driverId: 'drv_mohamed_ragab',
      driverName: 'محمد رجب',
      withDriver: true,
      pickupLocation: 'القاهرة',
      destinationLocation: 'الجيزة',
      pickupTime: '21:00',
      eventDate: '2026-11-15',
      startTime: '21:00',
      endTime: '03:00',
      durationHours: 6,
      preparationBufferMinutes: 60,
      postTripBufferMinutes: 45,
    },
    createdAt: new Date().toISOString(),
  };
  storage.saveBooking(overnightBooking);

  // Attempt booking on next day (2026-11-16) at 02:00 to 05:00 -> Collides with the overnight booking!
  const checkOvernightCollision = carStorage.checkVehicleAvailability(
    'veh_maybach_s680',
    '2026-11-16',
    '02:00',
    '06:00'
  );
  assert(
    !checkOvernightCollision.isAvailable,
    'Case E: Cross-midnight trip collision on subsequent day correctly rejected',
    'Availability'
  );

  // Case F: Driver Availability check - driver cannot be in two trips at once
  // drv_mohamed_ragab is booked on 2026-11-15 21:00 to 03:00
  const driverCheckCollision = carStorage.checkDriverAvailability(
    'drv_mohamed_ragab',
    '2026-11-15',
    '22:00',
    '01:00'
  );
  assert(
    !driverCheckCollision.isAvailable,
    'Case F: Double-booking same driver on overlapping trip rejected',
    'Availability'
  );

  // Case G: Maintenance vehicle check
  // Set vehicle status to 'maintenance'
  const rolls = carStorage.getVehicleById('veh_rolls_classic_1960');
  if (rolls) {
    const origStatus = rolls.status;
    rolls.status = 'maintenance';
    rolls.maintenanceNotes = 'صيانة دورية للمحرك وتبديل إطارات';
    carStorage.saveVehicle(rolls, users.owner.id);

    const checkMaint = carStorage.checkVehicleAvailability(
      'veh_rolls_classic_1960',
      '2026-12-01',
      '18:00',
      '23:00'
    );
    assert(
      !checkMaint.isAvailable && checkMaint.conflictReason?.includes('صيانة'),
      'Case G: Vehicle in maintenance blocked from booking with clear notice',
      'Availability'
    );

    // Restore
    rolls.status = origStatus;
    carStorage.saveVehicle(rolls, users.owner.id);
  }

  // Case H: Cancelled booking frees slot
  overnightBooking.status = 'cancelled';
  storage.saveBooking(overnightBooking);
  const checkFreedSlot = carStorage.checkVehicleAvailability(
    'veh_maybach_s680',
    '2026-11-15',
    '21:00',
    '03:00'
  );
  assert(
    checkFreedSlot.isAvailable,
    'Case H: Cancelled booking successfully frees up vehicle slot',
    'Availability'
  );

  // Case I: Exclude booking ID when editing self
  const selfCheck = carStorage.checkVehicleAvailability(
    'veh_maybach_s680',
    '2026-10-25',
    '15:00',
    '01:00',
    60,
    45,
    'bk_1002' // exclude self
  );
  assert(
    selfCheck.isAvailable,
    'Case I: Self-exclusion allows editing existing booking without self-collision',
    'Availability'
  );

  // Case J: Invalid time inputs
  const invalidTimeFormat = validateCarTimes('2026-10-25', '25:00', '22:00');
  assert(!invalidTimeFormat.valid, 'Case J1: Invalid time format rejected', 'Validation');

  const zeroDuration = validateCarTimes('2026-10-25', '18:00', '18:00');
  assert(!zeroDuration.valid, 'Case J2: Zero duration trip rejected', 'Validation');

  // -------------------------------------------------------------
  // SECTION 5: Pricing Engine Determinism
  // -------------------------------------------------------------
  console.log('\n--- SECTION 5: Pricing Engine Calculations ---');

  // Test calculation with package (included 6 hours), 8 actual hours (2 extra hours @ 1000 = 2000),
  // 4 stops (2 extra stops @ 800 = 1600), addon[0] (price: 2500), discount 1000, tax 14%
  const expectedBase = packages[0].basePrice; // 12000
  const expectedAddon = addons[0].price; // 2500
  const expectedExtraHours = 2 * 1000; // 2000
  const expectedStops = (4 - 2) * 800; // 1600
  const expectedSubtotalBeforeDiscount = expectedBase + expectedExtraHours + expectedStops + expectedAddon; // 18100
  const expectedDiscount = 1000;
  const expectedSubtotal = expectedSubtotalBeforeDiscount - expectedDiscount; // 17100
  const expectedTax = Math.round(expectedSubtotal * 0.14 * 100) / 100; // 2394
  const expectedTotal = Math.round((expectedSubtotal + expectedTax) * 100) / 100; // 19494
  const expectedDeposit = Math.round(expectedTotal * 0.25); // 4874

  const pricing = carStorage.calculatePricing({
    packageId: packages[0].id,
    actualHours: 8,
    includedHours: 6,
    extraHourRate: 1000,
    stopsCount: 4,
    stopRate: 800,
    withDriver: true,
    driverFee: 0,
    addonIds: [addons[0].id],
    discountAmount: expectedDiscount,
    taxRate: 14,
    isTaxEnabled: true,
  });

  assert(pricing.basePrice === expectedBase, `Pricing: Base price matches package (${expectedBase})`, 'Pricing');
  assert(pricing.extraHoursPrice === expectedExtraHours, `Pricing: Extra hours price correct (${expectedExtraHours})`, 'Pricing');
  assert(pricing.stopsPrice === expectedStops, `Pricing: Extra stops price correct (${expectedStops})`, 'Pricing');
  assert(pricing.addonsPrice === expectedAddon, `Pricing: Addons price correct (${expectedAddon})`, 'Pricing');
  assert(pricing.subtotalBeforeDiscount === expectedSubtotalBeforeDiscount, `Pricing: Subtotal before discount correct (${expectedSubtotalBeforeDiscount})`, 'Pricing');
  assert(pricing.discount === expectedDiscount, `Pricing: Discount applied (${expectedDiscount})`, 'Pricing');
  assert(pricing.subtotal === expectedSubtotal, `Pricing: Net taxable subtotal correct (${expectedSubtotal})`, 'Pricing');
  assert(pricing.taxAmount === expectedTax, `Pricing: 14% VAT tax calculated accurately (${expectedTax})`, 'Pricing');
  assert(pricing.totalAmount === expectedTotal, `Pricing: Total amount accurate (${expectedTotal})`, 'Pricing');
  assert(pricing.depositAmount === expectedDeposit, `Pricing: Deposit accurate (${expectedDeposit})`, 'Pricing');

  // Discount clamping: Discount cannot exceed subtotal
  const clampedPricing = carStorage.calculatePricing({
    customBasePrice: 5000,
    discountAmount: 10000, // exceeds 5000
    taxRate: 14,
    isTaxEnabled: true,
  });
  assert(clampedPricing.discount === 5000, 'Pricing: Discount clamped to maximum subtotal', 'Pricing');
  assert(clampedPricing.subtotal === 0, 'Pricing: Net subtotal does not become negative', 'Pricing');
  assert(clampedPricing.totalAmount === 0, 'Pricing: Total amount does not become negative', 'Pricing');

  // -------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------
  console.log('\n======================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  console.log(`TOTAL TESTS: ${total}`);
  console.log(`PASSED: ${passed} ✅`);
  console.log(`FAILED: ${failed} ${failed > 0 ? '❌' : ''}`);
  console.log('======================================================\n');

  if (failed > 0) {
    console.error(`💥 Audit failed with ${failed} issues.`);
    process.exit(1);
  } else {
    console.log('🏆 ALL WEDDING CARS MODULE AUDIT CHECKS PASSED PERFECTLY!');
  }
}

runCarModuleAudit().catch((err) => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
