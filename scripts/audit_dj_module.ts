/**
 * Comprehensive Audit Test Suite for DJ & Entertainment Module
 * Tests models, storage, double-booking prevention, pricing, RBAC, and core integrations.
 */

import './setup_polyfill';
import { djStorage } from '../src/modules/dj/services/djStorage';
import { storage } from '../src/services/storage';
import { Booking, Payment, Invoice, UserRole, PermissionAction } from '../src/types';
import { DJProfile, DJPackage, DJEquipmentItem, DJSongRequests } from '../src/modules/dj/types';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`);
    throw new Error(`Assertion failed: ${msg}`);
  }
  console.log(`✅ PASSED: ${msg}`);
}

async function runAudit() {
  console.log('========================================================');
  console.log('   STARTING DEEP AUDIT: DJ & ENTERTAINMENT MODULE      ');
  console.log('========================================================\n');

  // Set acting user as owner for initial test setup
  storage.setCurrentUserId('usr_owner_1');

  // 1. Business & Branch Isolation
  console.log('--- 1. Business & Branch Isolation ---');
  const djs = djStorage.getDJs('biz_dj_1');
  assert(djs.length >= 4, `Found ${djs.length} DJs for biz_dj_1`);
  const cairoDJs = djStorage.getDJs('biz_dj_1', 'br_dj_cairo');
  assert(cairoDJs.length >= 2, `Cairo branch has ${cairoDJs.length} DJs`);
  const gizaDJs = djStorage.getDJs('biz_dj_1', 'br_dj_giza');
  assert(gizaDJs.length >= 2, `Giza branch has ${gizaDJs.length} DJs`);

  // 2. DJ Profiles & Teams
  console.log('\n--- 2. DJ Profiles & Teams ---');
  const omar = djStorage.getDJById('dj_omar');
  assert(!!omar, 'DJ Omar found');
  assert(omar?.isTeam === false, 'DJ Omar is Solo DJ');
  assert(omar?.genres.includes('mahraganat'), 'DJ Omar plays mahraganat');
  assert(omar?.hourlyRate === 2500, 'DJ Omar hourly rate is 2,500 EGP');

  const royalTeam = djStorage.getDJById('dj_team_royal');
  assert(!!royalTeam, 'Royal Crew found');
  assert(royalTeam?.isTeam === true, 'Royal Crew is a DJ Team');
  assert(royalTeam?.teamMembersCount === 4, 'Royal Crew has 4 members');

  // 3. Packages Management
  console.log('\n--- 3. DJ Packages ---');
  const pkgs = djStorage.getPackages('biz_dj_1');
  assert(pkgs.length >= 3, `Found ${pkgs.length} packages`);
  const goldPkg = djStorage.getPackageById('pkg_wedding_gold');
  assert(!!goldPkg, 'Gold VIP Package found');
  assert(goldPkg?.basePrice === 22000, 'Gold package base price is 22,000 EGP');
  assert(goldPkg?.mcIncluded === true, 'Gold package includes MC');
  assert(goldPkg?.setupMinutes === 90, 'Gold package setup buffer is 90 mins');
  assert(goldPkg?.teardownMinutes === 60, 'Gold package teardown buffer is 60 mins');

  // 4. Equipment Inventory
  console.log('\n--- 4. Sound & Lighting Equipment ---');
  const eqList = djStorage.getEquipment('biz_dj_1');
  assert(eqList.length >= 8, `Found ${eqList.length} equipment items`);
  const rcfSub = djStorage.getEquipmentById('eq_rcf_sub8006');
  assert(!!rcfSub, 'RCF Subwoofer item found');
  assert(rcfSub?.category === 'sound', 'Category is sound');
  assert(rcfSub?.rentalPrice === 2000, 'Rental add-on fee is 2,000 EGP');

  const coldSpark = djStorage.getEquipmentById('eq_cold_spark');
  assert(!!coldSpark, 'Cold Spark machine found');
  assert(coldSpark?.category === 'effects', 'Category is effects');

  // 5. Pricing Engine Determinism
  console.log('\n--- 5. Deterministic Pricing Engine ---');
  const pricingWithTax = djStorage.calculatePricing({
    packageId: 'pkg_wedding_gold', // 22,000
    mcIncluded: true,
    mcFee: 0,
    equipmentIds: ['eq_rcf_sub8006', 'eq_cold_spark'], // 2,000 + 2,200 = 4,200
    discountAmount: 1200, // 22,000 + 4,200 - 1,200 = 25,000
    taxRate: 14,
    isTaxEnabled: true,
  });

  assert(pricingWithTax.basePrice === 22000, 'Base price = 22,000');
  assert(pricingWithTax.equipmentAddonsPrice === 4200, 'Equipment addons = 4,200');
  assert(pricingWithTax.subtotalBeforeDiscount === 26200, 'Subtotal before discount = 26,200');
  assert(pricingWithTax.subtotal === 25000, 'Net taxable subtotal = 25,000');
  assert(pricingWithTax.taxAmount === 3500, 'Tax amount (14%) = 3,500');
  assert(pricingWithTax.totalAmount === 28500, 'Total amount = 28,500 EGP');

  // 6. Double-Booking Prevention & Buffer Conflict Rejection
  console.log('\n--- 6. Double-Booking Prevention & Buffers ---');
  const testDate = '2026-11-25';

  // Booking A for DJ Ahmed: 19:00 -> 23:00 (with 60 min setup [18:00] and 45 min teardown [23:45])
  const testBookingA: Booking = {
    id: 'bk_test_dj_a',
    bookingNumber: 'BK-TEST-DJ-A',
    providerId: 'prov_egypt_1',
    businessId: 'biz_dj_1',
    branchId: 'br_dj_cairo',
    customerId: 'cust_1',
    serviceIds: ['pkg_wedding_silver'],
    bookingDate: '2026-10-01',
    eventDate: testDate,
    startTime: '19:00',
    endTime: '23:00',
    totalAmount: 12000,
    depositAmount: 5000,
    paidAmount: 5000,
    status: 'confirmed',
    paymentStatus: 'partial',
    djDetails: {
      djId: 'dj_ahmed',
      djName: 'DJ Ahmed Shaker',
      eventDate: testDate,
      startTime: '19:00',
      endTime: '23:00',
      durationHours: 4,
      setupStartTime: '18:00',
      teardownEndTime: '23:45',
      venueName: 'فندق ماريوت الزمالك',
      mcIncluded: false,
      basePackagePrice: 12000,
      mcFee: 0,
      equipmentAddonsPrice: 0,
    },
    createdAt: new Date().toISOString(),
  };

  storage.saveBooking(testBookingA);
  console.log('Saved initial Booking A for DJ Ahmed');

  // Check availability for an overlapping booking during the event: 20:00 -> 22:00 => MUST CONFLICT
  const availCheckOverlap = djStorage.checkDJAvailability('dj_ahmed', testDate, '20:00', '22:00', 60, 45);
  assert(availCheckOverlap.isAvailable === false, 'Direct overlap 20:00-22:00 is REJECTED');

  // Check availability for an overlapping booking during setup buffer: 17:30 -> 18:30 => MUST CONFLICT
  const availCheckBuffer = djStorage.checkDJAvailability('dj_ahmed', testDate, '16:00', '18:15', 60, 45);
  assert(availCheckBuffer.isAvailable === false, 'Setup buffer overlap is REJECTED');

  // Storage-level saveBooking attempt with conflict => MUST THROW [DJDoubleBookingError]
  let conflictBlocked = false;
  try {
    const conflictingBooking: Booking = {
      id: 'bk_test_dj_conflict',
      bookingNumber: 'BK-TEST-DJ-CONFLICT',
      providerId: 'prov_egypt_1',
      businessId: 'biz_dj_1',
      branchId: 'br_dj_cairo',
      customerId: 'cust_2',
      serviceIds: ['pkg_wedding_gold'],
      bookingDate: '2026-10-02',
      eventDate: testDate,
      startTime: '21:00',
      endTime: '01:00',
      totalAmount: 22000,
      depositAmount: 8000,
      paidAmount: 8000,
      status: 'confirmed',
      paymentStatus: 'partial',
      djDetails: {
        djId: 'dj_ahmed',
        djName: 'DJ Ahmed Shaker',
        eventDate: testDate,
        startTime: '21:00',
        endTime: '01:00',
        durationHours: 4,
        venueName: 'فندق سميراميس إنتركونتيننتال',
        mcIncluded: true,
        basePackagePrice: 22000,
        mcFee: 0,
        equipmentAddonsPrice: 0,
      },
      createdAt: new Date().toISOString(),
    };
    storage.saveBooking(conflictingBooking);
  } catch (err: any) {
    if (err.message && err.message.includes('[DJDoubleBookingError]')) {
      conflictBlocked = true;
    }
  }
  assert(conflictBlocked, 'storage.saveBooking throws [DJDoubleBookingError] on overlap');

  // 7. Cancellation Re-availability
  console.log('\n--- 7. Cancellation Re-availability ---');
  // Cancel Booking A
  storage.saveBooking({ ...testBookingA, status: 'cancelled' });
  const availAfterCancel = djStorage.checkDJAvailability('dj_ahmed', testDate, '19:00', '23:00', 60, 45);
  assert(availAfterCancel.isAvailable === true, 'DJ Ahmed is now AVAILABLE after booking cancellation');

  // 8. Execution-Level RBAC Enforcement
  console.log('\n--- 8. Execution-Level RBAC Enforcement ---');
  // Switch to staff user (usr_staff_1 has only dj.view, no manage_packages or delete)
  storage.setCurrentUserId('usr_staff_1');

  let staffActionBlocked = false;
  try {
    djStorage.savePackage({
      id: 'pkg_hack',
      businessId: 'biz_dj_1',
      name: 'باقة غير مصرح بها',
      description: 'اختراق',
      durationHours: 3,
      basePrice: 5000,
      includedServices: [],
      soundEquipmentSummary: '',
      lightingEquipmentSummary: '',
      mcIncluded: false,
      setupMinutes: 30,
      teardownMinutes: 30,
      genres: ['pop'],
      active: true,
      createdAt: new Date().toISOString(),
    });
  } catch (err: any) {
    if (err.message && err.message.includes('[RBACPermissionDenied]')) {
      staffActionBlocked = true;
    }
  }
  assert(staffActionBlocked, 'Unauthorized staff cannot save packages at execution level');

  // Switch back to owner
  storage.setCurrentUserId('usr_owner_1');

  // 9. Song Requests Management
  console.log('\n--- 9. Song Requests & Playlists ---');
  const demoBooking = storage.getBookingById('bk_1006');
  assert(!!demoBooking, 'Demo DJ Booking bk_1006 exists');
  assert(demoBooking?.djDetails?.songRequests?.firstDanceSong === 'من أول دقيقة - إليسا وسعد لمجرد', 'First dance song matched');
  assert(demoBooking?.djDetails?.songRequests?.doNotPlaySongs?.length! >= 2, 'Do not play list populated');

  // Update song request via djStorage
  const newRequests: DJSongRequests = {
    firstDanceSong: 'أنت الحظ - عمرو دياب',
    entranceSong: 'زفة أسطورية 2026',
    requestedSongs: ['سطلانة', 'الغزالة رايقة', 'وسع وسع'],
    doNotPlaySongs: ['مهرجانات هابطة'],
  };
  djStorage.updateBookingSongRequests('bk_1006', newRequests);
  const updatedBooking = storage.getBookingById('bk_1006');
  assert(updatedBooking?.djDetails?.songRequests?.firstDanceSong === 'أنت الحظ - عمرو دياب', 'Song requests updated successfully');

  console.log('\n========================================================');
  console.log('   ALL AUDIT CRITERIA PASSED WITHOUT REGRESSIONS!       ');
  console.log('========================================================');
}

runAudit().catch((err) => {
  console.error('Audit failed with error:', err);
  process.exit(1);
});
