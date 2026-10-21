import './setup_polyfill';
import { storage } from '../src/services/storage';
import { carStorage } from '../src/modules/cars/services/carStorage';
import { carV2Storage } from '../src/modules/cars/services/carV2Storage';
import { Employee, Booking } from '../src/types';
import { Driver, Vehicle } from '../src/modules/cars/types';
import {
  CarTrip,
  CarMaintenanceRecord,
  CarExpenseLog,
} from '../src/modules/cars/types/v2';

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

console.log('======================================================');
console.log('🚀 STARTING COMPREHENSIVE WEDDING CARS V2 EXPANSION AUDIT');
console.log('======================================================\n');

const testBiz = 'biz_cars_v2_test';
const testBranchCairo = 'br_cars_cairo';
const testBranchGiza = 'br_cars_giza';
const testProv = 'prov_egypt_1';

// -------------------------------------------------------------
// SECTION 1: Driver Architecture & Core Employee Linkage
// -------------------------------------------------------------
console.log('--- SECTION 1: Driver Architecture & Core Employee Linkage ---');

// Setup canonical Core employees
const activeEmp: Employee = {
  id: 'emp_chauffeur_active',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  name: 'الكابتن تامر الشناوي (معتمد)',
  phone: '01011112222',
  email: 'tamer@example.com',
  role: 'staff',
  permissions: ['cars.manage_drivers'],
  status: 'active',
  hireDate: '2023-01-01',
  createdAt: new Date().toISOString(),
};
storage.saveEmployee(activeEmp);

const onLeaveEmp: Employee = {
  id: 'emp_chauffeur_onleave',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  name: 'الكابتن محمود البدري (إجازة رسمية)',
  phone: '01033334444',
  email: 'mahmoud@example.com',
  role: 'staff',
  permissions: ['cars.manage_drivers'],
  status: 'on_leave',
  hireDate: '2023-02-01',
  createdAt: new Date().toISOString(),
};
storage.saveEmployee(onLeaveEmp);

// Setup Drivers linked to employees
const driverLinkedActive: Driver = {
  id: 'drv_v2_active',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  employeeId: 'emp_chauffeur_active',
  name: 'Fallback Name',
  phone: '01000000000',
  licenseNumber: 'LIC-CAIRO-8899',
  licenseExpiryDate: '2027-12-31',
  rating: 4.9,
  status: 'available',
  active: true,
  uniformCompliance: true,
  defaultTripCompensationRate: 600,
  createdAt: new Date().toISOString(),
};
carStorage.saveDriver(driverLinkedActive);

const driverLinkedOnLeave: Driver = {
  id: 'drv_v2_onleave',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  employeeId: 'emp_chauffeur_onleave',
  name: 'Fallback Name 2',
  phone: '01000000000',
  licenseNumber: 'LIC-CAIRO-1122',
  licenseExpiryDate: '2027-12-31',
  rating: 4.8,
  status: 'available',
  active: true,
  defaultTripCompensationRate: 600,
  createdAt: new Date().toISOString(),
};
carStorage.saveDriver(driverLinkedOnLeave);

// External freelance driver without Core Employee
const freelanceDriver: Driver = {
  id: 'drv_v2_freelance',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  name: 'الكابتن أحمد شاكر (سائق حر متعاقد)',
  phone: '01299998888',
  licenseNumber: 'LIC-FREE-5544',
  licenseExpiryDate: '2026-11-30',
  rating: 4.7,
  status: 'available',
  active: true,
  defaultTripCompensationRate: 750,
  createdAt: new Date().toISOString(),
};
carStorage.saveDriver(freelanceDriver);

// 1.1 Verify Core Employee Canonical Resolution
const resolvedActive = carV2Storage.getDriverWithEmployeeDetails(driverLinkedActive);
assert(
  resolvedActive.name === 'الكابتن تامر الشناوي (معتمد)' &&
  resolvedActive.phone === '01011112222' &&
  resolvedActive.isAssignable === true,
  'Linked Driver resolves name & phone dynamically from canonical Core Employee',
  'driver'
);

// 1.2 Verify Freelance driver retains direct profile info
const resolvedFreelance = carV2Storage.getDriverWithEmployeeDetails(freelanceDriver);
assert(
  resolvedFreelance.name === 'الكابتن أحمد شاكر (سائق حر متعاقد)' &&
  resolvedFreelance.isAssignable === true,
  'Freelance Driver without employeeId retains direct profile attributes',
  'driver'
);

// 1.3 Verify Inactive / On Leave Core Employee Blocks Driver Availability
const resolvedOnLeave = carV2Storage.getDriverWithEmployeeDetails(driverLinkedOnLeave);
assert(
  resolvedOnLeave.isAssignable === false &&
  resolvedOnLeave.blockReason?.includes('إجازة رسمية'),
  'Core Employee with status="on_leave" is strictly blocked from dispatch/assignment',
  'driver'
);

// -------------------------------------------------------------
// SECTION 2: Multi-Trip Operations Under Core Booking
// -------------------------------------------------------------
console.log('\n--- SECTION 2: Multi-Trip Operations Under Core Booking ---');

// Setup Vehicle
const testCar: Vehicle = {
  id: 'veh_v2_mercedes',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  make: 'مرسيدس بنز',
  model: 'S-Class Maybach',
  year: 2024,
  plateNumber: 'ق ص د 5555',
  color: 'أبيض لؤلؤي ملكي',
  category: 'luxury_sedan',
  seatingCapacity: 4,
  baseHourlyRate: 2000,
  dailyRate: 15000,
  status: 'active',
  active: true,
  hasAirConditioning: true,
  hasSoundSystem: true,
  hasDecorMounts: true,
  fuelType: 'gasoline_95',
  odometerKm: 35000,
  licenseExpiryDate: '2027-06-01',
  insuranceExpiryDate: '2027-06-01',
  createdAt: new Date().toISOString(),
};
carStorage.saveVehicle(testCar);

// Create Core Booking
const bookingV2: Booking = {
  id: 'bk_v2_1001',
  bookingNumber: 'BK-CAR-V2-1001',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  customerId: 'cust_v2_groom',
  serviceIds: ['car_pkg_maybach'],
  bookingDate: '2026-11-01',
  eventDate: '2026-11-15',
  startTime: '14:00',
  endTime: '22:00',
  totalAmount: 18000,
  depositAmount: 5000,
  paidAmount: 5000,
  status: 'confirmed',
  paymentStatus: 'partial',
  carDetails: {
    vehicleId: testCar.id,
    vehicleName: `${testCar.make} ${testCar.model}`,
    vehiclePlate: testCar.plateNumber,
    vehicleCategory: testCar.category,
    driverId: driverLinkedActive.id,
    driverName: resolvedActive.name,
    withDriver: true,
    pickupLocation: 'مصر الجديدة - قصر العروبة',
    destinationLocation: 'التجمع الخامس - فندق الفورسيزونز',
    eventDate: '2026-11-15',
    startTime: '14:00',
    endTime: '22:00',
    durationHours: 8,
    driverFee: 1500, // Charged to customer
  },
  createdAt: new Date().toISOString(),
};
storage.saveBooking(bookingV2);

// Add primary bridal trip and secondary convoy trip under the same booking
const trip1: CarTrip = {
  id: 'trip_v2_lead',
  bookingId: bookingV2.id,
  bookingNumber: bookingV2.bookingNumber,
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  vehicleId: testCar.id,
  driverId: driverLinkedActive.id,
  legType: 'bridal_lead',
  pickupLocation: 'مصر الجديدة',
  destinationLocation: 'الفورسيزونز التجمع',
  scheduledDate: '2026-11-15',
  scheduledStartTime: '14:00',
  scheduledEndTime: '22:00',
  preparationBufferMinutes: 60,
  postTripBufferMinutes: 45,
  driverCompensationAmount: 650, // Actual operating compensation paid to driver
  status: 'completed',
  startOdometerKm: 35000,
  endOdometerKm: 35120,
  createdAt: new Date().toISOString(),
};
carV2Storage.saveTrip(trip1);

const trip2: CarTrip = {
  id: 'trip_v2_return',
  bookingId: bookingV2.id,
  bookingNumber: bookingV2.bookingNumber,
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  vehicleId: testCar.id,
  driverId: driverLinkedActive.id,
  legType: 'after_party_return',
  pickupLocation: 'الفورسيزونز التجمع',
  destinationLocation: 'مصر الجديدة - منزل الزوجية',
  scheduledDate: '2026-11-15',
  scheduledStartTime: '23:30',
  scheduledEndTime: '02:00',
  crossesMidnight: true,
  preparationBufferMinutes: 30,
  postTripBufferMinutes: 30,
  driverCompensationAmount: 400,
  status: 'scheduled',
  createdAt: new Date().toISOString(),
};
carV2Storage.saveTrip(trip2);

const bookingTrips = carV2Storage.getTripsByBookingId(bookingV2.id);
assert(
  bookingTrips.length === 2,
  'Core Booking successfully associates multiple operational CarTrips (bridal lead & return)',
  'trips'
);

const leadTrip = bookingTrips.find((t) => t.id === 'trip_v2_lead');
assert(
  bookingV2.carDetails?.vehicleId === testCar.id &&
  leadTrip?.driverCompensationAmount === 650 &&
  bookingV2.carDetails?.driverFee === 1500,
  'Clean separation: Booking holds commercial driver fee (1500) while CarTrip holds actual compensation (650)',
  'trips'
);

// -------------------------------------------------------------
// SECTION 3: Maintenance Lockout & Extended Availability Engine
// -------------------------------------------------------------
console.log('\n--- SECTION 3: Maintenance Lockout & Extended Availability Engine ---');

const maintenanceRecord: CarMaintenanceRecord = {
  id: 'maint_v2_001',
  vehicleId: testCar.id,
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  category: 'routine_oil_filter',
  title: 'صيانة دورية 40 ألف كم',
  description: 'صيانة دورية 40 ألف كم + تغيير زيت المحرك وفحمات الفرامل',
  workshopOrVendorName: 'مركز صيانة النجم الفضي المعتمد',
  scheduledDate: '2026-11-20',
  startTime: '08:00',
  endTime: '18:00',
  status: 'scheduled',
  cost: 4500,
  invoiceRef: 'INV-WS-9921',
  createdAt: new Date().toISOString(),
};
carV2Storage.saveMaintenanceRecord(maintenanceRecord);

// Test scheduling trip during maintenance window (should throw)
let maintenanceBlocked = false;
try {
  carV2Storage.saveTrip({
    id: 'trip_v2_collision_maint',
    bookingId: 'bk_temp',
    bookingNumber: 'BK-TEMP',
    businessId: testBiz,
    branchId: testBranchCairo,
    providerId: testProv,
    vehicleId: testCar.id,
    driverId: freelanceDriver.id,
    legType: 'bridal_lead',
    pickupLocation: 'الرحاب',
    destinationLocation: 'القاهرة الجديدة',
    scheduledDate: '2026-11-20',
    scheduledStartTime: '10:00',
    scheduledEndTime: '14:00',
    preparationBufferMinutes: 30,
    postTripBufferMinutes: 30,
    driverCompensationAmount: 500,
    status: 'scheduled',
    createdAt: new Date().toISOString(),
  });
} catch (maintErr: any) {
  if (maintErr.message.includes('صيانة') || maintErr.message.includes('ورشة')) {
    maintenanceBlocked = true;
  }
}
assert(
  maintenanceBlocked,
  'Vehicle maintenance interval strictly blocks new trip dispatch during workshop hours',
  'maintenance'
);

// Test booking driver who is on leave (should throw)
let driverBlocked = false;
try {
  carV2Storage.saveTrip({
    id: 'trip_v2_collision_onleave',
    bookingId: 'bk_temp2',
    bookingNumber: 'BK-TEMP2',
    businessId: testBiz,
    branchId: testBranchCairo,
    providerId: testProv,
    vehicleId: testCar.id,
    driverId: driverLinkedOnLeave.id, // On Leave
    legType: 'bridal_lead',
    pickupLocation: 'المعادي',
    destinationLocation: 'الزمالك',
    scheduledDate: '2026-11-25',
    scheduledStartTime: '14:00',
    scheduledEndTime: '18:00',
    preparationBufferMinutes: 30,
    postTripBufferMinutes: 30,
    driverCompensationAmount: 500,
    status: 'scheduled',
    createdAt: new Date().toISOString(),
  });
} catch (driverErr: any) {
  if (driverErr.message.includes('إجازة') || driverErr.message.includes('غير نشط')) {
    driverBlocked = true;
  }
}
assert(
  driverBlocked,
  'Assigning driver whose Core Employee status="on_leave" throws strict operational error',
  'driver'
);

// -------------------------------------------------------------
// SECTION 4: True Profitability & Unit Economics Model
// -------------------------------------------------------------
console.log('\n--- SECTION 4: True Profitability & Unit Economics Model ---');

// Log actual operational expenses for testCar
const fuelExpense: CarExpenseLog = {
  id: 'exp_v2_fuel_1',
  vehicleId: testCar.id,
  tripId: trip1.id,
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  category: 'fuel',
  amount: 650,
  expenseDate: '2026-11-15',
  fuelLiters: 45,
  paymentMethod: 'company_card',
  receiptReference: 'RCP-GAS-8877',
  createdAt: new Date().toISOString(),
};
carV2Storage.saveExpense(fuelExpense);

const tollExpense: CarExpenseLog = {
  id: 'exp_v2_toll_1',
  vehicleId: testCar.id,
  tripId: trip1.id,
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  category: 'toll_gates',
  amount: 150,
  expenseDate: '2026-11-15',
  paymentMethod: 'cash_petty',
  createdAt: new Date().toISOString(),
};
carV2Storage.saveExpense(tollExpense);

const detailingExpense: CarExpenseLog = {
  id: 'exp_v2_detailing_1',
  vehicleId: testCar.id,
  businessId: testBiz,
  branchId: testBranchCairo,
  providerId: testProv,
  category: 'car_wash',
  amount: 300,
  expenseDate: '2026-11-14',
  paymentMethod: 'cash_petty',
  createdAt: new Date().toISOString(),
};
carV2Storage.saveExpense(detailingExpense);

// Calculate vehicle unit economics
const profitabilityList = carV2Storage.calculateVehicleProfitability(testBiz, testBranchCairo);
const carProf = profitabilityList.find((p) => p.vehicleId === testCar.id);

assert(
  carProf !== undefined,
  'Vehicle profitability model successfully aggregates unit metrics',
  'profitability'
);

if (carProf) {
  // Revenue from booking: 18000
  // Fuel: 650
  // Other Expenses: Tolls 150 + Wash 300 = 450
  // Maintenance: 4500
  // Driver Compensation: 650 (trip1) + 400 (trip2) = 1050
  // Total Costs: 650 + 450 + 4500 + 1050 = 6650
  // Net Profit: 18000 - 6650 = 11350
  assert(
    carProf.totalRevenue === 18000,
    `Total customer revenue matches commercial agreement (18000), got: ${carProf.totalRevenue}`,
    'profitability'
  );
  assert(
    carProf.directFuelCosts === 650,
    `Direct fuel costs accurately aggregated (650), got: ${carProf.directFuelCosts}`,
    'profitability'
  );
  assert(
    carProf.directDriverCompensation === 1050,
    `Driver compensation strictly uses actual paid compensation (1050), not customer fee, got: ${carProf.directDriverCompensation}`,
    'profitability'
  );
  assert(
    carProf.directMaintenanceCosts === 4500,
    `Direct maintenance costs correctly aggregated (4500), got: ${carProf.directMaintenanceCosts}`,
    'profitability'
  );
  assert(
    carProf.netOperationalProfit === 11350,
    `Net Operational Profit matches exact formula: Revenue - Operating Costs = 11350, got: ${carProf.netOperationalProfit}`,
    'profitability'
  );
  assert(
    carProf.profitMarginPercent === Math.round((11350 / 18000) * 1000) / 10,
    `Profit margin percentage calculated accurately (${carProf.profitMarginPercent}%)`,
    'profitability'
  );
}

// -------------------------------------------------------------
// SECTION 5: Date-Aware Fleet Utilization Engine
// -------------------------------------------------------------
console.log('\n--- SECTION 5: Date-Aware Fleet Utilization Engine ---');

const utilization = carV2Storage.calculateFleetUtilization(testBiz, testBranchCairo, '2026-11-01', '2026-11-30');
assert(
  utilization.totalFleetCount >= 1,
  'Fleet vehicle count detected in utilization denominator',
  'utilization'
);
assert(
  utilization.totalOccupiedHours > 0,
  `Occupied operational hours calculated correctly (${utilization.totalOccupiedHours} hrs)`,
  'utilization'
);
assert(
  utilization.totalAvailableHours > 0,
  `Dynamic available fleet hours computed dynamically excluding downtime (${utilization.totalAvailableHours} hrs)`,
  'utilization'
);
assert(
  utilization.utilizationRatePercent >= 0 && utilization.utilizationRatePercent <= 100,
  `Fleet utilization rate bounded between 0% and 100% (${utilization.utilizationRatePercent}%)`,
  'utilization'
);

// -------------------------------------------------------------
// SECTION 6: Document Compliance & Expiry Alert Engine
// -------------------------------------------------------------
console.log('\n--- SECTION 6: Document Compliance & Expiry Alert Engine ---');

// Create vehicle with expiring document (within 5 days = critical)
const expiringCar: Vehicle = {
  id: 'veh_v2_expiring',
  providerId: testProv,
  businessId: testBiz,
  branchId: testBranchCairo,
  make: 'كرايسلر',
  model: '300C ليموزين ممتد',
  year: 2023,
  plateNumber: 'س ي ر 9999',
  category: 'stretch_limo',
  seatingCapacity: 8,
  baseHourlyRate: 2500,
  status: 'active',
  active: true,
  // Expiring in 5 days from now
  licenseExpiryDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
  insuranceExpiryDate: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
  createdAt: new Date().toISOString(),
};
carStorage.saveVehicle(expiringCar);

const complianceReport = carV2Storage.getDocumentCompliance(testBiz, testBranchCairo);
const criticalDoc = complianceReport.find(
  (c) => c.entityId === expiringCar.id && c.documentType === 'traffic_license'
);

assert(
  criticalDoc !== undefined && criticalDoc.status === 'critical',
  'Traffic license expiring in 5 days correctly flagged as "critical"',
  'compliance'
);

// -------------------------------------------------------------
// SECTION 7: Deterministic AI Fleet Advisor
// -------------------------------------------------------------
console.log('\n--- SECTION 7: Deterministic AI Fleet Advisor ---');

const aiInsights = carV2Storage.getAIFleetInsights(testBiz, testBranchCairo);
assert(
  aiInsights.length >= 2,
  `AI Advisor generates data-grounded insights (${aiInsights.length} insights produced)`,
  'ai_advisor'
);
const complianceInsight = aiInsights.find((i) => i.type === 'compliance');
assert(
  complianceInsight !== undefined && complianceInsight.title.includes('تراخيص'),
  'AI Advisor flags immediate compliance & license renewals accurately',
  'ai_advisor'
);

// -------------------------------------------------------------
// SECTION 8: Branch Isolation in V2 Operations
// -------------------------------------------------------------
console.log('\n--- SECTION 8: Branch Isolation in V2 Operations ---');

const cairoTrips = carV2Storage.getTrips(testBiz, testBranchCairo);
const gizaTrips = carV2Storage.getTrips(testBiz, testBranchGiza);

assert(
  cairoTrips.length >= 2,
  'Cairo branch returns its operational trips',
  'isolation'
);
assert(
  gizaTrips.length === 0,
  'Giza branch returns zero trips (strict branch isolation maintained in V2 storage)',
  'isolation'
);

console.log('\n======================================================');
const passed = results.filter((r) => r.passed).length;
const failed = results.filter((r) => !r.passed).length;
console.log(`TOTAL V2 EXPANSION TESTS: ${results.length}`);
console.log(`PASSED: ${passed} ✅`);
console.log(`FAILED: ${failed} ${failed > 0 ? '❌' : ''}`);
console.log('======================================================');

if (failed === 0) {
  console.log('🏆 ALL WEDDING CARS V2 EXPANSION CHECKS PASSED FLAWLESSLY!\n');
} else {
  console.error('💥 SOME V2 CHECKS FAILED. INVESTIGATE LOGS ABOVE.\n');
  process.exit(1);
}
