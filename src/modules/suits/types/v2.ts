import {
  SuitCategory,
  SuitStatus,
  SuitPricing,
  GroomMeasurements,
  SuitAccessoryCategory,
  SuitAlterationType,
} from './index';

// -------------------------------------------------------------
// DOMAIN A: Advanced Physical Garment Inventory & Components
// -------------------------------------------------------------
export type SuitComponentType =
  | 'jacket'
  | 'trousers'
  | 'vest'
  | 'shirt'
  | 'shoes'
  | 'accessories';

export type GarmentConditionGrade =
  | 'mint'         // جديد تماماً لم يُستأجر
  | 'excellent'    // ممتاز ونظيف جداً
  | 'good'         // جيد ومثالي للاستخدام
  | 'fair'         // متوسط به آثار استعمال مقبولة
  | 'damaged'      // متضرر وبحاجة لصيانة أو استبدال
  | 'retired';     // مُستهلك ومُخرَج من الخدمة

export type GarmentLifecycleStatus =
  | 'available'    // متاح للحجز
  | 'reserved'     // محجوز لحفل قادم
  | 'rented'       // مؤجر ومسلّم للعريس
  | 'fitting'      // في غرفة القياس والتجربة
  | 'alteration'   // في ورشة الترزي للتعديل
  | 'cleaning'     // في المغسلة للتنظيف الجاف والكي
  | 'maintenance'  // في الصيانة وترميم الخياطة
  | 'sold'         // تم بيعه نهائياً كشراء
  | 'retired'      // خرج من الخدمة للإهلاك
  | 'lost';        // مفقود

export interface SuitComponentItem {
  id: string;
  componentType: SuitComponentType;
  name: string;
  size: string;
  barcode: string;
  condition: GarmentConditionGrade;
  fabricNotes?: string;
  notes?: string;
}

export interface SuitPhysicalGarment {
  id: string;
  businessId: string;
  branchId: string;
  suitId: string;              // Model ID in catalog
  suitName: string;
  barcode: string;             // Unique garment barcode/QR (e.g. GAR-ST-1001)
  qrCodeValue: string;         // Resolvable QR string
  size: string;                // Physical size e.g. '48', '50', '52', '54', '56'
  color: string;
  components: SuitComponentItem[];
  conditionGrade: GarmentConditionGrade;
  status: GarmentLifecycleStatus;
  acquisitionDate: string;     // YYYY-MM-DD
  acquisitionCost: number;     // EGP
  rentalCount: number;         // Total times rented
  maxRentalLifecycle: number;  // Retirement threshold e.g. 18 times
  turnaroundBufferHours: number; // Configurable turnaround hours (default 24h)
  lastRentalDate?: string;
  currentBookingId?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// DOMAIN B: Measurement History, Drop Ratios & Tailoring Orders
// -------------------------------------------------------------
export type GroomDropRatio = 'drop_6' | 'drop_7' | 'drop_8'; // European/Italian Drop Standards
export type GroomFitPreference = 'ultra_slim' | 'tailored_slim' | 'regular_fit' | 'relaxed';

export interface GroomMeasurementSnapshot {
  id: string;
  measuredAt: string;          // ISO Timestamp
  measuredByEmployeeId?: string;
  measuredByEmployeeName?: string;
  measurements: GroomMeasurements;
  dropClassification?: GroomDropRatio;
  fitPreference?: GroomFitPreference;
  notes?: string;
}

export interface GroomMeasurementProfile {
  id: string;
  businessId: string;
  providerId: string;
  customerId: string;          // Link to canonical Core Customer
  customerName: string;
  customerPhone: string;
  currentMeasurements: GroomMeasurements;
  dropClassification?: GroomDropRatio;
  fitPreference?: GroomFitPreference;
  snapshots: GroomMeasurementSnapshot[];
  createdAt: string;
  updatedAt?: string;
}

export type SuitTailoringStatus =
  | 'requested'        // طُلب التعديل
  | 'assigned'         // أُسند لترزي محدد
  | 'in_progress'      // قيد الخياطة والضبط
  | 'quality_check'    // فحص الجودة والمطابقة
  | 'ready'            // جاهز للاستلام والبروفة النهائية
  | 'cancelled';       // ملغي

export interface SuitTailoringWorkOrder {
  id: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  bookingNumber: string;
  customerId: string;
  suitId: string;
  garmentId?: string;
  garmentBarcode?: string;
  assignedEmployeeId: string;  // Core Employee
  assignedEmployeeName: string;
  types: SuitAlterationType[];
  description: string;
  chalkingNotes?: string;
  seamAllowanceLimitCm?: number; // Maximum safe fabric let-out (e.g. 3cm)
  targetMeasurements?: GroomMeasurements;
  cost: number;
  status: SuitTailoringStatus;
  dueDate: string;             // YYYY-MM-DD
  completedDate?: string;
  qualityCheckedByEmployeeId?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// DOMAIN C: Handover Waybill & Itemized Return Inspection
// -------------------------------------------------------------
export interface SuitHandoverWaybill {
  id: string;
  waybillNumber: string;       // Stable ID e.g. WAY-ST-2026-001
  businessId: string;
  branchId: string;
  bookingId: string;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  garmentId: string;
  garmentBarcode: string;
  size: string;
  componentsIncluded: SuitComponentItem[];
  accessoriesIncluded: {
    accessoryId: string;
    name: string;
    quantity: number;
    rentalPrice: number;
  }[];
  conditionBeforeRelease: GarmentConditionGrade;
  releaseDateTime: string;     // ISO Timestamp
  expectedReturnDate: string;  // YYYY-MM-DD
  dispatchedByEmployeeId: string;
  dispatchedByEmployeeName: string;
  customerSigned: boolean;
  customerAcknowledgementNote?: string;
  notes?: string;
  createdAt: string;
}

export interface SuitReturnItemCheck {
  componentType: SuitComponentType | 'accessory' | 'packaging';
  name: string;
  isReturned: boolean;
  condition: GarmentConditionGrade;
  damageCharge: number;
  replacementFee: number;
  notes?: string;
}

export interface SuitItemizedReturnInspection {
  id: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  bookingNumber: string;
  waybillId?: string;
  garmentId: string;
  garmentBarcode: string;
  inspectedByEmployeeId: string;
  inspectedByEmployeeName: string;
  inspectionDate: string;      // YYYY-MM-DD
  itemsChecklist: SuitReturnItemCheck[];
  totalDamageCharge: number;
  totalLateCharge: number;
  totalCleaningCharge: number;
  depositRetained: number;
  depositRefunded: number;
  refundPaymentMethod?: string;
  finalConditionGrade: GarmentConditionGrade;
  nextAction: 'ready_for_cleaning' | 'ready_for_repair' | 'ready_for_rental' | 'retired';
  notes?: string;
  createdAt: string;
}

// -------------------------------------------------------------
// DOMAIN D: Accessories Inventory & Tuxedo Bundles
// -------------------------------------------------------------
export interface SuitAccessoryInventoryItem {
  id: string;
  accessoryId: string;         // Link to V1 SuitAccessoryAddon
  businessId: string;
  branchId: string;
  name: string;
  category: SuitAccessoryCategory;
  totalQuantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  lostQuantity: number;
  rentalPrice: number;
  replacementCost: number;     // EGP
  notes?: string;
}

export interface SuitBundleDefinition {
  id: string;
  businessId: string;
  branchId?: string;
  name: string;
  nameEn: string;
  description: string;
  includedComponentCategories: (SuitCategory | SuitAccessoryCategory)[];
  packagePrice: number;        // Bundled price
  standaloneSumPrice: number;  // Price if booked separately
  discountAmount: number;
  isActive: boolean;
  coverImage?: string;
}

// -------------------------------------------------------------
// DOMAIN E: Cleaning Batches & Garment Lifecycle Costing
// -------------------------------------------------------------
export interface SuitCleaningBatch {
  id: string;
  batchNumber: string;         // CLN-ST-2026-001
  businessId: string;
  branchId: string;
  cleanerType: 'internal' | 'external_dry_cleaner';
  vendorName?: string;
  garmentIds: string[];
  garmentsCount: number;
  sentDate: string;            // YYYY-MM-DD
  expectedReturnDate: string;  // YYYY-MM-DD
  actualReturnDate?: string;
  totalCost: number;           // EGP
  status: 'dispatched' | 'in_process' | 'delivered' | 'cancelled';
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface GarmentLifecycleLog {
  id: string;
  garmentId: string;
  businessId: string;
  eventType: 'rental' | 'cleaning' | 'alteration' | 'repair' | 'sale' | 'retirement';
  cost: number;
  revenue: number;
  date: string;
  referenceId?: string;
  notes?: string;
}

// -------------------------------------------------------------
// DOMAIN H: Financial Analytics, Unit Economics & Grounded AI
// -------------------------------------------------------------
export interface SuitUnitEconomics {
  garmentId: string;
  garmentBarcode: string;
  modelName: string;
  size: string;
  totalRentalRevenue: number;
  totalSaleRevenue: number;
  totalCommercialRevenue: number;
  directCleaningCosts: number;
  directTailoringCosts: number;
  directMaintenanceCosts: number;
  directOperationalCosts: number;
  unitOperationalContribution: number; // Commercial Revenue - Direct Costs
  contributionMarginPercent: number;
  rentalCyclesCount: number;
}

export interface SuitUtilizationMetric {
  garmentId: string;
  garmentBarcode: string;
  modelName: string;
  size: string;
  rentalDays: number;
  availableDays: number;
  blockedDays: number;
  utilizationPercent: number;
}

export interface SuitTraceableMetric {
  category: string;
  keyMetricValue: number;
  thresholdApplied: number;
  periodDays?: number;
}

export interface SuitAIInsight {
  id: string;
  type:
    | 'fit_recommendation'
    | 'style_recommendation'
    | 'inventory_demand'
    | 'wear_alert'
    | 'underutilization'
    | 'summary';
  title: string;
  description: string;
  actionLabel?: string;
  confidence: 'high' | 'medium' | 'advisory';
  metricBadge?: string;
  traceableMetric: SuitTraceableMetric;
}

export interface SuitDailyOpsSummary {
  critical: {
    overdueReturns: number;
    missingGarments: number;
    delayedTailoring: number;
    delayedCleaning: number;
  };
  today: {
    fittingsToday: number;
    pickupsToday: number;
    returnsToday: number;
    tailoringDueToday: number;
  };
  upcoming: {
    weddingsNext24h: number;
    weddingsNext48h: number;
    weddingsNext7d: number;
  };
}
