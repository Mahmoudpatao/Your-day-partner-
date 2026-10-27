/**
 * Domain Types for Flowers & Floral Design Specialized ERP Module
 * strictly integrated with Your Day Partner Core Architecture
 */

export type FlowerCategory =
  | 'cut_flowers'
  | 'roses'
  | 'exotics'
  | 'greenery'
  | 'dried_preserved'
  | 'accessories_ribbons'
  | 'vases_bases';

export type FlowerArrangementCategory =
  | 'bridal_bouquet'
  | 'bridesmaid_bouquet'
  | 'boutonniere'
  | 'corsage'
  | 'centerpiece'
  | 'car_decoration'
  | 'entrance_arch'
  | 'stage_backdrop'
  | 'flower_box'
  | 'flower_stand';

export type FlowerSeasonalStatus = 'all_year' | 'spring' | 'summer' | 'autumn' | 'winter';

export type FlowerOrigin =
  | 'local_egypt'
  | 'imported_holland'
  | 'imported_kenya'
  | 'imported_ecuador';

export interface FlowerProduct {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  sku: string;
  name: string;
  nameAr: string;
  category: FlowerCategory;
  color: string;
  stemPrice: number; // Cost price EGP
  salePrice: number; // Retail price EGP
  unit: string;      // ساق, باقة, قطعة, لفة
  stockQuantity: number;
  minThreshold: number;
  seasonalStatus: FlowerSeasonalStatus;
  origin: FlowerOrigin;
  supplierId?: string;
  active: boolean;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ArrangementComponent {
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  unitPrice: number;
  total: number;
}

export interface FlowerArrangement {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  sku: string;
  name: string;
  description: string;
  category: FlowerArrangementCategory;
  components: ArrangementComponent[];
  laborFee: number;
  totalCost: number;
  price: number;
  preparationMinutes: number;
  colorPalette: string[];
  photos?: string[];
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface FlowerService {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  name: string;
  description: string;
  serviceType:
    | 'design_consultation'
    | 'venue_decoration'
    | 'car_floral_setup'
    | 'delivery'
    | 'onsite_installation'
    | 'dismantling_pickup';
  durationMinutes: number;
  price: number;
  bufferMinutesBefore: number;
  bufferMinutesAfter: number;
  active: boolean;
  createdAt: string;
}

export interface FlowerPackage {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  name: string;
  description: string;
  tier: 'silver' | 'gold' | 'royal_vip' | 'custom';
  includedArrangementIds: string[];
  includedServiceIds: string[];
  itemsSummary: string[];
  price: number;
  depositRequired: number;
  estimatedPreparationHours: number;
  active: boolean;
  createdAt: string;
}

export interface FlowerSupplier {
  id: string;
  providerId: string;
  businessId: string;
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  location: string;
  suppliedCategories: string[];
  paymentTerms: string;
  active: boolean;
  notes?: string;
  createdAt: string;
}

export interface FlowerDeliveryZone {
  id: string;
  providerId: string;
  businessId: string;
  zoneName: string;
  fee: number;
  estimatedDeliveryMinutes: number;
  active: boolean;
}

export interface CustomFloralPreferences {
  colorPalette: string[];
  themeStyle: string;
  preferredFlowers?: string[];
  excludedFlowers?: string[];
  budgetTarget?: number;
}

export interface FlowerBookingDetails {
  orderType: 'wedding_package' | 'bridal_bouquet' | 'venue_decor' | 'car_decor' | 'custom_order';
  flowerPackageId?: string;
  packageName?: string;
  selectedArrangementIds: string[];
  arrangementsSummary: {
    arrangementId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[];
  selectedServiceIds: string[];
  customPreferences?: CustomFloralPreferences;
  deliveryRequired: boolean;
  deliveryAddress?: string;
  deliveryZoneId?: string;
  deliveryFee: number;
  setupRequired: boolean;
  setupStartTime?: string;
  setupEndTime?: string;
  setupFee: number;
  dismantlingRequired: boolean;
  preparationDate: string;
  deliveryDate: string;
  pickupOrReadyTime?: string;
  assignedFloristEmployeeId?: string;
  assignedFloristName?: string;
  assignedDeliveryEmployeeId?: string;
  assignedDeliveryName?: string;
  bufferMinutesBefore: number;
  bufferMinutesAfter: number;
  snapshotBasePrice: number;
  snapshotArrangementsTotal: number;
  snapshotServicesTotal: number;
  snapshotDeliveryFee: number;
  snapshotSetupFee: number;
  snapshotDiscount: number;
  specialRequests?: string;
}

export interface FlowerPricingParams {
  basePrice: number;
  arrangementsTotal?: number;
  servicesTotal?: number;
  deliveryFee?: number;
  setupFee?: number;
  discountAmount?: number;
  taxRate: number;
  isTaxEnabled: boolean;
  depositPercentage?: number;
}

export interface FlowerPricingResult {
  basePrice: number;
  arrangementsTotal: number;
  servicesTotal: number;
  deliveryFee: number;
  setupFee: number;
  subtotalBeforeDiscount: number;
  discount: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  depositAmount: number;
  remainingAmount: number;
}

export * from './v2';
