import { Employee, Customer, Booking, Invoice, Payment } from '../../../types';

// ==========================================
// 1. CRM & Lead Management Types
// ==========================================
export type LeadStatus = 'new' | 'contacted' | 'tour_scheduled' | 'proposal_sent' | 'converted' | 'lost';
export type LeadSource = 'walk_in' | 'phone' | 'instagram' | 'facebook' | 'referral' | 'other';
export type TourStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

export interface HallTour {
  id: string;
  leadId: string;
  tourDate: string;
  tourTime: string;
  hostEmployeeId: string;
  status: TourStatus;
  customerFeedback?: string;
  notes?: string;
  createdAt: string;
}

export interface HallLead {
  id: string;
  businessId: string;
  branchId: string;
  customerId?: string; // Links to canonical Core Customer when converted or existing
  customerName: string;
  phone: string;
  email?: string;
  preferredDate?: string;
  preferredHallId?: string;
  estimatedGuests: number;
  budget?: number;
  status: LeadStatus;
  source: LeadSource;
  tours: HallTour[];
  notes?: string;
  convertedBookingId?: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// 2. Vendor Management & Vendor Master Types
// ==========================================
export type VendorCategory =
  | 'catering'
  | 'photography'
  | 'dj'
  | 'sound_lighting'
  | 'decoration'
  | 'florist'
  | 'zaffa'
  | 'cake'
  | 'security'
  | 'valet'
  | 'furniture_rental'
  | 'cleaning'
  | 'maintenance'
  | 'other';

export interface HallVendorService {
  id: string;
  vendorId: string;
  serviceName: string;
  serviceNameEn?: string;
  description?: string;
  basePrice: number;
  unit: 'fixed' | 'per_guest' | 'per_hour' | 'per_item';
  isActive: boolean;
}

export interface HallVendor {
  id: string;
  businessId: string;
  branchId?: string;
  name: string;
  category: VendorCategory;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  status: 'active' | 'inactive' | 'suspended';
  rating: number; // 1 to 5
  paymentTerms: string; // e.g. "50% مقدم، 50% بعد انتهاء الحفل"
  notes?: string;
  services: HallVendorService[];
  createdAt: string;
}

export interface HallEventVendorAssignment {
  id: string;
  bookingId: string;
  businessId: string;
  vendorId: string;
  vendorServiceId?: string;
  serviceDescription: string;
  agreedPrice: number;
  assignedTime: string; // Arrival / performance time
  notes?: string;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  paidAmount: number;
  createdAt: string;
}

export interface HallVendorPermit {
  id: string;
  bookingId: string;
  businessId: string;
  vendorId: string;
  vendorName: string;
  vendorType: VendorCategory;
  contactPerson: string;
  phone: string;
  entryTime: string;
  exitTime?: string;
  permitStatus: 'pending' | 'approved' | 'rejected';
  electricalLoadWatts?: number;
  securityDepositHeld: number;
  rulesAcknowledged: boolean;
  notes?: string;
  approvedByEmployeeId?: string;
  createdAt: string;
}

// ==========================================
// 3. F&B & Inventory Management Types
// ==========================================
export type IngredientCategory = 'produce' | 'meat_poultry' | 'dry_goods' | 'dairy' | 'beverage' | 'spices_oils' | 'disposable';
export type InventoryMovementType = 'purchase' | 'event_usage' | 'waste' | 'adjustment' | 'return';

export interface HallInventoryItem {
  id: string;
  businessId: string;
  sku: string;
  name: string;
  category: IngredientCategory;
  unit: 'kg' | 'gram' | 'liter' | 'piece' | 'box' | 'can';
  currentStock: number;
  minStockAlert: number;
  unitCost: number; // EGP
  storageLocation?: string;
  supplierName?: string;
  supplierContact?: string;
  notes?: string;
  updatedAt: string;
}

export interface RecipeIngredient {
  ingredientId: string;
  ingredientName: string;
  quantityPerGuest: number; // or per serving
  unit: string;
  unitCost: number;
}

export interface HallRecipeBOM {
  id: string;
  businessId: string;
  menuItemId: string;
  menuItemName: string;
  ingredients: RecipeIngredient[];
  preparationInstructions?: string;
  estimatedLaborCost?: number;
  updatedAt: string;
}

export interface HallInventoryMovement {
  id: string;
  businessId: string;
  inventoryItemId: string;
  itemName: string;
  type: InventoryMovementType;
  quantity: number;
  unitCost: number;
  totalCost: number;
  bookingId?: string;
  reason?: string;
  performedByEmployeeId: string;
  createdAt: string;
}

export interface HallEventConsumption {
  id: string;
  bookingId: string;
  businessId: string;
  menuId?: string;
  guestCount: number;
  expectedCost: number;
  actualCost: number;
  varianceAmount: number;
  variancePercentage: number;
  wasteCost: number;
  notes?: string;
  recordedByEmployeeId: string;
  settledAt: string;
}

// ==========================================
// 4. Quotations & Configurable Contracts Types
// ==========================================
export interface HallQuotationItem {
  id: string;
  name: string;
  type: 'hall_rental' | 'menu' | 'package' | 'cake' | 'decor' | 'entertainment' | 'service' | 'custom';
  unitPrice: number;
  quantity: number;
  total: number;
}

export interface HallQuotation {
  id: string;
  quotationNumber: string;
  businessId: string;
  branchId: string;
  leadId?: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  hallId: string;
  eventDate: string;
  guestCount: number;
  packageId?: string;
  menuId?: string;
  cakeId?: string;
  decorationId?: string;
  entertainmentIds?: string[];
  items: HallQuotationItem[];
  subtotal: number;
  discount: number;
  taxAmount: number;
  totalAmount: number;
  depositRequired: number;
  validUntil: string;
  status: 'draft' | 'sent' | 'accepted' | 'declined' | 'expired' | 'converted';
  notes?: string;
  convertedBookingId?: string;
  createdAt: string;
}

export interface ContractClause {
  id: string;
  title: string;
  body: string;
  isMandatory: boolean;
}

export interface HallContractTemplate {
  id: string;
  businessId: string;
  title: string;
  description?: string;
  isDefault: boolean;
  cancellationPolicy: string;
  overtimePolicy: string;
  outsideVendorPolicy: string;
  cateringPolicy: string;
  curfewHours: string;
  securityDepositRules: string;
  clauses: ContractClause[];
  updatedAt: string;
}

export interface HallContract {
  id: string;
  contractNumber: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  quotationId?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  optionalNationalId?: string; // Optional identity field
  hallId: string;
  eventDate: string;
  groomName?: string;
  brideName?: string;
  totalAmount: number;
  depositAmount: number;
  securityDepositAmount: number;
  curfewTime: string;
  clauses: ContractClause[];
  signatureDataUrl?: string; // Digital signature image base64
  signedByName?: string;
  signedAt?: string;
  status: 'draft' | 'pending_signature' | 'signed' | 'completed' | 'cancelled';
  createdAt: string;
}

// ==========================================
// 5. Operations, Shift Roster & Floor Plan Types
// ==========================================
export type ShiftRole =
  | 'event_manager'
  | 'banquet_captain'
  | 'floor_supervisor'
  | 'receptionist'
  | 'waiter'
  | 'kitchen_chef'
  | 'kitchen_staff'
  | 'security'
  | 'valet'
  | 'cleaning'
  | 'setup_crew'
  | 'sound_lighting_tech';

export type ShiftStatus = 'scheduled' | 'confirmed' | 'checked_in' | 'completed' | 'absent';

export interface HallShiftAssignment {
  id: string;
  bookingId: string;
  businessId: string;
  branchId: string;
  employeeId: string; // Links to canonical Core Employee
  employeeName: string;
  role: ShiftRole;
  shiftDate: string;
  startTime: string; // e.g. "17:00"
  endTime: string;   // e.g. "03:00"
  breakDurationMinutes?: number;
  hourlyRate?: number;
  totalCost?: number;
  status: ShiftStatus;
  notes?: string;
  createdAt: string;
}

export interface RunOfShowMilestone {
  id: string;
  time: string; // e.g. "19:00"
  activity: string;
  responsibleRole: string;
  notes?: string;
  isCompleted: boolean;
}

export interface HallBEO {
  id: string;
  bookingId: string;
  businessId: string;
  hallId: string;
  eventDate: string;
  headCountGuaranteed: number;
  headCountExpected: number;
  captainEmployeeId: string;
  captainName: string;
  runOfShow: RunOfShowMilestone[];
  menuCourses: {
    courseName: string;
    servingTime: string;
    details: string;
  }[];
  beverageSetup: string;
  specialDietaryRequirements: string;
  stagingAndAVInstructions: string;
  setupInstructions: string;
  status: 'draft' | 'confirmed' | 'in_execution' | 'completed';
  updatedAt: string;
}

export interface HallTable {
  id: string;
  number: number;
  type: 'round_10' | 'round_12' | 'vip_rectangle' | 'presidential_head';
  capacity: number;
  x: number;
  y: number;
  label?: string;
  assignedGuests: string[]; // Names of guests or family groups
  notes?: string;
}

export interface HallFloorPlan {
  id: string;
  bookingId: string;
  businessId: string;
  hallId: string;
  title: string;
  tables: HallTable[];
  stagePosition: { x: number; y: number; width: number; height: number; label: string };
  dancefloorPosition: { x: number; y: number; width: number; height: number };
  buffetPosition: { x: number; y: number; width: number; height: number };
  koshaPosition?: { x: number; y: number; width: number; height: number };
  entrancePosition?: { x: number; y: number; width: number; height: number };
  totalSeatedCapacity: number;
  updatedAt: string;
}

// ==========================================
// 6. Post-Event Settlement Types
// ==========================================
export interface DamageDeduction {
  id: string;
  item: string;
  category: 'glassware' | 'furniture' | 'decor' | 'lighting' | 'facility' | 'other';
  cost: number;
  notes: string;
}

export interface HallEventSettlement {
  id: string;
  bookingId: string;
  businessId: string;
  branchId: string;
  hallId: string;
  customerId: string;
  eventDate: string;
  initialDepositHeld: number; // EGP
  damages: DamageDeduction[];
  totalDamageAmount: number;
  overtimeHours: number;
  overtimeHourlyRate: number;
  overtimeTotalAmount: number;
  additionalChargesAmount: number;
  additionalChargesNotes?: string;
  totalDeductions: number;
  netRefundAmount: number; // deposit - deductions (if positive, refund to customer; if negative, customer owes extra)
  settlementStatus: 'pending' | 'settled' | 'disputed';
  hallManagerSignature?: string;
  clientSignature?: string;
  settledAt?: string;
  generatedInvoiceId?: string; // Supplementary invoice if customer owes extra
  generatedPaymentId?: string; // Refund payment or extra payment recorded
  notes?: string;
  createdAt: string;
}

// ==========================================
// 7. Analytics & AI Insights Types
// ==========================================
export interface HallAnalyticsSnapshot {
  period: string; // e.g. "2026-10"
  sales: {
    totalLeads: number;
    convertedLeads: number;
    conversionRate: number;
    proposalsSent: number;
    confirmedBookings: number;
    cancellationRate: number;
    averageBookingValue: number;
  };
  revenue: {
    totalBilled: number;
    totalCollected: number;
    outstandingBalance: number;
    totalDepositsHeld: number;
    averageRevenuePerGuest: number;
  };
  operations: {
    upcomingEventsCount: number;
    completedEventsCount: number;
    occupancyRatePercentage: number;
    totalStaffHoursWorked: number;
    vendorParticipationCount: number;
  };
  fnb: {
    totalFoodCost: number;
    foodCostPercentage: number; // (totalFoodCost / fnbRevenue) * 100
    wasteTotalCost: number;
    inventoryTotalValue: number;
    consumptionVarianceAverage: number;
  };
  profitability: {
    isEligible: boolean; // True only if sufficient cost data exists
    estimatedGrossRevenue: number;
    estimatedDirectCosts: number;
    estimatedGrossMargin: number;
    marginPercentage: number;
  };
}

export interface HallAIInsight {
  id: string;
  businessId: string;
  category: 'sales_funnel' | 'revenue_trend' | 'occupancy' | 'fnb_cost' | 'operations_workload' | 'cancellations';
  actualDataStatement: string;    // Step 1: Real recorded data
  calculatedMetricStatement: string; // Step 2: Computed mathematical metric
  aiInterpretation: string;       // Step 3: AI analytical reasoning
  actionableRecommendation: string; // Step 4: Strategic actionable recommendation
  priority: 'high' | 'medium' | 'low';
  metricBasis: string;
  generatedAt: string;
}
