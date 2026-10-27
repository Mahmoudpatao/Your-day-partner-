/**
 * Barbers & Groom Care Specialized ERP Module V2 Domain Types
 * Strict integration with Your Day Partner Core Architecture
 * Multi-tenant, branch isolated, role-governed, deterministic
 */

import { BarberBookingDetails, BarberSupplyItem } from './index';

// 1. Barber CRM & Groom Client Profile
export type HairType = 'straight' | 'wavy' | 'curly' | 'coily' | 'thinning';
export type SkinSensitivity = 'normal' | 'sensitive' | 'very_sensitive' | 'acne_prone';
export type ScalpCondition = 'healthy' | 'dry' | 'oily' | 'dandruff';

export interface GroomClientProfileV2 {
  id: string;
  customerId: string; // Links canonically to Core Customer
  businessId: string;
  hairType: HairType;
  beardStylePreference: string;
  skinSensitivity: SkinSensitivity;
  scalpCondition: ScalpCondition;
  allergies: string[];
  preferredBarberId?: string;
  preferredBeverage?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// 2. Smart Appointment, Chair & Station Capacity
export type ChairStatus = 'available' | 'occupied' | 'maintenance' | 'sanitizing';

export interface BarberChairV2 {
  id: string;
  businessId: string;
  branchId: string;
  chairNumber: number;
  name: string; // e.g. "محطة VIP الملكية", "كرسي 1 - الحلاقة السريعة"
  isVip: boolean;
  status: ChairStatus;
  assignedBarberId?: string;
  currentBookingId?: string;
  active: boolean;
}

export interface ChairScheduleSlotV2 {
  chairId: string;
  bookingId: string;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  date: string;      // "YYYY-MM-DD"
}

// 3. Groom Squad & Wedding Party Management
export type SquadMemberRole =
  | 'groom'
  | 'best_man'
  | 'father_of_groom'
  | 'father_of_bride'
  | 'brother'
  | 'groomsman'
  | 'guest';

export type SquadMemberStatus = 'pending' | 'in_chair' | 'completed' | 'no_show';
export type SquadPackageTier = 'royal' | 'vip' | 'classic';
export type SquadStatus = 'draft' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
export type SquadLocationType = 'salon' | 'hotel' | 'venue' | 'residence';

export interface GroomSquadMemberServiceV2 {
  serviceId: string;
  name: string;
  price: number;
  durationMinutes: number;
}

export interface GroomSquadMemberV2 {
  id: string;
  name: string;
  role: SquadMemberRole;
  phone?: string;
  allocatedMinutes: number;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
  assignedBarberId?: string;
  assignedChairId?: string;
  services: GroomSquadMemberServiceV2[];
  status: SquadMemberStatus;
  notes?: string;
}

export interface GroomSquadV2 {
  id: string;
  businessId: string;
  branchId: string;
  weddingId?: string;
  groomCustomerId: string;
  bookingId?: string;
  weddingDate: string;
  readyByTime: string; // Time groom & squad must be ready for the wedding
  packageTier: SquadPackageTier;
  locationType: SquadLocationType;
  locationAddress?: string;
  members: GroomSquadMemberV2[];
  totalAmount: number;
  status: SquadStatus;
  createdAt: string;
  updatedAt?: string;
}

// 4. Service Recipes, BOM & Consumables Ledger
export interface ServiceConsumableItemV2 {
  supplyItemId: string;
  supplyItemName: string;
  quantityRequired: number; // e.g. 1 blade, 20ml shaving cream, 1 facial mask
  unit: string;
  costPerUnit: number;
}

export interface BarberServiceRecipeV2 {
  id: string;
  businessId: string;
  serviceId: string;
  serviceName: string;
  items: ServiceConsumableItemV2[];
  laborEstimatedCost: number;
  overheadEstimatedCost: number;
  totalMaterialCost: number;
  createdAt: string;
  updatedAt: string;
}

export type MovementType =
  | 'service_consumption'
  | 'purchase_received'
  | 'spoilage_damage'
  | 'audit_adjustment'
  | 'transfer';

export interface ConsumableMovementV2 {
  id: string;
  businessId: string;
  branchId?: string;
  supplyItemId: string;
  movementType: MovementType;
  quantity: number; // positive for received, negative for consumed/damaged
  unitCost: number;
  totalCost: number;
  referenceId: string; // mandatory deterministic reference: e.g. 'consume_bk_123', 'recv_po_456'
  performedBy: string;
  notes?: string;
  timestamp: string;
}

// 5. Day-of Reverse Timeline & Dynamic Workflow
export type WorkflowStepStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';

export interface BarberWorkflowStepV2 {
  id: string;
  title: string;
  assigneeName: string;
  recipientName: string;
  recipientRole: SquadMemberRole;
  estimatedDurationMinutes: number;
  plannedStartTime: string;
  plannedEndTime: string;
  actualStartTime?: string;
  actualEndTime?: string;
  status: WorkflowStepStatus;
  notes?: string;
}

export type BarberWorkflowStatus = 'scheduled' | 'active' | 'completed' | 'delayed';

export interface BarberDayWorkflowV2 {
  id: string;
  businessId: string;
  branchId: string;
  weddingDate: string;
  groomName: string;
  readyByTime: string; // Target finish time e.g. "17:00"
  venueDistanceMinutes: number;
  photoBufferMinutes: number;
  dressingBufferMinutes: number;
  calculatedStartTime: string; // Reverse computed from readyByTime
  steps: BarberWorkflowStepV2[];
  status: BarberWorkflowStatus;
  createdAt: string;
  updatedAt: string;
}

// 6. Mobile Grooming Dispatch & Toolkits (Waybills)
export type WaybillDestinationType = 'hotel_suite' | 'groom_house' | 'wedding_hall';
export type WaybillStatus = 'draft' | 'dispatched' | 'arrived' | 'session_active' | 'returned' | 'cancelled';
export type ToolkitItemCategory =
  | 'sterilizer'
  | 'clippers'
  | 'shears'
  | 'hot_towel_steamer'
  | 'mirror_light'
  | 'consumables';

export interface BarberToolkitItemV2 {
  itemId: string;
  itemName: string;
  category: ToolkitItemCategory;
  checkedOut: boolean;
  checkedIn: boolean;
  condition: 'pristine' | 'good' | 'needs_maintenance';
}

export interface BarberWaybillV2 {
  id: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  weddingId?: string;
  leadBarberId: string;
  leadBarberName: string;
  destinationType: WaybillDestinationType;
  destinationAddress: string;
  destinationCity: string;
  scheduledDepartureTime: string;
  targetArrivalTime: string;
  departureTime?: string;
  actualArrivalTime?: string;
  arrivalVerificationMethod: 'manual' | 'gps';
  gpsCoordinates?: { lat: number; lng: number };
  equipmentKit: BarberToolkitItemV2[];
  status: WaybillStatus;
  checklistComplete: boolean;
  notes?: string;
  createdAt: string;
}

// 7. Hair & Beard Style Presets & Visual Moodboards
export type StyleCategory =
  | 'classic_taper'
  | 'fade_modern'
  | 'beard_sculpt'
  | 'groom_regal'
  | 'buzz_sharp';

export type FaceShape = 'oval' | 'square' | 'round' | 'heart' | 'oblong';

export interface BarberStylePresetV2 {
  id: string;
  businessId: string;
  name: string;
  category: StyleCategory;
  suitSuitability: string; // e.g. "بدلات التوكسيدو الكلاسيكية والياقة الشال"
  faceShape: FaceShape;
  recommendedProducts: string[];
  estimatedDurationMinutes: number;
  imageUrl?: string;
  tags: string[];
}

// 8. Unit Economics & Margin Engine
export interface BarberUnitEconomicsV2 {
  bookingId: string;
  serviceRevenue: number;
  addonsRevenue: number;
  travelFeeRevenue: number;
  totalRevenue: number;
  consumablesCost: number;
  barberCommissionCost: number;
  travelExpenseCost: number;
  totalDirectCosts: number;
  grossMarginAmount: number;
  grossMarginPercentage: number;
  laborMinutes: number;
  revenuePerChairHour: number;
}

// 9. Grounded Local AI Advisor (Deterministic, Explainable)
export interface BarberAIStyleRecommendation {
  faceShape: FaceShape;
  hairTexture: HairType;
  beardDensity: 'heavy' | 'medium' | 'patchy' | 'clean_shaven';
  suitType: string;
  weddingTheme: string;
  recommendedHairstyle: string;
  recommendedBeardStyle: string;
  prepScheduleDaysBefore: number;
  dayOfTimelineRecommendation: string;
  rationale: string[];
  cautionaryNotes: string[];
}

// 10. Operations Radar & Real-Time Alerts
export type RadarCategory =
  | 'schedule_conflict'
  | 'low_stock'
  | 'waybill_delay'
  | 'missing_recipe'
  | 'capacity_overload';

export type RadarSeverity = 'info' | 'warning' | 'critical';

export interface BarberRadarItemV2 {
  id: string;
  businessId: string;
  branchId?: string;
  severity: RadarSeverity;
  category: RadarCategory;
  title: string;
  message: string;
  actionLabel?: string;
  resolved: boolean;
  timestamp: string;
}

// 11. Extended BarberBookingDetails V2
export interface BarberBookingDetailsV2 extends BarberBookingDetails {
  squadId?: string;
  chairId?: string;
  chairNumber?: number;
  recipeIds?: string[];
  waybillId?: string;
  consumablesDeducted?: boolean;
  consumableDeductionReference?: string;
  travelExpense?: number;
  isTravelExpenseEstimated?: boolean;
  marginAnalysis?: BarberUnitEconomicsV2;
}
