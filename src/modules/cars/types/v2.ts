import { VehicleCategory, VehicleStatus, DriverStatus, TripStop } from './index';

// -------------------------------------------------------------
// 1. Vehicle Lifecycle Extension
// -------------------------------------------------------------
export type VehicleOperationalStatus =
  | 'in_garage'
  | 'dispatched'
  | 'at_venue'
  | 'in_maintenance'
  | 'out_of_service';

export type FuelType =
  | 'gasoline_95'
  | 'gasoline_92'
  | 'gasoline_98'
  | 'electric'
  | 'hybrid';

export interface VehicleV2Extension {
  odometerKm: number;
  fuelType: FuelType;
  fuelTankCapacityLiters?: number;
  chassisNumberLastDigits?: string;
  trafficLicenseExpiry: string;           // YYYY-MM-DD
  periodicInspectionExpiry: string;        // YYYY-MM-DD
  insuranceCompany?: string;
  insurancePolicyNumber?: string;
  insuranceExpiry: string;                // YYYY-MM-DD
  purchaseDate?: string;
  purchaseCostEgp?: number;
  operationalStatus: VehicleOperationalStatus;
}

// -------------------------------------------------------------
// 2. Chauffeur Extension & Linkage
// -------------------------------------------------------------
export type LicenseCategory =
  | 'first_class'    // درجة أولى مهنية
  | 'second_class'   // درجة ثانية مهنية
  | 'third_class'    // درجة ثالثة مهنية
  | 'private';       // رخصة خاصة

export type DriverPayoutBasis =
  | 'monthly_salary' // راتب شهري
  | 'per_trip'       // عمولة لكل رحلة
  | 'hourly';        // أجر بالساعة

export interface DriverV2Extension {
  employeeId?: string;                   // Link to Core Employee (Source of truth for name, phone, branch, status)
  isExternalChauffeur: boolean;          // Freelance or external chauffeur
  licenseCategory: LicenseCategory;
  licenseNumber: string;
  licenseExpiryDate: string;             // YYYY-MM-DD
  assignedVehicleId?: string;
  payoutBasis: DriverPayoutBasis;
  defaultTripCompensationRate: number;   // EGP
  totalTripsCompleted: number;
}

// -------------------------------------------------------------
// 3. Operational CarTrip Entity (1 Booking -> N Trips)
// -------------------------------------------------------------
export type TripOperationalStatus =
  | 'scheduled'
  | 'dispatched'
  | 'at_pickup'
  | 'in_transit'
  | 'at_venue'
  | 'completed'
  | 'cancelled';

export type TripLegType =
  | 'bridal_lead'          // سيارة العروسين الرئيسية
  | 'family_convoy'        // موكب أهل العروسين
  | 'photoshoot_shuttle'   // جولة السيشن والتصوير
  | 'after_party_return';  // التوصيل للفندق بعد انتهاء الفرح

export interface CarTrip {
  id: string;
  bookingId: string;                     // Foreign key to Core Booking
  bookingNumber: string;
  businessId: string;
  branchId: string;
  providerId: string;
  vehicleId: string;
  driverId?: string;
  legType: TripLegType;
  pickupLocation: string;
  destinationLocation: string;
  stops: TripStop[];
  scheduledDate: string;                 // YYYY-MM-DD
  scheduledStartTime: string;            // HH:mm
  scheduledEndTime: string;              // HH:mm
  preparationBufferMinutes: number;      // e.g. 60 min
  postTripBufferMinutes: number;         // e.g. 45 min
  actualStartTime?: string;
  actualEndTime?: string;
  startOdometerKm?: number;
  endOdometerKm?: number;
  driverCompensationAmount: number;      // Actual operational payout to chauffeur (EGP)
  status: TripOperationalStatus;
  preTripHandoverId?: string;
  postTripReturnId?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// 4. Maintenance Work Orders
// -------------------------------------------------------------
export type MaintenanceCategory =
  | 'routine_oil_filter'   // تغيير زيت وفلاتر
  | 'tire_service'         // صيانة وتبديل إطارات
  | 'brake_system'         // تيل فرامل ونظام الفرامل
  | 'detailing_deep_clean' // تلميع وغسيل زفاف ملكي
  | 'air_conditioning'     // فحص وصيانة التكييف
  | 'suspension_shocks'    // نظام التعليق والمساعدين
  | 'periodic_inspection'  // فحص المرور الدوري
  | 'emergency_repair';    // إصلاح طارئ

export interface CarMaintenanceRecord {
  id: string;
  businessId: string;
  branchId: string;
  providerId: string;
  vehicleId: string;
  category: MaintenanceCategory;
  title: string;
  description: string;
  scheduledDate: string;                 // YYYY-MM-DD
  startTime: string;                     // HH:mm
  endTime: string;                       // HH:mm
  odometerKm?: number;
  cost: number;                          // EGP
  workshopOrVendorName?: string;
  invoiceRef?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  completedDate?: string;
  performedBy?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// 5. Fuel & Operational Expenses (Strict OPEX)
// -------------------------------------------------------------
export type CarExpenseCategory =
  | 'fuel'               // بنزين ووقود
  | 'toll_gates'         // كارتة وبوابات الطرق
  | 'parking_valet'      // جراج ورسوم ركن
  | 'car_wash'           // غسيل ونظافة طارئة
  | 'decor_procurement'  // تكلفة خامات الورود والزينة الحقيقية
  | 'driver_per_diem'    // وجبات وبدلات سائق
  | 'other_operational'; // نثريات تشغيلية

export interface CarExpenseLog {
  id: string;
  businessId: string;
  branchId: string;
  providerId: string;
  vehicleId: string;
  tripId?: string;
  bookingId?: string;
  driverId?: string;
  category: CarExpenseCategory;
  amount: number;                        // EGP
  expenseDate: string;                   // YYYY-MM-DD
  fuelLiters?: number;
  fuelPricePerLiter?: number;
  odometerKm?: number;
  paymentMethod: 'cash_petty' | 'company_card' | 'driver_reimbursement';
  receiptReference?: string;
  notes?: string;
  createdAt: string;
}

// -------------------------------------------------------------
// 6. Handover & Return Inspection Sheets
// -------------------------------------------------------------
export interface CarInspectionSheet {
  id: string;
  tripId: string;
  bookingId: string;
  vehicleId: string;
  driverId?: string;
  inspectorName: string;
  type: 'pre_trip_handover' | 'post_trip_return';
  inspectionTimestamp: string;
  odometerKm: number;
  fuelLevelQuarter: 1 | 2 | 3 | 4;       // 1/4, 2/4, 3/4, Full (4/4)
  exteriorCleanliness: 'spotless' | 'good' | 'dusty' | 'dirty';
  interiorCondition: 'flawless' | 'good' | 'needs_cleaning';
  acAirConditioningWorking: boolean;
  soundSystemAndScreensWorking: boolean;
  decorRibbonsSafelyMounted: boolean;
  existingScratchesOrDamages?: string;
  customerSignatureOrAcknowledgment?: boolean;
  createdAt: string;
}

// -------------------------------------------------------------
// 7. Pricing Snapshot (Immutable Historical Storage)
// -------------------------------------------------------------
export interface CarPricingSnapshot {
  calculatedAt: string;
  pricingEngineVersion: '2.0';
  currency: 'EGP';
  taxRateApplied: number;
  isTaxEnabled: boolean;
  basePackageSnapshot?: {
    packageId: string;
    packageName: string;
    basePrice: number;
    includedHours: number;
    includedTrips: number;
  };
  vehicleRatesSnapshot: {
    vehicleId: string;
    vehicleName: string;
    hourlyRate: number;
    tripRate: number;
  };
  surchargesApplied: {
    weekendSurchargeRate: number;
    weekendSurchargeAmount: number;
    highSeasonMultiplier: number;
    interGovernorateTravelFee: number;
    overtimeHourlyRate: number;
    extraStopRate: number;
  };
  breakdown: {
    baseAmount: number;
    extraHoursCount: number;
    extraHoursPrice: number;
    stopsCount: number;
    extraStopsPrice: number;
    customerDriverFee: number;
    addonsTotalAmount: number;
    grossSubtotal: number;
    discountAmount: number;
    netTaxableSubtotal: number;
    taxAmount: number;
    totalCommercialAmount: number;
    depositRequiredAmount: number;
  };
}

// -------------------------------------------------------------
// 8. Financial Unit Economics & Analytics Metrics
// -------------------------------------------------------------
export interface VehicleProfitabilityMetric {
  vehicleId: string;
  vehicleName: string;
  plateNumber: string;
  totalRevenue: number;                  // EGP
  directFuelCosts: number;              // EGP
  directMaintenanceCosts: number;       // EGP
  directDriverCompensation: number;      // EGP
  otherDirectExpenses: number;          // EGP
  totalOperatingCosts: number;          // EGP
  netOperationalProfit: number;         // EGP
  profitMarginPercent: number;          // %
  completedTripsCount: number;
  totalKmLogged: number;
}

export interface FleetUtilizationMetric {
  dateRange: { start: string; end: string };
  totalFleetCount: number;
  activeVehiclesCount: number;
  totalOccupiedHours: number;           // Numerator
  totalAvailableHours: number;          // Denominator (excludes maintenance and out-of-service)
  utilizationRatePercent: number;       // (Occupied / Available) * 100
  averageRevenuePerTrip: number;
  totalTripsScheduled: number;
}

export interface DocumentComplianceItem {
  id: string;
  entityId: string;
  entityType: 'vehicle' | 'driver';
  entityName: string;
  plateOrPhone: string;
  documentType: 'traffic_license' | 'inspection' | 'insurance' | 'driver_license';
  documentLabel: string;
  expiryDate: string;
  daysRemaining: number;
  status: 'valid' | 'expiring_soon' | 'critical' | 'expired';
}
