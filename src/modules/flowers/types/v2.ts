import {
  FlowerCategory,
  FlowerArrangementCategory,
  FlowerSeasonalStatus,
  FlowerOrigin,
  FlowerProduct,
  FlowerArrangement,
  FlowerService,
  FlowerPackage,
  FlowerSupplier,
  FlowerDeliveryZone,
  CustomFloralPreferences,
  FlowerBookingDetails,
} from './index';

// =============================================================
// DOMAIN 1: Floral Catalog & Design Studio
// =============================================================
export type FlowerVarietyCategory =
  | 'fresh_flower'
  | 'artificial_flower'
  | 'greenery'
  | 'foliage'
  | 'exotic'
  | 'succulent'
  | 'dried_flower';

export type FlowerArrangementTypeV2 =
  | 'bridal_bouquet'
  | 'bridesmaid_bouquet'
  | 'corsage'
  | 'boutonniere'
  | 'table_arrangement'
  | 'centerpiece_tall'
  | 'centerpiece_low'
  | 'stage_arrangement'
  | 'backdrop_arrangement'
  | 'entrance_arch'
  | 'car_decoration'
  | 'cake_flowers'
  | 'photo_area_arrangement'
  | 'aisle_marker'
  | 'hanging_installation'
  | 'custom_arrangement';

export type FloralDesignStyle =
  | 'classic_royal'
  | 'bohemian'
  | 'modern_minimal'
  | 'rustic'
  | 'romantic_pastel'
  | 'glamorous_luxury'
  | 'garden_wild'
  | 'vintage';

export type FloralSeason = 'all_year' | 'spring' | 'summer' | 'autumn' | 'winter';

export interface FloralMoodboardItem {
  id: string;
  title: string;
  imageUrl: string;
  notes?: string;
  tags: string[];
}

export type FloralDesignStatus =
  | 'draft'
  | 'proposed'
  | 'revised'
  | 'approved'
  | 'production_ready'
  | 'cancelled';

export interface FloralDesignRevision {
  revisionNumber: number;
  updatedAt: string;
  notes: string;
  changesSummary: string;
  authorEmployeeId: string;
}

export interface ApprovedDesignSnapshot {
  id: string;
  designId: string;
  briefId: string;
  bookingId: string;
  customerId: string;
  approvedAt: string;
  approvedByCustomerRef: string;
  snapshotVersion: number;
  arrangementsSnapshot: Array<{
    arrangementId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    total: number;
    selectedColors: string[];
    flowerVarieties: string[];
    bomSummary: string[];
  }>;
  totalAgreedPrice: number;
  depositAgreed: number;
  materialCostSnapshot: number;
  colorPalette: string[];
  notes: string;
  isLocked: boolean;
}

export interface FlowerArrangementV2 {
  id: string;
  businessId: string;
  branchId: string;
  sku: string;
  name: string;
  nameAr: string;
  category: FlowerArrangementTypeV2;
  description: string;
  style: FloralDesignStyle;
  colorPalette: string[];
  seasonality: FloralSeason;
  defaultDurationMinutes: number;
  basePrice: number;
  laborFee: number;
  estimatedMaterialCost: number;
  targetMarginPercentage: number;
  moodboardItems: FloralMoodboardItem[];
  revisions: FloralDesignRevision[];
  currentRevision: number;
  status: FloralDesignStatus;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 2: Wedding Floral Brief (Core Booking / Wedding Linkage)
// =============================================================
export interface WeddingFloralBrief {
  id: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  weddingId?: string;
  customerId: string;
  weddingDate: string;
  venue: string;
  guestCount: number;
  tableCount: number;
  brideBouquetRequirements: {
    style: string;
    preferredFlowers: string[];
    colorPalette: string[];
    notes: string;
  };
  groomBoutonniereRequirements: {
    count: number;
    style: string;
    flower: string;
  };
  bridesmaidFlowers: {
    count: number;
    bouquetOrCorsage: 'bouquet' | 'corsage';
    notes: string;
  };
  familyFlowers: {
    boutonniereCount: number;
    corsageCount: number;
    notes: string;
  };
  stageDecor: {
    backdropType: string;
    archType: string;
    sofaSideFlorals: boolean;
    dimensionsMeters?: string;
    notes: string;
  };
  entranceDecor: {
    welcomeArch: boolean;
    aisleStandsCount: number;
    pathwayFlorals: boolean;
    notes: string;
  };
  tableDecor: {
    guestTableCenterpiecesCount: number;
    centerpieceType: 'tall' | 'low' | 'runner';
    vipTablesCount: number;
    notes: string;
  };
  carDecor: {
    vehicleCount: number;
    ribbonColor: string;
    floralStyle: string;
    notes: string;
  };
  cakeDecor: {
    tierCount: number;
    floralStyle: string;
    notes: string;
  };
  photoAreaDecor: {
    backdropWall: boolean;
    photoCornerFloral: boolean;
    notes: string;
  };
  additionalLocations: Array<{
    locationName: string;
    description: string;
    notes: string;
  }>;
  style: FloralDesignStyle;
  colorPalette: string[];
  budget: number;
  clientRequirementsNotes: string;
  status: FloralDesignStatus;
  currentRevision: number;
  approvedSnapshotId?: string;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 3: Floral BOM & Recipe System
// =============================================================
export interface FloralBOMLine {
  id: string;
  inventoryItemId: string;
  inventoryItemName: string;
  category: FlowerInventoryCategory;
  requiredQuantity: number;
  unit: string;
  wasteAllowancePercentage: number; // e.g. 10 for 10%
  wasteQuantity: number;            // requiredQuantity * (wasteAllowancePercentage / 100)
  expectedConsumption: number;      // requiredQuantity + wasteQuantity
  unitCost: number;                 // EGP
  estimatedMaterialCost: number;    // expectedConsumption * unitCost
  actualQuantityConsumed?: number;
  actualWasteQuantity?: number;
  varianceReason?: string;
}

export interface FloralArrangementRecipe {
  id: string;
  businessId: string;
  branchId: string;
  arrangementId: string;
  recipeName: string;
  version: number;
  bomLines: FloralBOMLine[];
  laborMinutes: number;
  laborCost: number;
  overheadCost: number;
  totalMaterialCost: number;
  totalProductionCost: number;
  suggestedRetailPrice: number;
  effectiveDate: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 4: Flower Inventory & Procurement
// =============================================================
export type FlowerInventoryCategory =
  | 'fresh_flowers'
  | 'artificial_flowers'
  | 'greenery'
  | 'ribbons'
  | 'floral_foam'
  | 'wrapping'
  | 'vases'
  | 'stands'
  | 'decorative_materials'
  | 'consumables';

export type FlowerStockMovementType =
  | 'purchase'
  | 'reservation'
  | 'release_reservation'
  | 'consumption'
  | 'waste'
  | 'damage'
  | 'adjustment'
  | 'return'
  | 'transfer';

export interface FlowerInventoryItemV2 {
  id: string;
  businessId: string;
  branchId: string;
  sku: string;
  name: string;
  nameAr: string;
  category: FlowerInventoryCategory;
  varietyOrGrade: string;
  color: string;
  unit: string;
  quantityOnHand: number;
  reservedQuantity: number;
  availableQuantity: number; // quantityOnHand - reservedQuantity
  purchaseCost: number;
  salePrice: number;
  supplierId: string;
  batchId: string;
  receivedAt: string;
  freshnessExpiryDate: string;
  daysFreshRemaining: number;
  storageLocation: 'cold_room_1' | 'cold_room_2' | 'ambient_warehouse' | 'display_floor';
  reorderThreshold: number;
  status: 'fresh' | 'acceptable' | 'near_expiry' | 'wilted' | 'depleted';
  active: boolean;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FlowerStockMovementV2 {
  id: string;
  businessId: string;
  branchId: string;
  inventoryItemId: string;
  movementType: FlowerStockMovementType;
  quantityChanged: number; // positive = added, negative = deducted
  quantityBefore: number;
  quantityAfter: number;
  reason: string;
  referenceId: string;     // Stable idempotency key
  bookingId?: string;
  productionId?: string;
  purchaseOrderId?: string;
  recordedByEmployeeId: string;
  timestamp: string;
}

export interface FlowerPOItem {
  inventoryItemId: string;
  itemName: string;
  requestedQuantity: number;
  receivedQuantity: number;
  damagedQuantity: number;
  unitCost: number;
  totalCost: number;
  notes?: string;
}

export interface FlowerPurchaseOrderV2 {
  id: string;
  poNumber: string;
  businessId: string;
  branchId: string;
  supplierId: string;
  supplierName: string;
  orderDate: string;
  expectedDeliveryDate: string;
  actualDeliveryDate?: string;
  status: 'draft' | 'ordered' | 'partially_received' | 'received' | 'cancelled';
  items: FlowerPOItem[];
  totalAmount: number;
  paidAmount: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  coldChainVerified: boolean;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 5: Production & Workshop Operations
// =============================================================
export type ProductionStage =
  | 'materials_reserved'
  | 'production_scheduled'
  | 'in_production'
  | 'quality_check'
  | 'ready_for_dispatch'
  | 'rework'
  | 'completed'
  | 'cancelled';

export type QCStatus = 'pending' | 'passed' | 'failed' | 'rework_required';

export interface FloralQCChecklist {
  matchesDesign: boolean;
  flowerColorCorrect: boolean;
  quantityCorrect: boolean;
  wrappingCorrect: boolean;
  structuralStability: boolean;
  accessoriesIncluded: boolean;
  noVisibleDamage: boolean;
  freshnessAcceptable: boolean;
  labelingCorrect: boolean;
}

export interface FloralProductionTaskV2 {
  id: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  arrangementId: string;
  arrangementName: string;
  quantity: number;
  recipeId: string;
  assignedEmployeeId: string;     // Canonical linkage to Core Employee
  assignedEmployeeName: string;
  scheduledStartTime: string;     // YYYY-MM-DD HH:MM
  scheduledEndTime: string;
  actualStartTime?: string;
  actualEndTime?: string;
  actualDurationMinutes?: number;
  status: ProductionStage;
  materialsReserved: boolean;
  materialsConsumed: boolean;
  qcStatus: QCStatus;
  qcChecklist: FloralQCChecklist;
  qcInspectorEmployeeId?: string;
  qcNotes?: string;
  reworkReason?: string;
  wasteRecordedQuantity?: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 6: Delivery / Setup / Event Operations
// =============================================================
export type FloralDispatchType =
  | 'pickup'
  | 'delivery'
  | 'venue_setup'
  | 'full_wedding_setup'
  | 'teardown'
  | 'return';

export type FloralDispatchStatus =
  | 'scheduled'
  | 'loading'
  | 'dispatched'
  | 'arrived'
  | 'setup_in_progress'
  | 'setup_completed'
  | 'teardown_in_progress'
  | 'completed'
  | 'cancelled';

export interface FloralDispatchWaybillV2 {
  id: string;
  waybillNumber: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  dispatchType: FloralDispatchType;
  assignedTeamLeadEmployeeId: string;
  assignedCrewEmployeeIds: string[];
  vehicleReference?: string;
  departureTime: string;
  estimatedArrivalTime: string;
  actualArrivalTime?: string;
  arrivalVerificationMethod?: 'gps' | 'manual';
  arrivalLatitude?: number;
  arrivalLongitude?: number;
  setupStartTime: string;
  setupCompletedTime?: string;
  teardownStartTime?: string;
  returnTime?: string;
  venueName: string;
  venueAddress: string;
  venueContactPerson: string;
  venueContactPhone: string;
  status: FloralDispatchStatus;
  refrigerationMaintained: boolean;
  checklists: {
    arrangementsLoadedAndSecured: boolean;
    waterSourcesProvided: boolean;
    toolsAndExtensionFoamReady: boolean;
    venueAccessGranted: boolean;
    lightingHarmonized: boolean;
    clientSignoffReceived: boolean;
  };
  clientSignoffName?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 7: Wedding Floral Timeline (Reverse Timeline Engine)
// =============================================================
export type FloralTimelineStepType =
  | 'production_start'
  | 'production_complete'
  | 'loading'
  | 'dispatch'
  | 'transit'
  | 'arrival'
  | 'entrance_setup'
  | 'tables_setup'
  | 'stage_setup'
  | 'final_inspection'
  | 'event_ready'
  | 'teardown'
  | 'return';

export interface FloralTimelineItem {
  stepId: string;
  title: string;
  titleAr: string;
  stepType: FloralTimelineStepType;
  calculatedStartTime: string; // HH:MM
  calculatedEndTime: string;   // HH:MM
  startMinutesFromMidnight: number;
  endMinutesFromMidnight: number;
  durationMinutes: number;
  bufferMinutes: number;
  assignedTeam: string;
  location: string;
  isCriticalPath: boolean;
  hasConflict: boolean;
  conflictDescription?: string;
}

export interface ReverseFloralTimelineResult {
  eventTargetReadyTime: string; // HH:MM
  eventDate: string;
  steps: FloralTimelineItem[];
  totalLeadTimeMinutes: number;
  earliestProductionStartTime: string;
  criticalPathWarnings: string[];
  hasScheduleCollision: boolean;
}

// =============================================================
// DOMAIN 8: Floral Finance & Unit Economics
// =============================================================
export interface FloralArrangementCosting {
  arrangementId: string;
  name: string;
  retailPrice: number;
  materialCost: number;
  wasteCost: number;
  laborCost: number;
  deliverySetupCost: number;
  attributableOperationalCost: number;
  totalDirectCost: number;
  contributionMargin: number; // retailPrice - totalDirectCost
  marginPercentage: number;   // (contributionMargin / retailPrice) * 100
}

export interface FloralBookingEconomics {
  bookingId: string;
  bookingNumber: string;
  bookingStatus: string;
  totalInvoiced: number;
  totalCollected: number;
  depositAmount: number;
  recognizedRevenue: number;
  totalMaterialCost: number;
  totalWasteCost: number;
  totalLaborCost: number;
  totalLogisticsCost: number;
  totalDirectCosts: number;
  netContributionMargin: number;
  marginPercentage: number;
}

// =============================================================
// DOMAIN 9: Date-Aware Operational Analytics
// =============================================================
export interface FloralOperationalAnalyticsV2 {
  businessId: string;
  branchId: string;
  startDate: string;
  endDate: string;
  totalBookings: number;
  activeBookingsCount: number;
  cancelledBookingsCount: number;
  cancellationRate: number;
  totalInvoiced: number;
  recognizedRevenue: number;
  averageBookingValue: number;
  totalMaterialCost: number;
  totalWasteCost: number;
  wastePercentage: number;
  totalLaborCost: number;
  totalLogisticsCost: number;
  totalDirectCosts: number;
  netContributionMargin: number;
  marginPercentage: number;
  mostProfitableArrangements: Array<{
    name: string;
    soldCount: number;
    revenue: number;
    marginPercentage: number;
  }>;
  supplierPerformance: Array<{
    supplierId: string;
    supplierName: string;
    onTimeRate: number;
    damageRate: number;
    totalSpend: number;
  }>;
  productionEfficiencyRate: number;
  onTimeDispatchRate: number;
  branchComparison: Array<{
    branchId: string;
    branchName: string;
    bookingsCount: number;
    revenue: number;
    marginPercentage: number;
  }>;
  isInsufficientData: boolean;
}

// =============================================================
// DOMAIN 10: Grounded Floral AI Assistant & Smart Operations Radar
// =============================================================
export interface GroundedFloralRecommendation {
  category: 'design' | 'inventory' | 'production' | 'profitability' | 'demand';
  title: string;
  titleAr: string;
  summary: string;
  traceableMetric: string;
  sourceData: Record<string, unknown>;
  confidenceScore: number;
  urgency: 'critical' | 'warning' | 'info';
  suggestedAction: string;
}

export interface FloralRadarItem {
  id: string;
  severity: 'critical' | 'today' | 'upcoming';
  title: string;
  description: string;
  bookingId?: string;
  referenceDate: string;
  actionLabel: string;
  actionView: string;
}

export interface FloralDailyOpsRadarSummary {
  criticalAlerts: FloralRadarItem[];
  todayOperations: FloralRadarItem[];
  upcomingOperations: FloralRadarItem[];
  totalActionItemsCount: number;
}

// Client Approval Ledger
export interface FloralClientApprovalRecord {
  id: string;
  briefId: string;
  bookingId: string;
  customerId: string;
  revisionNumber: number;
  proposedAt: string;
  status: 'draft' | 'proposed' | 'revised' | 'approved' | 'rejected';
  clientComments?: string;
  approvedSnapshotId?: string;
  approvedAt?: string;
}
