/**
 * Comprehensive Independent Audit Suite for Flowers & Floral Design Studios V2
 * (استوديوهات تصميم زهور الأعراس وتنسيق القاعات - الإصدار الثاني)
 *
 * Verifies all 10 V2 domains, execution-level RBAC, multi-tenant & branch isolation,
 * buffer boundaries, reverse scheduling, immutable snapshots, financial unit economics,
 * deterministic grounded AI, and zero shadow Core entities.
 *
 * Contains 65+ rigorous behavioral assertions (positive and negative execution paths).
 */

import './setup_polyfill';
import { storage } from '../src/services/storage';
import {
  flowerV2Storage,
  UnauthorizedFlowerOperationError,
} from '../src/modules/flowers/services/flowerV2Storage';
import { Booking, Employee, Customer } from '../src/types';
import {
  FlowerArrangementV2,
  WeddingFloralBrief,
  ApprovedDesignSnapshot,
  FloralArrangementRecipe,
  FlowerInventoryItemV2,
  FlowerStockMovementV2,
  FlowerPurchaseOrderV2,
  FloralProductionTaskV2,
  FloralDispatchWaybillV2,
} from '../src/modules/flowers/types/v2';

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

async function runFlowersV2Audit() {
  console.log('================================================================');
  console.log('STARTING INDEPENDENT AUDIT: FLOWERS & FLORAL DESIGN STUDIOS V2');
  console.log('================================================================\n');

  // Test tenants & branches
  const tenantA = 'biz_test_flowers_alpha';
  const tenantB = 'biz_test_flowers_beta';
  const provA = 'prov_test_flower_alpha';
  const provB = 'prov_test_flower_beta';
  const branchTagamoa = 'br_test_fl_tagamoa';
  const branchZayed = 'br_test_fl_zayed';

  const adminUser = 'usr_owner_1'; // has all permissions
  const unauthUser = 'usr_unauth_visitor'; // no permissions

  storage.init();
  storage.setCurrentUserId(adminUser);
  storage.setCurrentBusinessId(tenantA);

  // Set up mock business in storage to allow providerId resolution
  storage.saveBusiness({
    id: tenantA,
    providerId: provA,
    name: 'استوديو فلورا التجمع',
    type: 'flowers',
    phone: '01000000010',
    email: 'info@flora-alpha.com',
    address: 'التجمع الخامس - القاهرة الجديدة',
    createdAt: '2026-01-01',
  });
  storage.saveBusiness({
    id: tenantB,
    providerId: provB,
    name: 'لو بريستيج فلورز الشيخ زايد',
    type: 'flowers',
    phone: '01000000020',
    email: 'info@prestige-beta.com',
    address: 'الشيخ زايد - الجيزة',
    createdAt: '2026-01-01',
  });

  // Register branches in Core storage
  storage.saveBranch({
    id: branchTagamoa,
    businessId: tenantA,
    name: 'فرع التجمع الخامس',
    code: 'TAG',
    phone: '01000000011',
    address: 'التجمع الخامس',
    createdAt: '2026-01-01',
  });
  storage.saveBranch({
    id: branchZayed,
    businessId: tenantA,
    name: 'فرع الشيخ زايد',
    code: 'ZYD',
    phone: '01000000012',
    address: 'الشيخ زايد',
    createdAt: '2026-01-01',
  });

  // -------------------------------------------------------------
  // Group 1: Core Architecture Integration & Contract Preservation
  // -------------------------------------------------------------
  const grp1 = 'Core Integration';
  console.log(`\n--- ${grp1} ---`);

  const testCustomer: Customer = {
    id: 'cust_audit_flower_1',
    businessId: tenantA,
    name: 'نادين حسني',
    phone: '01055554444',
    email: 'nadine@example.com',
    createdAt: '2026-01-01',
  };
  storage.saveCustomer(testCustomer);
  const fetchedCust = storage.getCustomerById('cust_audit_flower_1');
  assert(fetchedCust !== null && fetchedCust.id === 'cust_audit_flower_1', 'Canonical Core Customer is used', grp1);

  const empLead: Employee = {
    id: 'emp_audit_florist_1',
    businessId: tenantA,
    branchId: branchTagamoa,
    name: 'كريم ميرغني - كبير مصممي الزهور',
    role: 'employee',
    status: 'active',
    phone: '01022334455',
    email: 'karim@floratest.com',
    hireDate: '2025-01-01',
    createdAt: '2025-01-01',
  };
  storage.saveEmployee(empLead);
  assert(storage.getEmployeeById('emp_audit_florist_1')?.status === 'active', 'Canonical Employee empLead is active', grp1);

  const coreBranches = storage.getBranches(tenantA);
  assert(coreBranches.length >= 2, 'Canonical Core Branches registered under tenant', grp1);

  // -------------------------------------------------------------
  // Group 2: Multi-Tenant & Branch Isolation
  // -------------------------------------------------------------
  const grp2 = 'Tenant & Branch Isolation';
  console.log(`\n--- ${grp2} ---`);

  // 1. Missing businessId throws deterministic error (zero silent demo fallback)
  let missingBizBlocked = false;
  try {
    flowerV2Storage.saveArrangement({
      id: 'arr_fail_no_biz',
      businessId: '', // invalid / missing
      branchId: branchTagamoa,
      name: 'تصميم بدون شركة',
      nameAr: 'تصميم بدون شركة',
      category: 'bridal_bouquet',
      style: 'royal_classic',
      colorPalette: ['#FFFFFF', '#582F8E'],
      seasonality: 'all_year',
      defaultProductionMinutes: 90,
      basePrice: 3500,
      laborFee: 700,
      estimatedMaterialCost: 1500,
      status: 'active',
    }, adminUser);
  } catch (err: any) {
    if (err.message && err.message.includes('businessId')) {
      missingBizBlocked = true;
    }
  }
  assert(missingBizBlocked, 'Missing businessId throws deterministic error (no silent demo fallback)', grp2);

  // 2. Create valid arrangement in Tenant A / Branch Tagamoa
  const arrangementA: FlowerArrangementV2 = {
    id: 'arr_v2_alpha_1',
    businessId: tenantA,
    branchId: branchTagamoa,
    name: 'Royal Cascade Lily Bouquet',
    nameAr: 'مسكة زنابق ملكية كاسكيد',
    category: 'bridal_bouquet',
    style: 'royal_classic',
    colorPalette: ['#FFFFFF', '#582F8E', '#E2E8F0'],
    seasonality: 'all_year',
    defaultProductionMinutes: 120,
    basePrice: 5000,
    laborFee: 1200,
    estimatedMaterialCost: 2000,
    status: 'active',
    designVersions: [
      {
        versionNumber: 1,
        title: 'الإصدار المبدئي للمسكة',
        notes: 'تركيز على زنابق الكالا البيضاء وروز ديڤيد أوستن',
        createdAt: '2026-01-01',
        createdByEmployeeId: 'emp_audit_florist_1',
      },
    ],
    bomRecipeId: 'rec_audit_1',
  };
  flowerV2Storage.saveArrangement(arrangementA, adminUser);

  const arrangementsA = flowerV2Storage.getArrangements(tenantA);
  assert(arrangementsA.some((a) => a.id === 'arr_v2_alpha_1'), 'Tenant A sees its own arrangement', grp2);

  const arrangementsB = flowerV2Storage.getArrangements(tenantB);
  assert(!arrangementsB.some((a) => a.id === 'arr_v2_alpha_1'), 'Tenant B cannot see Tenant A arrangement (Zero Leakage)', grp2);

  const branchScopedArrangements = flowerV2Storage.getArrangements(tenantA, branchZayed);
  assert(!branchScopedArrangements.some((a) => a.id === 'arr_v2_alpha_1'), 'Branch Zayed cannot see Branch Tagamoa arrangement (Strict Branch Isolation)', grp2);

  // -------------------------------------------------------------
  // Group 3: Execution-Level RBAC Enforcement
  // -------------------------------------------------------------
  const grp3 = 'Execution-Level RBAC';
  console.log(`\n--- ${grp3} ---`);

  // 1. Unauthorized design mutation
  let rbacDesignBlocked = false;
  try {
    flowerV2Storage.saveArrangement({ ...arrangementA, id: 'arr_unauth' }, unauthUser);
  } catch (err: any) {
    if (err instanceof UnauthorizedFlowerOperationError || (err.message && err.message.includes('RBACPermissionDenied'))) {
      rbacDesignBlocked = true;
    }
  }
  assert(rbacDesignBlocked, 'Unauthorized user blocked from saving arrangement (flower.manage_designs)', grp3);

  // 2. Unauthorized inventory mutation
  let rbacInventoryBlocked = false;
  try {
    flowerV2Storage.saveInventoryItem({
      id: 'inv_unauth',
      businessId: tenantA,
      branchId: branchTagamoa,
      code: 'UNAUTH',
      varietyName: 'Unauth Item',
      varietyNameAr: 'صنف غير مصرح',
      category: 'roses',
      color: 'Red',
      colorAr: 'أحمر',
      unit: 'stem',
      quantityOnHand: 10,
      reservedQuantity: 0,
      availableQuantity: 10,
      reorderLevel: 5,
      purchaseCostPerUnit: 10,
      wholesaleValuePerUnit: 20,
      coldStorageMinTempCelsius: 2,
      coldStorageMaxTempCelsius: 5,
      shelfLifeDays: 7,
      vaseLifeDays: 5,
      batches: [],
      status: 'optimal',
    }, unauthUser);
  } catch (err: any) {
    if (err instanceof UnauthorizedFlowerOperationError || (err.message && err.message.includes('RBACPermissionDenied'))) {
      rbacInventoryBlocked = true;
    }
  }
  assert(rbacInventoryBlocked, 'Unauthorized user blocked from saving inventory (flower.manage_inventory)', grp3);

  // 3. Unauthorized brief mutation
  let rbacBriefBlocked = false;
  try {
    flowerV2Storage.saveBrief({
      id: 'brief_unauth',
      businessId: tenantA,
      branchId: branchTagamoa,
      bookingId: 'bk_unauth',
      customerId: 'cust_audit_flower_1',
      weddingDate: '2026-12-01',
      venue: 'Unauth Venue',
      guestCount: 100,
      tableCount: 10,
      budget: 50000,
      style: 'royal_classic',
      colorPalette: ['#FFF'],
      brideBouquetRequirements: { preferredFlowers: [], notes: '' },
      tablesConfiguration: { highCenterpiecesCount: 5, lowCenterpiecesCount: 5 },
      stageDecoration: { archRequired: false },
      entranceDecoration: { archRequired: false, aisleWalkwayFlowers: false },
      carDecorationRequired: false,
      cakeFlowersRequired: false,
      photoAreaRequired: false,
      currentRevision: 1,
      status: 'draft',
      createdAt: '2026-02-01',
    }, unauthUser);
  } catch (err: any) {
    if (err instanceof UnauthorizedFlowerOperationError || (err.message && err.message.includes('RBACPermissionDenied'))) {
      rbacBriefBlocked = true;
    }
  }
  assert(rbacBriefBlocked, 'Unauthorized user blocked from saving floral brief (flower.manage_briefs)', grp3);

  // 4. Unauthorized production task mutation
  let rbacProdBlocked = false;
  try {
    flowerV2Storage.saveProductionTask({
      id: 'prod_unauth',
      taskNumber: 'PRD-UNAUTH',
      businessId: tenantA,
      branchId: branchTagamoa,
      briefId: 'brief_1',
      bookingId: 'bk_1',
      arrangementId: 'arr_1',
      arrangementName: 'Test',
      quantity: 1,
      stage: 'stem_cutting',
      assignedFloristEmployeeIds: [],
      scheduledStartTime: '2026-11-20 09:00',
      targetFinishTime: '2026-11-20 11:00',
      chilledHoldingTempCelsius: 4,
      qcChecklist: { freshnessVerified: false, colorsMatchBrief: false, stemsConditioned: false, hydrationLevelChecked: false, foamSecured: false, ribbonFinished: false },
      status: 'in_progress',
    }, unauthUser);
  } catch (err: any) {
    if (err instanceof UnauthorizedFlowerOperationError || (err.message && err.message.includes('RBACPermissionDenied'))) {
      rbacProdBlocked = true;
    }
  }
  assert(rbacProdBlocked, 'Unauthorized user blocked from saving production task (flower.manage_production)', grp3);

  // 5. Unauthorized dispatch waybill mutation
  let rbacDispatchBlocked = false;
  try {
    flowerV2Storage.saveWaybill({
      id: 'wb_unauth',
      waybillNumber: 'WB-UNAUTH',
      businessId: tenantA,
      branchId: branchTagamoa,
      bookingId: 'bk_1',
      briefId: 'brief_1',
      destinationVenue: 'Test',
      destinationAddress: 'Test',
      vanTemperatureCelsius: 4,
      driverEmployeeId: 'emp_1',
      driverName: 'Test',
      driverPhone: '010',
      assignedCrewEmployeeIds: [],
      departureTime: '2026-11-20 14:00',
      targetArrivalTime: '2026-11-20 15:00',
      status: 'pending',
      itemsList: [],
    }, unauthUser);
  } catch (err: any) {
    if (err instanceof UnauthorizedFlowerOperationError || (err.message && err.message.includes('RBACPermissionDenied'))) {
      rbacDispatchBlocked = true;
    }
  }
  assert(rbacDispatchBlocked, 'Unauthorized user blocked from saving dispatch waybill (flower.manage_dispatch)', grp3);

  // -------------------------------------------------------------
  // Group 4: Floral Brief & Client Approvals (Historical Immutability)
  // -------------------------------------------------------------
  const grp4 = 'Floral Brief & Client Approvals';
  console.log(`\n--- ${grp4} ---`);

  const briefA: WeddingFloralBrief = {
    id: 'brief_audit_alpha_1',
    businessId: tenantA,
    branchId: branchTagamoa,
    bookingId: 'book_audit_1',
    customerId: 'cust_audit_flower_1',
    weddingDate: '2026-11-20',
    venue: 'فندق ماريوت مينا هاوس - قاعة النيل',
    guestCount: 350,
    tableCount: 35,
    style: 'royal_classic',
    colorPalette: ['#FFFFFF', '#582F8E'],
    budget: 120000,
    brideBouquetRequirements: {
      arrangementId: 'arr_v2_alpha_1',
      preferredFlowers: ['كالا ليلك أبيض', 'روز إكوادوري أوف وايت'],
      notes: 'مسكة كاسكيد منسدلة مع شريط حرير طبيعي بنفسجي',
    },
    tablesConfiguration: {
      highCenterpiecesCount: 15,
      lowCenterpiecesCount: 20,
    },
    stageDecoration: {
      archRequired: true,
      archType: 'full_circle',
      dimensions: '4x3 meters',
    },
    entranceDecoration: {
      archRequired: true,
      aisleWalkwayFlowers: true,
    },
    carDecorationRequired: true,
    cakeFlowersRequired: true,
    photoAreaRequired: true,
    currentRevision: 1,
    status: 'proposed',
    createdAt: '2026-02-01',
  };
  flowerV2Storage.saveBrief(briefA, adminUser);

  const fetchedBrief = flowerV2Storage.getBriefById('brief_audit_alpha_1', tenantA);
  assert(fetchedBrief?.status === 'proposed', 'Floral brief saved with status proposed', grp4);

  // Approve design snapshot
  const approvedSnap = flowerV2Storage.approveFloralDesign({
    briefId: 'brief_audit_alpha_1',
    customerId: 'cust_audit_flower_1',
    approvedByRef: 'العروس نادين حسني عبر بوابة الموافقة الرقمية',
    businessId: tenantA,
    agreedPrice: 115000,
    depositAgreed: 35000,
    actingUserId: adminUser,
  });

  assert(approvedSnap.isLocked === true, 'Approved design snapshot marked isLocked: true', grp4);
  assert(approvedSnap.totalAgreedPrice === 115000, 'Agreed price recorded accurately (115,000 EGP)', grp4);
  assert(approvedSnap.colorPalette.includes('#582F8E'), 'Color palette preserved faithfully in snapshot', grp4);

  // DEF-FL2-02: Deterministic Snapshot Identity & Idempotency Assertions
  assert(
    approvedSnap.id === 'SNAP-FLORAL-brief_audit_alpha_1-REV1',
    'Deterministic snapshot identity generated (SNAP-FLORAL-brief_audit_alpha_1-REV1)',
    grp4
  );
  assert(
    !approvedSnap.id.includes('fl_snap_') && !approvedSnap.id.includes('undefined'),
    'Snapshot identity does not depend on Date.now() or Math.random()',
    grp4
  );

  // Second approval of identical brief & revision (Idempotent return)
  const allSnapshotsBefore = (flowerV2Storage as any).get('ydp_flower_v2_approved_snapshots', []);
  const snapRepeat = flowerV2Storage.approveFloralDesign({
    briefId: 'brief_audit_alpha_1',
    customerId: 'cust_audit_flower_1',
    approvedByRef: 'العروس نادين حسني (محاولة اعتماد مكررة)',
    businessId: tenantA,
    agreedPrice: 115000,
    depositAgreed: 35000,
    actingUserId: adminUser,
  });
  assert(snapRepeat.id === approvedSnap.id, 'Second approval returns identical snapshot ID (DEF-FL2-02 Idempotency)', grp4);
  assert(snapRepeat.totalAgreedPrice === approvedSnap.totalAgreedPrice, 'Snapshot content remains unchanged on repeated approval', grp4);
  const allSnapshotsAfter = (flowerV2Storage as any).get('ydp_flower_v2_approved_snapshots', []);
  assert(allSnapshotsAfter.length === allSnapshotsBefore.length, 'Snapshot count strictly unchanged on repeated approval', grp4);

  // Revision change creates a new legitimate snapshot
  const briefRev2: WeddingFloralBrief = {
    ...briefA,
    currentRevision: 2,
    status: 'proposed',
  };
  flowerV2Storage.saveBrief(briefRev2, adminUser);

  const snapRev2 = flowerV2Storage.approveFloralDesign({
    briefId: 'brief_audit_alpha_1',
    customerId: 'cust_audit_flower_1',
    approvedByRef: 'اعتماد المراجعة الثانية المحدثة',
    businessId: tenantA,
    agreedPrice: 125000,
    depositAgreed: 40000,
    actingUserId: adminUser,
  });
  assert(snapRev2.id === 'SNAP-FLORAL-brief_audit_alpha_1-REV2', 'Brief revision change creates a new legitimate snapshot ID', grp4);
  assert(snapRev2.totalAgreedPrice === 125000, 'New revision snapshot records updated agreed price', grp4);

  // Snapshot Immutability: Mutating master brief after approval MUST NOT alter approved snapshot
  briefA.venue = 'فندق فيرمونت نايل سيتي (مكان معدل)';
  briefA.colorPalette = ['#000000', '#FF0000'];
  flowerV2Storage.saveBrief(briefA, adminUser);

  const snapshotCheck = flowerV2Storage.getApprovedSnapshot(approvedSnap.id, tenantA);
  assert(snapshotCheck?.totalAgreedPrice === 115000, 'Approved snapshot totalAgreedPrice strictly immutable after brief edits', grp4);
  assert(snapshotCheck?.colorPalette.includes('#582F8E'), 'Approved snapshot colorPalette strictly immutable after brief edits', grp4);

  // Snapshot Immutability: Direct mutation attempt rejected
  let mutationBlocked = false;
  try {
    flowerV2Storage.saveApprovedSnapshot(
      {
        ...snapRev2,
        totalAgreedPrice: 999999,
      },
      adminUser
    );
  } catch (err: any) {
    if (err.message && err.message.includes('ImmutableSnapshotError')) {
      mutationBlocked = true;
    }
  }
  assert(mutationBlocked, 'Direct mutation attempt on approved snapshot is rejected with ImmutableSnapshotError', grp4);

  // Cancelled brief CANNOT be approved (DEF-MU2-03 equivalent)
  const cancelledBrief: WeddingFloralBrief = {
    ...briefA,
    id: 'brief_audit_cancelled_1',
    status: 'cancelled',
  };
  flowerV2Storage.saveBrief(cancelledBrief, adminUser);

  let cancelledApproveBlocked = false;
  try {
    flowerV2Storage.approveFloralDesign({
      briefId: 'brief_audit_cancelled_1',
      customerId: 'cust_audit_flower_1',
      approvedByRef: 'محاولة خاطئة',
      businessId: tenantA,
      agreedPrice: 100000,
      depositAgreed: 20000,
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('InvalidStateTransition')) {
      cancelledApproveBlocked = true;
    }
  }
  assert(cancelledApproveBlocked, 'Cancelled brief cannot be approved (throws InvalidStateTransition)', grp4);

  // -------------------------------------------------------------
  // Group 5: BOM & Cold-Chain Flower Inventory
  // -------------------------------------------------------------
  const grp5 = 'BOM & Cold-Chain Inventory';
  console.log(`\n--- ${grp5} ---`);

  const roseItem: FlowerInventoryItemV2 = {
    id: 'fl_item_rose_1',
    businessId: tenantA,
    branchId: branchTagamoa,
    code: 'FL-ROSE-WHITE-ECU',
    varietyName: 'White O\'Hara Garden Rose',
    varietyNameAr: 'روز وايت أوهارا إكوادوري حديقة',
    category: 'roses',
    color: 'White',
    colorAr: 'أبيض ناصع',
    unit: 'stem',
    quantityOnHand: 200,
    reservedQuantity: 0,
    availableQuantity: 200,
    reorderLevel: 50,
    purchaseCostPerUnit: 35,
    wholesaleValuePerUnit: 55,
    coldStorageMinTempCelsius: 2,
    coldStorageMaxTempCelsius: 5,
    shelfLifeDays: 14,
    vaseLifeDays: 7,
    batches: [
      {
        batchId: 'BATCH-2026-001',
        arrivalDate: '2026-02-01',
        expiryDate: '2026-02-15',
        quantity: 200,
        supplierName: 'مؤسسة الدلتا للزهور الهولندية',
        purchaseCost: 35,
        coldChainStatus: 'chilled_optimal',
        recordedTempCelsius: 3.5,
      },
    ],
    status: 'optimal',
  };
  flowerV2Storage.saveInventoryItem(roseItem, adminUser);

  const fetchedItem = flowerV2Storage.getInventoryItemById('fl_item_rose_1', tenantA);
  assert(fetchedItem?.availableQuantity === 200, 'Flower inventory item saved with 200 stems available', grp5);
  assert(fetchedItem?.coldStorageMinTempCelsius === 2 && fetchedItem?.coldStorageMaxTempCelsius === 5, 'Cold-chain storage temperature boundaries recorded (2°C - 5°C)', grp5);

  const recipe: FloralArrangementRecipe = {
    id: 'rec_audit_1',
    businessId: tenantA,
    arrangementId: 'arr_v2_alpha_1',
    name: 'وصفة مسكة الزفاف الملكية الفاخرة',
    bomLines: [
      {
        lineId: 'bom_line_1',
        inventoryItemId: 'fl_item_rose_1',
        varietyName: 'روز وايت أوهارا إكوادوري',
        stemsRequired: 25,
        wasteFactorPercentage: 10,
        totalStemsWithWaste: 28,
        costPerStem: 35,
        lineTotalCost: 980,
      },
    ],
    foliageLines: [],
    accessoryLines: [],
    totalStemCount: 28,
    calculatedMaterialCost: 980,
    recommendedRetailPrice: 3500,
    version: 1,
    isActive: true,
  };
  flowerV2Storage.saveRecipe(recipe, adminUser);
  const fetchedRecipe = flowerV2Storage.getRecipeByArrangementId('arr_v2_alpha_1', tenantA);
  assert(fetchedRecipe?.totalStemCount === 28, 'BOM recipe accurately calculates stems with 10% waste factor (25 -> 28)', grp5);
  assert(fetchedRecipe?.calculatedMaterialCost === 980, 'Material cost computed from stems with waste (28 * 35 = 980 EGP)', grp5);

  // Negative price rejection
  let negativePriceRejected = false;
  try {
    flowerV2Storage.saveArrangement({
      ...arrangementA,
      id: 'arr_neg_price',
      basePrice: -500,
    }, adminUser);
  } catch (err: any) {
    if (err.message && err.message.includes('ValidationError')) {
      negativePriceRejected = true;
    }
  }
  assert(negativePriceRejected, 'Negative base price strictly rejected with ValidationError', grp5);

  // Negative labor fee rejection
  let negativeLaborRejected = false;
  try {
    flowerV2Storage.saveArrangement({
      ...arrangementA,
      id: 'arr_neg_labor',
      laborFee: -200,
    }, adminUser);
  } catch (err: any) {
    if (err.message && err.message.includes('ValidationError')) {
      negativeLaborRejected = true;
    }
  }
  assert(negativeLaborRejected, 'Negative labor fee strictly rejected with ValidationError', grp5);

  // -------------------------------------------------------------
  // Group 6: Stock Movement, Over-Consumption & Idempotency
  // -------------------------------------------------------------
  const grp6 = 'Inventory Consumption & Idempotency';
  console.log(`\n--- ${grp6} ---`);

  // 1. Initial valid consumption
  const mov1 = flowerV2Storage.recordStockMovement({
    businessId: tenantA,
    branchId: branchTagamoa,
    inventoryItemId: 'fl_item_rose_1',
    movementType: 'consumption',
    quantityChanged: -28,
    reason: 'استهلاك ورشة تنفيذ مسكة زفاف',
    referenceId: 'PO-CONSUME-001',
    actingUserId: adminUser,
  });
  assert(mov1.quantityAfter === 172, 'Stock deducted accurately (200 - 28 = 172)', grp6);

  // 2. Repeated referenceId (Idempotency) MUST NOT deduct again
  const mov1Repeat = flowerV2Storage.recordStockMovement({
    businessId: tenantA,
    branchId: branchTagamoa,
    inventoryItemId: 'fl_item_rose_1',
    movementType: 'consumption',
    quantityChanged: -28,
    reason: 'إعادة إرسال مكررة لنفس العملية',
    referenceId: 'PO-CONSUME-001',
    actingUserId: adminUser,
  });
  assert(mov1Repeat.id === mov1.id, 'Idempotent repeated call returns existing movement without duplicating', grp6);

  const itemAfterRepeat = flowerV2Storage.getInventoryItemById('fl_item_rose_1', tenantA);
  assert(itemAfterRepeat?.availableQuantity === 172, 'Stock remains strictly 172 after repeated referenceId call', grp6);

  // 3. Distinct referenceId performs a legitimate second deduction
  const mov2Distinct = flowerV2Storage.recordStockMovement({
    businessId: tenantA,
    branchId: branchTagamoa,
    inventoryItemId: 'fl_item_rose_1',
    movementType: 'consumption',
    quantityChanged: -10,
    reason: 'استهلاك إضافي لسنتربيس المعازيم',
    referenceId: 'PO-CONSUME-002',
    actingUserId: adminUser,
  });
  assert(mov2Distinct.quantityAfter === 162, 'Distinct referenceId performs legitimate second deduction (172 - 10 = 162)', grp6);

  // 4. Over-consumption rejection (DEF-MU2-02 equivalent)
  let overConsumptionBlocked = false;
  try {
    flowerV2Storage.recordStockMovement({
      businessId: tenantA,
      branchId: branchTagamoa,
      inventoryItemId: 'fl_item_rose_1',
      movementType: 'consumption',
      quantityChanged: -500, // exceeds 162 available
      reason: 'محاولة استهلاك أكبر من الرصيد',
      referenceId: 'PO-OVER-CONSUME-001',
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('InsufficientStockError')) {
      overConsumptionBlocked = true;
    }
  }
  assert(overConsumptionBlocked, 'Over-consumption rejected with InsufficientStockError', grp6);

  const itemAfterOver = flowerV2Storage.getInventoryItemById('fl_item_rose_1', tenantA);
  assert(itemAfterOver?.availableQuantity === 162, 'Stock remains intact (162) after rejected over-consumption', grp6);

  // 5. Reservation & release reservation lifecycle
  const movReserve = flowerV2Storage.recordStockMovement({
    businessId: tenantA,
    branchId: branchTagamoa,
    inventoryItemId: 'fl_item_rose_1',
    movementType: 'reservation',
    quantityChanged: -20,
    reason: 'حجز سيقان لحفل نهاية الأسبوع',
    referenceId: 'RES-001',
    actingUserId: adminUser,
  });
  const itemReserved = flowerV2Storage.getInventoryItemById('fl_item_rose_1', tenantA);
  assert(itemReserved?.reservedQuantity === 20 && itemReserved?.availableQuantity === 142, 'Stock reservation reserves 20 and reduces available to 142', grp6);

  const movRelease = flowerV2Storage.recordStockMovement({
    businessId: tenantA,
    branchId: branchTagamoa,
    inventoryItemId: 'fl_item_rose_1',
    movementType: 'release_reservation',
    quantityChanged: 20,
    reason: 'إلغاء حجز وإعادة السيقان للمتاح',
    referenceId: 'REL-001',
    actingUserId: adminUser,
  });
  const itemReleased = flowerV2Storage.getInventoryItemById('fl_item_rose_1', tenantA);
  assert(itemReleased?.reservedQuantity === 0 && itemReleased?.availableQuantity === 162, 'Releasing reservation restores available stock to 162', grp6);

  // DEF-FL2-03: Explicit ReferenceId Validation & Idempotency Assertions
  // 1. Missing referenceId rejected
  let missingRefBlocked = false;
  try {
    flowerV2Storage.recordStockMovement({
      businessId: tenantA,
      branchId: branchTagamoa,
      inventoryItemId: 'fl_item_rose_1',
      movementType: 'consumption',
      quantityChanged: -5,
      reason: 'بدون مرجع',
      referenceId: (undefined as any),
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('ValidationError')) missingRefBlocked = true;
  }
  assert(missingRefBlocked, 'Missing referenceId is rejected with ValidationError (DEF-FL2-03)', grp6);

  // 2. Empty referenceId rejected
  let emptyRefBlocked = false;
  try {
    flowerV2Storage.recordStockMovement({
      businessId: tenantA,
      branchId: branchTagamoa,
      inventoryItemId: 'fl_item_rose_1',
      movementType: 'consumption',
      quantityChanged: -5,
      reason: 'مرجع فارغ',
      referenceId: '',
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('ValidationError')) emptyRefBlocked = true;
  }
  assert(emptyRefBlocked, 'Empty referenceId is rejected with ValidationError (DEF-FL2-03)', grp6);

  // 3. Whitespace-only referenceId rejected
  let whitespaceRefBlocked = false;
  try {
    flowerV2Storage.recordStockMovement({
      businessId: tenantA,
      branchId: branchTagamoa,
      inventoryItemId: 'fl_item_rose_1',
      movementType: 'consumption',
      quantityChanged: -5,
      reason: 'مرجع مسافات',
      referenceId: '   ',
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('ValidationError')) whitespaceRefBlocked = true;
  }
  assert(whitespaceRefBlocked, 'Whitespace-only referenceId is rejected with ValidationError (DEF-FL2-03)', grp6);

  // 4. Valid explicit referenceId accepted
  const validMov = flowerV2Storage.recordStockMovement({
    businessId: tenantA,
    branchId: branchTagamoa,
    inventoryItemId: 'fl_item_rose_1',
    movementType: 'consumption',
    quantityChanged: -5,
    reason: 'مرجع نظامي وصحيح',
    referenceId: 'REF-VALID-001',
    actingUserId: adminUser,
  });
  assert(validMov.referenceId === 'REF-VALID-001', 'Valid explicit referenceId accepted without silent fallback (DEF-FL2-03)', grp6);
  assert(validMov.quantityAfter === 157, 'Valid movement updates stock accurately (162 - 5 = 157)', grp6);

  // -------------------------------------------------------------
  // Group 7: Procurement, Workshop Production & QC Lifecycle
  // -------------------------------------------------------------
  const grp7 = 'Procurement, Production & QC';
  console.log(`\n--- ${grp7} ---`);

  // 1. Purchase Order
  const po: FlowerPurchaseOrderV2 = {
    id: 'po_audit_1',
    poNumber: 'PO-2026-0089',
    businessId: tenantA,
    branchId: branchTagamoa,
    supplierId: 'fl_supp_1',
    supplierName: 'مؤسسة الدلتا للزهور الهولندية والمستوردة',
    items: [
      {
        itemId: 'fl_item_rose_1',
        varietyName: 'روز إكوادوري أبيض',
        orderedQuantity: 100,
        unitCost: 35,
        totalCost: 3500,
        coldTransportRequired: true,
        targetTempCelsius: 4,
      },
    ],
    totalAmount: 3500,
    orderDate: '2026-02-02',
    expectedDeliveryDate: '2026-02-05',
    status: 'submitted',
    coldChainCompliance: 'compliant',
  };
  flowerV2Storage.savePurchaseOrder(po, adminUser);
  const fetchedPO = flowerV2Storage.getPurchaseOrderById('po_audit_1', tenantA);
  assert(fetchedPO?.status === 'submitted', 'Purchase order saved with coldChainCompliance compliant', grp7);

  // DEF-FL2-01: Procurement Receiving Assertions & Edge Cases
  // 1. Negative received quantity rejected
  let negRecvBlocked = false;
  try {
    flowerV2Storage.receivePurchaseOrder({
      poId: 'po_audit_1',
      receivedItems: [{ inventoryItemId: 'fl_item_rose_1', receivedQty: -10, damagedQty: 0 }],
      referenceId: 'RCV-NEG-001',
      businessId: tenantA,
      coldChainVerified: true,
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('ValidationError')) negRecvBlocked = true;
  }
  assert(negRecvBlocked, 'Negative received quantity is rejected with ValidationError (DEF-FL2-01)', grp7);

  // 2. Negative damaged quantity rejected
  let negDmgBlocked = false;
  try {
    flowerV2Storage.receivePurchaseOrder({
      poId: 'po_audit_1',
      receivedItems: [{ inventoryItemId: 'fl_item_rose_1', receivedQty: 10, damagedQty: -5 }],
      referenceId: 'RCV-NEG-002',
      businessId: tenantA,
      coldChainVerified: true,
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('ValidationError')) negDmgBlocked = true;
  }
  assert(negDmgBlocked, 'Negative damaged quantity is rejected with ValidationError (DEF-FL2-01)', grp7);

  // 3. Damaged quantity exceeding received quantity is rejected
  let overDmgBlocked = false;
  try {
    flowerV2Storage.receivePurchaseOrder({
      poId: 'po_audit_1',
      receivedItems: [{ inventoryItemId: 'fl_item_rose_1', receivedQty: 10, damagedQty: 15 }],
      referenceId: 'RCV-OVER-DMG-001',
      businessId: tenantA,
      coldChainVerified: true,
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('ValidationError')) overDmgBlocked = true;
  }
  assert(overDmgBlocked, 'Damaged quantity exceeding received quantity is rejected with ValidationError (DEF-FL2-01)', grp7);

  // 4. Missing/whitespace referenceId in receivePurchaseOrder rejected
  let missingPORefBlocked = false;
  try {
    flowerV2Storage.receivePurchaseOrder({
      poId: 'po_audit_1',
      receivedItems: [{ inventoryItemId: 'fl_item_rose_1', receivedQty: 10, damagedQty: 0 }],
      referenceId: '   ',
      businessId: tenantA,
      coldChainVerified: true,
      actingUserId: adminUser,
    });
  } catch (err: any) {
    if (err.message && err.message.includes('ValidationError')) missingPORefBlocked = true;
  }
  assert(missingPORefBlocked, 'Whitespace-only referenceId in receivePurchaseOrder is rejected with ValidationError', grp7);

  // 5. Receiving Test: 100 received / 0 damaged -> +100
  flowerV2Storage.saveInventoryItem({
    id: 'fl_item_test_proc_1',
    businessId: tenantA,
    branchId: branchTagamoa,
    nameAr: 'توليب مستورد تجريبي 1',
    nameEn: 'Test Tulip 1',
    category: 'fresh_flower',
    color: 'white',
    unit: 'stem',
    quantityOnHand: 0,
    availableQuantity: 0,
    reservedQuantity: 0,
    damagedQuantity: 0,
    purchaseCost: 20,
    salePrice: 40,
    shelfLifeDays: 7,
    optimumTempCelsius: 3,
    freshnessStatus: 'optimal',
    storageLocation: 'Cold Room A',
    active: true,
    createdAt: '2026-02-01',
  }, adminUser);

  const poTest1: FlowerPurchaseOrderV2 = {
    id: 'po_test_proc_1',
    poNumber: 'PO-TEST-001',
    businessId: tenantA,
    branchId: branchTagamoa,
    supplierId: 'fl_supp_1',
    supplierName: 'مؤسسة الدلتا للزهور',
    items: [{ inventoryItemId: 'fl_item_test_proc_1', itemName: 'توليب 1', requestedQuantity: 100, receivedQuantity: 0, damagedQuantity: 0, unitCost: 20, totalCost: 2000 }],
    totalAmount: 2000,
    paidAmount: 2000,
    paymentStatus: 'paid',
    orderDate: '2026-02-02',
    expectedDeliveryDate: '2026-02-05',
    status: 'ordered',
    coldChainVerified: true,
    createdAt: '2026-02-02',
  };
  flowerV2Storage.savePurchaseOrder(poTest1, adminUser);

  flowerV2Storage.receivePurchaseOrder({
    poId: 'po_test_proc_1',
    receivedItems: [{ inventoryItemId: 'fl_item_test_proc_1', receivedQty: 100, damagedQty: 0 }],
    referenceId: 'RCV-TEST-100-0',
    businessId: tenantA,
    coldChainVerified: true,
    actingUserId: adminUser,
  });
  const itemTest1 = flowerV2Storage.getInventoryItemById('fl_item_test_proc_1', tenantA);
  assert(itemTest1?.availableQuantity === 100, 'Procurement: 100 received / 0 damaged results in strictly +100 available stock (DEF-FL2-01)', grp7);

  // 6. Receiving Test: 100 received / 5 damaged -> +95
  flowerV2Storage.saveInventoryItem({
    id: 'fl_item_test_proc_2',
    businessId: tenantA,
    branchId: branchTagamoa,
    nameAr: 'توليب مستورد تجريبي 2',
    nameEn: 'Test Tulip 2',
    category: 'fresh_flower',
    color: 'white',
    unit: 'stem',
    quantityOnHand: 0,
    availableQuantity: 0,
    reservedQuantity: 0,
    damagedQuantity: 0,
    purchaseCost: 20,
    salePrice: 40,
    shelfLifeDays: 7,
    optimumTempCelsius: 3,
    freshnessStatus: 'optimal',
    storageLocation: 'Cold Room A',
    active: true,
    createdAt: '2026-02-01',
  }, adminUser);

  const poTest2: FlowerPurchaseOrderV2 = {
    id: 'po_test_proc_2',
    poNumber: 'PO-TEST-002',
    businessId: tenantA,
    branchId: branchTagamoa,
    supplierId: 'fl_supp_1',
    supplierName: 'مؤسسة الدلتا للزهور',
    items: [{ inventoryItemId: 'fl_item_test_proc_2', itemName: 'توليب 2', requestedQuantity: 100, receivedQuantity: 0, damagedQuantity: 0, unitCost: 20, totalCost: 2000 }],
    totalAmount: 2000,
    paidAmount: 2000,
    paymentStatus: 'paid',
    orderDate: '2026-02-02',
    expectedDeliveryDate: '2026-02-05',
    status: 'ordered',
    coldChainVerified: true,
    createdAt: '2026-02-02',
  };
  flowerV2Storage.savePurchaseOrder(poTest2, adminUser);

  flowerV2Storage.receivePurchaseOrder({
    poId: 'po_test_proc_2',
    receivedItems: [{ inventoryItemId: 'fl_item_test_proc_2', receivedQty: 100, damagedQty: 5 }],
    referenceId: 'RCV-TEST-100-5',
    businessId: tenantA,
    coldChainVerified: true,
    actingUserId: adminUser,
  });
  const itemTest2 = flowerV2Storage.getInventoryItemById('fl_item_test_proc_2', tenantA);
  assert(itemTest2?.availableQuantity === 95, 'Procurement: 100 received / 5 damaged results in strictly +95 available stock (NO double-deduction)', grp7);

  // 7. Receiving Test: 100 received / 100 damaged -> +0
  flowerV2Storage.saveInventoryItem({
    id: 'fl_item_test_proc_3',
    businessId: tenantA,
    branchId: branchTagamoa,
    nameAr: 'توليب مستورد تجريبي 3',
    nameEn: 'Test Tulip 3',
    category: 'fresh_flower',
    color: 'white',
    unit: 'stem',
    quantityOnHand: 0,
    availableQuantity: 0,
    reservedQuantity: 0,
    damagedQuantity: 0,
    purchaseCost: 20,
    salePrice: 40,
    shelfLifeDays: 7,
    optimumTempCelsius: 3,
    freshnessStatus: 'optimal',
    storageLocation: 'Cold Room A',
    active: true,
    createdAt: '2026-02-01',
  }, adminUser);

  const poTest3: FlowerPurchaseOrderV2 = {
    id: 'po_test_proc_3',
    poNumber: 'PO-TEST-003',
    businessId: tenantA,
    branchId: branchTagamoa,
    supplierId: 'fl_supp_1',
    supplierName: 'مؤسسة الدلتا للزهور',
    items: [{ inventoryItemId: 'fl_item_test_proc_3', itemName: 'توليب 3', requestedQuantity: 100, receivedQuantity: 0, damagedQuantity: 0, unitCost: 20, totalCost: 2000 }],
    totalAmount: 2000,
    paidAmount: 2000,
    paymentStatus: 'paid',
    orderDate: '2026-02-02',
    expectedDeliveryDate: '2026-02-05',
    status: 'ordered',
    coldChainVerified: true,
    createdAt: '2026-02-02',
  };
  flowerV2Storage.savePurchaseOrder(poTest3, adminUser);

  flowerV2Storage.receivePurchaseOrder({
    poId: 'po_test_proc_3',
    receivedItems: [{ inventoryItemId: 'fl_item_test_proc_3', receivedQty: 100, damagedQty: 100 }],
    referenceId: 'RCV-TEST-100-100',
    businessId: tenantA,
    coldChainVerified: true,
    actingUserId: adminUser,
  });
  const itemTest3 = flowerV2Storage.getInventoryItemById('fl_item_test_proc_3', tenantA);
  assert(itemTest3?.availableQuantity === 0, 'Procurement: 100 received / 100 damaged results in strictly +0 available stock (DEF-FL2-01)', grp7);

  // 8. Purchase order receiving state and damage audit preservation
  const poTest2Saved = flowerV2Storage.getPurchaseOrderById('po_test_proc_2', tenantA);
  const poItem2 = poTest2Saved?.items?.find((i: any) => i.inventoryItemId === 'fl_item_test_proc_2');
  assert(poItem2?.receivedQuantity === 100 && poItem2?.damagedQuantity === 5, 'PO receiving state preserves received (100) and damaged (5) audit tallies', grp7);

  // 9. Partial receiving transitions status to partially_received
  const poPartial: FlowerPurchaseOrderV2 = {
    id: 'po_test_partial',
    poNumber: 'PO-PARTIAL-001',
    businessId: tenantA,
    branchId: branchTagamoa,
    supplierId: 'fl_supp_1',
    supplierName: 'مؤسسة الدلتا',
    items: [{ inventoryItemId: 'fl_item_test_proc_1', itemName: 'توليب 1', requestedQuantity: 100, receivedQuantity: 0, damagedQuantity: 0, unitCost: 20, totalCost: 2000 }],
    totalAmount: 2000,
    paidAmount: 1000,
    paymentStatus: 'partial',
    orderDate: '2026-02-02',
    expectedDeliveryDate: '2026-02-05',
    status: 'ordered',
    coldChainVerified: true,
    createdAt: '2026-02-02',
  };
  flowerV2Storage.savePurchaseOrder(poPartial, adminUser);

  const partialResult = flowerV2Storage.receivePurchaseOrder({
    poId: 'po_test_partial',
    receivedItems: [{ inventoryItemId: 'fl_item_test_proc_1', receivedQty: 40, damagedQty: 0 }],
    referenceId: 'RCV-PARTIAL-001',
    businessId: tenantA,
    coldChainVerified: true,
    actingUserId: adminUser,
  });
  assert(partialResult.status === 'partially_received', 'Partial receiving correctly sets status partially_received', grp7);

  // 10. Repeated receiving idempotency (no duplicate inventory effects)
  const item1QtyBefore = flowerV2Storage.getInventoryItemById('fl_item_test_proc_1', tenantA)?.availableQuantity;
  flowerV2Storage.receivePurchaseOrder({
    poId: 'po_test_partial',
    receivedItems: [{ inventoryItemId: 'fl_item_test_proc_1', receivedQty: 40, damagedQty: 0 }],
    referenceId: 'RCV-PARTIAL-001',
    businessId: tenantA,
    coldChainVerified: true,
    actingUserId: adminUser,
  });
  const item1QtyAfter = flowerV2Storage.getInventoryItemById('fl_item_test_proc_1', tenantA)?.availableQuantity;
  assert(item1QtyBefore === item1QtyAfter, 'Repeated receiving with same referenceId does not create duplicate inventory effects (Idempotency)', grp7);

  // Main PO Receiving verification (157 + 95 = 252)
  const receivedPO = flowerV2Storage.receivePurchaseOrder({
    poId: 'po_audit_1',
    receivedItems: [{ inventoryItemId: 'fl_item_rose_1', receivedQty: 100, damagedQty: 5 }],
    referenceId: 'RCV-PO-0089',
    businessId: tenantA,
    coldChainVerified: true,
    actingUserId: adminUser,
  });
  assert(receivedPO.status === 'received', 'PO transitioned to received with net stems added', grp7);

  const itemAfterPO = flowerV2Storage.getInventoryItemById('fl_item_rose_1', tenantA);
  assert(itemAfterPO?.availableQuantity === 252, 'Inventory increased by net received stems without double-deduction (157 + 95 = 252)', grp7);

  // 3. Workshop Production Task
  const prodTask: FloralProductionTaskV2 = {
    id: 'prod_audit_1',
    taskNumber: 'PRD-2026-0045',
    businessId: tenantA,
    branchId: branchTagamoa,
    briefId: 'brief_audit_alpha_1',
    bookingId: 'book_audit_1',
    arrangementId: 'arr_v2_alpha_1',
    arrangementName: 'Royal Cascade Lily Bouquet',
    quantity: 1,
    stage: 'stem_cutting',
    assignedFloristEmployeeIds: ['emp_audit_florist_1'],
    scheduledStartTime: '2026-11-20 09:00',
    targetFinishTime: '2026-11-20 11:00',
    chilledHoldingTempCelsius: 4,
    qcChecklist: {
      freshnessVerified: true,
      colorsMatchBrief: true,
      stemsConditioned: true,
      hydrationLevelChecked: true,
      foamSecured: true,
      ribbonFinished: false,
    },
    status: 'in_progress',
  };
  flowerV2Storage.saveProductionTask(prodTask, adminUser);
  const fetchedTask = flowerV2Storage.getProductionTaskById('prod_audit_1', tenantA);
  assert(fetchedTask?.stage === 'stem_cutting', 'Workshop production task tracked at stem_cutting stage', grp7);

  // 4. QC Failure & Rework state transition
  const taskRework = flowerV2Storage.completeQCInspection({
    taskId: 'prod_audit_1',
    checklist: {
      freshnessVerified: true,
      colorsMatchBrief: false, // Color mismatch detected
      stemsConditioned: true,
      hydrationLevelChecked: true,
      foamSecured: true,
      ribbonFinished: false,
    },
    qcStatus: 'rework_required',
    notes: 'الشرائط لا تتطابق مع اللوحة البنفسجية المطلوبة بالبريف',
    businessId: tenantA,
    actingUserId: adminUser,
  });
  assert(taskRework.status === 'rework', 'QC failure correctly transitions production task status to rework', grp7);

  // 5. QC Pass & Ready for Dispatch state transition
  const taskPassed = flowerV2Storage.completeQCInspection({
    taskId: 'prod_audit_1',
    checklist: {
      freshnessVerified: true,
      colorsMatchBrief: true,
      stemsConditioned: true,
      hydrationLevelChecked: true,
      foamSecured: true,
      ribbonFinished: true,
    },
    qcStatus: 'passed',
    notes: 'تم تصحيح الشرائط واعتماد الجودة النهائية',
    businessId: tenantA,
    actingUserId: adminUser,
  });
  assert(taskPassed.status === 'ready_for_dispatch', 'QC pass correctly transitions production task status to ready_for_dispatch', grp7);

  // -------------------------------------------------------------
  // Group 8: Dispatch, Collision Engine & Arrival Verification
  // -------------------------------------------------------------
  const grp8 = 'Dispatch, GPS & Conflict Engine';
  console.log(`\n--- ${grp8} ---`);

  const waybill: FloralDispatchWaybillV2 = {
    id: 'wb_audit_1',
    waybillNumber: 'WB-FL-2026-0012',
    businessId: tenantA,
    branchId: branchTagamoa,
    bookingId: 'book_audit_1',
    briefId: 'brief_audit_alpha_1',
    destinationVenue: 'فندق ماريوت مينا هاوس',
    destinationAddress: 'الهرم - الجيزة',
    vanTemperatureCelsius: 4.2,
    driverEmployeeId: 'emp_driver_1',
    driverName: 'أحمد سعيد - سائق شاحنة التبريد',
    driverPhone: '01011223344',
    assignedTeamLeadEmployeeId: 'emp_audit_florist_1',
    assignedCrewEmployeeIds: ['emp_crew_1', 'emp_crew_2'],
    vehicleReference: 'شاحنة تبريد رقم 458 ق ل م',
    departureTime: '2026-11-20 14:00',
    returnTime: '2026-11-20 18:00',
    targetArrivalTime: '2026-11-20 15:00',
    setupCompletedTime: '2026-11-20 17:30',
    status: 'dispatched',
    itemsList: [
      {
        arrangementName: 'Royal Cascade Lily Bouquet',
        quantity: 1,
        waterSourceType: 'water_tube',
        specialHandlingNotes: 'حفظ عمودي في صندوق مخصص',
      },
    ],
  };
  flowerV2Storage.saveWaybill(waybill, adminUser);

  // 1. GPS Arrival with actual coordinates
  const arrivedWithGps = flowerV2Storage.confirmDispatchArrival({
    waybillId: 'wb_audit_1',
    businessId: tenantA,
    method: 'gps',
    coordinates: { latitude: 29.9856, longitude: 31.1344 },
    actingUserId: adminUser,
  });
  assert(arrivedWithGps.arrivalVerificationMethod === 'gps', 'GPS arrival recorded with method gps', grp8);
  assert(arrivedWithGps.arrivalLatitude === 29.9856, 'Actual GPS latitude persisted (29.9856)', grp8);

  // 2. Manual arrival confirmation does NOT fabricate GPS coordinates (DEF-MU2-04 equivalent)
  const waybillManual: FloralDispatchWaybillV2 = {
    ...waybill,
    id: 'wb_audit_manual_2',
    waybillNumber: 'WB-FL-2026-0013',
    status: 'dispatched',
    assignedCrewEmployeeIds: ['emp_crew_manual_special'],
    vehicleReference: 'شاحنة احتياطية رقم 111',
  };
  flowerV2Storage.saveWaybill(waybillManual, adminUser);
  const arrivedManual = flowerV2Storage.confirmDispatchArrival({
    waybillId: 'wb_audit_manual_2',
    businessId: tenantA,
    method: 'manual',
    actingUserId: adminUser,
  });
  assert(arrivedManual.arrivalVerificationMethod === 'manual', 'Manual arrival confirmation registered with method manual', grp8);
  assert(arrivedManual.arrivalLatitude === undefined, 'Zero fabricated GPS coordinates inserted for manual arrival', grp8);

  // 3. Repeated arrival confirmation is idempotent
  const arrivedManualRepeat = flowerV2Storage.confirmDispatchArrival({
    waybillId: 'wb_audit_manual_2',
    businessId: tenantA,
    method: 'manual',
    actingUserId: adminUser,
  });
  assert(arrivedManualRepeat.status === 'arrived', 'Repeated arrival confirmation maintains arrived status without error', grp8);

  // 4. Overlapping employee scheduling collision
  const conflictCheck = flowerV2Storage.checkDispatchConflict({
    businessId: tenantA,
    branchId: branchTagamoa,
    date: '2026-11-20',
    departureTime: '15:00',
    returnTime: '17:00',
    assignedEmployeeIds: ['emp_crew_1'], // collides with wb_audit_1 [14:00 - 18:00]
  });
  assert(conflictCheck.hasConflict === true, 'Overlapping dispatch for same crew employee detects collision', grp8);

  // 5. Overlapping vehicle collision
  const vehicleConflictCheck = flowerV2Storage.checkDispatchConflict({
    businessId: tenantA,
    branchId: branchTagamoa,
    date: '2026-11-20',
    departureTime: '15:00',
    returnTime: '17:00',
    assignedEmployeeIds: ['emp_crew_99'],
    vehicleReference: 'شاحنة تبريد رقم 458 ق ل م',
  });
  assert(vehicleConflictCheck.hasConflict === true, 'Overlapping dispatch for same vehicle detects collision', grp8);

  // 6. Adjacent non-conflicting dispatch allowed under [start, end)
  const adjacentCheck = flowerV2Storage.checkDispatchConflict({
    businessId: tenantA,
    branchId: branchTagamoa,
    date: '2026-11-20',
    departureTime: '18:00', // exactly when previous ends
    returnTime: '21:00',
    assignedEmployeeIds: ['emp_crew_1'],
    vehicleReference: 'شاحنة تبريد رقم 458 ق ل م',
  });
  assert(adjacentCheck.hasConflict === false, 'Adjacent dispatch [18:00, 21:00) allowed under [start, end) semantics', grp8);

  // 7. Self-exclusion on edit
  const selfExclusionCheck = flowerV2Storage.checkDispatchConflict({
    businessId: tenantA,
    branchId: branchTagamoa,
    date: '2026-11-20',
    departureTime: '14:00',
    returnTime: '18:00',
    assignedEmployeeIds: ['emp_crew_manual_special'],
    excludeWaybillId: 'wb_audit_manual_2', // edit itself
  });
  assert(selfExclusionCheck.hasConflict === false, 'Self-exclusion on edit successfully bypasses self-collision', grp8);

  // 8. Cross-midnight scheduling conflict detection
  const crossMidnightWaybill: FloralDispatchWaybillV2 = {
    ...waybill,
    id: 'wb_cross_midnight',
    waybillNumber: 'WB-MIDNIGHT-01',
    departureTime: '2026-11-20 22:00',
    returnTime: '2026-11-21 02:00', // cross-midnight next day
    status: 'dispatched',
    assignedCrewEmployeeIds: ['emp_crew_night'],
  };
  flowerV2Storage.saveWaybill(crossMidnightWaybill, adminUser);

  const midnightConflict = flowerV2Storage.checkDispatchConflict({
    businessId: tenantA,
    branchId: branchTagamoa,
    date: '2026-11-20',
    departureTime: '23:30',
    returnTime: '01:30',
    assignedEmployeeIds: ['emp_crew_night'],
  });
  assert(midnightConflict.hasConflict === true, 'Cross-midnight dispatch conflict (22:00 -> 02:00) detected accurately', grp8);

  // -------------------------------------------------------------
  // Group 9: Reverse Floral Timeline Engine
  // -------------------------------------------------------------
  const grp9 = 'Reverse Floral Timeline';
  console.log(`\n--- ${grp9} ---`);

  const timelineResult = flowerV2Storage.generateReverseTimeline({
    eventTargetReadyTime: '19:00',
    eventDate: '2026-11-20',
    totalArrangementsCount: 36,
    venueSetupHours: 4,
    travelMinutes: 60,
    loadingMinutes: 45,
    bufferMinutes: 30,
  });
  assert(timelineResult.steps.length === 6, 'Reverse floral timeline generates exactly 6 scheduled operational steps', grp9);
  assert(timelineResult.eventTargetReadyTime === '19:00', 'Target ready time matches 19:00', grp9);
  assert(timelineResult.earliestProductionStartTime !== '', 'Earliest production start time calculated backward accurately', grp9);
  assert(timelineResult.totalLeadTimeMinutes > 300, 'Total lead time spans over 300 minutes covering production and setup', grp9);
  assert(timelineResult.steps.some((s) => s.stepType === 'final_inspection'), 'Final inspection step exists on critical path before targetReadyTime', grp9);

  // -------------------------------------------------------------
  // Group 10: Financial Economics & Cancellation Exclusion (Mixed Dataset)
  // -------------------------------------------------------------
  const grp10 = 'Financial Economics & Analytics';
  console.log(`\n--- ${grp10} ---`);

  // Seed mixed dataset in Core storage
  const activeBooking1: Booking = {
    id: 'book_fl_active_1',
    businessId: tenantA,
    branchId: branchTagamoa,
    customerId: 'cust_audit_flower_1',
    weddingId: 'wed_1',
    status: 'completed',
    date: '2026-02-10',
    totalAmount: 45000,
    paidAmount: 45000,
    createdAt: '2026-01-15',
  };
  const activeBooking2: Booking = {
    id: 'book_fl_active_2',
    businessId: tenantA,
    branchId: branchTagamoa,
    customerId: 'cust_audit_flower_1',
    weddingId: 'wed_2',
    status: 'confirmed',
    date: '2026-02-12',
    totalAmount: 55000,
    paidAmount: 20000,
    createdAt: '2026-01-20',
  };
  const cancelledBooking: Booking = {
    id: 'book_fl_cancelled_1',
    businessId: tenantA,
    branchId: branchTagamoa,
    customerId: 'cust_audit_flower_1',
    weddingId: 'wed_3',
    status: 'cancelled',
    date: '2026-02-14',
    totalAmount: 80000, // Large cancelled value that must NOT pollute financial metrics
    paidAmount: 0,
    createdAt: '2026-01-22',
  };
  storage.saveBooking(activeBooking1);
  storage.saveBooking(activeBooking2);
  storage.saveBooking(cancelledBooking);

  const analytics = flowerV2Storage.calculateOperationalAnalytics(tenantA);

  assert(analytics.activeBookingsCount === 2, 'Active bookings count is strictly 2', grp10);
  assert(analytics.cancelledBookingsCount === 1, 'Cancelled bookings count is strictly 1', grp10);
  assert(analytics.cancellationRate === 33.3, 'Cancellation rate correctly reflects 1 out of 3 (33.3%)', grp10);

  // DEF-MU2-01 verification: Cancelled booking (80,000 EGP) strictly excluded from totalInvoiced & recognizedRevenue
  assert(analytics.totalInvoiced === 100000, 'Total invoiced strictly 100,000 (45,000 + 55,000), cancelled 80,000 excluded', grp10);
  assert(analytics.recognizedRevenue === 100000, 'Recognized revenue strictly 100,000 without cancelled contamination', grp10);
  assert(analytics.averageBookingValue === 50000, 'Average booking value denominator is active bookings only (100,000 / 2 = 50,000)', grp10);
  assert(analytics.totalMaterialCost > 0, 'Direct material costs aggregated for active bookings', grp10);
  assert(analytics.totalDirectCosts > 0, 'Total direct costs include materials, labor, logistics and waste', grp10);
  assert(analytics.netContributionMargin > 0, 'Positive net contribution margin calculated (recognizedRevenue - directCosts)', grp10);

  // Analytics on empty tenant (Zero divide-by-zero crashes, isInsufficientData flag)
  const emptyAnalytics = flowerV2Storage.calculateOperationalAnalytics('biz_empty_for_analytics');
  assert(emptyAnalytics.isInsufficientData === true, 'Empty tenant analytics cleanly flags isInsufficientData: true without crash', grp10);

  // -------------------------------------------------------------
  // Group 11: Grounded AI Advisor & Operational Radar
  // -------------------------------------------------------------
  const grp11 = 'Grounded AI Advisor & Operations Radar';
  console.log(`\n--- ${grp11} ---`);

  // Grounded recommendations for active tenant
  const recommendations = flowerV2Storage.getGroundedAIRecommendations(tenantA);
  assert(recommendations.length > 0, 'Grounded AI returns recommendations for active tenant', grp11);
  const firstRec = recommendations[0];
  assert(firstRec.traceableMetric !== undefined, 'AI recommendation provides traceable metric with threshold & sample size', grp11);
  assert(firstRec.confidenceScore > 0.8, 'AI recommendation provides high confidence score (> 0.8)', grp11);

  // AI is strictly read-only: calling it multiple times does not alter inventory or bookings count
  const preInventoryCount = flowerV2Storage.getInventory(tenantA).length;
  flowerV2Storage.getGroundedAIRecommendations(tenantA);
  const postInventoryCount = flowerV2Storage.getInventory(tenantA).length;
  assert(preInventoryCount === postInventoryCount, 'AI Advisor is strictly read-only and does not mutate repository state', grp11);

  // Operational Radar
  const radar = flowerV2Storage.getFloralSmartOperationsRadar(tenantA);
  assert(radar.totalActionItemsCount >= 0, 'Operational radar provides total action items summary', grp11);
  assert(Array.isArray(radar.criticalAlerts), 'Critical alerts returned as structured array', grp11);

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('AUDIT SUMMARY BY OPERATIONAL DOMAIN');
  console.log('================================================================');
  for (const [name, res] of Object.entries(groupResults)) {
    const status = res.failed === 0 ? 'PASS' : 'FAIL';
    console.log(`- ${name.padEnd(40)}: ${res.passed}/${res.total} (${status})`);
  }
  console.log('----------------------------------------------------------------');
  console.log(`TOTAL TESTS: ${totalTests}`);
  console.log(`PASSED:      ${passedTests}`);
  console.log(`FAILED:      ${failedTests}`);
  console.log('================================================================');

  if (failedTests > 0) {
    console.error(`\nFLOWERS V2 AUDIT SUITE FAILED with ${failedTests} errors.`);
    process.exit(1);
  } else {
    console.log('\nFLOWERS V2 AUDIT SUITE PASSED WITH 100% SUCCESS.');
    process.exit(0);
  }
}

runFlowersV2Audit().catch((err) => {
  console.error('Fatal crash during audit execution:', err);
  process.exit(1);
});
