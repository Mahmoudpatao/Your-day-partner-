export type AccessoryCategory =
  | 'tiaras_crowns'      // تيجان ملكية وزينة رأس
  | 'jewelry_sets'       // أطقم مجوهرات (عقد، أقراط، سوار)
  | 'earrings'           // أقراط وحلقان
  | 'necklaces'          // عقود وسلاسل
  | 'bracelets'          // أساور ودلايات
  | 'veils'              // طرح زفاف مطرزة وإسبانية
  | 'hair_accessories'   // هيدبيس وتوك شعر كريستال
  | 'bridal_belts'       // أحزمة فساتين مرصعة
  | 'gloves'             // قفازات دانتيل وستان
  | 'handbags'           // حقائب يد وسواريه للعروس
  | 'bridal_shoes'       // أحذية زفاف مطرزة
  | 'groom_accessories'  // أزرار أكمام، ساعات، وببيونات
  | 'custom_bespoke';    // تصميمات مخصصة

export type AccessoryMode = 'sale' | 'rental' | 'both';

export type AccessoryGender = 'bridal' | 'groom' | 'unisex';

export type ItemCondition = 'new' | 'excellent' | 'good' | 'fair';

export type SerializedItemStatus =
  | 'available'
  | 'reserved'
  | 'rented_out'
  | 'in_maintenance'
  | 'damaged'
  | 'lost';

export interface AccessoryVariant {
  id: string;
  productId: string;
  businessId: string;
  name: string;
  nameAr: string;
  sku: string;
  color: string;
  size?: string;
  material?: string;
  salePrice?: number;
  rentalPrice?: number;
  stockQuantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  active: boolean;
}

export interface SerializedAccessoryItem {
  id: string;
  productId: string;
  businessId: string;
  branchId?: string;
  serialNumber: string;
  barcode?: string;
  condition: ItemCondition;
  status: SerializedItemStatus;
  notes?: string;
  lastInspectionDate?: string;
}

export interface AccessoryProduct {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  sku: string;
  barcode?: string;
  name: string;
  nameAr: string;
  category: AccessoryCategory;
  subcategory?: string;
  description: string;
  brand?: string;
  supplierId?: string;
  material: string;
  color: string;
  size?: string;
  gender: AccessoryGender;
  image?: string;
  images?: string[];
  status: 'active' | 'inactive';
  mode: AccessoryMode;
  costPrice?: number;
  purchaseCost?: number;
  reorderQuantity?: number;
  salePrice: number;
  rentalPrice: number;
  replacementCost: number;
  depositAmount: number;
  stockQuantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  minStockThreshold: number;
  isSerialized?: boolean;
  serializedItems?: SerializedAccessoryItem[];
  variants?: AccessoryVariant[];
  createdAt: string;
  updatedAt?: string;
}

export * from './v2';


export interface AccessorySetItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface AccessorySet {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  sku: string;
  name: string;
  nameAr: string;
  description: string;
  category: AccessoryCategory;
  mode: AccessoryMode;
  items: AccessorySetItem[];
  salePrice: number;
  rentalPrice: number;
  depositAmount: number;
  discount: number;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type AccessoryServiceType =
  | 'fitting'
  | 'customization'
  | 'engraving'
  | 'cleaning'
  | 'polishing'
  | 'delivery'
  | 'pickup'
  | 'styling_consultation'
  | 'packaging'
  | 'repair';

export interface AccessoryService {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  name: string;
  description: string;
  serviceType: AccessoryServiceType;
  price: number;
  durationMinutes: number;
  active: boolean;
  createdAt: string;
}

export type InventoryMovementType =
  | 'purchase'
  | 'sale'
  | 'rental_reservation'
  | 'rental_cancellation'
  | 'rental_return'
  | 'adjustment'
  | 'damaged'
  | 'lost'
  | 'maintenance'
  | 'restock';

export interface InventoryMovement {
  id: string;
  businessId: string;
  branchId?: string;
  productId: string;
  variantId?: string;
  serializedItemId?: string;
  type: InventoryMovementType;
  quantity: number;
  previousAvailable: number;
  newAvailable: number;
  previousReserved: number;
  newReserved: number;
  previousStock: number;
  newStock: number;
  reason?: string;
  bookingId?: string;
  recordedByUserId: string;
  timestamp: string;
}

export type ReturnInspectionStatus =
  | 'pending_inspection'
  | 'intact'
  | 'minor_scratch'
  | 'damaged'
  | 'lost'
  | 'late';

export interface AccessoryBookingItem {
  productId: string;
  variantId?: string;
  serializedItemId?: string;
  name: string;
  quantity: number;
  mode: 'sale' | 'rental';
  unitPrice: number;
  rentalDays?: number;
  depositPerUnit: number;
  totalPrice: number;
  totalDeposit: number;
  status:
    | 'reserved'
    | 'picked_up'
    | 'returned'
    | 'late'
    | 'damaged'
    | 'lost'
    | 'sold';
  returnInspectionNotes?: string;
  inspectionStatus?: ReturnInspectionStatus;
  damagePenaltyFee?: number;
}

export interface AccessoryBookingDetails {
  orderType: 'sale' | 'rental' | 'hybrid' | 'custom_order';
  rentalStartDate?: string;
  rentalEndDate?: string;
  expectedReturnDate?: string;
  actualReturnDate?: string;
  pickupTime?: string;
  returnTime?: string;
  items: AccessoryBookingItem[];
  setsSummary?: {
    setId: string;
    name: string;
    quantity: number;
    mode: 'sale' | 'rental';
    price: number;
    deposit: number;
  }[];
  servicesSummary?: {
    serviceId: string;
    name: string;
    price: number;
  }[];
  fittingAppointmentId?: string;
  deliveryRequired?: boolean;
  deliveryAddress?: string;
  deliveryFee?: number;
  customizationFee?: number;
  depositAmount: number;
  depositRefundStatus: 'pending' | 'partially_refunded' | 'fully_refunded' | 'forfeited';
  depositRefundedAmount?: number;
  returnStatus:
    | 'pending_pickup'
    | 'picked_up'
    | 'partially_returned'
    | 'returned_intact'
    | 'returned_with_damage'
    | 'late'
    | 'lost';
  bufferMinutesBefore: number;
  bufferMinutesAfter: number;
  snapshotSaleTotal: number;
  snapshotRentalTotal: number;
  snapshotServicesTotal: number;
  snapshotDeliveryFee: number;
  snapshotCustomizationFee: number;
  snapshotDiscount: number;
  snapshotDeposit: number;
  customDesignNotes?: string;
  assignedStaffId?: string;
  assignedStaffName?: string;
  notes?: string;
}

export interface AccessoryFittingAppointment {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  customerId: string;
  weddingId?: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  accessoryProductIds: string[];
  notes?: string;
  assignedStaffId?: string;
  createdAt: string;
}

export interface AccessoryCustomOrder {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  customerId: string;
  weddingId?: string;
  title: string;
  designNotes: string;
  materials: string;
  colors: string[];
  measurements?: string;
  targetDate: string;
  status:
    | 'inquiry'
    | 'approved'
    | 'in_production'
    | 'ready'
    | 'delivered'
    | 'cancelled';
  price: number;
  depositPaid: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AccessoryPricingParams {
  saleTotal?: number;
  rentalTotal?: number;
  servicesTotal?: number;
  deliveryFee?: number;
  customizationFee?: number;
  discountAmount?: number;
  taxRate?: number;
  isTaxEnabled?: boolean;
  depositPercentage?: number;
  explicitDepositAmount?: number;
}

export interface AccessoryPricingResult {
  saleTotal: number;
  rentalTotal: number;
  servicesTotal: number;
  deliveryFee: number;
  customizationFee: number;
  subtotalBeforeDiscount: number;
  discount: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  depositAmount: number;
  remainingAmount: number;
}
