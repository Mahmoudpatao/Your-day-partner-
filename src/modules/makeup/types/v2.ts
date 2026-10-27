import {
  ArtistRole,
  ArtistStatus,
  MakeupServiceCategory,
  ServiceLocationType,
  TargetAudience,
  CompanionServiceItem,
  MakeupBookingDetails,
} from './index';

// =============================================================
// DOMAIN 1: Artist & Staff Management (Core Employee Linkage)
// =============================================================
export type MakeupSpecialtyType =
  | 'bridal_contour'
  | 'airbrush'
  | 'natural_glam'
  | 'bold_glam'
  | 'editorial'
  | 'hair_updo'
  | 'hair_waves'
  | 'veil_classic'
  | 'veil_turban'
  | 'touchup'
  | 'skin_prep';

export type ArtistTier =
  | 'master_artist'
  | 'senior_artist'
  | 'lead_artist'
  | 'junior_artist'
  | 'assistant';

export interface MakeupArtistSkillMatrix {
  makeupProficiency: number;     // 1 to 5 scale
  hairStylingProficiency: number; // 1 to 5 scale
  veilStylingProficiency: number; // 1 to 5 scale
  airbrushCertified: boolean;
  touchupSpeedRank: number;      // 1 to 5 scale
}

export interface MakeupArtistV2 {
  id: string;
  businessId: string;
  providerId: string;
  branchId: string;
  employeeId?: string;           // Canonical linkage to Core Employee
  name: string;
  phone: string;
  email: string;
  avatarUrl?: string;
  roleTitle: ArtistRole;
  tier: ArtistTier;
  specialties: MakeupSpecialtyType[];
  skillMatrix: MakeupArtistSkillMatrix;
  maxDailyBrides: number;
  leadAssistantRatio: number;    // e.g. 1 assistant per 3 companions
  backupArtistId?: string;       // Designated backup artist
  isMobileEligible: boolean;     // Can travel on-site to hotel/venue
  hourlyRate: number;            // EGP
  commissionRate: number;        // Percentage e.g. 15 for 15%
  active: boolean;
  status: ArtistStatus;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 2: Smart Scheduling, Buffers & Interval Availability
// =============================================================
export interface MakeupBufferConfig {
  bufferMinutesBefore: number;   // Setup & sanitization buffer
  bufferMinutesAfter: number;    // Cleanup & disinfection buffer
  travelBufferMinutes: number;   // Travel transit buffer
  venueSetupMinutes: number;     // Venue lighting and chair setup
}

export type ScheduleSlotType =
  | 'bridal'
  | 'companion'
  | 'trial'
  | 'setup'
  | 'travel'
  | 'cleanup'
  | 'blocked';

export interface MakeupScheduleSlot {
  slotId: string;
  bookingId?: string;
  artistId: string;
  artistName: string;
  eventDate: string;
  startTime: string;             // HH:MM
  endTime: string;               // HH:MM
  startMs: number;
  endMs: number;
  slotType: ScheduleSlotType;
  isConfirmed: boolean;
  location: string;
  participantName?: string;
}

export interface MakeupAvailabilityResultV2 {
  isAvailable: boolean;
  reason?: string;
  conflictingSlot?: MakeupScheduleSlot;
  bufferImpacted?: 'before' | 'after' | 'travel';
  recommendedAlternativeSlots?: { startTime: string; endTime: string }[];
}

// =============================================================
// DOMAIN 3: Bridal Party Coordination & Multi-Artist Roster
// =============================================================
export type BridalPartyRole =
  | 'bride'
  | 'maid_of_honor'
  | 'bridesmaid'
  | 'mother_of_bride'
  | 'mother_of_groom'
  | 'sister'
  | 'flower_girl'
  | 'guest';

export interface BridalPartyMemberService {
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  category: MakeupServiceCategory;
}

export interface BridalPartyMember {
  id: string;
  name: string;
  role: BridalPartyRole;
  phone?: string;
  requestedServices: BridalPartyMemberService[];
  assignedArtistId?: string;
  assignedArtistName?: string;
  assignedAssistantId?: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  addOnIds?: string[];
  addOnsTotal: number;
  totalAmount: number;
  notes?: string;
}

export interface BridalPartyRoster {
  id: string;
  bookingId: string;
  businessId: string;
  providerId: string;
  weddingDate: string;
  readyByTime: string;           // Target time for photography/reception
  members: BridalPartyMember[];
  totalMembers: number;
  totalRevenue: number;
  estimatedTotalDurationMinutes: number;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 4: Tiered Bridal Packages & Commercial Snapshots
// =============================================================
export type MakeupPackageTier =
  | 'royal_bridal'
  | 'luxury_glam'
  | 'classic_bridal'
  | 'engagement'
  | 'soiree_party'
  | 'photoshoot';

export interface PackageServiceInclusion {
  name: string;
  category: MakeupServiceCategory;
  durationMinutes: number;
}

export interface MakeupPackageV2 {
  id: string;
  businessId: string;
  providerId: string;
  branchId?: string;             // Empty means available across all branches
  name: string;
  code: string;
  tier: MakeupPackageTier;
  description: string;
  basePrice: number;
  depositPercentage: number;     // e.g. 25 for 25%
  includedServices: PackageServiceInclusion[];
  requiredSpecialties: MakeupSpecialtyType[];
  trialIncluded: boolean;
  trialSessionPrice?: number;
  maxCompanionsIncluded: number;
  companionDiscountRate?: number;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface PackageCommercialSnapshot {
  packageId: string;
  packageName: string;
  tier: MakeupPackageTier;
  basePrice: number;
  trialIncluded: boolean;
  depositPercentage: number;
  snapshotTimestamp: string;
}

// =============================================================
// DOMAIN 5: Trial Lifecycle, Face Charts & Approved Look
// =============================================================
export type TrialSessionStatus =
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'client_approved'
  | 're_trial_requested'
  | 'cancelled';

export interface FaceChartDetails {
  skinToneClassification: string; // e.g. 'Warm Honey (NC25)'
  foundationFormula: string;      // e.g. 'Dior Forever Skin Glow 2W'
  contourTechnique: string;       // e.g. 'Soft Sculpted Cheekbones & Temple Warmth'
  eyeLookStyle: string;           // e.g. 'Champagne Glam with Soft Winged Liner'
  lashStyle: string;              // e.g. 'Individual Flared 12mm Silk'
  lipCombination: {
    liner: string;
    lipstick: string;
    gloss?: string;
  };
  blushShade: string;             // e.g. 'NARS Orgasm Peachy Glow'
  settingTechnique: string;       // e.g. 'Dual Setting Mist + Airbrush Powder T-Zone'
}

export interface LightingTestResult {
  daylightApproved: boolean;
  warmIndoorApproved: boolean;
  flashPhotographyApproved: boolean;
  notes?: string;
}

export interface ApprovedLookProductFormula {
  productId?: string;
  productName: string;
  shadeOrBatch: string;
}

export interface ApprovedLookSnapshot {
  snapshotId: string;
  trialId: string;
  bookingId: string;
  customerId: string;
  approvedAt: string;            // ISO timestamp
  approvedByCustomerId: string;
  approvalAckMethod: 'client_digital_ack' | 'signed_face_chart';
  faceChart: FaceChartDetails;
  lightingTest: LightingTestResult;
  productsUsed: ApprovedLookProductFormula[];
  hairAndVeilNotes?: string;
  artistNotes?: string;
  weddingExecutionChecklist: { item: string; completed: boolean }[];
  isImmutable: boolean;
}

export interface TrialLookCard {
  id: string;
  businessId: string;
  providerId: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  artistId: string;
  artistName: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: TrialSessionStatus;
  faceChart?: FaceChartDetails;
  lightingTest?: LightingTestResult;
  approvedSnapshot?: ApprovedLookSnapshot;
  clientFeedback?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 6: Client Beauty Profile (Canonical Core Customer)
// =============================================================
export type ClientSkinType = 'normal' | 'dry' | 'oily' | 'combination' | 'sensitive';
export type SkinUndertone = 'warm' | 'cool' | 'neutral' | 'olive';

export interface ProductSensitivityItem {
  id: string;
  ingredientOrProduct: string;
  reactionType: 'irritation' | 'allergy' | 'avoid_preferred';
  notes?: string;
}

export interface ClientBeautyProfile {
  id: string;
  businessId: string;
  providerId: string;
  customerId: string;            // Canonical linkage to Core Customer
  customerName: string;
  customerPhone: string;
  skinType: ClientSkinType;
  skinUndertone: SkinUndertone;
  sensitivityLedger: ProductSensitivityItem[];
  preferredArtistId?: string;
  preferredStyle?: string;
  previousBookingIds: string[];
  trialHistory: { trialId: string; date: string; approvedLookId?: string }[];
  generalBeautyNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

// =============================================================
// DOMAIN 7: Kit, Inventory, Consumables & QR Identity
// =============================================================
export type MakeupInventoryCategory =
  | 'foundation'
  | 'concealer'
  | 'powder'
  | 'eyeshadow'
  | 'lipstick'
  | 'lashes'
  | 'brushes_tools'
  | 'skincare'
  | 'hygiene_disposable';

export type MakeupStockMovementType =
  | 'received'
  | 'consumed_in_service'
  | 'damaged'
  | 'expired'
  | 'audit_adjustment'
  | 'dispatched_to_kit';

export interface MakeupInventoryItemV2 {
  id: string;
  businessId: string;
  providerId: string;
  branchId: string;
  name: string;
  brand: string;
  category: MakeupInventoryCategory;
  batchNumber: string;
  lotNumber?: string;
  expirationDate: string;        // YYYY-MM-DD
  unitCost: number;              // EGP
  quantityOnHand: number;
  reorderThreshold: number;
  unit: string;                  // e.g. 'عبوة', 'قطعة', 'طقم'
  supplier?: string;
  isSterilizedOrDisposable: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface MakeupStockMovement {
  id: string;
  businessId: string;
  inventoryItemId: string;
  itemName: string;
  movementType: MakeupStockMovementType;
  quantityChanged: number;
  previousQuantity: number;
  newQuantity: number;
  unitCost: number;
  totalValue: number;
  referenceId?: string;          // bookingId or kitId
  recordedByEmployeeId: string;
  timestamp: string;
  notes?: string;
}

export type KitReadinessStatus =
  | 'ready'
  | 'needs_replenishment'
  | 'sterilization_pending'
  | 'in_field';

export interface KitProductItem {
  inventoryItemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  batchNumber?: string;
}

export interface ArtistKitV2 {
  id: string;                    // e.g. 'KIT-MU-101'
  businessId: string;
  providerId: string;
  branchId: string;
  name: string;
  assignedArtistId?: string;
  assignedArtistName?: string;
  qrCodePayload: string;         // 'ydp://makeup/kit/KIT-MU-101?b=biz_1&br=br_1'
  status: KitReadinessStatus;
  contents: KitProductItem[];
  sterilizationVerified: boolean;
  lastInspectedAt?: string;
  inspectedByEmployeeId?: string;
  nextUpcomingEventDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface KitInspectionLog {
  id: string;
  kitId: string;
  inspectedAt: string;
  inspectorEmployeeId: string;
  status: KitReadinessStatus;
  missingItems: string[];
  passedSterilization: boolean;
  notes?: string;
}

// =============================================================
// DOMAIN 8: Mobile / On-Site Operations & Beauty Timeline
// =============================================================
export type MobileLocationType = 'studio' | 'hotel_suite' | 'wedding_venue' | 'client_residence';

export type DispatchWaybillStatus =
  | 'draft'
  | 'dispatched'
  | 'en_route'
  | 'arrived'
  | 'in_service'
  | 'completed'
  | 'delayed';

export interface DispatchWaybillV2 {
  id: string;                    // e.g. 'WAY-MU-1001'
  businessId: string;
  providerId: string;
  branchId: string;
  bookingId: string;
  weddingDate: string;
  locationType: MobileLocationType;
  venueAddress: string;
  departureTime: string;
  estimatedTravelMinutes: number;
  travelFee: number;
  leadArtistId: string;
  leadArtistName: string;
  assistantIds: string[];
  kitIds: string[];
  status: DispatchWaybillStatus;
  venueArrivalConfirmedAt?: string;
  arrivalVerificationMethod?: 'gps' | 'manual';
  checkInCoordinates?: { latitude: number; longitude: number };
  onSiteChecklist: { item: string; completed: boolean }[];
  delayMinutes?: number;
  delayReason?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type BeautyTimelineEventType =
  | 'setup_lighting'
  | 'skin_prep'
  | 'makeup'
  | 'hair_veil'
  | 'companion_session'
  | 'touchup'
  | 'ready_buffer';

export interface WeddingBeautyTimelineEvent {
  id: string;
  title: string;
  eventType: BeautyTimelineEventType;
  participantName: string;
  assignedArtistName: string;
  startTime: string;             // HH:MM
  endTime: string;               // HH:MM
  durationMinutes: number;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface WeddingBeautyTimeline {
  id: string;
  bookingId: string;
  businessId: string;
  targetReadyByTime: string;     // e.g. '17:00'
  calculatedStartTime: string;   // e.g. '13:00'
  events: WeddingBeautyTimelineEvent[];
}

// =============================================================
// DOMAIN 9: Financial & Operational Analytics (Unit Economics)
// =============================================================
export interface MakeupUnitEconomics {
  bookingId: string;
  bookingNumber: string;
  eventDate: string;
  recognizedRevenue: number;     // Service and package revenue
  companionRevenue: number;
  travelRevenue: number;
  totalRecognizedRevenue: number;
  actualConsumablesCost: number; // Depleted products cost
  assistantFees: number;         // Payouts for assistants
  travelExpenses: number;        // Direct transit/gas expenses
  otherDirectCosts: number;
  totalDirectCosts: number;
  serviceContributionMargin: number; // totalRecognizedRevenue - totalDirectCosts
  marginPercentage: number;
  depositExcludedAmount: number; // Refundable/escrow deposits excluded from revenue
}

export interface ArtistContributionMargin {
  artistId: string;
  artistName: string;
  completedBookingsCount: number;
  totalRecognizedRevenue: number;
  allocatedDirectCosts: number;
  netContribution: number;
  marginPercentage: number;
}

export interface DateAwareUtilizationMetric {
  artistId: string;
  artistName: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  totalCalendarDays: number;
  availableWorkingMinutes: number;
  activeServiceMinutes: number;
  travelAndBufferMinutes: number;
  utilizationPercentage: number;
}

export interface MakeupOperationalAnalyticsV2 {
  periodStart: string;
  periodEnd: string;
  totalInvoicedRevenue: number;
  totalCollectedRevenue: number;
  totalOutstanding: number;
  serviceRevenue: number;
  packageRevenue: number;
  companionRevenue: number;
  travelRevenue: number;
  totalDirectCosts: number;
  netContributionMargin: number;
  averageBookingValue: number;
  cancellationRate: number;
  trialConversionRate: number;
  artistUtilization: DateAwareUtilizationMetric[];
  unitEconomics: MakeupUnitEconomics[];
  isInsufficientData: boolean;
}

// =============================================================
// DOMAIN 10: Grounded AI Beauty Assistant & Inventory Advisor
// =============================================================
export interface TraceableMetricSafeguard {
  category: string;
  keyMetricValue: string | number;
  thresholdApplied: string | number;
  sampleSize: number;
  periodDays?: number;
  reasoning: string;
}

export interface GroundedAIMakeupRecommendation {
  id: string;
  recommendationType: 'artist_match' | 'timeline_adjustment' | 'package_fit' | 'look_compatibility';
  title: string;
  detail: string;
  confidence: number;
  traceableMetric: TraceableMetricSafeguard;
  isInsufficientData: boolean;
  suggestedActions: string[];
}

export interface GroundedAIInventoryAdvice {
  inventoryItemId: string;
  itemName: string;
  adviceType: 'reorder_needed' | 'expiry_risk' | 'safety_stock_low' | 'excess_stock';
  currentStock: number;
  reorderThreshold: number;
  daysUntilExpiry?: number;
  forecastedDepletionDays?: number;
  traceableMetric: TraceableMetricSafeguard;
  suggestedReorderQuantity: number;
  isInsufficientData: boolean;
}

// =============================================================
// SMART DAILY OPERATIONS RADAR
// =============================================================
export type MakeupRadarSeverity = 'critical' | 'today' | 'upcoming';

export interface MakeupRadarItem {
  id: string;
  severity: MakeupRadarSeverity;
  category: string;
  title: string;
  detail: string;
  referenceId?: string;
  actionLabel?: string;
}

export interface MakeupDailyOpsRadarSummary {
  timestamp: string;
  criticalCount: number;
  todayCount: number;
  upcomingCount: number;
  items: MakeupRadarItem[];
}

// =============================================================
// SMART ARTIST ASSIGNMENT
// =============================================================
export interface ArtistMatchingScore {
  artistId: string;
  artistName: string;
  overallScore: number;          // 0 to 100
  scoreBreakdown: {
    specialtyMatch: number;      // 0 to 30
    availabilityScore: number;   // 0 to 25
    branchProximity: number;     // 0 to 20
    workloadBalance: number;     // 0 to 15
    clientRatingScore: number;   // 0 to 10
  };
  transparentReasoning: string[];
  exclusionReasons?: string[];
  isRecommended: boolean;
}
