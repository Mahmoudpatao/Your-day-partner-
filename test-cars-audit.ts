/**
 * Comprehensive Deep Verification & Audit Test Suite for Wedding Cars Module
 * tests all 21 critical areas required by the audit specification.
 */

import './setup-env';
import { storage } from './src/services/storage';
import { subscriptionStorage } from './src/services/subscriptionStorage';
import { carStorage } from './src/modules/cars/services/carStorage';
import {
  getEventAbsoluteInterval,
  validateCarTimes,
  isValidDateFormat,
  isValidTimeFormat,
} from './src/modules/cars/services/carTimeUtils';
import { Vehicle, Driver, CarPackage, CarAddon, CarBookingDetails } from './src/modules/cars/types';
import { Booking, Invoice, Payment, User } from './src/types';

interface TestResult {
  id: string;
  name: string;
  passed: boolean;
  evidence: string;
  error?: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, testId: string, name: string, evidence: string) {
  if (!condition) {
    results.push({ id: testId, name, passed: false, evidence: `FAILED: ${evidence}` });
    throw new Error(`[FAIL] ${testId} - ${name}: ${evidence}`);
  } else {
    results.push({ id: testId, name, passed: true, evidence });
  }
}

async function runAudit() {
  console.log('================================================================');
  console.log('🚗 STARTING FINAL DEEP AUDIT: YOUR DAY PARTNER — WEDDING CARS');
  console.log('================================================================\n');

  // --- 0. Product Model & Standalone ERP + Marketplace ---
  console.log('--- TEST 0: Product Model & Marketplace Connection ---');
  {
    // Business biz_cars_1 can operate with subscription in any marketplace status
    const sub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1');
    assert(!!sub, 'PM-01', 'Subscription exists for biz_cars_1', `Plan: ${sub?.planId}, Status: ${sub?.status}`);

    // Test marketplace toggles: not_connected, connected, paused
    subscriptionStorage.setMarketplaceConnection('biz_cars_1', 'not_connected', 'usr_admin_platform');
    let updatedSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1');
    assert(updatedSub?.marketplaceConnectionStatus === 'not_connected', 'PM-02', 'Marketplace can be not_connected', 'Status is not_connected');

    subscriptionStorage.setMarketplaceConnection('biz_cars_1', 'connected', 'usr_admin_platform');
    updatedSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1');
    assert(updatedSub?.marketplaceConnectionStatus === 'connected', 'PM-03', 'Marketplace can be connected', 'Status is connected');

    subscriptionStorage.setMarketplaceConnection('biz_cars_1', 'paused', 'usr_admin_platform');
    updatedSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1');
    assert(updatedSub?.marketplaceConnectionStatus === 'paused', 'PM-04', 'Marketplace can be paused', 'Status is paused');

    // Wedding cars operations work seamlessly regardless of marketplace status
    const vehiclesInPaused = carStorage.getVehicles('biz_cars_1');
    assert(vehiclesInPaused.length > 0, 'PM-05', 'Cars operate independently without marketplace requirement', `Loaded ${vehiclesInPaused.length} vehicles in paused mode`);
  }

  // --- 1. Core Entity Integration ---
  console.log('\n--- TEST 1: Core Entity Integration ---');
  {
    const users = storage.getUsers();
    const providers = storage.getProviders();
    const businesses = storage.getBusinesses();
    const branches = storage.getBranches();
    const employees = storage.getEmployees();
    const customers = storage.getCustomers();
    const weddings = storage.getWeddings();
    const bookings = storage.getBookings();
    const invoices = storage.getInvoices();
    const payments = storage.getPayments();

    assert(users.length > 0, 'CORE-01', 'Uses Core Users', `Found ${users.length} users`);
    assert(providers.length > 0, 'CORE-02', 'Uses Core Providers', `Found ${providers.length} providers`);
    assert(businesses.some(b => b.id === 'biz_cars_1'), 'CORE-03', 'Uses Core Business biz_cars_1', 'Found biz_cars_1 in Core storage');
    assert(branches.some(b => b.id === 'br_cars_cairo'), 'CORE-04', 'Uses Core Branches br_cars_cairo', 'Found br_cars_cairo');
    assert(branches.some(b => b.id === 'br_cars_giza'), 'CORE-05', 'Uses Core Branches br_cars_giza', 'Found br_cars_giza');
    assert(customers.length > 0, 'CORE-06', 'Uses Core Customers', `Found ${customers.length} customers`);
    assert(weddings.length > 0, 'CORE-07', 'Uses Core Weddings', `Found ${weddings.length} weddings`);

    // Verify existing car booking uses Core Booking with carDetails
    const carBooking = bookings.find(b => b.id === 'bk_1002');
    assert(!!carBooking && !!carBooking.carDetails, 'CORE-08', 'Booking bk_1002 uses Booking.carDetails', `Booking ${carBooking?.bookingNumber} has carDetails for ${carBooking?.carDetails?.vehicleName}`);

    // Verify invoice and payment linked to bk_1002
    const carInv = invoices.find(inv => inv.bookingId === 'bk_1002');
    assert(!!carInv, 'CORE-09', 'Core Invoice linked to car booking', `Invoice ${carInv?.invoiceNumber} amount: ${carInv?.totalAmount} EGP`);

    const carPay = payments.find(p => p.bookingId === 'bk_1002');
    assert(!!carPay, 'CORE-10', 'Core Payment linked to car booking', `Payment ${carPay?.paymentNumber} amount: ${carPay?.amount} EGP`);
  }

  // --- 2. Business Isolation ---
  console.log('\n--- TEST 2: Business Isolation ---');
  {
    // Create a second business for Provider B or second business for Provider A
    const bizA = 'biz_cars_1';
    const bizB = 'biz_cars_isolated_test';

    // Seed vehicle for bizB
    const testVehB: Vehicle = {
      id: 'veh_test_isolated_b',
      providerId: 'prov_egypt_test',
      businessId: bizB,
      branchId: 'br_cars_test_b',
      make: 'أودي',
      model: 'A8 L W12',
      year: 2024,
      color: 'فضي معدني',
      plateNumber: 'ب ي ز 9999',
      category: 'luxury_sedan',
      seats: 4,
      images: [],
      active: true,
      status: 'available',
      baseHourlyRate: 1500,
      baseTripRate: 11000,
      createdAt: new Date().toISOString(),
    };
    carStorage.saveVehicle(testVehB);

    // Seed driver for bizB
    const testDrvB: Driver = {
      id: 'drv_test_isolated_b',
      providerId: 'prov_egypt_test',
      businessId: bizB,
      branchId: 'br_cars_test_b',
      name: 'الكابتن عصام البدري',
      phone: '+20 109 999 8888',
      licenseInfo: 'مهنية أولى سارية',
      experienceYears: 15,
      active: true,
      status: 'available',
      createdAt: new Date().toISOString(),
    };
    carStorage.saveDriver(testDrvB);

    // Verify bizA cannot see bizB vehicle or driver
    const listA_Vehicles = carStorage.getVehicles(bizA);
    const listB_Vehicles = carStorage.getVehicles(bizB);
    assert(!listA_Vehicles.some(v => v.id === testVehB.id), 'BIZ-01', 'Business A cannot see Business B vehicles', `listA length: ${listA_Vehicles.length}, contains testVehB: false`);
    assert(listB_Vehicles.some(v => v.id === testVehB.id), 'BIZ-02', 'Business B sees its own vehicle', `listB length: ${listB_Vehicles.length}`);

    const listA_Drivers = carStorage.getDrivers(bizA);
    const listB_Drivers = carStorage.getDrivers(bizB);
    assert(!listA_Drivers.some(d => d.id === testDrvB.id), 'BIZ-03', 'Business A cannot see Business B drivers', `listA length: ${listA_Drivers.length}, contains testDrvB: false`);
    assert(listB_Drivers.some(d => d.id === testDrvB.id), 'BIZ-04', 'Business B sees its own driver', `listB length: ${listB_Drivers.length}`);

    // Verify cross-business availability check rejection
    const crossAvail = carStorage.checkVehicleAvailability(testVehB.id, '2026-11-20', '10:00', '14:00', 0, 0, undefined, bizA);
    assert(!crossAvail.isAvailable && crossAvail.conflictReason?.includes('Business Isolation'), 'BIZ-05', 'Cross-business availability check strictly blocked', String(crossAvail.conflictReason));
  }

  // --- 3. Branch Isolation ---
  console.log('\n--- TEST 3: Branch Isolation ---');
  {
    const cairoVehicles = carStorage.getVehicles('biz_cars_1', 'br_cars_cairo');
    const gizaVehicles = carStorage.getVehicles('biz_cars_1', 'br_cars_giza');
    const allVehicles = carStorage.getVehicles('biz_cars_1', 'all');

    assert(cairoVehicles.some(v => v.id === 'veh_maybach_s680'), 'BRANCH-01', 'Cairo branch has Maybach', 'Found Maybach in br_cars_cairo');
    assert(!gizaVehicles.some(v => v.id === 'veh_maybach_s680'), 'BRANCH-02', 'Giza branch DOES NOT have Maybach', 'Maybach is not in Giza branch');
    assert(gizaVehicles.some(v => v.id === 'veh_range_rover_vogue'), 'BRANCH-03', 'Giza branch has Range Rover', 'Found Range Rover in br_cars_giza');
    assert(!cairoVehicles.some(v => v.id === 'veh_range_rover_vogue'), 'BRANCH-04', 'Cairo branch DOES NOT have Range Rover', 'Range Rover is not in Cairo branch');
    assert(allVehicles.length >= cairoVehicles.length + gizaVehicles.length, 'BRANCH-05', 'All selector returns entire fleet across branches', `Total fleet: ${allVehicles.length}`);
  }

  // --- 4. Vehicles CRUD & Historical Integrity ---
  console.log('\n--- TEST 4: Vehicles CRUD & Historical Integrity ---');
  {
    const newCarId = `veh_crud_test_${Date.now()}`;
    const newCar: Vehicle = {
      id: newCarId,
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_cairo',
      make: 'بنتلي',
      model: 'Flying Spur Mulliner',
      year: 2025,
      color: 'أزرق ملكي داكن',
      plateNumber: 'ب ن ت 2025',
      category: 'luxury_sedan',
      seats: 4,
      images: [],
      active: true,
      status: 'available',
      baseHourlyRate: 3500,
      baseTripRate: 25000,
      createdAt: new Date().toISOString(),
    };

    // Create
    carStorage.saveVehicle(newCar);
    let retrieved = carStorage.getVehicleById(newCarId);
    assert(!!retrieved && retrieved.make === 'بنتلي', 'VEH-01', 'Vehicle Created', `Retrieved ${retrieved?.make} ${retrieved?.model}`);

    // Update
    newCar.color = 'أبيض ناصع';
    carStorage.saveVehicle(newCar);
    retrieved = carStorage.getVehicleById(newCarId);
    assert(retrieved?.color === 'أبيض ناصع', 'VEH-02', 'Vehicle Updated', `Color updated to: ${retrieved?.color}`);

    // Inactivate
    carStorage.setVehicleStatus(newCarId, 'inactive');
    retrieved = carStorage.getVehicleById(newCarId);
    assert(retrieved?.status === 'inactive' && retrieved?.active === false, 'VEH-03', 'Vehicle Inactivated', `Status: ${retrieved?.status}, active: ${retrieved?.active}`);

    // Historical Integrity check:
    // bk_1002 has veh_maybach_s680. We check that bk_1002 retains all vehicle snapshot details
    const origBooking = storage.getBookingById('bk_1002');
    assert(!!origBooking && origBooking.carDetails?.vehiclePlate === 'ق هـ ر 1984', 'VEH-04', 'Historical booking retains carDetails snapshot', `Booking plate: ${origBooking?.carDetails?.vehiclePlate}`);
  }

  // --- 5. Vehicle Availability Engine (Interval Policy [start, end)) ---
  console.log('\n--- TEST 5: Vehicle Availability Engine [start, end) ---');
  {
    const vehId = 'veh_rolls_classic_1960'; // Free vehicle
    const testDate = '2026-11-15';

    // Seed Booking A: 10:00 -> 14:00 (with 0 buffer for clean interval test)
    const bA: Booking = {
      id: 'bk_test_avail_A',
      bookingNumber: 'BK-TEST-A',
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_cairo',
      customerId: 'cust_1',
      serviceIds: ['car_classic'],
      bookingDate: '2026-10-01',
      eventDate: testDate,
      startTime: '10:00',
      endTime: '14:00',
      totalAmount: 18000,
      depositAmount: 5000,
      paidAmount: 5000,
      status: 'confirmed',
      paymentStatus: 'partial',
      carDetails: {
        vehicleId: vehId,
        vehicleName: 'رولز رويس كلاسيك',
        vehiclePlate: 'س ي ر 1960',
        vehicleCategory: 'wedding_classic',
        withDriver: false,
        pickupLocation: 'مصر الجديدة',
        destinationLocation: 'التجمع الخامس',
        pickupTime: '10:00',
        eventDate: testDate,
        startTime: '10:00',
        endTime: '14:00',
        durationHours: 4,
        preparationBufferMinutes: 0,
        postTripBufferMinutes: 0,
        basePrice: 18000,
        extraHoursCount: 0,
        extraHourRate: 1000,
        extraHoursPrice: 0,
        stopsPrice: 0,
        driverFee: 0,
        addonsPrice: 0,
        discountAmount: 0,
      },
      createdAt: new Date().toISOString(),
    };
    storage.saveBooking(bA);

    // Test 1: Booking B exact overlap: 10:00 -> 14:00 => MUST BE REJECTED
    const exactOverlap = carStorage.checkVehicleAvailability(vehId, testDate, '10:00', '14:00', 0, 0);
    assert(!exactOverlap.isAvailable, 'AVAIL-01', 'Exact overlap 10:00->14:00 rejected', String(exactOverlap.conflictReason));

    // Test 2: Booking B contained overlap: 11:00 -> 13:00 => MUST BE REJECTED
    const containedOverlap = carStorage.checkVehicleAvailability(vehId, testDate, '11:00', '13:00', 0, 0);
    assert(!containedOverlap.isAvailable, 'AVAIL-02', 'Contained overlap 11:00->13:00 rejected', String(containedOverlap.conflictReason));

    // Test 3: Booking B overlapping start: 09:00 -> 11:00 => MUST BE REJECTED
    const overlapStart = carStorage.checkVehicleAvailability(vehId, testDate, '09:00', '11:00', 0, 0);
    assert(!overlapStart.isAvailable, 'AVAIL-03', 'Overlapping start 09:00->11:00 rejected', String(overlapStart.conflictReason));

    // Test 4: Booking B overlapping end: 13:00 -> 16:00 => MUST BE REJECTED
    const overlapEnd = carStorage.checkVehicleAvailability(vehId, testDate, '13:00', '16:00', 0, 0);
    assert(!overlapEnd.isAvailable, 'AVAIL-04', 'Overlapping end 13:00->16:00 rejected', String(overlapEnd.conflictReason));

    // Test 5: Adjacent interval 14:00 -> 16:00 under [start, end) => MUST BE AVAILABLE
    const adjacentAfter = carStorage.checkVehicleAvailability(vehId, testDate, '14:00', '16:00', 0, 0);
    assert(adjacentAfter.isAvailable, 'AVAIL-05', 'Adjacent after 14:00->16:00 permitted under [start, end)', 'isAvailable: true');

    // Test 6: Adjacent interval 08:00 -> 10:00 under [start, end) => MUST BE AVAILABLE
    const adjacentBefore = carStorage.checkVehicleAvailability(vehId, testDate, '08:00', '10:00', 0, 0);
    assert(adjacentBefore.isAvailable, 'AVAIL-06', 'Adjacent before 08:00->10:00 permitted under [start, end)', 'isAvailable: true');
  }

  // --- 6. Cross-Midnight Availability ---
  console.log('\n--- TEST 6: Cross-Midnight Availability ---');
  {
    const vehId = 'veh_bmw_730li';
    const testDate = '2026-11-18';

    // Seed Cross-midnight Booking: 22:00 -> 02:00
    const bCross: Booking = {
      id: 'bk_test_cross_midnight',
      bookingNumber: 'BK-TEST-CROSS',
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_cairo',
      customerId: 'cust_2',
      serviceIds: ['car_bmw'],
      bookingDate: '2026-10-01',
      eventDate: testDate,
      startTime: '22:00',
      endTime: '02:00',
      totalAmount: 13000,
      depositAmount: 4000,
      paidAmount: 4000,
      status: 'confirmed',
      paymentStatus: 'partial',
      carDetails: {
        vehicleId: vehId,
        vehicleName: 'بي إم دبليو 730Li',
        vehiclePlate: 'ن ص ر 7300',
        vehicleCategory: 'luxury_sedan',
        withDriver: false,
        pickupLocation: 'الزمالك',
        destinationLocation: 'الشيخ زايد',
        pickupTime: '22:00',
        eventDate: testDate,
        startTime: '22:00',
        endTime: '02:00',
        durationHours: 4,
        preparationBufferMinutes: 0,
        postTripBufferMinutes: 0,
        basePrice: 13000,
        extraHoursCount: 0,
        extraHourRate: 1000,
        extraHoursPrice: 0,
        stopsPrice: 0,
        driverFee: 0,
        addonsPrice: 0,
        discountAmount: 0,
      },
      createdAt: new Date().toISOString(),
    };
    storage.saveBooking(bCross);

    // Overlap: 23:00 -> 01:00 on same start date => MUST BE REJECTED
    const crossOverlap = carStorage.checkVehicleAvailability(vehId, testDate, '23:00', '01:00', 0, 0);
    assert(!crossOverlap.isAvailable, 'CROSS-01', 'Cross-midnight conflict 23:00->01:00 detected and rejected', String(crossOverlap.conflictReason));

    // Overlap: 21:00 -> 23:00 (crosses into start) => MUST BE REJECTED
    const crossStartOverlap = carStorage.checkVehicleAvailability(vehId, testDate, '21:00', '23:00', 0, 0);
    assert(!crossStartOverlap.isAvailable, 'CROSS-02', 'Conflict starting 21:00->23:00 rejected', String(crossStartOverlap.conflictReason));

    // Following calendar morning (2026-11-19): 01:00 -> 04:00 (trip is still ongoing until 02:00) => MUST BE REJECTED
    const nextDay = '2026-11-19';
    const crossEndOverlap = carStorage.checkVehicleAvailability(vehId, nextDay, '01:00', '04:00', 0, 0);
    assert(!crossEndOverlap.isAvailable, 'CROSS-03', 'Conflict into following morning 01:00->04:00 rejected', String(crossEndOverlap.conflictReason));

    // Following calendar morning (2026-11-19): Adjacent interval 02:00 -> 05:00 under [start, end) => MUST BE AVAILABLE
    const crossAdjacentAfter = carStorage.checkVehicleAvailability(vehId, nextDay, '02:00', '05:00', 0, 0);
    assert(crossAdjacentAfter.isAvailable, 'CROSS-04', 'Adjacent after midnight 02:00->05:00 permitted under [start, end)', 'isAvailable: true');
  }

  // --- 7. Preparation Buffer Verification ---
  console.log('\n--- TEST 7: Preparation Buffer ---');
  {
    const vehId = 'veh_mustang_cabriolet';
    const testDate = '2026-11-22';

    // Booking: 18:00 -> 22:00 with 60 min preparation buffer (effective start = 17:00)
    const bPrep: Booking = {
      id: 'bk_test_prep_buffer',
      bookingNumber: 'BK-TEST-PREP',
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_cairo',
      customerId: 'cust_1',
      serviceIds: ['car_mustang'],
      bookingDate: '2026-10-01',
      eventDate: testDate,
      startTime: '18:00',
      endTime: '22:00',
      totalAmount: 12000,
      depositAmount: 3000,
      paidAmount: 3000,
      status: 'confirmed',
      paymentStatus: 'partial',
      carDetails: {
        vehicleId: vehId,
        vehicleName: 'فورد موستانج GT كابورليه',
        vehiclePlate: 'ز ف ة 5000',
        vehicleCategory: 'convertible',
        withDriver: false,
        pickupLocation: 'مصر الجديدة',
        destinationLocation: 'القطامية',
        pickupTime: '18:00',
        eventDate: testDate,
        startTime: '18:00',
        endTime: '22:00',
        durationHours: 4,
        preparationBufferMinutes: 60,
        postTripBufferMinutes: 0,
        basePrice: 12000,
        extraHoursCount: 0,
        extraHourRate: 1000,
        extraHoursPrice: 0,
        stopsPrice: 0,
        driverFee: 0,
        addonsPrice: 0,
        discountAmount: 0,
      },
      createdAt: new Date().toISOString(),
    };
    storage.saveBooking(bPrep);

    // Another booking starting at 17:30 (e.g. 15:00 -> 17:30 or 17:30 -> 18:00)
    // Because preparation buffer occupies 17:00 -> 18:00, 17:30 MUST BE REJECTED
    const prepConflict = carStorage.checkVehicleAvailability(vehId, testDate, '15:00', '17:30', 0, 0);
    assert(!prepConflict.isAvailable, 'PREP-01', 'Booking ending at 17:30 collides with 60min preparation window (17:00->18:00)', String(prepConflict.conflictReason));

    // Booking ending at 17:00: exactly adjacent to preparation start => MUST BE AVAILABLE
    const prepAdjacent = carStorage.checkVehicleAvailability(vehId, testDate, '14:00', '17:00', 0, 0);
    assert(prepAdjacent.isAvailable, 'PREP-02', 'Booking ending at 17:00 permitted before 60min prep buffer', 'isAvailable: true');
  }

  // --- 8. Post-Trip / Teardown Buffer Verification ---
  console.log('\n--- TEST 8: Post-Trip / Teardown Buffer ---');
  {
    const vehId = 'veh_mercedes_vclass_vip';
    const testDate = '2026-11-24';

    // Booking: 18:00 -> 22:00 with 30 min post-trip teardown buffer (effective end = 22:30)
    const bPost: Booking = {
      id: 'bk_test_post_buffer',
      bookingNumber: 'BK-TEST-POST',
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_cairo',
      customerId: 'cust_1',
      serviceIds: ['car_vclass'],
      bookingDate: '2026-10-01',
      eventDate: testDate,
      startTime: '18:00',
      endTime: '22:00',
      totalAmount: 11000,
      depositAmount: 3000,
      paidAmount: 3000,
      status: 'confirmed',
      paymentStatus: 'partial',
      carDetails: {
        vehicleId: vehId,
        vehicleName: 'مرسيدس V-Class VIP',
        vehiclePlate: 'ق ص ر 8800',
        vehicleCategory: 'luxury_van',
        withDriver: false,
        pickupLocation: 'مصر الجديدة',
        destinationLocation: 'القاهرة الجديدة',
        pickupTime: '18:00',
        eventDate: testDate,
        startTime: '18:00',
        endTime: '22:00',
        durationHours: 4,
        preparationBufferMinutes: 0,
        postTripBufferMinutes: 30,
        basePrice: 11000,
        extraHoursCount: 0,
        extraHourRate: 1000,
        extraHoursPrice: 0,
        stopsPrice: 0,
        driverFee: 0,
        addonsPrice: 0,
        discountAmount: 0,
      },
      createdAt: new Date().toISOString(),
    };
    storage.saveBooking(bPost);

    // Any booking starting at 22:15 MUST BE REJECTED
    const postConflict = carStorage.checkVehicleAvailability(vehId, testDate, '22:15', '23:30', 0, 0);
    assert(!postConflict.isAvailable, 'POST-01', 'Booking starting at 22:15 collides with 30min post-trip teardown (ends 22:30)', String(postConflict.conflictReason));

    // Booking starting exactly at 22:30 follows [start, end) => MUST BE AVAILABLE
    const postAdjacent = carStorage.checkVehicleAvailability(vehId, testDate, '22:30', '23:30', 0, 0);
    assert(postAdjacent.isAvailable, 'POST-02', 'Booking starting at 22:30 permitted under [start, end)', 'isAvailable: true');
  }

  // --- 9. Driver Availability Engine ---
  console.log('\n--- TEST 9: Driver Availability Engine ---');
  {
    const drvId = 'drv_ahmed_elshinnawy';
    const testDate = '2026-11-26';

    // Seed Driver Booking: 18:00 -> 22:00
    const bDriver: Booking = {
      id: 'bk_test_driver_avail',
      bookingNumber: 'BK-TEST-DRV',
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_cairo',
      customerId: 'cust_2',
      serviceIds: ['car_driver_service'],
      bookingDate: '2026-10-01',
      eventDate: testDate,
      startTime: '18:00',
      endTime: '22:00',
      totalAmount: 15000,
      depositAmount: 5000,
      paidAmount: 5000,
      status: 'confirmed',
      paymentStatus: 'partial',
      carDetails: {
        vehicleId: 'veh_rolls_classic_1960',
        vehicleName: 'رولز رويس كلاسيك',
        vehiclePlate: 'س ي ر 1960',
        vehicleCategory: 'wedding_classic',
        driverId: drvId,
        driverName: 'الكابتن أحمد الشناوي',
        driverPhone: '+20 101 345 6789',
        withDriver: true,
        pickupLocation: 'المعادي',
        destinationLocation: 'الزمالك',
        pickupTime: '18:00',
        eventDate: testDate,
        startTime: '18:00',
        endTime: '22:00',
        durationHours: 4,
        preparationBufferMinutes: 0,
        postTripBufferMinutes: 0,
        basePrice: 15000,
        extraHoursCount: 0,
        extraHourRate: 1000,
        extraHoursPrice: 0,
        stopsPrice: 0,
        driverFee: 1000,
        addonsPrice: 0,
        discountAmount: 0,
      },
      createdAt: new Date().toISOString(),
    };
    storage.saveBooking(bDriver);

    // Driver Booking 2: 19:00 -> 21:00 => MUST BE REJECTED
    const drvOverlap = carStorage.checkDriverAvailability(drvId, testDate, '19:00', '21:00', 0, 0);
    assert(!drvOverlap.isAvailable, 'DRV-01', 'Driver overlap 19:00->21:00 rejected', String(drvOverlap.conflictReason));

    // Driver exact overlap: 18:00 -> 22:00 => MUST BE REJECTED
    const drvExact = carStorage.checkDriverAvailability(drvId, testDate, '18:00', '22:00', 0, 0);
    assert(!drvExact.isAvailable, 'DRV-02', 'Driver exact overlap 18:00->22:00 rejected', String(drvExact.conflictReason));

    // Driver adjacent after: 22:00 -> 23:30 => MUST BE AVAILABLE
    const drvAfter = carStorage.checkDriverAvailability(drvId, testDate, '22:00', '23:30', 0, 0);
    assert(drvAfter.isAvailable, 'DRV-03', 'Driver adjacent 22:00->23:30 permitted under [start, end)', 'isAvailable: true');
  }

  // --- 10. Vehicle + Driver Combination Check ---
  console.log('\n--- TEST 10: Vehicle + Driver Combination ---');
  {
    const vehA = 'veh_maybach_s680';
    const vehB = 'veh_bmw_730li';
    const drvA = 'drv_mohamed_ragab';
    const drvB = 'drv_karim_fouad';
    const testDate = '2026-10-25'; // bk_1002 is on 2026-10-25 from 15:00 to 01:00 with Maybach + Mohamed Ragab

    // 1. Same time, Different vehicle (BMW), SAME driver (Mohamed Ragab) => MUST BE REJECTED due to driver
    const combo1 = carStorage.checkTripAvailability({
      vehicleId: vehB,
      driverId: drvA,
      withDriver: true,
      eventDate: testDate,
      startTime: '18:00',
      endTime: '22:00',
      preparationBufferMinutes: 0,
      postTripBufferMinutes: 0,
    });
    assert(!combo1.isAvailable && combo1.conflictReason?.includes('السائق'), 'COMBO-01', 'Vehicle B + Driver A rejected due to Driver A busy', String(combo1.conflictReason));

    // 2. Same time, SAME vehicle (Maybach), Different driver (Karim Fouad) => MUST BE REJECTED due to vehicle
    const combo2 = carStorage.checkTripAvailability({
      vehicleId: vehA,
      driverId: drvB,
      withDriver: true,
      eventDate: testDate,
      startTime: '18:00',
      endTime: '22:00',
      preparationBufferMinutes: 0,
      postTripBufferMinutes: 0,
    });
    assert(!combo2.isAvailable && combo2.conflictReason?.includes('السيارة'), 'COMBO-02', 'Vehicle A + Driver B rejected due to Vehicle A busy', String(combo2.conflictReason));

    // 3. Different vehicle (BMW) + Different driver (Karim Fouad) at 18:00 -> 22:00 => MUST BE AVAILABLE
    const combo3 = carStorage.checkTripAvailability({
      vehicleId: vehB,
      driverId: drvB,
      withDriver: true,
      eventDate: testDate,
      startTime: '18:00',
      endTime: '22:00',
      preparationBufferMinutes: 0,
      postTripBufferMinutes: 0,
    });
    assert(combo3.isAvailable, 'COMBO-03', 'Vehicle B + Driver B permitted simultaneously', 'isAvailable: true');
  }

  // --- 11. Maintenance Blocks ---
  console.log('\n--- TEST 11: Maintenance Blocks ---');
  {
    const maintVehId = 'veh_maint_test_car';
    const testDate = '2026-11-28';

    // Create car in maintenance from 10:00 to 18:00
    const maintCar: Vehicle = {
      id: maintVehId,
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_cairo',
      make: 'مرسيدس-بنز',
      model: 'C200 Exclusive',
      year: 2024,
      color: 'فضي',
      plateNumber: 'ص ي ن 2024',
      category: 'premium_sedan',
      seats: 4,
      images: [],
      active: true,
      status: 'maintenance',
      maintenanceNotes: 'تغيير زيت وتيل فرامل وصيانة دورية شاملة',
      maintenanceDate: testDate,
      maintenanceStartTime: '10:00',
      maintenanceEndTime: '18:00',
      baseHourlyRate: 1200,
      baseTripRate: 8000,
      createdAt: new Date().toISOString(),
    };
    carStorage.saveVehicle(maintCar);

    // Exact overlap: 10:00 -> 18:00 => REJECTED
    const mExact = carStorage.checkVehicleAvailability(maintVehId, testDate, '10:00', '18:00', 0, 0);
    assert(!mExact.isAvailable, 'MAINT-01', 'Exact maintenance overlap 10:00->18:00 rejected', String(mExact.conflictReason));

    // Partial overlap start: 08:00 -> 12:00 => REJECTED
    const mPartStart = carStorage.checkVehicleAvailability(maintVehId, testDate, '08:00', '12:00', 0, 0);
    assert(!mPartStart.isAvailable, 'MAINT-02', 'Partial maintenance overlap 08:00->12:00 rejected', String(mPartStart.conflictReason));

    // Partial overlap end: 16:00 -> 20:00 => REJECTED
    const mPartEnd = carStorage.checkVehicleAvailability(maintVehId, testDate, '16:00', '20:00', 0, 0);
    assert(!mPartEnd.isAvailable, 'MAINT-03', 'Partial maintenance overlap 16:00->20:00 rejected', String(mPartEnd.conflictReason));

    // Contained in maintenance: 12:00 -> 15:00 => REJECTED
    const mContained = carStorage.checkVehicleAvailability(maintVehId, testDate, '12:00', '15:00', 0, 0);
    assert(!mContained.isAvailable, 'MAINT-04', 'Contained maintenance overlap 12:00->15:00 rejected', String(mContained.conflictReason));

    // Outside maintenance: 19:00 -> 22:00 => AVAILABLE
    const mOutside = carStorage.checkVehicleAvailability(maintVehId, testDate, '19:00', '22:00', 0, 0);
    assert(mOutside.isAvailable, 'MAINT-05', 'Outside maintenance window 19:00->22:00 permitted', 'isAvailable: true');
  }

  // --- 12. Inactive Vehicles & Driver Status ---
  console.log('\n--- TEST 12: Inactive Vehicles & Driver Status ---');
  {
    const inactVehId = 'veh_test_inactive_car';
    const inactCar: Vehicle = {
      id: inactVehId,
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_cairo',
      make: 'بيجو',
      model: '508 GT',
      year: 2023,
      color: 'أسود',
      plateNumber: 'غ ي ر 0001',
      category: 'premium_sedan',
      seats: 4,
      images: [],
      active: false,
      status: 'inactive',
      baseHourlyRate: 1000,
      baseTripRate: 6000,
      createdAt: new Date().toISOString(),
    };
    carStorage.saveVehicle(inactCar);

    const inactAvail = carStorage.checkVehicleAvailability(inactVehId, '2026-11-20', '10:00', '14:00', 0, 0);
    assert(!inactAvail.isAvailable && inactAvail.conflictReason?.includes('غير نشطة'), 'INACT-01', 'Inactive vehicle cannot be booked', String(inactAvail.conflictReason));

    // Driver off_duty
    const offDutyDrvId = 'drv_test_offduty';
    const offDutyDrv: Driver = {
      id: offDutyDrvId,
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_cairo',
      name: 'الكابتن حسام إجازة',
      phone: '+20 100 000 9999',
      licenseInfo: 'مهنية ثانية',
      experienceYears: 5,
      active: true,
      status: 'off_duty',
      createdAt: new Date().toISOString(),
    };
    carStorage.saveDriver(offDutyDrv);

    const offDutyAvail = carStorage.checkDriverAvailability(offDutyDrvId, '2026-11-20', '10:00', '14:00', 0, 0);
    assert(!offDutyAvail.isAvailable && offDutyAvail.conflictReason?.includes('غير متاح'), 'INACT-02', 'Off-duty driver cannot be booked', String(offDutyAvail.conflictReason));
  }

  // --- 13. Booking Status Lifecycle & Cancellation Freeing Resources ---
  console.log('\n--- TEST 13: Booking Status Lifecycle & Cancellation Freeing ---');
  {
    const vehId = 'veh_chrysler_limo';
    const testDate = '2026-11-30';

    const bLife: Booking = {
      id: 'bk_test_lifecycle',
      bookingNumber: 'BK-TEST-LIFE',
      providerId: 'prov_egypt_1',
      businessId: 'biz_cars_1',
      branchId: 'br_cars_giza',
      customerId: 'cust_1',
      serviceIds: ['car_limo'],
      bookingDate: '2026-10-01',
      eventDate: testDate,
      startTime: '16:00',
      endTime: '22:00',
      totalAmount: 22000,
      depositAmount: 5000,
      paidAmount: 5000,
      status: 'confirmed',
      paymentStatus: 'partial',
      carDetails: {
        vehicleId: vehId,
        vehicleName: 'كرايسلر 300C ليموزين ممتدة',
        vehiclePlate: 'م ص ر 3000',
        vehicleCategory: 'limousine',
        withDriver: false,
        pickupLocation: 'الشيخ زايد',
        destinationLocation: 'الأهرامات',
        pickupTime: '16:00',
        eventDate: testDate,
        startTime: '16:00',
        endTime: '22:00',
        durationHours: 6,
        preparationBufferMinutes: 0,
        postTripBufferMinutes: 0,
        basePrice: 22000,
        extraHoursCount: 0,
        extraHourRate: 1000,
        extraHoursPrice: 0,
        stopsPrice: 0,
        driverFee: 0,
        addonsPrice: 0,
        discountAmount: 0,
      },
      createdAt: new Date().toISOString(),
    };
    storage.saveBooking(bLife);

    // Confirmed booking blocks the interval
    const blockedCheck = carStorage.checkVehicleAvailability(vehId, testDate, '17:00', '21:00', 0, 0);
    assert(!blockedCheck.isAvailable, 'LIFE-01', 'Confirmed booking blocks vehicle availability', String(blockedCheck.conflictReason));

    // Cancel booking
    carStorage.cancelCarBooking(bLife.id);
    const updatedBooking = storage.getBookingById(bLife.id);
    assert(updatedBooking?.status === 'cancelled', 'LIFE-02', 'Booking status updated to cancelled', `Status: ${updatedBooking?.status}`);

    // Cancelled booking IMMEDIATELY frees vehicle and driver
    const freedCheck = carStorage.checkVehicleAvailability(vehId, testDate, '17:00', '21:00', 0, 0);
    assert(freedCheck.isAvailable, 'LIFE-03', 'Cancelled booking frees vehicle and availability is restored', 'isAvailable: true');
  }

  // --- 14. Booking Snapshot Integrity ---
  console.log('\n--- TEST 14: Booking Snapshot Integrity ---');
  {
    // Modify an existing vehicle and package in catalog
    const origPkg = carStorage.getPackageById('pkg_wedding_entrance');
    const origPrice = origPkg?.basePrice || 12000;

    // Mutate the package catalog price to 99999
    if (origPkg) {
      carStorage.savePackage({
        ...origPkg,
        basePrice: 99999,
        name: 'باقة معدلة تجريبية',
      });
    }

    // Historical booking bk_1002 used pkg_wedding_entrance
    const histBooking = storage.getBookingById('bk_1002');
    assert(histBooking?.carDetails?.packageName === 'باقة زفة العروسين الملكية (Wedding Entrance)', 'SNAP-01', 'Historical booking packageName unchanged', histBooking?.carDetails?.packageName || '');
    assert(histBooking?.totalAmount === 24000, 'SNAP-02', 'Historical booking totalAmount unchanged at 24,000 EGP', `Amount: ${histBooking?.totalAmount}`);

    // Restore package
    if (origPkg) {
      carStorage.savePackage({
        ...origPkg,
        basePrice: origPrice,
        name: 'باقة زفة العروسين الملكية (Wedding Entrance)',
      });
    }
  }

  // --- 15. Pricing Engine & Financial Safety ---
  console.log('\n--- TEST 15: Pricing Engine & Financial Safety ---');
  {
    // Calculate pricing with package, extra hours, extra stops, addons, discount, and tax
    const res = carStorage.calculatePricing({
      packageId: 'pkg_wedding_entrance', // basePrice = 12000, includedHours = 6
      actualHours: 9,                     // 3 extra hours @ 1000 = 3000
      extraHourRate: 1000,
      stopsCount: 4,                      // 2 included, 2 extra stops @ 800 = 1600
      stopRate: 800,
      withDriver: true,
      driverFee: 1200,                    // driverFee = 1200
      addonIds: ['addon_fresh_flowers_front'], // 1500
      discountAmount: 1000,               // discount = 1000
      taxRate: 14,
      isTaxEnabled: true,
    });

    // Subtotal before discount = 12000 (base) + 3000 (3 extra hrs) + 1600 (2 extra stops) + 1200 (driver) + 2500 (addon) = 20300
    assert(res.subtotalBeforeDiscount === 20300, 'PRICE-01', 'Subtotal before discount deterministic', `20,300 EGP vs ${res.subtotalBeforeDiscount}`);
    // Net subtotal = 20300 - 1000 = 19300
    assert(res.subtotal === 19300, 'PRICE-02', 'Subtotal after discount deterministic', `19,300 EGP vs ${res.subtotal}`);
    // Tax = 19300 * 0.14 = 2702
    assert(res.taxAmount === 2702, 'PRICE-03', 'Tax calculated via provider taxRate', `2,702 EGP vs ${res.taxAmount}`);
    // Total = 19300 + 2702 = 22002
    assert(res.totalAmount === 22002, 'PRICE-04', 'Total amount deterministic', `22,002 EGP vs ${res.totalAmount}`);
    // Deposit 25% = 22002 * 0.25 = 5501
    assert(res.depositAmount === Math.round(22002 * 0.25), 'PRICE-05', 'Deposit amount calculated', `Deposit: ${res.depositAmount}`);

    // Verify discount clamping: cannot exceed subtotal
    const clampedRes = carStorage.calculatePricing({
      customBasePrice: 5000,
      discountAmount: 10000,
      taxRate: 0,
      isTaxEnabled: false,
      withDriver: false,
    });
    assert(clampedRes.discount === 5000, 'PRICE-06', 'Discount clamped to subtotal', `Discount: ${clampedRes.discount}, Subtotal: ${clampedRes.subtotal}`);
    assert(clampedRes.subtotal === 0, 'PRICE-07', 'Net subtotal is zero, never negative', `Subtotal: ${clampedRes.subtotal}`);
  }

  // --- 16. RBAC Role-Based Access Control ---
  console.log('\n--- TEST 16: RBAC Role-Based Access Control ---');
  {
    // platform_admin can delete vehicle
    let adminPassed = false;
    try {
      carStorage.enforcePermission('cars.delete', 'usr_admin_platform');
      adminPassed = true;
    } catch {
      adminPassed = false;
    }
    assert(adminPassed, 'RBAC-01', 'platform_admin has cars.delete permission', 'Allowed');

    // owner can delete vehicle
    let ownerPassed = false;
    try {
      carStorage.enforcePermission('cars.delete', 'usr_owner_1');
      ownerPassed = true;
    } catch {
      ownerPassed = false;
    }
    assert(ownerPassed, 'RBAC-02', 'owner has cars.delete permission', 'Allowed');

    // branch_manager CANNOT delete vehicle
    let bmDenied = false;
    try {
      carStorage.enforcePermission('cars.delete', 'usr_branch_mgr_1');
    } catch (e: any) {
      if (e.message.includes('RBACPermissionDenied')) bmDenied = true;
    }
    assert(bmDenied, 'RBAC-03', 'branch_manager CANNOT delete vehicles', 'Denied with RBACPermissionDenied');

    // accountant CANNOT create vehicle
    let accDenied = false;
    try {
      carStorage.enforcePermission('cars.create', 'usr_accountant_1');
    } catch (e: any) {
      if (e.message.includes('RBACPermissionDenied')) accDenied = true;
    }
    assert(accDenied, 'RBAC-04', 'accountant CANNOT create vehicles', 'Denied with RBACPermissionDenied');

    // employee CANNOT delete vehicle or manage packages
    let empDenied = false;
    try {
      carStorage.enforcePermission('cars.manage_packages', 'usr_employee_1');
    } catch (e: any) {
      if (e.message.includes('RBACPermissionDenied')) empDenied = true;
    }
    assert(empDenied, 'RBAC-05', 'employee CANNOT manage car packages', 'Denied with RBACPermissionDenied');

    // staff CANNOT create or manage
    let staffDenied = false;
    try {
      carStorage.enforcePermission('cars.manage_drivers', 'usr_staff_1');
    } catch (e: any) {
      if (e.message.includes('RBACPermissionDenied')) staffDenied = true;
    }
    assert(staffDenied, 'RBAC-06', 'staff CANNOT manage car drivers', 'Denied with RBACPermissionDenied');
  }

  // --- 17. Data Preservation on Expired Subscription ---
  console.log('\n--- TEST 17: Data Preservation on Expired Subscription ---');
  {
    // Set biz_cars_1 subscription to expired
    const sub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1');
    if (sub) {
      subscriptionStorage.saveSubscription({
        ...sub,
        status: 'expired',
      }, 'usr_admin_platform');
    }
    const expiredSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1');
    assert(expiredSub?.status === 'expired', 'DATA-01', 'Subscription updated to expired', 'Status is expired');

    // Verify all core data is preserved: Customers, Weddings, Bookings, Invoices, Payments, Vehicles, Drivers
    const preservedCustomers = storage.getCustomers('prov_egypt_1');
    const preservedBookings = storage.getBookings('biz_cars_1');
    const preservedInvoices = storage.getInvoices('biz_cars_1');
    const preservedPayments = storage.getPayments('biz_cars_1');
    const preservedVehicles = carStorage.getVehicles('biz_cars_1');
    const preservedDrivers = carStorage.getDrivers('biz_cars_1');

    assert(preservedCustomers.length > 0, 'DATA-02', 'Customers preserved on expiration', `${preservedCustomers.length} customers retained`);
    assert(preservedBookings.length > 0, 'DATA-03', 'Bookings preserved on expiration', `${preservedBookings.length} bookings retained`);
    assert(preservedInvoices.length > 0, 'DATA-04', 'Invoices preserved on expiration', `${preservedInvoices.length} invoices retained`);
    assert(preservedPayments.length > 0, 'DATA-05', 'Payments preserved on expiration', `${preservedPayments.length} payments retained`);
    assert(preservedVehicles.length > 0, 'DATA-06', 'Vehicles preserved on expiration', `${preservedVehicles.length} vehicles retained`);
    assert(preservedDrivers.length > 0, 'DATA-07', 'Drivers preserved on expiration', `${preservedDrivers.length} drivers retained`);

    // Restore subscription to active for ongoing usage
    if (sub) {
      subscriptionStorage.saveSubscription({
        ...sub,
        status: 'active',
      }, 'usr_admin_platform');
    }
  }

  // --- 18. Regression Check on Locked Modules ---
  console.log('\n--- TEST 18: Regression Check on Locked Modules ---');
  {
    // Wedding Halls
    const hallBiz = storage.getBusinesses().find(b => b.type === 'wedding_hall');
    const hallBookings = storage.getBookings().filter(b => !!b.hallDetails);
    assert(!!hallBiz && hallBookings.length > 0, 'REG-01', 'Wedding Halls intact and functional', `Hall bookings: ${hallBookings.length}`);

    // Wedding Dresses
    const dressBiz = storage.getBusinesses().find(b => b.type === 'wedding_dresses' || b.type === 'dresses');
    const dressBookings = storage.getBookings().filter(b => !!b.dressDetails);
    assert(!!dressBiz && dressBookings.length > 0, 'REG-02', 'Dresses module intact and functional', `Dress bookings: ${dressBookings.length}`);

    // Groom Suits
    const suitBiz = storage.getBusinesses().find(b => b.type === 'groom_suits' || b.type === 'suits');
    const suitBookings = storage.getBookings().filter(b => !!b.suitDetails);
    assert(!!suitBiz && suitBookings.length > 0, 'REG-03', 'Suits module intact and functional', `Suit bookings: ${suitBookings.length}`);

    // DJ
    const djBiz = storage.getBusinesses().find(b => b.type === 'dj');
    const djBookings = storage.getBookings().filter(b => !!b.djDetails);
    assert(!!djBiz && djBookings.length > 0, 'REG-04', 'DJ module intact and functional', `DJ bookings: ${djBookings.length}`);
  }

  // Print Summary Table
  console.log('\n================================================================');
  console.log('📊 AUDIT SUMMARY TABLE');
  console.log('================================================================');
  console.log(`Total tests run: ${results.length}`);
  const passedCount = results.filter(r => r.passed).length;
  console.log(`Passed: ${passedCount} / ${results.length}`);
  console.log('----------------------------------------------------------------');
  console.log('ID         | Result | Name');
  console.log('----------------------------------------------------------------');
  results.forEach(r => {
    console.log(`${r.id.padEnd(10)} | ${r.passed ? 'PASS  ' : 'FAIL  '} | ${r.name}`);
  });
  console.log('================================================================\n');

  if (passedCount === results.length) {
    console.log('✨ ALL AUDIT TESTS PASSED SUCCESSFULLY! (100% PASS RATE)');
    console.log('Wedding Cars Module: LOCKED');
  } else {
    console.log('❌ SOME TESTS FAILED: NOT LOCKED');
    process.exit(1);
  }
}

runAudit().catch(err => {
  console.error('Audit execution error:', err);
  process.exit(1);
});
