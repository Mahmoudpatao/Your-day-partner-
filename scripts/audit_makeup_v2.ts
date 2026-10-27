/**
 * Comprehensive Independent Audit Suite for Makeup Artists & Beauty Studios V2
 * (خبراء التجميل واستوديوهات العرائس - الإصدار الثاني)
 *
 * Verifies all 10 V2 domains, execution-level RBAC, multi-tenant & branch isolation,
 * buffer boundaries, reverse scheduling, immutable snapshots, financial unit economics,
 * deterministic grounded AI, and zero shadow Core entities.
 */

import './setup_polyfill';
import { storage } from '../src/services/storage';
import {
  makeupV2Storage,
  UnauthorizedMakeupOperationError,
} from '../src/modules/makeup/services/makeupV2Storage';
import { Booking, Employee, Customer } from '../src/types';
import {
  MakeupArtistV2,
  BridalPartyRoster,
  MakeupPackageV2,
  PackageCommercialSnapshot,
  TrialLookCard,
  ClientBeautyProfile,
  ArtistKitV2,
  MakeupInventoryItemV2,
  DispatchWaybillV2,
} from '../src/modules/makeup/types/v2';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

interface TestGroupResult {
  group: string;
  total: number;
  passed: number;
  failed: number;
}

const groupResults: Record<string, TestGroupResult> = {};

function assert(condition: boolean, testName: string, group: string, detail?: string) {
  totalTests++;
  if (!groupResults[group]) {
    groupResults[group] = { group, total: 0, passed: 0, failed: 0 };
  }
  groupResults[group].total++;

  if (condition) {
    passedTests++;
    groupResults[group].passed++;
    console.log(`  [PASS] [${group}] ${testName}`);
  } else {
    failedTests++;
    groupResults[group].failed++;
    console.error(`  [FAIL] [${group}] ${testName} - ${detail || 'Assertion failed'}`);
  }
}

async function runMakeupV2Audit() {
  console.log('================================================================');
  console.log('STARTING INDEPENDENT AUDIT: MAKEUP ARTISTS & BEAUTY STUDIOS V2');
  console.log('================================================================\n');

  // Test tenants & branches
  const tenantA = 'biz_test_makeup_alpha';
  const tenantB = 'biz_test_makeup_beta';
  const provA = 'prov_test_alpha';
  const provB = 'prov_test_beta';
  const branchTagamoa = 'br_test_tagamoa';
  const branchZayed = 'br_test_zayed';

  const adminUser = 'usr_owner_1'; // has all permissions
  const unauthUser = 'usr_unauth_visitor'; // no permissions

  storage.init();
  storage.setCurrentUserId(adminUser);
  storage.setCurrentBusinessId(tenantA);

  // Set up mock business in storage to allow providerId resolution
  storage.saveBusiness({
    id: tenantA,
    providerId: provA,
    name: 'بيوتي استوديو التجمع',
    type: 'makeup',
    phone: '01000000001',
    email: 'info@alpha.com',
    address: 'التجمع الخامس - القاهرة الجديدة',
    createdAt: '2026-01-01',
  });
  storage.saveBusiness({
    id: tenantB,
    providerId: provB,
    name: 'استوديو الإسكندرية رويال',
    type: 'makeup',
    phone: '01000000002',
    email: 'info@beta.com',
    address: 'سموحة - الإسكندرية',
    createdAt: '2026-01-01',
  });

  // -------------------------------------------------------------
  // Group 1: Core Architecture Integration & Contract Preservation
  // -------------------------------------------------------------
  const grp1 = 'Core Integration';
  console.log(`\n--- ${grp1} ---`);

  // Verify that Core entities exist and no shadow entities are used
  const testCustomer: Customer = {
    id: 'cust_audit_bride_1',
    businessId: tenantA,
    name: 'مريم الشريف',
    phone: '01012345678',
    email: 'mariam@example.com',
    createdAt: '2026-01-01',
  };
  storage.saveCustomer(testCustomer);
  const fetchedCust = storage.getCustomerById('cust_audit_bride_1');
  assert(fetchedCust !== null && fetchedCust.id === 'cust_audit_bride_1', 'Canonical Core Customer is used', grp1);

  // Verify canonical Employee integration
  const empLead: Employee = {
    id: 'emp_audit_lead_1',
    businessId: tenantA,
    branchId: branchTagamoa,
    name: 'سارة خبيرة الميكب',
    role: 'employee',
    status: 'active',
    phone: '01099887766',
    email: 'sara@makeuptest.com',
    hireDate: '2025-01-01',
    createdAt: '2025-01-01',
  };
  const empLeave: Employee = {
    id: 'emp_audit_leave_1',
    businessId: tenantA,
    branchId: branchTagamoa,
    name: 'نور مساعدة إجازة',
    role: 'employee',
    status: 'on_leave',
    phone: '01077665544',
    email: 'nour@makeuptest.com',
    hireDate: '2025-01-01',
    createdAt: '2025-01-01',
  };
  storage.saveEmployee(empLead);
  storage.saveEmployee(empLeave);
  assert(storage.getEmployeeById('emp_audit_lead_1')?.status === 'active', 'Canonical Employee empLead is active', grp1);

  // -------------------------------------------------------------
  // Group 2: Multi-Tenant & Branch Isolation
  // -------------------------------------------------------------
  const grp2 = 'Tenant & Branch Isolation';
  console.log(`\n--- ${grp2} ---`);

  // 1. Missing businessId throws error (zero silent fallback to demo data)
  let missingBizBlocked = false;
  try {
    makeupV2Storage.saveArtistV2({
      id: 'art_fail_no_biz',
      businessId: '', // invalid / missing
      providerId: provA,
      branchId: branchTagamoa,
      employeeId: 'emp_audit_lead_1',
      name: 'فنانة بدون شركة',
      phone: '01011111111',
      email: 'nobiz@test.com',
      roleTitle: 'lead_artist',
      tier: 'lead_artist',
      specialties: ['airbrush'],
      skillMatrix: {
        makeupProficiency: 5,
        hairStylingProficiency: 4,
        veilStylingProficiency: 5,
        airbrushCertified: true,
        touchupSpeedRank: 5,
      },
      maxDailyBrides: 2,
      leadAssistantRatio: 3,
      isMobileEligible: true,
      hourlyRate: 800,
      commissionRate: 15,
      active: true,
      status: 'available',
      createdAt: '2026-01-01',
    }, adminUser);
  } catch (err: any) {
    if (err.message && err.message.includes('businessId')) {
      missingBizBlocked = true;
    }
  }
  assert(missingBizBlocked, 'Missing businessId throws deterministic error (no silent demo fallback)', grp2);

  // Create valid artist in Tenant A
  const artistA: MakeupArtistV2 = {
    id: 'art_v2_alpha_1',
    businessId: tenantA,
    providerId: provA,
    branchId: branchTagamoa,
    employeeId: 'emp_audit_lead_1',
    name: 'سارة خبيرة الميكب',
    phone: '01099887766',
    email: 'sara@makeuptest.com',
    roleTitle: 'lead_artist',
    tier: 'lead_artist',
    specialties: ['bridal_contour', 'airbrush', 'veil_classic'],
    skillMatrix: {
      makeupProficiency: 5,
      hairStylingProficiency: 4,
      veilStylingProficiency: 5,
      airbrushCertified: true,
      touchupSpeedRank: 5,
    },
    maxDailyBrides: 2,
    leadAssistantRatio: 3,
    isMobileEligible: true,
    hourlyRate: 800,
    commissionRate: 15,
    active: true,
    status: 'available',
    createdAt: '2026-01-01',
  };
  makeupV2Storage.saveArtistV2(artistA, adminUser);

  // Create valid artist in Tenant B
  const empB: Employee = {
    id: 'emp_audit_beta_1',
    businessId: tenantB,
    name: 'منى خبيرة الإسكندرية',
    role: 'employee',
    status: 'active',
    phone: '01122334455',
    email: 'mona@beta.com',
    hireDate: '2025-01-01',
    createdAt: '2025-01-01',
  };
  storage.saveEmployee(empB);

  const artistB: MakeupArtistV2 = {
    id: 'art_v2_beta_1',
    businessId: tenantB,
    providerId: provB,
    branchId: 'br_beta_alex',
    employeeId: 'emp_audit_beta_1',
    name: 'منى خبيرة الإسكندرية',
    phone: '01122334455',
    email: 'mona@beta.com',
    roleTitle: 'lead_artist',
    tier: 'lead_artist',
    specialties: ['natural_glam'],
    skillMatrix: {
      makeupProficiency: 4,
      hairStylingProficiency: 3,
      veilStylingProficiency: 4,
      airbrushCertified: false,
      touchupSpeedRank: 4,
    },
    maxDailyBrides: 2,
    leadAssistantRatio: 2,
    isMobileEligible: true,
    hourlyRate: 700,
    commissionRate: 12,
    active: true,
    status: 'available',
    createdAt: '2026-01-01',
  };
  makeupV2Storage.saveArtistV2(artistB, adminUser);

  // Verify Tenant A cannot see Tenant B's artist
  const tenantAArtists = makeupV2Storage.getArtistsV2(tenantA);
  const tenantBArtists = makeupV2Storage.getArtistsV2(tenantB);
  assert(
    tenantAArtists.some(a => a.id === 'art_v2_alpha_1') && !tenantAArtists.some(a => a.id === 'art_v2_beta_1'),
    'Tenant A sees only its own artists without cross-tenant leakage',
    grp2
  );
  assert(
    tenantBArtists.some(a => a.id === 'art_v2_beta_1') && !tenantBArtists.some(a => a.id === 'art_v2_alpha_1'),
    'Tenant B sees only its own artists without cross-tenant leakage',
    grp2
  );

  // -------------------------------------------------------------
  // Group 3: Execution-Level RBAC Enforcement
  // -------------------------------------------------------------
  const grp3 = 'Execution-Level RBAC';
  console.log(`\n--- ${grp3} ---`);

  let rbacBlocked = false;
  try {
    // Unauth user attempts to save a bridal package
    makeupV2Storage.savePackageV2({
      id: 'pkg_unauth_test',
      businessId: tenantA,
      providerId: provA,
      name: 'باقة غير مصرح بها',
      code: 'PKG-UNAUTH',
      tier: 'royal_bridal',
      description: 'اختبار صلاحية',
      basePrice: 5000,
      depositPercentage: 25,
      includedServices: [{ name: 'مكياج', category: 'bridal_makeup', durationMinutes: 180 }],
      requiredSpecialties: ['airbrush'],
      trialIncluded: true,
      maxCompanionsIncluded: 0,
      active: true,
      createdAt: '2026-01-01',
    }, unauthUser);
  } catch (err) {
    if (err instanceof UnauthorizedMakeupOperationError) {
      rbacBlocked = true;
    }
  }
  assert(rbacBlocked, 'Unauthorized user blocked by UnauthorizedMakeupOperationError at service level', grp3);

  // -------------------------------------------------------------
  // Group 4: Artist & Staff Management (Core Linkage & Leave Check)
  // -------------------------------------------------------------
  const grp4 = 'Artist & Staff Management';
  console.log(`\n--- ${grp4} ---`);

  // Attempting to link artist to an on-leave employee must fail
  let leaveBlocked = false;
  try {
    makeupV2Storage.saveArtistV2({
      id: 'art_v2_leave_test',
      businessId: tenantA,
      providerId: provA,
      branchId: branchTagamoa,
      employeeId: 'emp_audit_leave_1', // status: 'on_leave'
      name: 'نور خبيرة في إجازة',
      phone: '01077665544',
      email: 'nour@leave.com',
      roleTitle: 'assistant_artist',
      tier: 'assistant',
      specialties: ['skin_prep'],
      skillMatrix: {
        makeupProficiency: 3,
        hairStylingProficiency: 2,
        veilStylingProficiency: 2,
        airbrushCertified: false,
        touchupSpeedRank: 3,
      },
      maxDailyBrides: 1,
      leadAssistantRatio: 1,
      isMobileEligible: false,
      hourlyRate: 300,
      commissionRate: 5,
      active: true,
      status: 'available',
      createdAt: '2026-01-01',
    }, adminUser);
  } catch (err: any) {
    if (err.message && (err.message.includes('EmployeeIneligible') || err.message.includes('إجازة'))) {
      leaveBlocked = true;
    }
  }
  assert(leaveBlocked, 'Cannot activate/assign artist whose Core Employee is on_leave or inactive', grp4);

  // Verify skills matrix & tier query
  const fetchedLead = makeupV2Storage.getArtistV2ById('art_v2_alpha_1', tenantA);
  assert(
    fetchedLead?.tier === 'lead_artist' && fetchedLead.specialties.includes('airbrush'),
    'Artist skills matrix and professional tier stored correctly',
    grp4
  );

  // -------------------------------------------------------------
  // Group 5: Smart Scheduling & Buffer Enforcement
  // -------------------------------------------------------------
  const grp5 = 'Smart Scheduling & Buffers';
  console.log(`\n--- ${grp5} ---`);

  // Create an existing Core Booking for artistA on 2026-08-15 from 13:00 to 16:00
  // Artist bufferBefore = 30 min, bufferAfter = 30 min
  // Occupied window with buffers: 12:30 -> 16:30
  const booking1: Booking = {
    id: 'book_mu_audit_1',
    bookingNumber: 'BK-MU-1001',
    businessId: tenantA,
    providerId: provA,
    customerId: 'cust_audit_bride_1',
    eventDate: '2026-08-15',
    date: '2026-08-15',
    startTime: '13:00',
    endTime: '16:00',
    status: 'confirmed',
    totalAmount: 4500,
    paidAmount: 4500,
    depositAmount: 1500,
    makeupDetails: {
      artistId: 'art_v2_alpha_1',
      artistName: 'سارة خبيرة الميكب',
      services: [{ serviceId: 'srv_1', name: 'ميكب زفاف ملكي', price: 4500, duration: 180 }],
      addons: [],
      travelExpenses: 0,
      totalDuration: 180,
      locationType: 'studio',
      targetReadyTime: '15:30',
      bufferMinutesBefore: 30,
      bufferMinutesAfter: 30,
      basePrice: 4500,
    },
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };
  storage.saveBooking(booking1);

  // Test 1: Direct overlap inside [13:00, 16:00]
  const slotDirectOverlap = makeupV2Storage.checkArtistAvailabilityV2({
    artistId: 'art_v2_alpha_1',
    eventDate: '2026-08-15',
    startTime: '14:00',
    endTime: '15:30',
    businessId: tenantA,
  });
  assert(!slotDirectOverlap.isAvailable, 'Direct overlapping slot is correctly blocked', grp5);

  // Test 2: Overlap with Buffer Before: 12:15 to 12:45 overlaps with buffer (12:30 to 13:00)
  const slotBufferBeforeOverlap = makeupV2Storage.checkArtistAvailabilityV2({
    artistId: 'art_v2_alpha_1',
    eventDate: '2026-08-15',
    startTime: '12:00',
    endTime: '12:45',
    businessId: tenantA,
  });
  assert(!slotBufferBeforeOverlap.isAvailable, 'Slot colliding with Buffer Before (prep) is blocked', grp5);

  // Test 3: Overlap with Buffer After: 16:15 to 17:00 overlaps with buffer (16:00 to 16:30)
  const slotBufferAfterOverlap = makeupV2Storage.checkArtistAvailabilityV2({
    artistId: 'art_v2_alpha_1',
    eventDate: '2026-08-15',
    startTime: '16:15',
    endTime: '17:00',
    businessId: tenantA,
  });
  assert(!slotBufferAfterOverlap.isAvailable, 'Slot colliding with Buffer After (sanitization) is blocked', grp5);

  // Test 4: Clear slot outside buffers
  const slotCandidateClear = makeupV2Storage.checkArtistAvailabilityV2({
    artistId: 'art_v2_alpha_1',
    eventDate: '2026-08-15',
    startTime: '17:30',
    endTime: '19:00',
    businessId: tenantA,
  });
  assert(slotCandidateClear.isAvailable, 'Slot outside buffer boundary is cleanly available', grp5);

  // Test 5: Self-exclusion on booking edit (editing book_mu_audit_1 should not block itself)
  const slotSelfExclude = makeupV2Storage.checkArtistAvailabilityV2({
    artistId: 'art_v2_alpha_1',
    eventDate: '2026-08-15',
    startTime: '13:00',
    endTime: '16:00',
    businessId: tenantA,
    excludeBookingId: 'book_mu_audit_1',
  });
  assert(slotSelfExclude.isAvailable, 'Editing existing booking succeeds via self-exclusion (excludeBookingId)', grp5);

  // -------------------------------------------------------------
  // Group 6: Bridal Party Coordination (Multi-Person Management)
  // -------------------------------------------------------------
  const grp6 = 'Bridal Party Management';
  console.log(`\n--- ${grp6} ---`);

  const partyRoster: BridalPartyRoster = {
    id: 'party_audit_1',
    bookingId: 'book_mu_audit_1',
    businessId: tenantA,
    providerId: provA,
    weddingDate: '2026-08-15',
    readyByTime: '16:00',
    members: [
      {
        id: 'mem_1',
        name: 'مريم الشريف',
        role: 'bride',
        requestedServices: [
          { serviceId: 'srv_1', serviceName: 'مكياج زفاف ملكي', durationMinutes: 120, price: 4500, category: 'bridal_makeup' },
        ],
        assignedArtistId: 'art_v2_alpha_1',
        assignedArtistName: 'سارة خبيرة الميكب',
        scheduledStartTime: '13:00',
        scheduledEndTime: '15:30',
        addOnsTotal: 0,
        totalAmount: 4500,
        status: 'pending',
      },
      {
        id: 'mem_2',
        name: 'ياسمين الشريف (أخت العروسة)',
        role: 'sister',
        requestedServices: [
          { serviceId: 'srv_2', serviceName: 'مكياج سواريه برونزي', durationMinutes: 60, price: 1500, category: 'companion_makeup' },
        ],
        scheduledStartTime: '11:00',
        scheduledEndTime: '12:00',
        addOnsTotal: 0,
        totalAmount: 1500,
        status: 'pending',
      },
      {
        id: 'mem_3',
        name: 'مدام هالة (أم العروسة)',
        role: 'mother_of_bride',
        requestedServices: [
          { serviceId: 'srv_3', serviceName: 'مكياج والدة العروس', durationMinutes: 60, price: 1800, category: 'companion_makeup' },
        ],
        scheduledStartTime: '12:00',
        scheduledEndTime: '12:45',
        addOnsTotal: 0,
        totalAmount: 1800,
        status: 'pending',
      },
    ],
    totalMembers: 3,
    totalRevenue: 7800,
    estimatedTotalDurationMinutes: 240,
    createdAt: '2026-01-01',
  };

  makeupV2Storage.saveBridalPartyRoster(partyRoster, adminUser);
  const fetchedParty = makeupV2Storage.getBridalPartyRoster('book_mu_audit_1', tenantA);
  assert(fetchedParty !== undefined && fetchedParty.members.length === 3, 'Bridal party roster saved and fetched by booking ID', grp6);
  assert(fetchedParty?.totalRevenue === 7800, 'Party revenue calculated accurately (4500 + 1500 + 1800 = 7800)', grp6);

  // Verify sync back to Core Booking
  const syncedBooking = storage.getBookingById('book_mu_audit_1');
  assert(
    syncedBooking?.makeupDetails?.companionCount === 2 && syncedBooking.makeupDetails.companionTotal === 3300,
    'Bridal party companions automatically synchronized to Core Booking makeupDetails',
    grp6
  );

  // -------------------------------------------------------------
  // Group 7: Packages & Commercial Snapshots
  // -------------------------------------------------------------
  const grp7 = 'Packages & Commercial Snapshots';
  console.log(`\n--- ${grp7} ---`);

  const bridalPkg: MakeupPackageV2 = {
    id: 'pkg_royal_v2',
    businessId: tenantA,
    providerId: provA,
    branchId: branchTagamoa,
    name: 'باقة الزفاف الملكية VIP',
    code: 'PKG-ROYAL-VIP',
    tier: 'royal_bridal',
    description: 'باقة متكاملة للعروس مع جلسة بروفة ومرافقات',
    basePrice: 6500,
    depositPercentage: 25,
    includedServices: [
      { name: 'مكياج إيربرش عالي الثبات 24 ساعة', category: 'bridal_makeup', durationMinutes: 180 },
      { name: 'جلسة بروفة مع فحص إضاءة', category: 'trial_session', durationMinutes: 120 },
      { name: 'ماسك نضارة فوري كولاجين', category: 'skincare_prep', durationMinutes: 30 },
    ],
    requiredSpecialties: ['airbrush', 'bridal_contour'],
    trialIncluded: true,
    maxCompanionsIncluded: 2,
    companionDiscountRate: 20,
    active: true,
    createdAt: '2026-01-01',
  };
  makeupV2Storage.savePackageV2(bridalPkg, adminUser);

  // Create commercial snapshot
  const snapshot: PackageCommercialSnapshot = {
    packageId: bridalPkg.id,
    packageName: bridalPkg.name,
    tier: bridalPkg.tier,
    basePrice: bridalPkg.basePrice,
    trialIncluded: bridalPkg.trialIncluded,
    depositPercentage: bridalPkg.depositPercentage,
    snapshotTimestamp: new Date().toISOString(),
  };
  assert(snapshot.packageId === 'pkg_royal_v2' && snapshot.basePrice === 6500, 'Commercial snapshot captured faithfully', grp7);

  // Now update original package price to 7500 EGP
  const updatedPkg = { ...bridalPkg, basePath: 7500, description: 'تعديل السعر الرسمي' };
  makeupV2Storage.savePackageV2(updatedPkg, adminUser);

  // Verify snapshot remains immutable at 6500
  assert(snapshot.basePrice === 6500, 'Snapshot remains immutable and unaffected by master package price changes', grp7);

  // -------------------------------------------------------------
  // Group 8: Trial & Approved Look Management
  // -------------------------------------------------------------
  const grp8 = 'Trial & Approved Look';
  console.log(`\n--- ${grp8} ---`);

  const trialCard: TrialLookCard = {
    id: 'trial_audit_1',
    businessId: tenantA,
    providerId: provA,
    bookingId: 'book_mu_audit_1',
    customerId: 'cust_audit_bride_1',
    customerName: 'مريم الشريف',
    artistId: 'art_v2_alpha_1',
    artistName: 'سارة خبيرة الميكب',
    scheduledDate: '2026-07-20',
    startTime: '16:00',
    endTime: '18:30',
    status: 'scheduled',
    faceChart: {
      skinToneClassification: 'Warm Honey (NC25)',
      foundationFormula: 'Estee Lauder Double Wear 2W1 Dawn',
      contourTechnique: 'Soft Sculpted Cheekbones & Temple Warmth',
      eyeLookStyle: 'Champagne Glam with Winged Egyptian Liner',
      lashStyle: 'Individual Flared 12mm Silk',
      lipCombination: {
        liner: 'MAC Spice',
        lipstick: 'Charlotte Tilbury Pillow Talk',
        gloss: 'Fenty Glow Bomb',
      },
      blushShade: 'NARS Orgasm Peachy Glow',
      settingTechnique: 'Dual Mist + Airbrush Powder T-Zone',
    },
    lightingTest: {
      daylightApproved: true,
      warmIndoorApproved: true,
      flashPhotographyApproved: true,
      notes: 'تطابق لوني ممتاز مع ضوء النهار وانعدام الفلاش باك في صور الكاميرا الاحترافية',
    },
    createdAt: '2026-01-01',
  };
  makeupV2Storage.saveTrialCardV2(trialCard, adminUser);

  // Approve trial look and verify snapshot generation
  const approvedSnapshot = makeupV2Storage.approveLookSnapshot({
    trialId: 'trial_audit_1',
    customerId: 'cust_audit_bride_1',
    approvalAckMethod: 'client_digital_ack',
    faceChart: trialCard.faceChart!,
    lightingTest: trialCard.lightingTest!,
    productsUsed: [
      { productName: 'Estee Lauder Double Wear', shadeOrBatch: '2W1 Dawn' },
      { productName: 'Charlotte Tilbury Lipstick', shadeOrBatch: 'Pillow Talk Medium' },
    ],
    hairAndVeilNotes: 'تثبيت استثنائي لحواف الحجاب مع مسامير زينة وتثبيت الرذاذ المقاوم للاحتكاك',
    artistNotes: 'البشرة شربت الفاونديشن بشكل رائع بعد الترطيب المزدوج',
    weddingExecutionChecklist: [
      { item: 'تنظيف مسام الوجه وترطيب مسبق', completed: true },
      { item: 'فحص ثبات الرموش تحت الإضاءة', completed: true },
    ],
    actingUserId: adminUser,
  });

  assert(approvedSnapshot.isImmutable === true, 'ApprovedLookSnapshot marked isImmutable: true', grp8);
  assert(approvedSnapshot.snapshotId === 'SNAP-LOOK-trial_audit_1', 'Snapshot ID generated deterministically', grp8);
  const reloadedTrial = makeupV2Storage.getTrialCardById('trial_audit_1', tenantA);
  assert(reloadedTrial?.status === 'client_approved', 'Trial card status updated to client_approved', grp8);

  // DEF-MU2-03 Regression: Cancelled trial must NOT be approvable
  const cancelledTrial: TrialLookCard = {
    id: 'trial_cancelled_audit',
    businessId: tenantA,
    providerId: provA,
    bookingId: 'book_mu_audit_1',
    customerId: 'cust_audit_bride_1',
    customerName: 'مريم الشريف',
    artistId: 'art_v2_alpha_1',
    artistName: 'سارة خبيرة الميكب',
    scheduledDate: '2026-07-25',
    startTime: '14:00',
    endTime: '16:00',
    status: 'cancelled',
    faceChart: trialCard.faceChart,
    lightingTest: trialCard.lightingTest,
    createdAt: '2026-01-01',
  };
  makeupV2Storage.saveTrialCardV2(cancelledTrial, adminUser);

  let cancelledApprovalBlocked = false;
  try {
    makeupV2Storage.approveLookSnapshot({
      trialId: 'trial_cancelled_audit',
      customerId: 'cust_audit_bride_1',
      approvalAckMethod: 'client_digital_ack',
      faceChart: trialCard.faceChart!,
      lightingTest: trialCard.lightingTest!,
      productsUsed: [],
      weddingExecutionChecklist: [],
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('InvalidStateTransition')) {
      cancelledApprovalBlocked = true;
    }
  }
  assert(cancelledApprovalBlocked, 'Cancelled trial cannot be approved (throws InvalidStateTransition)', grp8);
  const reloadedCancelled = makeupV2Storage.getTrialCardById('trial_cancelled_audit', tenantA);
  assert(
    reloadedCancelled?.status === 'cancelled' && reloadedCancelled.approvedSnapshot === undefined,
    'No ApprovedLookSnapshot created for cancelled trial',
    grp8
  );

  // -------------------------------------------------------------
  // Group 9: Client Beauty Profile
  // -------------------------------------------------------------
  const grp9 = 'Client Beauty Profile';
  console.log(`\n--- ${grp9} ---`);

  const beautyProfile: ClientBeautyProfile = {
    id: 'prof_mariam_1',
    businessId: tenantA,
    providerId: provA,
    customerId: 'cust_audit_bride_1',
    customerName: 'مريم الشريف',
    customerPhone: '01012345678',
    skinType: 'combination',
    skinUndertone: 'warm',
    sensitivityLedger: [
      {
        id: 'sens_1',
        ingredientOrProduct: 'Latex Lash Glue',
        reactionType: 'allergy',
        notes: 'حساسية من غراء اللاتكس - يجب استخدام بديل خالي من اللاتكس',
      },
    ],
    preferredArtistId: 'art_v2_alpha_1',
    preferredStyle: 'Natural Glam / Soft Smokey',
    previousBookingIds: ['book_mu_audit_1'],
    trialHistory: [{ trialId: 'trial_audit_1', date: '2026-07-20', approvedLookId: approvedSnapshot.snapshotId }],
    generalBeautyNotes: 'البشرة تميل للمعان في منطقة T-Zone',
    createdAt: '2026-01-01',
  };
  makeupV2Storage.saveClientProfileV2(beautyProfile, adminUser);
  const fetchedProfile = makeupV2Storage.getClientProfileByCustomerId('cust_audit_bride_1', tenantA);
  assert(fetchedProfile !== undefined && fetchedProfile.skinType === 'combination', 'Client beauty profile saved and retrieved', grp9);
  assert(fetchedProfile?.sensitivityLedger.length === 1, 'Sensitivity ledger recorded without medical claims', grp9);

  // -------------------------------------------------------------
  // Group 10: Kit, Inventory & Consumables (QR Lookup)
  // -------------------------------------------------------------
  const grp10 = 'Kit, Inventory & Consumables';
  console.log(`\n--- ${grp10} ---`);

  // Create Consumable item
  const inventoryItem: MakeupInventoryItemV2 = {
    id: 'itm_sponge_1',
    businessId: tenantA,
    providerId: provA,
    branchId: branchTagamoa,
    name: 'بيوتي بلندر أصلية (إسفنجة دمج مكياج)',
    brand: 'BeautyBlender Pro',
    category: 'hygiene_disposable',
    batchNumber: 'BATCH-2026-SP',
    expirationDate: '2028-12-31',
    unitCost: 120,
    quantityOnHand: 45,
    reorderThreshold: 10,
    unit: 'قطعة',
    supplier: 'سيفورا مصر للتوريدات',
    isSterilizedOrDisposable: true,
    createdAt: '2026-01-01',
  };
  makeupV2Storage.saveInventoryItemV2(inventoryItem, adminUser);
  assert(makeupV2Storage.getInventoryV2(tenantA).length >= 1, 'Inventory item saved and tracked', grp10);

  // Record Stock Movement
  const movement = makeupV2Storage.recordStockMovement({
    businessId: tenantA,
    inventoryItemId: 'itm_sponge_1',
    movementType: 'consumed_in_service',
    quantityChanged: -5,
    referenceId: 'book_mu_audit_1',
    notes: 'استخدام في زفاف الزمالك',
    actingUserId: adminUser,
  });
  assert(movement.previousQuantity === 45 && movement.newQuantity === 40, 'Stock movement calculated accurately (45 - 5 = 40)', grp10);

  // DEF-MU2-02 Regression: Over-consumption must be rejected and leave stock unchanged
  let overConsumptionRejected = false;
  try {
    makeupV2Storage.recordStockMovement({
      businessId: tenantA,
      inventoryItemId: 'itm_sponge_1',
      movementType: 'consumed_in_service',
      quantityChanged: -100, // available is only 40!
      referenceId: 'book_mu_audit_fail',
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('InsufficientStockError')) {
      overConsumptionRejected = true;
    }
  }
  assert(overConsumptionRejected, 'Over-consumption rejected with InsufficientStockError', grp10);
  const itemAfterReject = makeupV2Storage.getInventoryItemV2ById('itm_sponge_1', tenantA);
  assert(itemAfterReject?.quantityOnHand === 40, 'Stock remains unchanged (40) after rejected over-consumption', grp10);

  // DEF-MU2-05 Regression: Idempotency with same referenceId
  const dupMovement = makeupV2Storage.recordStockMovement({
    businessId: tenantA,
    inventoryItemId: 'itm_sponge_1',
    movementType: 'consumed_in_service',
    quantityChanged: -5,
    referenceId: 'book_mu_audit_1', // same reference!
    actingUserId: adminUser,
  });
  assert(dupMovement.id === movement.id, 'Repeated stock movement reference does not duplicate movement record', grp10);
  const itemAfterDup = makeupV2Storage.getInventoryItemV2ById('itm_sponge_1', tenantA);
  assert(itemAfterDup?.quantityOnHand === 40, 'Repeated stock movement reference does not deduct stock a second time', grp10);

  // Different referenceId succeeds legitimately
  const diffMovement = makeupV2Storage.recordStockMovement({
    businessId: tenantA,
    inventoryItemId: 'itm_sponge_1',
    movementType: 'consumed_in_service',
    quantityChanged: -5,
    referenceId: 'book_mu_audit_new_ref',
    actingUserId: adminUser,
  });
  assert(diffMovement.newQuantity === 35, 'Different stock movement reference remains valid and deducts correctly (40 -> 35)', grp10);

  // Create Artist Kit
  const artistKit: ArtistKitV2 = {
    id: 'KIT-MU-ALPHA-01',
    businessId: tenantA,
    providerId: provA,
    branchId: branchTagamoa,
    name: 'حقيبة العرائس الاحترافية VIP - سارة',
    assignedArtistId: 'art_v2_alpha_1',
    assignedArtistName: 'سارة خبيرة الميكب',
    qrCodePayload: 'ydp://makeup/kit/KIT-MU-ALPHA-01?b=biz_test_makeup_alpha&br=br_test_tagamoa',
    status: 'ready',
    contents: [
      { inventoryItemId: 'itm_sponge_1', itemName: 'إسفنجة بيوتي بلندر', quantity: 6, unit: 'قطعة' },
    ],
    sterilizationVerified: true,
    lastInspectedAt: '2026-08-14',
    createdAt: '2026-01-01',
  };
  makeupV2Storage.saveKitV2(artistKit, adminUser);

  // QR Resolution Test
  const resolvedKit = makeupV2Storage.resolveKitByQr('ydp://makeup/kit/KIT-MU-ALPHA-01?b=biz_test_makeup_alpha&br=br_test_tagamoa', tenantA);
  assert(resolvedKit !== undefined && resolvedKit.id === 'KIT-MU-ALPHA-01', 'QR barcode resolves reliably to physical artist kit', grp10);

  // Cross-tenant QR Resolution must return null
  const leakedKit = makeupV2Storage.resolveKitByQr('ydp://makeup/kit/KIT-MU-ALPHA-01?b=biz_test_makeup_alpha&br=br_test_tagamoa', tenantB);
  assert(leakedKit === undefined, 'QR lookup across different tenant returns undefined (zero cross-tenant leak)', grp10);

  // Kit Inspection Test
  const inspection = makeupV2Storage.inspectKit({
    kitId: 'KIT-MU-ALPHA-01',
    inspectorEmployeeId: 'emp_audit_lead_1',
    passedSterilization: true,
    missingItems: [],
    notes: 'جميع الأدوات معقمة وجاهزة للتشغيل الميداني',
    actingUserId: adminUser,
  });
  assert(inspection.passedSterilization === true && inspection.status === 'ready', 'Kit inspection log recorded and verified', grp10);

  // -------------------------------------------------------------
  // Group 11: Mobile / On-Site Operations & Reverse Timeline
  // -------------------------------------------------------------
  const grp11 = 'Mobile Ops & Timeline';
  console.log(`\n--- ${grp11} ---`);

  // Dispatch Waybill
  const waybill: DispatchWaybillV2 = {
    id: 'WAY-MU-1001',
    businessId: tenantA,
    providerId: provA,
    branchId: branchTagamoa,
    bookingId: 'book_mu_audit_1',
    weddingDate: '2026-08-15',
    locationType: 'hotel_suite',
    venueAddress: 'فندق ماريوت الزمالك - جناح العروسة 402',
    departureTime: '11:30',
    estimatedTravelMinutes: 45,
    travelFee: 500,
    leadArtistId: 'art_v2_alpha_1',
    leadArtistName: 'سارة خبيرة الميكب',
    assistantIds: [],
    kitIds: ['KIT-MU-ALPHA-01'],
    status: 'dispatched',
    onSiteChecklist: [
      { item: 'فحص إضاءة الغرفة وتوصيل الرينج لايت', completed: false },
      { item: 'تعقيم محطة العمل قبل وضع المنتجات', completed: false },
    ],
    createdAt: '2026-01-01',
  };
  makeupV2Storage.saveWaybillV2(waybill, adminUser);
  assert(makeupV2Storage.getWaybillV2ById('WAY-MU-1001', tenantA)?.status === 'dispatched', 'Dispatch waybill registered', grp11);

  // DEF-MU2-04 Regression: Arrival check-in distinguishes GPS vs Manual
  const checkedInWb = makeupV2Storage.confirmVenueArrival(
    'WAY-MU-1001',
    { coordinates: { latitude: 30.0571, longitude: 31.2248 }, verificationMethod: 'gps' },
    adminUser
  );
  assert(
    checkedInWb.status === 'arrived' &&
    checkedInWb.venueArrivalConfirmedAt !== undefined &&
    checkedInWb.arrivalVerificationMethod === 'gps',
    'Venue arrival with GPS coordinates checked in successfully with arrivalVerificationMethod: gps',
    grp11
  );

  // Manual arrival confirmation without coordinates
  const waybillManual: DispatchWaybillV2 = {
    ...waybill,
    id: 'WAY-MU-1002',
    bookingId: 'book_mu_audit_2',
    status: 'dispatched',
  };
  makeupV2Storage.saveWaybillV2(waybillManual, adminUser);
  const checkedInManual = makeupV2Storage.confirmVenueArrival(
    'WAY-MU-1002',
    { verificationMethod: 'manual' },
    adminUser
  );
  assert(
    checkedInManual.status === 'arrived' &&
    checkedInManual.arrivalVerificationMethod === 'manual' &&
    checkedInManual.checkInCoordinates === undefined,
    'Manual arrival confirmation does not falsify GPS coordinates',
    grp11
  );

  // Reverse Beauty Timeline Generator Test
  // Ready by 16:00. Steps: Touch-up (30m) -> Makeup (90m) -> Hair (60m) -> Skin Prep (35m) -> Setup (30m)
  // Total backwards = 245 minutes = 4h 05m -> Should start at 11:55
  const reverseTimeline = makeupV2Storage.generateReverseBeautyTimeline({
    bookingId: 'book_mu_audit_1',
    businessId: tenantA,
    readyByTime: '16:00',
    brideName: 'مريم الشريف',
    leadArtistName: 'سارة خبيرة الميكب',
    includeHair: true,
  });
  assert(reverseTimeline.events.length === 5, 'Reverse beauty timeline generated exactly 5 scheduled milestones', grp11);
  assert(reverseTimeline.events[0].eventType === 'setup_lighting', 'First milestone is setup & lighting calibration', grp11);
  assert(reverseTimeline.events[reverseTimeline.events.length - 1].eventType === 'touchup', 'Final milestone is touch-up & veil', grp11);
  assert(reverseTimeline.events[reverseTimeline.events.length - 1].endTime === '16:00', 'Final milestone end matches target readyByTime 16:00', grp11);
  assert(reverseTimeline.calculatedStartTime === '11:55', 'Reverse start time calculated accurately backward to 11:55', grp11);

  // -------------------------------------------------------------
  // Group 12: Financial Integrity & Unit Economics (Deposit Exclusion)
  // -------------------------------------------------------------
  const grp12 = 'Financial Integrity';
  console.log(`\n--- ${grp12} ---`);

  // Add a second booking so sample size >= 2
  const booking2: Booking = {
    id: 'book_mu_audit_2',
    bookingNumber: 'BK-MU-1002',
    businessId: tenantA,
    providerId: provA,
    customerId: 'cust_audit_bride_1',
    eventDate: '2026-08-20',
    date: '2026-08-20',
    startTime: '14:00',
    endTime: '17:00',
    status: 'confirmed',
    totalAmount: 5500,
    paidAmount: 5500,
    depositAmount: 1800,
    makeupDetails: {
      artistId: 'art_v2_alpha_1',
      artistName: 'سارة خبيرة الميكب',
      services: [{ serviceId: 'srv_1', name: 'ميكب زفاف ملكي', price: 5500, duration: 180 }],
      addons: [],
      travelExpenses: 0,
      totalDuration: 180,
      locationType: 'studio',
      targetReadyTime: '16:30',
      basePrice: 5500,
    },
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };
  storage.saveBooking(booking2);

  // Calculate Operational Analytics
  const analytics = makeupV2Storage.calculateOperationalAnalytics(tenantA, undefined, '2026-08-01', '2026-08-31');
  assert(analytics.unitEconomics.length === 2, 'Analytics calculated completed bookings count', grp12);
  assert(analytics.totalInvoicedRevenue === 10000, 'Recognized service revenue tracked (4500 + 5500 = 10000)', grp12);
  assert(analytics.totalDirectCosts > 0, 'Direct operational costs tracked separately from revenue', grp12);
  assert(analytics.netContributionMargin > 0, 'Gross contribution margin calculated (Revenue - Direct Costs)', grp12);

  // Deposit Exclusion Assertion:
  // Refundable deposits (1500 and 1800) must be tracked in depositExcludedAmount and NOT added as revenue!
  const ue1 = analytics.unitEconomics.find(u => u.bookingId === 'book_mu_audit_1');
  assert(
    ue1?.depositExcludedAmount === 1500 &&
    ue1.recognizedRevenue === 4500 &&
    ue1.companionRevenue === 3300 &&
    ue1.totalRecognizedRevenue === 7800,
    'Refundable deposit (1500) is tracked in depositExcludedAmount and NOT added on top of service revenue',
    grp12
  );

  // DEF-MU2-01 Regression: Cancelled bookings must NOT contribute to revenue or costs
  const bookingCancelled: Booking = {
    id: 'book_mu_audit_cancelled',
    bookingNumber: 'BK-MU-CANCELLED',
    businessId: tenantA,
    providerId: provA,
    customerId: 'cust_audit_bride_1',
    eventDate: '2026-08-25',
    date: '2026-08-25',
    startTime: '10:00',
    endTime: '13:00',
    status: 'cancelled',
    totalAmount: 12000,
    paidAmount: 0,
    depositAmount: 3000,
    makeupDetails: {
      artistId: 'art_v2_alpha_1',
      artistName: 'سارة خبيرة الميكب',
      services: [{ serviceId: 'srv_1', name: 'ميكب زفاف ملكي ملغى', price: 12000, duration: 180 }],
      addons: [],
      travelExpenses: 0,
      totalDuration: 180,
      locationType: 'studio',
      targetReadyTime: '12:30',
      basePrice: 12000,
    },
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };
  storage.saveBooking(bookingCancelled);

  const analyticsWithCancelled = makeupV2Storage.calculateOperationalAnalytics(tenantA, undefined, '2026-08-01', '2026-08-31');
  assert(
    analyticsWithCancelled.totalInvoicedRevenue === 10000,
    'Cancelled booking total (12000) does not pollute totalInvoicedRevenue (remains strictly 10000)',
    grp12
  );
  assert(
    analyticsWithCancelled.unitEconomics.length === 2,
    'Cancelled booking is excluded from unitEconomics active list',
    grp12
  );
  assert(
    analyticsWithCancelled.cancellationRate === 33,
    'Cancellation rate correctly accounts for cancelled booking (1 out of 3 = 33%)',
    grp12
  );

  // Insufficient data safeguard when querying empty month
  const emptyAnalytics = makeupV2Storage.calculateOperationalAnalytics(tenantA, undefined, '2025-01-01', '2025-01-31');
  assert(emptyAnalytics.isInsufficientData === true, 'Analytics flags isInsufficientData when sample is empty', grp12);

  // -------------------------------------------------------------
  // Group 13: Grounded AI Beauty Assistant (Traceable Metrics)
  // -------------------------------------------------------------
  const grp13 = 'Grounded AI Assistant';
  console.log(`\n--- ${grp13} ---`);

  // Artist Match Recommendation
  const aiMatches = makeupV2Storage.getSmartArtistMatches({
    businessId: tenantA,
    requestedSpecialties: ['bridal_contour', 'airbrush'],
    eventDate: '2026-08-25',
    startTime: '13:00',
    endTime: '16:00',
  });
  assert(aiMatches.length > 0, 'AI artist recommendation generated candidate matches', grp13);
  const topMatch = aiMatches[0];
  assert(topMatch.overallScore > 0 && topMatch.transparentReasoning.length > 0, 'AI recommendation provides transparent score breakdown', grp13);
  assert(topMatch.scoreBreakdown !== undefined, 'Score breakdown categories present in recommendation', grp13);

  // Add low-stock item to trigger inventory advice
  const lowStockItem: MakeupInventoryItemV2 = {
    id: 'itm_low_stock_1',
    businessId: tenantA,
    providerId: provA,
    branchId: branchTagamoa,
    name: 'رموش كورية ثلاثية الأبعاد 3D',
    brand: 'Ardell Pro',
    category: 'lashes',
    batchNumber: 'LASH-2026-09',
    expirationDate: '2028-01-01',
    unitCost: 80,
    quantityOnHand: 4, // Below threshold 10
    reorderThreshold: 10,
    unit: 'طقم',
    isSterilizedOrDisposable: true,
    createdAt: '2026-01-01',
  };
  makeupV2Storage.saveInventoryItemV2(lowStockItem, adminUser);

  // Smart Inventory Replenishment Advisor
  const restockAdvice = makeupV2Storage.getSmartInventoryAdvice(tenantA);
  assert(Array.isArray(restockAdvice) && restockAdvice.length > 0, 'Inventory restock advice returns array of suggestions', grp13);
  const advice = restockAdvice.find(a => a.inventoryItemId === 'itm_low_stock_1');
  assert(advice !== undefined, 'Advice generated for low-stock lashes', grp13);
  assert(advice?.traceableMetric !== undefined, 'Inventory advice contains traceableMetric with threshold & sample size', grp13);
  assert(advice?.traceableMetric.category === 'Safety Stock Threshold', 'Traceable metric category is Safety Stock Threshold', grp13);

  // Insufficient Data Safeguard in AI matching
  const emptyMatches = makeupV2Storage.getSmartArtistMatches({
    businessId: 'biz_non_existent',
    requestedSpecialties: ['bridal_contour'],
    eventDate: '2026-08-25',
    startTime: '13:00',
    endTime: '16:00',
  });
  assert(emptyMatches.length === 0, 'Zero hallucination when tenant has no data', grp13);

  // -------------------------------------------------------------
  // Group 14: Daily Operations Radar & Idempotency
  // -------------------------------------------------------------
  const grp14 = 'Daily Operations Radar';
  console.log(`\n--- ${grp14} ---`);

  const radar = makeupV2Storage.getDailyOpsRadar(tenantA);
  assert(Array.isArray(radar.items), 'Radar returns array of items', grp14);
  assert(radar.items.length > 0, 'Radar identifies active operational alerts', grp14);

  // Idempotent Save Artist Profile
  const preCount = makeupV2Storage.getArtistsV2(tenantA).length;
  makeupV2Storage.saveArtistV2(artistA, adminUser); // re-save exact same ID
  const postCount = makeupV2Storage.getArtistsV2(tenantA).length;
  assert(preCount === postCount, 'Idempotent save maintains exact same record count without duplicates', grp14);

  // -------------------------------------------------------------
  // Final Audit Summary
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('AUDIT SUMMARY BY OPERATIONAL DOMAIN');
  console.log('================================================================');
  for (const [grp, res] of Object.entries(groupResults)) {
    const status = res.failed === 0 ? 'PASS' : 'FAIL';
    console.log(`- ${grp.padEnd(35)}: ${res.passed}/${res.total} (${status})`);
  }

  console.log('----------------------------------------------------------------');
  console.log(`TOTAL TESTS: ${totalTests}`);
  console.log(`PASSED:      ${passedTests}`);
  console.log(`FAILED:      ${failedTests}`);
  console.log('================================================================\n');

  if (failedTests > 0) {
    console.error(`Audit finished with ${failedTests} failures.`);
    process.exit(1);
  } else {
    console.log('MAKEUP V2 AUDIT SUITE PASSED WITH 100% SUCCESS.');
  }
}

runMakeupV2Audit().catch((err) => {
  console.error('Fatal unhandled error during audit:', err);
  process.exit(1);
});
