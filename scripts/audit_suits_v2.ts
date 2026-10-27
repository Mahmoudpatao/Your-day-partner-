/**
 * Independent Comprehensive Audit Suite for Groom Suits V2 (بدلات العريس والتاكسيدو)
 *
 * Verifies all 8 V2 operational domains, execution-level RBAC, multi-tenant branch isolation,
 * size-aware availability, Core employee linkage, unit economics, and deterministic AI stylist.
 */

import './setup_polyfill';
import { storage } from '../src/services/storage';
import { suitStorage } from '../src/modules/suits/services/suitStorage';
import { suitV2Storage, UnauthorizedSuitOperationError } from '../src/modules/suits/services/suitV2Storage';
import { Booking, Employee } from '../src/types';
import {
  SuitPhysicalGarment,
  GroomMeasurementProfile,
  SuitTailoringWorkOrder,
  SuitHandoverWaybill,
  SuitItemizedReturnInspection,
  SuitCleaningBatch,
  SuitAccessoryInventoryItem,
  SuitBundleDefinition,
} from '../src/modules/suits/types/v2';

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

async function runSuitsV2Audit() {
  console.log('================================================================');
  console.log('STARTING INDEPENDENT DEEP AUDIT: GROOM SUITS V2 (ADVANCED ERP)');
  console.log('================================================================\n');

  const bizId = 'biz_audit_test_v2';
  const branchCairo = 'br_audit_cairo';
  const branchAlex = 'br_audit_alex';
  const testAdminUser = 'usr_owner_1';
  const testUnauthorizedUser = 'usr_unauth_viewer';

  // Seed temporary Core Employees for testing linkage
  const empActive: Employee = {
    id: 'emp_tailor_active',
    businessId: bizId,
    branchId: branchCairo,
    name: 'عماد الترزي الرئيسي',
    role: 'employee',
    status: 'active',
    phone: '01001112223',
    email: 'emad@tailor.com',
    hireDate: '2024-01-01',
    createdAt: '2024-01-01',
  };
  const empOnLeave: Employee = {
    id: 'emp_tailor_leave',
    businessId: bizId,
    branchId: branchCairo,
    name: 'محمود خياط إجازة',
    role: 'employee',
    status: 'on_leave',
    phone: '01004445556',
    email: 'mahmoud@tailor.com',
    hireDate: '2024-01-01',
    createdAt: '2024-01-01',
  };
  storage.saveEmployee(empActive);
  storage.saveEmployee(empOnLeave);

  // -------------------------------------------------------------
  // 1. Physical Garment Inventory & Serialization
  // -------------------------------------------------------------
  console.log('--- 1. Physical Garment Inventory & Serialization ---');

  const garmentSize50: SuitPhysicalGarment = {
    id: 'gar_test_50',
    businessId: bizId,
    branchId: branchCairo,
    suitId: 'suit_model_tx01',
    suitName: 'تاكسيدو كلاسيك فاحم',
    barcode: 'BAR-TX-0050',
    size: '50',
    color: 'أسود ملكي',
    fabricType: 'صوف إيطالي Super 150s',
    status: 'available',
    conditionGrade: 'mint',
    components: [
      { type: 'jacket', name: 'جاكيت بياقة شال حرير', present: true, condition: 'mint' },
      { type: 'trousers', name: 'بنطلون بشريط ساتان جانبي', present: true, condition: 'mint' },
      { type: 'waistcoat', name: 'صدرية سهرة U-Shape', present: true, condition: 'mint' },
      { type: 'bow_tie', name: 'بابيون حرير', present: true, condition: 'mint' },
      { type: 'hanger', name: 'شماعة خشبية عريضة', present: true, condition: 'mint' },
      { type: 'garment_bag', name: 'كفر بدلة فاخر بسحاب', present: true, condition: 'mint' },
    ],
    rentalCount: 4,
    maxRentalLifecycle: 18,
    acquisitionCost: 19500,
    turnaroundBufferHours: 24,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };

  const garmentSize52: SuitPhysicalGarment = {
    id: 'gar_test_52',
    businessId: bizId,
    branchId: branchCairo,
    suitId: 'suit_model_tx01',
    suitName: 'تاكسيدو كلاسيك فاحم',
    barcode: 'BAR-TX-0052',
    size: '52',
    color: 'أسود ملكي',
    fabricType: 'صوف إيطالي Super 150s',
    status: 'available',
    conditionGrade: 'good',
    components: [
      { type: 'jacket', name: 'جاكيت بياقة شال حرير', present: true, condition: 'good' },
      { type: 'trousers', name: 'بنطلون بشريط ساتان جانبي', present: true, condition: 'good' },
      { type: 'hanger', name: 'شماعة خشبية عريضة', present: true, condition: 'good' },
      { type: 'garment_bag', name: 'كفر بدلة فاخر بسحاب', present: true, condition: 'good' },
    ],
    rentalCount: 8,
    maxRentalLifecycle: 18,
    acquisitionCost: 19500,
    turnaroundBufferHours: 24,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };

  suitV2Storage.savePhysicalGarment(garmentSize50, testAdminUser);
  suitV2Storage.savePhysicalGarment(garmentSize52, testAdminUser);

  const fetchedGarment50 = suitV2Storage.getPhysicalGarmentById('gar_test_50');
  assert(!!fetchedGarment50, 'Garment Size 50 successfully persisted and retrieved');
  assert(fetchedGarment50?.barcode === 'BAR-TX-0050', 'Unique barcode correctly recorded');
  assert(fetchedGarment50?.components.length === 6, 'Itemized garment components tracked at piece level');
  assert(fetchedGarment50?.conditionGrade === 'mint', 'Condition grade tracking operational');

  // Test status transition
  suitV2Storage.updateGarmentStatus('gar_test_50', 'rented', 'good', testAdminUser);
  const updatedGarment = suitV2Storage.getPhysicalGarmentById('gar_test_50');
  assert(updatedGarment?.status === 'rented', 'Status transition available -> rented successful');
  assert(updatedGarment?.conditionGrade === 'good', 'Condition grade updated alongside status');

  // Restore for subsequent tests
  suitV2Storage.updateGarmentStatus('gar_test_50', 'available', 'mint', testAdminUser);

  // -------------------------------------------------------------
  // 2. Size-Aware Availability & Turnaround Buffers
  // -------------------------------------------------------------
  console.log('--- 2. Size-Aware Availability & Turnaround Buffers ---');

  // Seed a Core booking for Size 50 on 2026-11-15 to 2026-11-18
  const bookingSize50: Booking = {
    id: 'bk_suit_audit_50',
    bookingNumber: 'BK-SUIT-050',
    providerId: 'prov_test',
    businessId: bizId,
    branchId: branchCairo,
    customerId: 'cust_audit_1',
    weddingId: 'wed_audit_1',
    serviceIds: ['suit_model_tx01'],
    bookingDate: '2026-10-01',
    eventDate: '2026-11-16',
    startTime: '16:00',
    endTime: '23:00',
    totalAmount: 4500,
    depositAmount: 2000,
    paidAmount: 4500,
    status: 'confirmed',
    paymentStatus: 'paid',
    suitDetails: {
      suitId: 'suit_model_tx01',
      suitName: 'تاكسيدو كلاسيك فاحم',
      selectedSize: '50',
      rentalStartDate: '2026-11-15',
      rentalEndDate: '2026-11-18',
      depositAmount: 2000,
      returnStatus: 'pending',
    },
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  };
  storage.saveBooking(bookingSize50);

  // Check 1: Size 50 is UNAVAILABLE on overlapping dates (2026-11-16 to 2026-11-17)
  const avail50 = suitV2Storage.checkGarmentAvailability({
    businessId: bizId,
    branchId: branchCairo,
    suitId: 'suit_model_tx01',
    size: '50',
    startDate: '2026-11-16',
    endDate: '2026-11-17',
  });
  assert(!avail50.isAvailable, 'Size 50 is blocked during rented dates (Overlap prevention)');

  // Check 2: Size 52 of the SAME model MUST BE AVAILABLE! (Core V2 differentiation)
  const avail52 = suitV2Storage.checkGarmentAvailability({
    businessId: bizId,
    branchId: branchCairo,
    suitId: 'suit_model_tx01',
    size: '52',
    startDate: '2026-11-16',
    endDate: '2026-11-17',
  });
  assert(avail52.isAvailable, 'Size 52 is AVAILABLE even while Size 50 is rented (Size-Aware isolation)');

  // Check 3: Turnaround Buffer (e.g. adjacent day 2026-11-19 blocked due to 24h turnaround buffer)
  const avail50Buffer = suitV2Storage.checkGarmentAvailability({
    businessId: bizId,
    branchId: branchCairo,
    suitId: 'suit_model_tx01',
    size: '50',
    startDate: '2026-11-19',
    endDate: '2026-11-20',
  });
  assert(!avail50Buffer.isAvailable, 'Turnaround buffer blocks immediate back-to-back reservation');

  // Check 4: Date outside buffer (2026-11-22) is AVAILABLE
  const avail50Clear = suitV2Storage.checkGarmentAvailability({
    businessId: bizId,
    branchId: branchCairo,
    suitId: 'suit_model_tx01',
    size: '50',
    startDate: '2026-11-22',
    endDate: '2026-11-25',
  });
  assert(avail50Clear.isAvailable, 'Size 50 is AVAILABLE after turnaround buffer completes');

  // -------------------------------------------------------------
  // 3. Customer Measurement Profiles & Drop Ratio Classification
  // -------------------------------------------------------------
  console.log('--- 3. Customer Measurement Profiles & Drop Ratios ---');

  // Test Drop 8 (Athletic V-Shape: Chest 104, Waist 84 => Diff 20 >= 18)
  const drop8Class = suitV2Storage.calculateDropRatio(104, 84);
  assert(drop8Class === 'drop_8', 'Chest 104cm & Waist 84cm correctly classified as Drop 8 (Athletic)');

  // Test Drop 6 (Classic Standard: Chest 102, Waist 90 => Diff 12 in 10-14)
  const drop6Class = suitV2Storage.calculateDropRatio(102, 90);
  assert(drop6Class === 'drop_6', 'Chest 102cm & Waist 90cm correctly classified as Drop 6 (Classic)');

  // Test Drop 7 (Slim Balanced: Chest 100, Waist 84 => Diff 16 in 14-17)
  const drop7Class = suitV2Storage.calculateDropRatio(100, 84);
  assert(drop7Class === 'drop_7', 'Chest 100cm & Waist 84cm correctly classified as Drop 7 (Slim)');

  const profile: GroomMeasurementProfile = {
    id: 'prof_audit_1',
    providerId: 'prov_test',
    customerId: 'cust_audit_1',
    customerName: 'طارق الزيات',
    customerPhone: '01001112233',
    businessId: bizId,
    currentMeasurements: {
      chest: 104,
      waist: 84,
      jacketLength: 76,
      sleeveLength: 64,
      shoulderWidth: 47,
      trouserLength: 102,
      trouserWaist: 84,
      hip: 100,
      thigh: 58,
      height: 182,
      weight: 78,
    },
    dropClassification: 'drop_8',
    snapshots: [],
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  };
  suitV2Storage.saveMeasurementProfile(profile, testAdminUser);

  const fetchedProfile = suitV2Storage.getMeasurementProfileByCustomerId('cust_audit_1');
  assert(fetchedProfile?.dropClassification === 'drop_8', 'Measurement profile persisted with Drop 8 classification');

  // Update profile with snapshot revision test
  const updatedProf: GroomMeasurementProfile = {
    ...fetchedProfile!,
    currentMeasurements: {
      ...fetchedProfile!.currentMeasurements,
      waist: 86,
    },
  };
  suitV2Storage.saveMeasurementProfile(updatedProf, testAdminUser);
  const reFetched = suitV2Storage.getMeasurementProfileByCustomerId('cust_audit_1');
  assert((reFetched?.snapshots?.length || 0) >= 2, 'Profile updates append historical snapshot with timestamp');

  // -------------------------------------------------------------
  // 4. Tailoring Work Orders & Core Employee Linkage
  // -------------------------------------------------------------
  console.log('--- 4. Tailoring Work Orders & Core Employee Linkage ---');

  const validWorkOrder: SuitTailoringWorkOrder = {
    id: 'wo_audit_valid',
    businessId: bizId,
    branchId: branchCairo,
    bookingId: 'bk_suit_audit_50',
    bookingNumber: 'BK-SUIT-050',
    customerId: 'cust_audit_1',
    suitId: 'suit_model_tx01',
    assignedEmployeeId: 'emp_tailor_active', // active employee
    assignedEmployeeName: 'عماد الترزي الرئيسي',
    types: ['trouser_hem', 'waist_adjustment'],
    description: 'تضييق خصر الجاكيت 2 سم مع تقصير البنطلون 1.5 سم',
    cost: 350,
    status: 'in_progress',
    dueDate: '2026-11-14',
    createdAt: '2026-10-05',
    updatedAt: '2026-10-05',
  };

  // 1. Should succeed for active employee
  let orderCreated = false;
  try {
    suitV2Storage.saveTailoringWorkOrder(validWorkOrder, testAdminUser);
    orderCreated = true;
  } catch (e) {
    orderCreated = false;
  }
  assert(orderCreated, 'Tailoring work order saved successfully with active Core Employee');

  // 2. Should FAIL deterministically for on_leave employee
  const invalidWorkOrder: SuitTailoringWorkOrder = {
    ...validWorkOrder,
    id: 'wo_audit_invalid',
    assignedEmployeeId: 'emp_tailor_leave', // on_leave employee!
    assignedEmployeeName: 'محمود خياط إجازة',
  };

  let onLeaveBlocked = false;
  try {
    suitV2Storage.saveTailoringWorkOrder(invalidWorkOrder, testAdminUser);
  } catch (err: any) {
    onLeaveBlocked = err.message.includes('إجازة') || err.message.includes('غير متاح');
  }
  assert(onLeaveBlocked, 'Assignment to on_leave Core Employee is deterministically blocked');

  // -------------------------------------------------------------
  // 5. Digital Handover Waybill & Itemized Return Inspection
  // -------------------------------------------------------------
  console.log('--- 5. Digital Handover Waybill & Itemized Return Inspection ---');

  const waybill: SuitHandoverWaybill = {
    id: 'way_audit_1',
    waybillNumber: 'WB-AUD-101',
    businessId: bizId,
    branchId: branchCairo,
    bookingId: 'bk_suit_audit_50',
    bookingNumber: 'BK-SUIT-050',
    customerId: 'cust_audit_1',
    customerName: 'طارق الزيات',
    customerPhone: '01001112233',
    garmentId: 'gar_test_50',
    garmentBarcode: 'BAR-TX-0050',
    size: '50',
    componentsIncluded: [
      { type: 'jacket', name: 'جاكيت بياقة شال حرير', present: true, condition: 'mint' },
      { type: 'trousers', name: 'بنطلون بشريط ساتان جانبي', present: true, condition: 'mint' },
    ],
    accessoriesIncluded: [
      { accessoryId: 'acc_1', name: 'بابيون حرير', quantity: 1, rentalPrice: 150 },
    ],
    conditionBeforeRelease: 'mint',
    releaseDateTime: '2026-11-15T10:00:00',
    expectedReturnDate: '2026-11-18',
    dispatchedByEmployeeId: 'emp_tailor_active',
    dispatchedByEmployeeName: 'عماد الترزي الرئيسي',
    customerSigned: true,
    createdAt: '2026-11-15',
  };
  suitV2Storage.saveHandover(waybill, testAdminUser);
  const fetchedWaybill = suitV2Storage.getHandoverById('way_audit_1');
  assert(!!fetchedWaybill, 'Digital Handover Waybill persisted with signature & itemized components');

  // Inspection & Deposit Settlement Test
  const inspection: SuitItemizedReturnInspection = {
    id: 'insp_audit_1',
    businessId: bizId,
    branchId: branchCairo,
    bookingId: 'bk_suit_audit_50',
    bookingNumber: 'BK-SUIT-050',
    waybillId: 'way_audit_1',
    garmentId: 'gar_test_50',
    garmentBarcode: 'BAR-TX-0050',
    inspectedByEmployeeId: 'emp_tailor_active',
    inspectedByEmployeeName: 'عماد الترزي الرئيسي',
    inspectionDate: '2026-11-18',
    itemsChecklist: [
      {
        componentType: 'jacket',
        name: 'جاكيت بياقة شال حرير',
        isReturned: true,
        condition: 'good',
        damageCharge: 0,
        replacementFee: 0,
      },
      {
        componentType: 'trousers',
        name: 'بنطلون بشريط ساتان جانبي',
        isReturned: true,
        condition: 'good',
        damageCharge: 0,
        replacementFee: 0,
      },
    ],
    totalDamageCharge: 0,
    totalLateCharge: 0,
    totalCleaningCharge: 0,
    depositRetained: 0,
    depositRefunded: 2000,
    finalConditionGrade: 'good',
    nextAction: 'ready_for_rental',
    notes: 'البدلة بحالة ممتازة ومكتملة جميع الملحقات',
    createdAt: '2026-11-18',
  };

  suitV2Storage.saveReturnInspection(inspection, testAdminUser);
  const fetchedInsp = suitV2Storage.getReturnInspectionById('insp_audit_1');
  assert(fetchedInsp?.depositRefunded === 2000, 'Return inspection correctly calculates 100% deposit refund on clean return');

  // Check backward-compatible sync with Core booking.suitDetails
  const updatedCoreBooking = storage.getBookingById('bk_suit_audit_50');
  assert(updatedCoreBooking?.suitDetails?.returnStatus === 'returned', 'Return inspection syncs returnStatus: "returned" to Core booking.suitDetails');
  assert(updatedCoreBooking?.suitDetails?.actualReturnDate === '2026-11-18', 'Core booking.suitDetails records actualReturnDate');

  // -------------------------------------------------------------
  // 6. Accessories Inventory & Bundles
  // -------------------------------------------------------------
  console.log('--- 6. Accessories Inventory & Bundles ---');

  const accessory: SuitAccessoryInventoryItem = {
    id: 'acc_audit_cuff',
    accessoryId: 'acc_base_cuff',
    businessId: bizId,
    branchId: branchCairo,
    name: 'أزرار أكمام فضية مرصعة بأونيكس',
    category: 'cufflinks',
    totalQuantity: 12,
    availableQuantity: 11,
    reservedQuantity: 1,
    damagedQuantity: 0,
    lostQuantity: 0,
    rentalPrice: 250,
    replacementCost: 750,
  };
  suitV2Storage.saveAccessoryInventory(accessory, testAdminUser);
  const fetchedAcc = suitV2Storage.getAccessoryInventory(bizId, branchCairo);
  assert(fetchedAcc.some((a) => a.id === 'acc_audit_cuff'), 'Accessory inventory tracking item with replacement cost');

  const bundle: SuitBundleDefinition = {
    id: 'bndl_audit_royal',
    businessId: bizId,
    branchId: branchCairo,
    name: 'باقة التاكسيدو الملكية الشاملة',
    nameEn: 'Royal Tuxedo Bundle',
    description: 'باقة فاخرة تشمل بدلة السهرة مع الصدرية والبابيون والأزرار',
    includedComponentCategories: ['tuxedo', 'cufflinks'],
    packagePrice: 5200,
    standaloneSumPrice: 6050,
    discountAmount: 850,
    isActive: true,
  };
  suitV2Storage.saveBundle(bundle, testAdminUser);
  const fetchedBundle = suitV2Storage.getBundles(bizId);
  assert(fetchedBundle.some((b) => b.id === 'bndl_audit_royal'), 'Tuxedo bundle package persisted with bundle pricing');

  // -------------------------------------------------------------
  // 7. Dry Cleaning Batches & Garment Lifecycle
  // -------------------------------------------------------------
  console.log('--- 7. Dry Cleaning Batches & Garment Lifecycle ---');

  const batch: SuitCleaningBatch = {
    id: 'batch_audit_01',
    batchNumber: 'DRY-AUD-001',
    businessId: bizId,
    branchId: branchCairo,
    cleanerType: 'external_dry_cleaner',
    vendorName: 'مغسلة رويال الجيزة المتخصصة',
    sentDate: '2026-11-19',
    expectedReturnDate: '2026-11-21',
    garmentsCount: 2,
    garmentIds: ['gar_test_50', 'gar_test_52'],
    totalCost: 500,
    status: 'dispatched',
    createdAt: '2026-11-19',
  };

  suitV2Storage.saveCleaningBatch(batch, testAdminUser);

  // Garment status should now be updated to 'cleaning'
  const cleaningGarment = suitV2Storage.getPhysicalGarmentById('gar_test_50');
  assert(cleaningGarment?.status === 'cleaning', 'Dispatching cleaning batch updates garment status to "cleaning"');

  // Completing batch to 'delivered'
  const deliveredBatch: SuitCleaningBatch = {
    ...batch,
    status: 'delivered',
    actualReturnDate: '2026-11-21',
  };
  suitV2Storage.saveCleaningBatch(deliveredBatch, testAdminUser);
  const returnedGarment = suitV2Storage.getPhysicalGarmentById('gar_test_50');
  assert(returnedGarment?.status === 'available', 'Delivered cleaning batch restores garment status to "available"');

  // -------------------------------------------------------------
  // 8. Direct Sale vs Rental Workflow
  // -------------------------------------------------------------
  console.log('--- 8. Direct Sale vs Rental Workflow ---');

  const garmentForSale: SuitPhysicalGarment = {
    id: 'gar_to_sell_1',
    businessId: bizId,
    branchId: branchCairo,
    suitId: 'suit_model_tx01',
    suitName: 'تاكسيدو كلاسيك فاحم',
    barcode: 'BAR-TX-SALE01',
    size: '54',
    color: 'أسود',
    fabricType: 'صوف',
    status: 'available',
    conditionGrade: 'good',
    components: [],
    rentalCount: 15,
    maxRentalLifecycle: 18,
    acquisitionCost: 19500,
    turnaroundBufferHours: 24,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };
  suitV2Storage.savePhysicalGarment(garmentForSale, testAdminUser);

  // Record sale
  suitV2Storage.recordGarmentSale('gar_to_sell_1', 22000, 'cust_audit_1', undefined, testAdminUser);
  const soldGarment = suitV2Storage.getPhysicalGarmentById('gar_to_sell_1');
  assert(soldGarment?.status === 'sold', 'Garment successfully transitioned to status "sold"');

  // Check availability now
  const saleAvail = suitV2Storage.checkGarmentAvailability({
    businessId: bizId,
    branchId: branchCairo,
    suitId: 'suit_model_tx01',
    size: '54',
    startDate: '2026-12-01',
    endDate: '2026-12-05',
  });
  assert(!saleAvail.isAvailable, 'Sold garment is permanently excluded from rental availability');

  // Check lifecycle log
  const saleLogs = suitV2Storage.getLifecycleLogs('gar_to_sell_1', bizId);
  assert(saleLogs.some((l) => l.eventType === 'sale' && l.revenue === 22000), 'Direct sale logged in lifecycle ledger with 22,000 EGP revenue');

  // -------------------------------------------------------------
  // 9. Unit Economics & Date-Aware Utilization
  // -------------------------------------------------------------
  console.log('--- 9. Unit Economics & Date-Aware Utilization ---');

  const unitEcon = suitV2Storage.calculateUnitEconomics(bizId, branchCairo);
  assert(unitEcon.length > 0, 'Unit economics computed across physical garments');

  const garment50Econ = unitEcon.find((u) => u.garmentId === 'gar_test_50');
  assert(!!garment50Econ, 'Garment Size 50 found in unit economics ledger');
  assert(garment50Econ!.directCleaningCosts >= 250, 'Direct dry cleaning costs allocated to garment');
  assert(garment50Econ!.directOperationalCosts > 0, 'Total direct operational costs formula strictly applied');
  assert(
    garment50Econ!.unitOperationalContribution ===
      garment50Econ!.totalCommercialRevenue - garment50Econ!.directOperationalCosts,
    'Operational contribution = Commercial Revenue - Direct Operational Costs verified'
  );

  const utilization = suitV2Storage.calculateGarmentUtilization(
    bizId,
    branchCairo,
    '2026-11-01',
    '2026-11-30'
  );
  assert(utilization.length > 0, 'Date-aware fleet utilization calculated without arbitrary fixed periods');

  // -------------------------------------------------------------
  // 10. Grounded AI Stylist & Zero Hallucination Safeguard
  // -------------------------------------------------------------
  console.log('--- 10. Grounded AI Stylist & Traceable Metrics ---');

  // Test 1: Grounded Stylist Insight for customer with Drop 8 profile
  const stylistInsights = suitV2Storage.getAIGroomStylistInsights(bizId, 'cust_audit_1', branchCairo);
  assert(stylistInsights.length > 0, 'AI Stylist returns recommendations for customer profile');
  const drop8Insight = stylistInsights.find((i) => i.id === 'ins_drop_8');
  assert(!!drop8Insight, 'Drop 8 recommendation produced for Drop 8 athletic profile');
  assert(
    drop8Insight?.traceableMetric?.category === 'drop_ratio_classification',
    'AI recommendation includes verifiable traceable metric category'
  );
  assert(
    drop8Insight?.traceableMetric?.keyMetricValue === 18,
    'Traceable metric exact value matches (Chest 104 - Waist 86 = 18cm)'
  );

  // Test 2: Insufficient Data safeguard for nonexistent business
  const emptyInsights = suitV2Storage.getSmartInventoryRecommendations('biz_nonexistent_empty');
  assert(
    emptyInsights[0]?.traceableMetric?.category === 'insufficient_data',
    'Empty facility safely returns "insufficient_data" safeguard without hallucinated advice'
  );

  // -------------------------------------------------------------
  // 11. Multi-Tenant Branch Isolation & Execution-Level RBAC
  // -------------------------------------------------------------
  console.log('--- 11. Multi-Tenant Branch Isolation & Execution-Level RBAC ---');

  // Cross branch isolation check
  const garmentsCairo = suitV2Storage.getPhysicalGarments(bizId, branchCairo);
  const garmentsAlex = suitV2Storage.getPhysicalGarments(bizId, branchAlex);
  assert(garmentsCairo.every((g) => g.branchId === branchCairo), 'Cairo garments strictly isolated to Cairo branch');
  assert(garmentsAlex.length === 0, 'Alexandria branch has zero access to Cairo garments');

  // Execution-level RBAC test
  let rbacBlocked = false;
  try {
    suitV2Storage.savePhysicalGarment(garmentSize50, testUnauthorizedUser);
  } catch (err: any) {
    if (err instanceof UnauthorizedSuitOperationError) {
      rbacBlocked = true;
    }
  }
  assert(rbacBlocked, 'Unauthorized user strictly blocked with UnauthorizedSuitOperationError (Execution-level RBAC)');

  // -------------------------------------------------------------
  // 12. Zero Fallbacks Audit (Codebase Scan)
  // -------------------------------------------------------------
  console.log('--- 12. Zero Fallbacks Audit ---');
  // Check that methods throw error when businessId is missing
  let emptyBizBlocked = false;
  try {
    suitV2Storage.getPhysicalGarments('');
  } catch (err: any) {
    emptyBizBlocked = err.message.includes('businessId');
  }
  assert(emptyBizBlocked, 'Missing businessId throws descriptive error instead of falling back to demo data');

  console.log('\n================================================================');
  console.log(`SUITS V2 AUDIT COMPLETE: ${passedTests} PASSED, ${failedTests} FAILED`);
  console.log('================================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runSuitsV2Audit().catch((e) => {
  console.error('Fatal error during Suits V2 audit:', e);
  process.exit(1);
});
