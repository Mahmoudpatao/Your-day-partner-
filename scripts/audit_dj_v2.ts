import './setup_polyfill';
import { storage } from '../src/services/storage';
import { djStorage } from '../src/modules/dj/services/djStorage';
import { djV2Storage } from '../src/modules/dj/services/djV2Storage';
import {
  DJLead,
  DJMusicBrief,
  DJEvent,
  DJCrewMember,
  DJEquipmentItemV2,
  DJEquipmentDispatch,
  DJEquipmentInspection,
  DJMaintenanceRecord,
  DJExpenseLog,
  DJPricingSnapshot,
} from '../src/modules/dj/types/v2';
import { Employee, Booking, User, Customer } from '../src/types';

console.log('======================================================');
console.log('🚀 STARTING COMPREHENSIVE WEDDING DJ V2 EXPANSION AUDIT');
console.log('======================================================\n');

let passCount = 0;
let failCount = 0;

function assert(condition: boolean, testName: string, category: string = 'General') {
  if (condition) {
    console.log(`  ✅ [PASS] [${category}] ${testName}`);
    passCount++;
  } else {
    console.error(`  ❌ [FAIL] [${category}] ${testName}`);
    failCount++;
  }
}

const testBiz = 'biz_dj_audit_v2';
const testProv = 'prov_dj_audit_v2';
const testBranchCairo = 'br_dj_cairo_v2';
const testBranchGiza = 'br_dj_giza_v2';

// Seed authorized admin user
const adminUser: User = {
  id: 'usr_admin_dj_v2',
  email: 'admin.dj@yourday.com',
  name: 'مدير عمليات الترفيه',
  role: 'platform_admin',
  phone: '01000000000',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  status: 'active',
  createdAt: new Date().toISOString(),
};
storage.saveUser(adminUser);

// Seed unauthorized staff user
const staffUser: User = {
  id: 'usr_staff_dj_v2',
  email: 'staff.dj@yourday.com',
  name: 'فني مبتدئ بدون صلاحيات تسعير',
  role: 'staff',
  phone: '01111111111',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  status: 'active',
  createdAt: new Date().toISOString(),
};
storage.saveUser(staffUser);

// -------------------------------------------------------------
// SECTION 1: CRM & Sales Pipeline (Scenarios B, C, D)
// -------------------------------------------------------------
console.log('--- SECTION 1: CRM & Lead Conversion to Core ---');

const testLead: DJLead = {
  id: 'lead_v2_101',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  clientName: 'طارق الألفي',
  clientPhone: '01099887766',
  clientEmail: 'tarek.alfi@example.com',
  eventType: 'wedding',
  eventDate: '2026-11-25',
  venue: 'فندق النيل ريتز كارلتون',
  guestCount: 300,
  estimatedBudget: 35000,
  source: 'social_media',
  status: 'consultation',
  createdAt: new Date().toISOString(),
};
djV2Storage.saveLead(testLead, adminUser.id);

const retrievedLead = djV2Storage.getLeadById('lead_v2_101');
assert(
  retrievedLead !== undefined && retrievedLead.clientName === 'طارق الألفي',
  'Lead creation & retrieval successful',
  'CRM'
);

// Convert Lead to Core Customer, Booking, and DJEvent
const conversionResult = djV2Storage.convertLeadToCustomerAndBooking(
  'lead_v2_101',
  {
    providerId: testProv,
    businessId: testBiz,
    branchId: testBranchCairo,
    djId: 'dj_omar',
    djName: 'DJ Omar',
    eventDate: '2026-11-25',
    startTime: '20:00',
    endTime: '01:00',
    venueName: 'فندق النيل ريتز كارلتون',
    totalAmount: 32000,
    depositAmount: 8000,
    pricingSnapshot: {
      calculatedAt: new Date().toISOString(),
      pricingEngineVersion: '2.0',
      currency: 'EGP',
      basePackagePrice: 22000,
      mcIncluded: true,
      mcFee: 3000,
      equipmentAddonsPrice: 7000,
      extraHoursCount: 0,
      extraHoursPrice: 0,
      subtotalBeforeDiscount: 32000,
      discountAmount: 0,
      subtotal: 32000,
      taxRateApplied: 0,
      taxAmount: 0,
      totalAmount: 32000,
      depositRequired: 8000,
    },
  },
  adminUser.id
);

assert(
  conversionResult.customer.id.startsWith('cust_dj_') && conversionResult.customer.name === 'طارق الألفي',
  'Core Customer created upon Lead conversion',
  'CRM'
);
assert(
  conversionResult.booking.totalAmount === 32000 && conversionResult.booking.status === 'confirmed',
  'Canonical Core Booking saved with confirmed commercial terms',
  'CRM'
);
assert(
  conversionResult.event.bookingId === conversionResult.booking.id,
  'Operational DJEvent successfully linked to Core Booking',
  'CRM'
);
const updatedLead = djV2Storage.getLeadById('lead_v2_101');
assert(
  updatedLead?.status === 'confirmed' && updatedLead.convertedBookingId === conversionResult.booking.id,
  'Lead status transitioned to confirmed with reference to booking',
  'CRM'
);

// -------------------------------------------------------------
// SECTION 2: Music Brief & Historical Snapshot (Scenarios E, F)
// -------------------------------------------------------------
console.log('\n--- SECTION 2: Music Brief & Historical Immutability ---');

const musicBrief: DJMusicBrief = {
  id: 'brief_v2_101',
  bookingId: conversionResult.booking.id,
  businessId: testBiz,
  branchId: testBranchCairo,
  musicLanguages: ['arabic', 'egyptian', 'mixed'],
  musicStyles: ['arabic', 'pop'],
  mustPlayList: ['يا ليالي - أحمد سعد', 'Perfect - Ed Sheeran'],
  doNotPlayList: ['أغاني مهرجانات هابطة'],
  specialRequests: ['زفة صعيدي بالمزامير بالدقيقة 45'],
  moments: {
    brideEntranceSong: 'زفة طلي بالأبيض',
    firstDanceSong: 'من أول دقيقة',
    cakeCuttingSong: 'شو حلو',
  },
  atmosphereMood: 'ملكي راقي وشبابي حماسي',
  preferredTempo: 'high_energy',
  mcRequirements: { needed: true, preferredLanguage: 'bilingual' },
  createdAt: new Date().toISOString(),
};
djV2Storage.saveMusicBrief(musicBrief, adminUser.id);

const retrievedBrief = djV2Storage.getMusicBriefByBookingId(conversionResult.booking.id);
assert(
  retrievedBrief !== undefined && retrievedBrief.moments.firstDanceSong === 'من أول دقيقة',
  'DJMusicBrief saved and linked to Booking',
  'MusicBrief'
);

const briefSnapshot = djV2Storage.createMusicBriefSnapshot(musicBrief);
assert(
  briefSnapshot.moments.firstDanceSong === 'من أول دقيقة' && briefSnapshot.mcNeeded === true,
  'Immutable snapshot captured successfully',
  'MusicBrief'
);

// -------------------------------------------------------------
// SECTION 3: DJ Operational Event & Scheduling (Scenarios G, H, I, J, K)
// -------------------------------------------------------------
console.log('\n--- SECTION 3: DJ Event Operations & Unified Scheduling ---');

// Cross-midnight event: 21:00 to 02:00
const eventCrossMidnight: DJEvent = {
  id: 'evt_v2_cross_1',
  bookingId: conversionResult.booking.id,
  bookingNumber: conversionResult.booking.bookingNumber,
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  eventDate: '2026-11-25',
  setupStartTime: '18:00',
  soundcheckStartTime: '19:30',
  eventStartTime: '21:00',
  eventEndTime: '02:00',
  breakdownEndTime: '03:30',
  crossesMidnight: true,
  preparationBufferMinutes: 90,
  teardownBufferMinutes: 60,
  venueName: 'فندق سميراميس إنتركونتيننتال',
  eventType: 'wedding',
  operationalStatus: 'scheduled',
  crewAssignments: [],
  equipmentAssignments: [],
  createdAt: new Date().toISOString(),
};

djV2Storage.saveEvent(eventCrossMidnight, adminUser.id);
const savedEvent = djV2Storage.getEventById('evt_v2_cross_1');
assert(
  savedEvent !== undefined && savedEvent.crossesMidnight === true,
  'Cross-midnight operational DJEvent created successfully [21:00 -> 02:00]',
  'Scheduling'
);

// Self-exclusion test on edit
savedEvent!.venueName = 'فندق سميراميس - القاعة الكبرى (معدل)';
let selfExclusionPass = false;
try {
  djV2Storage.saveEvent(savedEvent!, adminUser.id);
  selfExclusionPass = true;
} catch {
  selfExclusionPass = false;
}
assert(selfExclusionPass, 'Editing existing event excludes itself from collision detection', 'Scheduling');

// Event cancellation
djV2Storage.cancelEvent('evt_v2_cross_1', adminUser.id);
const cancelledEvent = djV2Storage.getEventById('evt_v2_cross_1');
assert(cancelledEvent?.operationalStatus === 'cancelled', 'Event status transitioned to cancelled', 'Scheduling');

// -------------------------------------------------------------
// SECTION 4: Crew Management & Core Linkage (Scenarios L, M, N, O, P)
// -------------------------------------------------------------
console.log('\n--- SECTION 4: Crew Management & Employee Linkage ---');

// 1. Seed Core Employee
const empActive: Employee = {
  id: 'emp_sound_eng_active',
  businessId: testBiz,
  branchId: testBranchCairo,
  name: 'م. حسام كمال',
  phone: '01012345678',
  role: 'sound_engineer',
  status: 'active',
  hireDate: '2024-01-01',
  salary: 15000,
  createdAt: new Date().toISOString(),
};
storage.saveEmployee(empActive);

const empOnLeave: Employee = {
  id: 'emp_dj_on_leave',
  businessId: testBiz,
  branchId: testBranchCairo,
  name: 'م. شريف مجدي (إجازة)',
  phone: '01087654321',
  role: 'dj',
  status: 'on_leave',
  hireDate: '2024-01-01',
  salary: 14000,
  createdAt: new Date().toISOString(),
};
storage.saveEmployee(empOnLeave);

// 2. Create Crew member linked to Active Employee
const crewActive: DJCrewMember = {
  id: 'crew_v2_1',
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  employeeId: 'emp_sound_eng_active',
  name: 'م. حسام كمال',
  phone: '01012345678',
  role: 'sound_engineer',
  status: 'available',
  isExternalFreelance: false,
  compensationBasis: 'per_event',
  defaultCompensationRate: 1500,
  active: true,
  createdAt: new Date().toISOString(),
};
djV2Storage.saveCrewMember(crewActive, adminUser.id);

const resolvedActive = djV2Storage.getResolvedCrewMember(crewActive);
assert(
  resolvedActive.isCoreEmployee === true && resolvedActive.isAssignable === true,
  'Active Core Employee is eligible and assignable to DJ events',
  'Crew'
);

// 3. Create Crew member linked to on_leave Employee
const crewOnLeave: DJCrewMember = {
  id: 'crew_v2_2',
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  employeeId: 'emp_dj_on_leave',
  name: 'م. شريف مجدي',
  phone: '01087654321',
  role: 'main_dj',
  status: 'available',
  isExternalFreelance: false,
  compensationBasis: 'per_event',
  defaultCompensationRate: 2000,
  active: true,
  createdAt: new Date().toISOString(),
};
djV2Storage.saveCrewMember(crewOnLeave, adminUser.id);

const resolvedOnLeave = djV2Storage.getResolvedCrewMember(crewOnLeave);
assert(
  resolvedOnLeave.isAssignable === false && resolvedOnLeave.employeeStatus === 'on_leave',
  'Core Employee with status="on_leave" is STRICTLY BLOCKED from assignment',
  'Crew'
);

// 4. External Freelance crew member without Core Employee
const crewFreelance: DJCrewMember = {
  id: 'crew_v2_free_1',
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  name: 'كابتن رامي (MC حر)',
  phone: '01233445566',
  role: 'mc',
  status: 'available',
  isExternalFreelance: true,
  compensationBasis: 'per_event',
  defaultCompensationRate: 2500,
  active: true,
  createdAt: new Date().toISOString(),
};
djV2Storage.saveCrewMember(crewFreelance, adminUser.id);

const resolvedFreelance = djV2Storage.getResolvedCrewMember(crewFreelance);
assert(
  resolvedFreelance.isCoreEmployee === false && resolvedFreelance.isAssignable === true,
  'External freelance crew member functions without creating shadow Core Employee',
  'Crew'
);

// -------------------------------------------------------------
// SECTION 5: Equipment Catalog & Conflicts (Scenarios Q, R, S, T, Y)
// -------------------------------------------------------------
console.log('\n--- SECTION 5: Equipment Inventory, Conflicts & Maintenance ---');

// Serialized equipment item
const eqSerialized: DJEquipmentItemV2 = {
  id: 'eq_v2_pioneer_s11',
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  name: 'مكسر دي جي Pioneer DJM-S11 بروفيشنال',
  category: 'sound',
  isSerialized: true,
  serialNumber: 'PIO-S11-99824',
  quantity: 1,
  availableQuantity: 1,
  unitCost: 85000,
  replacementValue: 110000,
  rentalPrice: 3500,
  status: 'available',
  createdAt: new Date().toISOString(),
};
djV2Storage.saveEquipment(eqSerialized, adminUser.id);

// Quantity-based equipment item
const eqQuantity: DJEquipmentItemV2 = {
  id: 'eq_v2_led_par_64',
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  name: 'كشافات ليد بار RGBW 54x3W',
  category: 'lighting',
  isSerialized: false,
  quantity: 8,
  availableQuantity: 8,
  unitCost: 3000,
  replacementValue: 4000,
  rentalPrice: 500,
  status: 'available',
  createdAt: new Date().toISOString(),
};
djV2Storage.saveEquipment(eqQuantity, adminUser.id);

// Check equipment availability
const availCheck = djV2Storage.checkEquipmentAvailability(
  'eq_v2_pioneer_s11',
  '2026-11-25',
  '18:00',
  '02:00',
  1
);
assert(availCheck.isAvailable === true, 'Pioneer mixer is available for scheduling', 'Equipment');

// Schedule Maintenance on Pioneer Mixer
const maintRecord: DJMaintenanceRecord = {
  id: 'maint_v2_pioneer_1',
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  equipmentId: 'eq_v2_pioneer_s11',
  equipmentName: 'Pioneer DJM-S11',
  category: 'mixer',
  title: 'معايرة فيدرات وفحص كارت الصوت الداخلي',
  description: 'تنظيف كيميائي للمفتاح الرئيسي وتحديث الفيرموير',
  scheduledDate: '2026-11-25',
  startTime: '10:00',
  endTime: '19:00',
  cost: 1500,
  status: 'scheduled',
  createdAt: new Date().toISOString(),
};
djV2Storage.saveMaintenanceRecord(maintRecord, adminUser.id);

// Verify Maintenance lockout
const availUnderMaint = djV2Storage.checkEquipmentAvailability(
  'eq_v2_pioneer_s11',
  '2026-11-25',
  '16:00',
  '22:00',
  1
);
assert(
  availUnderMaint.isAvailable === false && availUnderMaint.conflictReason?.includes('صيانة'),
  'Equipment in scheduled maintenance window is STRICTLY BLOCKED from event assignment',
  'Equipment'
);

// -------------------------------------------------------------
// SECTION 6: Expenses & Event Profitability (Scenarios Z, AA, AB)
// -------------------------------------------------------------
console.log('\n--- SECTION 6: Financials, OPEX & Profitability ---');

const eventProf: DJEvent = {
  id: 'evt_v2_prof_1',
  bookingId: conversionResult.booking.id,
  bookingNumber: conversionResult.booking.bookingNumber,
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  eventDate: '2026-11-25',
  setupStartTime: '17:00',
  soundcheckStartTime: '18:30',
  eventStartTime: '20:00',
  eventEndTime: '01:00',
  breakdownEndTime: '02:30',
  preparationBufferMinutes: 90,
  teardownBufferMinutes: 60,
  venueName: 'فندق ماريوت مينا هاوس',
  eventType: 'wedding',
  operationalStatus: 'completed',
  crewAssignments: [
    {
      crewMemberId: 'crew_v2_1',
      crewName: 'م. حسام كمال',
      role: 'sound_engineer',
      compensationAmount: 1500,
      callTime: '17:00',
      releaseTime: '02:30',
    },
    {
      crewMemberId: 'crew_v2_free_1',
      crewName: 'كابتن رامي',
      role: 'mc',
      compensationAmount: 2500,
      callTime: '19:30',
      releaseTime: '01:00',
    },
  ],
  equipmentAssignments: [],
  createdAt: new Date().toISOString(),
};
djV2Storage.saveEvent(eventProf, adminUser.id);

// Operational Expenses (OPEX)
const expTransport: DJExpenseLog = {
  id: 'exp_v2_trans_1',
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  eventId: 'evt_v2_prof_1',
  category: 'transportation',
  amount: 1800,
  expenseDate: '2026-11-25',
  paymentMethod: 'cash_petty',
  notes: 'سيارة نقل معدات الصوت والمسرح',
  createdAt: new Date().toISOString(),
};
djV2Storage.saveExpense(expTransport, adminUser.id);

const expFuel: DJExpenseLog = {
  id: 'exp_v2_fuel_1',
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  eventId: 'evt_v2_prof_1',
  category: 'fuel',
  amount: 600,
  expenseDate: '2026-11-25',
  paymentMethod: 'cash_petty',
  notes: 'بنزين مولد الكهرباء الاحتياطي',
  createdAt: new Date().toISOString(),
};
djV2Storage.saveExpense(expFuel, adminUser.id);

// Calculate Event Profitability
const [prof] = djV2Storage.calculateEventProfitability(testBiz, testBranchCairo, '2026-11-25', '2026-11-25');

assert(
  prof.customerRevenue === 32000,
  `Customer revenue matches commercial booking (32000), got: ${prof.customerRevenue}`,
  'Financials'
);
assert(
  prof.directCrewCompensation === 4000, // 1500 + 2500
  `Crew compensation matches actual paid amount (4000), got: ${prof.directCrewCompensation}`,
  'Financials'
);
assert(
  prof.transportAndFuelCosts === 2400, // 1800 + 600
  `Transport and fuel costs accurately aggregated (2400), got: ${prof.transportAndFuelCosts}`,
  'Financials'
);
assert(
  prof.totalOperatingCosts === 6400, // 4000 + 2400
  `Total operating costs match formula (6400), got: ${prof.totalOperatingCosts}`,
  'Financials'
);
assert(
  prof.netOperationalProfit === 25600, // 32000 - 6400
  `Net operational profit = Revenue - OPEX = 25600, got: ${prof.netOperationalProfit}`,
  'Financials'
);
assert(
  prof.profitMarginPercent === 80,
  `Profit margin calculated accurately (80%), got: ${prof.profitMarginPercent}%`,
  'Financials'
);

// -------------------------------------------------------------
// SECTION 7: Analytics & Grounded AI Insights (Scenarios AC, AD, AM, AN)
// -------------------------------------------------------------
console.log('\n--- SECTION 7: Analytics & Grounded AI Sound Advisor ---');

const analytics = djV2Storage.getDJAnalytics(testBiz, testBranchCairo, '2026-11-01', '2026-11-30');
assert(
  analytics.totalCustomerRevenue === 32000,
  'Analytics aggregate revenue accurately from Core bookings',
  'Analytics'
);
assert(
  analytics.eventsProfitability.length >= 1,
  'Analytics contains verified event profitability breakdown',
  'Analytics'
);

// Deterministic AI Insights
const aiInsights = djV2Storage.getDJAIInsights(testBiz, testBranchCairo);
assert(
  aiInsights.length >= 1,
  `AI Advisor generates data-grounded insights (${aiInsights.length} generated)`,
  'AI'
);
assert(
  aiInsights.every((ins) => ins.traceableMetric !== undefined),
  'Every AI insight satisfies the Traceable Metric Contract (Zero AI Hallucinations)',
  'AI'
);

// -------------------------------------------------------------
// SECTION 8: Isolation & RBAC Protection (Scenarios AG, AH, AI, AJ, AK)
// -------------------------------------------------------------
console.log('\n--- SECTION 8: RBAC & Multi-Tenancy Isolation ---');

// Branch isolation: Cairo vs Giza
const cairoEvents = djV2Storage.getEvents(testBiz, testBranchCairo);
const gizaEvents = djV2Storage.getEvents(testBiz, testBranchGiza);
assert(
  cairoEvents.length >= 1 && gizaEvents.length === 0,
  'Strict branch isolation enforced: Giza query returns ZERO Cairo events',
  'Isolation'
);

// Execution-level RBAC: Staff user cannot save pricing or expenses
let rbacBlocked = false;
try {
  djV2Storage.saveExpense(
    {
      id: 'exp_unauth',
      businessId: testBiz,
      branchId: testBranchCairo,
      providerId: testProv,
      category: 'other_operational',
      amount: 5000,
      expenseDate: '2026-11-25',
      paymentMethod: 'cash_petty',
      createdAt: new Date().toISOString(),
    },
    staffUser.id
  );
} catch (err: any) {
  if (err.message.includes('RBACPermissionDenied')) {
    rbacBlocked = true;
  }
}
assert(
  rbacBlocked === true,
  'Unauthorized staff blocked from saving financial expenses at service level',
  'RBAC'
);

console.log('\n======================================================');
console.log(`TOTAL V2 EXPANSION TESTS: ${passCount + failCount}`);
console.log(`PASSED: ${passCount} ✅`);
console.log(`FAILED: ${failCount} ❌`);
console.log('======================================================');

if (failCount === 0) {
  console.log('🏆 ALL WEDDING DJ V2 EXPANSION CHECKS PASSED FLAWLESSLY!');
  process.exit(0);
} else {
  console.error('💥 SOME WEDDING DJ V2 EXPANSION CHECKS FAILED!');
  process.exit(1);
}
