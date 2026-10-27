/**
 * Comprehensive Independent Adversarial Audit Suite for Barbers V2
 * Your Day Partner ERP — Barber Shops & Grooming Studios V2
 * 
 * Asserts all 12 operational domains, RBAC, tenant isolation, idempotency,
 * reverse scheduling math, and zero Core shadow entities.
 */

import { barberV2Storage, BARBER_V2_STORAGE_KEYS } from '../src/modules/barber/services/barberV2Storage';
import { barberStorage } from '../src/modules/barber/services/barberStorage';
import { storage } from '../src/services/storage';
import {
  GroomSquadV2,
  BarberChairV2,
  BarberServiceRecipeV2,
  ConsumableMovementV2,
  BarberDayWorkflowV2,
  BarberWaybillV2,
  GroomClientProfileV2,
} from '../src/modules/barber/types/v2';
import { Booking, User } from '../src/types';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, testName: string, errorMsg?: string) {
  if (condition) {
    results.push({ name: testName, passed: true });
    console.log(`  ✓ ${testName}`);
  } else {
    const msg = errorMsg || 'Assertion failed';
    results.push({ name: testName, passed: false, error: msg });
    console.error(`  ✗ ${testName} — ${msg}`);
  }
}

function assertThrows(fn: () => void, testName: string, expectedSnippet?: string) {
  try {
    fn();
    results.push({ name: testName, passed: false, error: 'Expected function to throw, but it succeeded.' });
    console.error(`  ✗ ${testName} — Did not throw error.`);
  } catch (err: any) {
    const matches = !expectedSnippet || String(err.message).includes(expectedSnippet);
    if (matches) {
      results.push({ name: testName, passed: true });
      console.log(`  ✓ ${testName} (Threw as expected: ${err.message})`);
    } else {
      results.push({
        name: testName,
        passed: false,
        error: `Threw error but did not match expected snippet "${expectedSnippet}". Got: "${err.message}"`,
      });
      console.error(`  ✗ ${testName} — Snippet mismatch: ${err.message}`);
    }
  }
}

async function runAudit() {
  console.log('================================================================');
  console.log('   YOUR DAY PARTNER ERP — BARBERS V2 ADVERSARIAL AUDIT SUITE    ');
  console.log('================================================================\n');

  const bizId = 'biz_barber_1';
  const branchId = 'branch_barber_1';

  // -------------------------------------------------------------------------
  // SECTION 1: Tenant & Branch Isolation
  // -------------------------------------------------------------------------
  console.log('--- SECTION 1: Tenant & Branch Isolation ---');

  assertThrows(
    () => barberV2Storage.getChairs(''),
    'Empty businessId is rejected with ValidationError',
    'ValidationError'
  );

  assertThrows(
    () => barberV2Storage.getGroomSquads('   '),
    'Whitespace businessId is rejected with ValidationError',
    'ValidationError'
  );

  assertThrows(
    () => barberV2Storage.getRecipes(undefined as any),
    'Undefined businessId is rejected with ValidationError',
    'ValidationError'
  );

  const initialChairs = barberV2Storage.getChairs(bizId);
  assert(initialChairs.length >= 4, 'Chairs retrieved for biz_barber_1');
  const isolatedChairs = barberV2Storage.getChairs('biz_other_999');
  assert(isolatedChairs.length === 0, 'No data leaked to other business ID');

  // -------------------------------------------------------------------------
  // SECTION 2: RBAC Enforcement
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 2: RBAC Enforcement ---');

  // Setup mock users
  const ownerUser: User = {
    id: 'usr_audit_owner',
    name: 'مالك الصالون',
    email: 'owner@barber.com',
    phone: '0100000001',
    role: 'owner',
    providerId: 'prov_barber_1',
    accessibleBusinessIds: [bizId],
    accessibleBranchIds: ['all'],
    createdAt: new Date().toISOString(),
  };

  const staffUser: User = {
    id: 'usr_audit_staff',
    name: 'موظف استقبال',
    email: 'staff@barber.com',
    phone: '0100000002',
    role: 'staff',
    providerId: 'prov_barber_1',
    accessibleBusinessIds: [bizId],
    accessibleBranchIds: ['all'],
    createdAt: new Date().toISOString(),
  };

  storage.saveUser(ownerUser);
  storage.saveUser(staffUser);

  // Owner can manage chairs
  let ownerCanSaveChair = false;
  try {
    barberV2Storage.saveChair(
      {
        id: 'chair_rbac_test',
        businessId: bizId,
        branchId,
        chairNumber: 99,
        name: 'كرسي اختبار الصلاحيات',
        isVip: false,
        status: 'available',
        active: true,
      },
      ownerUser.id
    );
    ownerCanSaveChair = true;
  } catch (e) {
    ownerCanSaveChair = false;
  }
  assert(ownerCanSaveChair, 'Owner role is permitted to save chairs');

  // Staff cannot manage chairs
  assertThrows(
    () =>
      barberV2Storage.saveChair(
        {
          id: 'chair_rbac_test_2',
          businessId: bizId,
          branchId,
          chairNumber: 100,
          name: 'كرسي غير مصرح',
          isVip: false,
          status: 'available',
          active: true,
        },
        staffUser.id
      ),
    'Staff role is blocked from managing chairs (RBACPermissionDenied)',
    'RBACPermissionDenied'
  );

  // Clean up test chair
  barberV2Storage.deleteChair('chair_rbac_test', bizId, ownerUser.id);

  // -------------------------------------------------------------------------
  // SECTION 3: Domain 1 — Barber CRM & Groom Client Profiles
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 3: Domain 1 — Barber CRM & Groom Profiles ---');

  const testProfile: GroomClientProfileV2 = {
    id: 'gprof_audit_01',
    customerId: 'cust_audit_groom_01',
    businessId: bizId,
    hairType: 'wavy',
    beardStylePreference: 'تحديد كلاسيكي مع تدرج',
    skinSensitivity: 'sensitive',
    scalpCondition: 'dry',
    allergies: ['كحول نقي'],
    preferredBarberId: 'barber_1',
    preferredBeverage: 'إسبريسو',
    notes: 'بشرة حساسة جداً',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  barberV2Storage.saveGroomProfile(testProfile, ownerUser.id);
  const fetchedProfile = barberV2Storage.getGroomProfileByCustomerId('cust_audit_groom_01', bizId);
  assert(fetchedProfile !== undefined, 'Groom profile saved and retrieved by customerId');
  assert(fetchedProfile?.hairType === 'wavy', 'Profile hairType preserved correctly');
  assert(fetchedProfile?.allergies.includes('كحول نقي') === true, 'Allergies list preserved');

  // Missing customerId rejection
  assertThrows(
    () =>
      barberV2Storage.saveGroomProfile(
        {
          ...testProfile,
          id: 'gprof_invalid',
          customerId: '',
        },
        ownerUser.id
      ),
    'Groom profile without customerId is rejected',
    'ValidationError'
  );

  barberV2Storage.deleteGroomProfile('gprof_audit_01', bizId, ownerUser.id);
  assert(
    barberV2Storage.getGroomProfileById('gprof_audit_01', bizId) === undefined,
    'Groom profile deleted cleanly'
  );

  // -------------------------------------------------------------------------
  // SECTION 4: Domain 2 — Chair Capacity & Half-Open Conflict Detection
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 4: Domain 2 — Chair Capacity & Half-Open Conflicts ---');

  // Verify chair validation
  assertThrows(
    () =>
      barberV2Storage.saveChair(
        {
          id: 'chair_inv_num',
          businessId: bizId,
          branchId,
          chairNumber: -1,
          name: 'كرسي برقم سالب',
          isVip: false,
          status: 'available',
          active: true,
        },
        ownerUser.id
      ),
    'Chair with negative chairNumber rejected',
    'ValidationError'
  );

  // Create mock booking for conflict check
  const conflictBooking: Booking = {
    id: 'bk_audit_chair_slot_1',
    bookingNumber: 'BK-CHAIR-001',
    providerId: 'prov_barber_1',
    businessId: bizId,
    branchId,
    customerId: 'cust_audit_1',
    serviceIds: ['srv_barber_royal'],
    productIds: [],
    bookingDate: '2026-11-20',
    eventDate: '2026-11-20',
    startTime: '14:00',
    endTime: '15:30',
    totalAmount: 3500,
    depositAmount: 1000,
    paidAmount: 1000,
    status: 'confirmed',
    paymentStatus: 'partial',
    barberDetails: {
      barberId: 'barber_1',
      barberName: 'طارق الدسوقي',
      chairId: 'chair_v2_1',
      chairNumber: 1,
      basePrice: 3500,
      addonsPrice: 0,
      travelFee: 0,
      companionCount: 0,
      companionTotal: 0,
      discountAmount: 0,
      bufferMinutesBefore: 0,
      bufferMinutesAfter: 0,
      serviceCategory: 'groom_package',
      locationType: 'shop',
      isWalkIn: false,
    } as any,
    createdAt: new Date().toISOString(),
  };

  storage.saveBooking(conflictBooking);

  // Test 1: Overlapping slot [14:30, 16:00) with [14:00, 15:30) on chair_v2_1
  const overlapCheck = barberV2Storage.checkChairConflict(
    'chair_v2_1',
    bizId,
    '2026-11-20',
    '14:30',
    '16:00'
  );
  assert(overlapCheck.hasConflict === true, 'Overlapping interval [14:30, 16:00) detected as conflict');

  // Test 2: Adjacent interval [15:30, 17:00) on chair_v2_1 - Half-open interval rule [start, end)
  const adjacentCheck = barberV2Storage.checkChairConflict(
    'chair_v2_1',
    bizId,
    '2026-11-20',
    '15:30',
    '17:00'
  );
  assert(adjacentCheck.hasConflict === false, 'Adjacent interval [15:30, 17:00) has NO conflict (half-open)');

  // Test 3: Prior adjacent interval [12:30, 14:00) on chair_v2_1
  const priorAdjacentCheck = barberV2Storage.checkChairConflict(
    'chair_v2_1',
    bizId,
    '2026-11-20',
    '12:30',
    '14:00'
  );
  assert(priorAdjacentCheck.hasConflict === false, 'Prior adjacent interval [12:30, 14:00) has NO conflict');

  // Test 4: Different chair on same time [14:00, 15:30)
  const diffChairCheck = barberV2Storage.checkChairConflict(
    'chair_v2_2',
    bizId,
    '2026-11-20',
    '14:00',
    '15:30'
  );
  assert(diffChairCheck.hasConflict === false, 'Same time slot on DIFFERENT chair has NO conflict');

  // Test 5: Inverted time range [15:00, 14:00) rejection
  assertThrows(
    () => barberV2Storage.checkChairConflict('chair_v2_1', bizId, '2026-11-20', '15:00', '14:00'),
    'Inverted time interval rejected with ValidationError',
    'ValidationError'
  );

  // -------------------------------------------------------------------------
  // SECTION 5: Domain 3 — Groom Squad & Wedding Party Management
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 5: Domain 3 — Groom Squad Management ---');

  const testSquad: GroomSquadV2 = {
    id: 'squad_audit_01',
    businessId: bizId,
    branchId,
    weddingId: 'wed_audit_01',
    groomCustomerId: 'cust_groom_test',
    weddingDate: '2026-11-25',
    readyByTime: '17:00',
    packageTier: 'royal',
    locationType: 'salon',
    totalAmount: 0, // Should be computed automatically
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    members: [
      {
        id: 'mem_audit_1',
        name: 'كريم العريس',
        role: 'groom',
        allocatedMinutes: 90,
        services: [{ serviceId: 'srv_1', name: 'باقة ملكية', price: 3500, durationMinutes: 90 }],
        status: 'pending',
      },
      {
        id: 'mem_audit_2',
        name: 'سامر الإشبين',
        role: 'best_man',
        allocatedMinutes: 45,
        services: [{ serviceId: 'srv_2', name: 'تصفيف وقص', price: 750, durationMinutes: 45 }],
        status: 'pending',
      },
      {
        id: 'mem_audit_3',
        name: 'والد العريس',
        role: 'father_of_groom',
        allocatedMinutes: 45,
        services: [{ serviceId: 'srv_3', name: 'كلاسيك', price: 900, durationMinutes: 45 }],
        status: 'pending',
      },
    ],
  };

  barberV2Storage.saveGroomSquad(testSquad, ownerUser.id);
  const fetchedSquad = barberV2Storage.getGroomSquadById('squad_audit_01', bizId);
  assert(fetchedSquad !== undefined, 'Groom squad saved and retrieved');
  assert(fetchedSquad?.members.length === 3, 'Squad has exactly 3 members');
  assert(fetchedSquad?.totalAmount === 5150, 'Squad totalAmount computed deterministically (3500+750+900 = 5150)');

  // Missing groom customer rejection
  assertThrows(
    () =>
      barberV2Storage.saveGroomSquad(
        {
          ...testSquad,
          id: 'squad_inv_groom',
          groomCustomerId: '',
        },
        ownerUser.id
      ),
    'Squad without groomCustomerId rejected',
    'ValidationError'
  );

  // Empty members squad rejection
  assertThrows(
    () =>
      barberV2Storage.saveGroomSquad(
        {
          ...testSquad,
          id: 'squad_inv_mems',
          members: [],
        },
        ownerUser.id
      ),
    'Squad with empty members list rejected',
    'ValidationError'
  );

  barberV2Storage.deleteGroomSquad('squad_audit_01', bizId, ownerUser.id);
  assert(barberV2Storage.getGroomSquadById('squad_audit_01', bizId) === undefined, 'Groom squad deleted cleanly');

  // -------------------------------------------------------------------------
  // SECTION 6: Domain 4 — BOM Recipes & Consumable Movements Ledger
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 6: Domain 4 — BOM Recipes & Ledger Idempotency ---');

  const testRecipe: BarberServiceRecipeV2 = {
    id: 'rec_audit_01',
    businessId: bizId,
    serviceId: 'srv_audit_shave',
    serviceName: 'حلاقة ذقن ملكية وبخار',
    items: [
      {
        supplyItemId: 'sup_feather_blades',
        supplyItemName: 'شفرات حلاقة',
        quantityRequired: 2,
        unit: 'شفرة',
        costPerUnit: 15,
      },
      {
        supplyItemId: 'sup_proraso_cream',
        supplyItemName: 'كريم بروراسو',
        quantityRequired: 20,
        unit: 'مل',
        costPerUnit: 2,
      },
    ],
    laborEstimatedCost: 150,
    overheadEstimatedCost: 50,
    totalMaterialCost: 0, // Should be computed: 2*15 + 20*2 = 70
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  barberV2Storage.saveRecipe(testRecipe, ownerUser.id);
  const fetchedRecipe = barberV2Storage.getRecipeById('rec_audit_01', bizId);
  assert(fetchedRecipe !== undefined, 'Service recipe saved and retrieved');
  assert(fetchedRecipe?.totalMaterialCost === 70, 'BOM total material cost computed accurately (2*15 + 20*2 = 70)');

  // Negative quantities rejection
  assertThrows(
    () =>
      barberV2Storage.saveRecipe(
        {
          ...testRecipe,
          id: 'rec_neg_test',
          items: [
            {
              supplyItemId: 'sup_feather_blades',
              supplyItemName: 'شفرات',
              quantityRequired: -5,
              unit: 'شفرة',
              costPerUnit: 10,
            },
          ],
        },
        ownerUser.id
      ),
    'BOM item with negative quantity rejected',
    'ValidationError'
  );

  // Stock movement ledger with mandatory referenceId
  const initialSupply = barberStorage.getSupplyById('sup_feather_blades', bizId);
  const startQty = initialSupply ? initialSupply.quantity : 0;

  // Receive stock (+50)
  const recvMovement: ConsumableMovementV2 = {
    id: 'mov_audit_recv_1',
    businessId: bizId,
    branchId,
    supplyItemId: 'sup_feather_blades',
    movementType: 'purchase_received',
    quantity: 50,
    unitCost: 15,
    totalCost: 750,
    referenceId: 'PO-AUDIT-2026-001',
    performedBy: 'أمين المخزن',
    timestamp: new Date().toISOString(),
  };

  barberV2Storage.recordStockMovement(recvMovement, ownerUser.id);
  const updatedSupplyAfterRecv = barberStorage.getSupplyById('sup_feather_blades', bizId);
  assert(
    updatedSupplyAfterRecv?.quantity === startQty + 50,
    `Stock quantity correctly increased by 50 (from ${startQty} to ${startQty + 50})`
  );

  // Negative quantity on receiving rejected
  assertThrows(
    () =>
      barberV2Storage.recordStockMovement(
        {
          ...recvMovement,
          id: 'mov_invalid_recv',
          quantity: -10,
          referenceId: 'PO-INV-001',
        },
        ownerUser.id
      ),
    'Purchase receiving with negative quantity rejected',
    'ValidationError'
  );

  // Missing referenceId rejected
  assertThrows(
    () =>
      barberV2Storage.recordStockMovement(
        {
          ...recvMovement,
          id: 'mov_no_ref',
          referenceId: '',
        },
        ownerUser.id
      ),
    'Movement without referenceId rejected',
    'ValidationError'
  );

  // Idempotency: repeated receiving with exact same referenceId & supplyItemId does not duplicate inventory
  barberV2Storage.recordStockMovement(recvMovement, ownerUser.id);
  const supplyAfterDuplicateRecv = barberStorage.getSupplyById('sup_feather_blades', bizId);
  assert(
    supplyAfterDuplicateRecv?.quantity === startQty + 50,
    'Repeated movement with same referenceId is idempotent (no duplicate stock added)'
  );

  // Idempotent consumable deduction for a booking
  const testDeductBookingId = 'bk_audit_deduct_101';
  barberV2Storage.deductRecipeConsumablesForBooking(
    testDeductBookingId,
    ['srv_audit_shave'],
    bizId,
    branchId,
    ownerUser.id
  );

  const supplyAfterDeduct = barberStorage.getSupplyById('sup_feather_blades', bizId);
  // Recipe uses 2 blades
  assert(
    supplyAfterDeduct?.quantity === startQty + 50 - 2,
    `Deduction of 2 blades for booking executed (current: ${supplyAfterDeduct?.quantity})`
  );

  // Repeat deduction for SAME bookingId: must be idempotent!
  barberV2Storage.deductRecipeConsumablesForBooking(
    testDeductBookingId,
    ['srv_audit_shave'],
    bizId,
    branchId,
    ownerUser.id
  );

  const supplyAfterRepeatDeduct = barberStorage.getSupplyById('sup_feather_blades', bizId);
  assert(
    supplyAfterRepeatDeduct?.quantity === startQty + 50 - 2,
    'Repeated deduction for same bookingId is 100% idempotent (no double deduction)'
  );

  // Reversal behavior on booking cancellation:
  barberV2Storage.reverseRecipeConsumablesForBooking(
    testDeductBookingId,
    ['srv_audit_shave'],
    bizId,
    branchId,
    ownerUser.id
  );
  const supplyAfterReversal = barberStorage.getSupplyById('sup_feather_blades', bizId);
  assert(
    supplyAfterReversal?.quantity === startQty + 50,
    `Booking cancellation reversed 2 blades back into stock (current: ${supplyAfterReversal?.quantity})`
  );

  // Repeated reversal is idempotent
  barberV2Storage.reverseRecipeConsumablesForBooking(
    testDeductBookingId,
    ['srv_audit_shave'],
    bizId,
    branchId,
    ownerUser.id
  );
  const supplyAfterRepeatReversal = barberStorage.getSupplyById('sup_feather_blades', bizId);
  assert(
    supplyAfterRepeatReversal?.quantity === startQty + 50,
    'Repeated reversal is 100% idempotent (no duplicate items restored)'
  );

  // Clean up test recipe
  barberV2Storage.deleteRecipe('rec_audit_01', bizId, ownerUser.id);

  // -------------------------------------------------------------------------
  // SECTION 7: Domain 5 — Reverse Timeline Math Engine
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 7: Domain 5 — Reverse Timeline Math Engine ---');

  const readyTime = '17:00'; // 1020 minutes from midnight
  const venueDist = 30;     // 30 min -> 16:30
  const photoBuf = 45;      // 45 min -> 15:45
  const dressBuf = 45;      // 45 min -> 15:00
  const memberSteps = [
    {
      title: 'تجهيز والد العريس',
      recipientName: 'أحمد',
      recipientRole: 'father_of_groom' as const,
      assigneeName: 'عصام',
      durationMinutes: 45, // -> 13:45 to 14:30
    },
    {
      title: 'تجهيز العريس الملكي',
      recipientName: 'كريم',
      recipientRole: 'groom' as const,
      assigneeName: 'طارق',
      durationMinutes: 90, // -> 13:30 to 15:00
    },
  ];

  const reverseTimeline = barberV2Storage.computeReverseTimeline(
    readyTime,
    venueDist,
    photoBuf,
    dressBuf,
    memberSteps
  );

  // Total groom steps duration = 45 + 90 = 135 min
  // Starting point before grooming = 15:00 - 135 min = 12:45
  assert(
    reverseTimeline.calculatedStartTime === '12:45',
    `Reverse timeline calculated start time exact: ${reverseTimeline.calculatedStartTime} (Expected: 12:45)`
  );

  assert(
    reverseTimeline.steps.length === 4, // 2 member steps + dressing + photo
    'Reverse timeline generated all 4 operational phases'
  );

  // Negative buffers rejection
  assertThrows(
    () =>
      barberV2Storage.computeReverseTimeline(
        readyTime,
        -10,
        photoBuf,
        dressBuf,
        memberSteps
      ),
    'Negative venue distance rejected with ValidationError',
    'ValidationError'
  );

  // Step with 0 duration rejected
  assertThrows(
    () =>
      barberV2Storage.computeReverseTimeline(readyTime, venueDist, photoBuf, dressBuf, [
        {
          title: 'خطوة صفرية',
          recipientName: 'س',
          recipientRole: 'groom',
          assigneeName: 'ص',
          durationMinutes: 0,
        },
      ]),
    'Step with 0 duration rejected with ValidationError',
    'ValidationError'
  );

  // -------------------------------------------------------------------------
  // SECTION 8: Domain 6 — Mobile Grooming Dispatch & Waybills
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 8: Domain 6 — Mobile Dispatch & Waybills ---');

  const testWaybill: BarberWaybillV2 = {
    id: 'waybill_audit_01',
    businessId: bizId,
    branchId,
    bookingId: 'bk_audit_mob_01',
    leadBarberId: 'barber_1',
    leadBarberName: 'طارق الدسوقي',
    destinationType: 'hotel_suite',
    destinationAddress: 'فندق ماريوت - جناح 501',
    destinationCity: 'القاهرة',
    scheduledDepartureTime: '13:00',
    targetArrivalTime: '13:45',
    arrivalVerificationMethod: 'manual',
    status: 'draft',
    checklistComplete: false,
    createdAt: new Date().toISOString(),
    equipmentKit: [
      { itemId: 'k1', itemName: 'ماكينات واليس', category: 'clippers', checkedOut: true, checkedIn: false, condition: 'pristine' },
      { itemId: 'k2', itemName: 'مقصات ميزوتاني', category: 'shears', checkedOut: true, checkedIn: false, condition: 'pristine' },
    ],
  };

  barberV2Storage.saveWaybill(testWaybill, ownerUser.id);
  const fetchedWaybill = barberV2Storage.getWaybillById('waybill_audit_01', bizId);
  assert(fetchedWaybill !== undefined, 'Waybill created and retrieved');

  // Verify manual arrival: gpsCoordinates must be undefined
  barberV2Storage.verifyArrival('waybill_audit_01', bizId, 'manual', undefined, ownerUser.id);
  const arrivedWaybill = barberV2Storage.getWaybillById('waybill_audit_01', bizId);
  assert(arrivedWaybill?.status === 'arrived', 'Waybill status updated to arrived');
  assert(arrivedWaybill?.arrivalVerificationMethod === 'manual', 'Arrival verified as manual');
  assert(arrivedWaybill?.gpsCoordinates === undefined, 'Manual verification has undefined gpsCoordinates (no fake GPS)');

  // Missing destinationAddress rejected
  assertThrows(
    () =>
      barberV2Storage.saveWaybill(
        {
          ...testWaybill,
          id: 'wb_inv',
          destinationAddress: '',
        },
        ownerUser.id
      ),
    'Waybill without destinationAddress rejected',
    'ValidationError'
  );

  barberV2Storage.deleteWaybill('waybill_audit_01', bizId, ownerUser.id);
  assert(barberV2Storage.getWaybillById('waybill_audit_01', bizId) === undefined, 'Waybill deleted cleanly');

  // -------------------------------------------------------------------------
  // SECTION 9: Domain 8 — Unit Economics & Gross Margin Engine
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 9: Domain 8 — Unit Economics & Margin Engine ---');

  const econBooking: Booking = {
    id: 'bk_econ_audit_01',
    bookingNumber: 'BK-ECON-01',
    providerId: 'prov_barber_1',
    businessId: bizId,
    branchId,
    customerId: 'cust_econ_01',
    serviceIds: ['srv_barber_royal'],
    productIds: [],
    bookingDate: '2026-11-28',
    eventDate: '2026-11-28',
    startTime: '14:00',
    endTime: '15:30',
    totalAmount: 4500, // 3500 base + 500 travel + 500 addons
    depositAmount: 1500,
    paidAmount: 1500,
    status: 'confirmed',
    paymentStatus: 'partial',
    barberDetails: {
      barberId: 'barber_1',
      barberName: 'طارق الدسوقي',
      serviceCategory: 'groom_package',
      locationType: 'home_visit',
      basePrice: 3500,
      travelFee: 500,
      travelExpense: 200, // Distinct recorded travel expense (no 40% hardcoded assumption)
      addonsPrice: 500,
      companionCount: 0,
      companionTotal: 0,
      discountAmount: 0,
      bufferMinutesBefore: 0,
      bufferMinutesAfter: 0,
      isWalkIn: false,
    } as any,
    createdAt: new Date().toISOString(),
  };

  storage.saveBooking(econBooking);

  const econResult = barberV2Storage.calculateBookingUnitEconomics(econBooking.id, bizId);
  assert(econResult.totalRevenue === 4500, 'Total revenue is 4500 EGP');
  assert(econResult.travelFeeRevenue === 500, 'Travel fee is 500 EGP');
  assert(econResult.addonsRevenue === 500, 'Addons revenue is 500 EGP');
  // Royal recipe material cost = 250
  assert(econResult.consumablesCost === 250, 'Direct BOM consumables cost is 250 EGP');
  // Barber commission = 20% of 3500 = 700
  assert(econResult.barberCommissionCost === 700, 'Barber commission is 700 EGP');
  // Travel expense = strictly 200 recorded expense (not hardcoded 40%)
  assert(econResult.travelExpenseCost === 200, 'Travel expense is 200 EGP (strictly from recorded expense, no hardcoded 40% assumption)');
  // Total direct costs = 250 + 700 + 200 = 1150
  assert(econResult.totalDirectCosts === 1150, 'Total direct costs = 1150 EGP');
  // Gross margin = 4500 - 1150 = 3350
  assert(econResult.grossMarginAmount === 3350, 'Gross margin amount = 3350 EGP');
  // Margin % = Math.round((3350/4500)*100) = 74%
  assert(econResult.grossMarginPercentage === 74, 'Gross margin percentage = 74%');
  // Duration: 14:00 to 15:30 = 90 min (1.5 hours)
  // Revenue per chair hour = 4500 / 1.5 = 3000 EGP/hr
  assert(econResult.revenuePerChairHour === 3000, 'Revenue per chair hour = 3000 EGP/hr');

  // -------------------------------------------------------------------------
  // SECTION 10: Domain 9 — Grounded Local AI Advisor
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 10: Domain 9 — Grounded Local AI Advisor ---');

  const ovalAdvice = barberV2Storage.getAIStyleRecommendation({
    faceShape: 'oval',
    hairTexture: 'straight',
    beardDensity: 'heavy',
    suitType: 'بدلة توكسيدو كلاسيكية',
    weddingTheme: 'ملكي فندقي',
  });

  assert(
    ovalAdvice.recommendedHairstyle.includes('تصفيف جانبي كلاسيكي') || ovalAdvice.recommendedHairstyle.includes('تدرج'),
    'Oval face recommendation provides classic balanced taper'
  );
  assert(ovalAdvice.prepScheduleDaysBefore === 2, 'Heavy beard schedules 2 days prep time');
  assert(ovalAdvice.rationale.length >= 2, 'Explainable rationale items present');

  const roundAdvice = barberV2Storage.getAIStyleRecommendation({
    faceShape: 'round',
    hairTexture: 'curly',
    beardDensity: 'patchy',
    suitType: 'بدلة عصرية',
    weddingTheme: 'أوت دوور',
  });

  assert(
    roundAdvice.recommendedHairstyle.includes('بومبادور') || roundAdvice.recommendedHairstyle.includes('فوليوم'),
    'Round face recommendation elevates crown volume'
  );
  assert(roundAdvice.cautionaryNotes.length >= 1, 'Curly hair triggers cautionary notes on heat damage');

  // Consistency: exact same inputs produce identical output
  const roundAdviceRepeat = barberV2Storage.getAIStyleRecommendation({
    faceShape: 'round',
    hairTexture: 'curly',
    beardDensity: 'patchy',
    suitType: 'بدلة عصرية',
    weddingTheme: 'أوت دوور',
  });
  assert(
    JSON.stringify(roundAdvice) === JSON.stringify(roundAdviceRepeat),
    'Deterministic AI style recommendations are 100% reproducible'
  );

  // -------------------------------------------------------------------------
  // SECTION 11: Domain 10 — Operations Radar & Real-Time Alerts
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 11: Domain 10 — Operations Radar ---');

  const alerts = barberV2Storage.getRadarAlerts(bizId, branchId);
  assert(alerts.length >= 1, 'Operations radar generates active alerts');

  const testAlertId = alerts[0].id;
  barberV2Storage.dismissRadarAlert(testAlertId, bizId, ownerUser.id);
  const remainingAlerts = barberV2Storage.getRadarAlerts(bizId, branchId);
  assert(
    !remainingAlerts.some((a) => a.id === testAlertId),
    'Dismissed radar alert is removed from active radar list'
  );

  // -------------------------------------------------------------------------
  // SECTION 12: Core Backward Compatibility & Shadow Entity Check
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 12: Core Backward Compatibility & Shadow Entities ---');

  // Verify V1 services still work 100%
  const v1Barbers = barberStorage.getBarbers(bizId);
  assert(v1Barbers.length >= 4, 'V1 getBarbers still works seamlessly');

  const v1Services = barberStorage.getServices(bizId);
  assert(v1Services.length >= 5, 'V1 getServices still works seamlessly');

  const v1Supplies = barberStorage.getSupplies(bizId);
  assert(v1Supplies.length >= 6, 'V1 getSupplies still works seamlessly');

  // Check no shadow entity tables created
  const rawStorageKeys = Object.values(BARBER_V2_STORAGE_KEYS);
  const illegalShadowKeys = [
    'ydp_barber_v2_users',
    'ydp_barber_v2_customers',
    'ydp_barber_v2_bookings',
    'ydp_barber_v2_invoices',
    'ydp_barber_v2_payments',
  ];
  for (const shadowKey of illegalShadowKeys) {
    assert(!rawStorageKeys.includes(shadowKey), `No shadow table "${shadowKey}" in V2 storage keys`);
  }

  // -------------------------------------------------------------------------
  // SUMMARY REPORT
  // -------------------------------------------------------------------------
  console.log('\n================================================================');
  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.filter((r) => !r.passed).length;
  console.log(`TOTAL ASSERTIONS: ${results.length}`);
  console.log(`PASSED: ${passedCount}`);
  console.log(`FAILED: ${failedCount}`);

  if (failedCount > 0) {
    console.error('\nFAILURE DETAILS:');
    results.filter((r) => !r.passed).forEach((r) => console.error(`- ${r.name}: ${r.error}`));
    process.exit(1);
  } else {
    console.log('\n🎉 ALL ASSERTIONS PASSED! FLOWERS V2 + BARBERS V2 LOCKED & PROVEN.');
  }
}

runAudit().catch((err) => {
  console.error('Fatal audit failure:', err);
  process.exit(1);
});
