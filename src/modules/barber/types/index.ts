/**
 * Domain Types for Barbers & Groom Care Specialized ERP Module
 * strictly integrated with Your Day Partner Core Architecture
 */

export type BarberRole = 'master_barber' | 'senior_barber' | 'barber' | 'assistant';

export type BarberStatus = 'available' | 'busy' | 'break' | 'off_duty' | 'leave';

export type BarberServiceCategory =
  | 'haircut'
  | 'beard'
  | 'groom_package'
  | 'skin_care'
  | 'styling'
  | 'combo';

export type BarberLocationType = 'shop' | 'home_visit' | 'venue' | 'both';

export interface Barber {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name: string;
  roleTitle: BarberRole;
  phone: string;
  email: string;
  bio?: string;
  specialties: string[];
  experienceYears: number;
  rating: number;
  reviewCount: number;
  avatarUrl?: string;
  chairNumber?: number;
  workingHours?: {
    startTime: string;
    endTime: string;
    breakStart?: string;
    breakEnd?: string;
  };
  commissionRate?: number; // e.g. 20 for 20%
  active: boolean;
  status: BarberStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface BarberService {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string; // empty means all branches
  name: string;
  description: string;
  category: BarberServiceCategory;
  locationType: BarberLocationType;
  durationMinutes: number;
  bufferMinutesBefore: number; // e.g. 15 mins for chair preparation & sanitization
  bufferMinutesAfter: number;  // e.g. 15 mins for tool sterilization & cleanup
  price: number;              // EGP
  depositRequired: number;    // EGP or minimum deposit
  includedServices: string[];
  isGroomPackage: boolean;
  active: boolean;
  createdAt: string;
}

export interface BarberAddon {
  id: string;
  providerId: string;
  businessId: string;
  name: string;
  description?: string;
  price: number;              // EGP
  durationMinutes: number;
  category: 'facial' | 'hair_treatment' | 'shave' | 'styling' | 'massage';
  active: boolean;
}

export interface BarberSupplyItem {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  name: string;
  brand: string;              // e.g. Wahl, Babyliss, Proraso, Nishman, Clubman Pinaud
  category: 'clippers_blades' | 'creams_gels' | 'shampoo_wax' | 'sanitization' | 'facial_masks' | 'towels_capes';
  quantity: number;
  minThreshold: number;
  unit: string;               // e.g. عبوة, قطعة, ماكينة, شفرة
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  notes?: string;
}

export interface BarberTravelZone {
  id: string;
  providerId: string;
  businessId: string;
  zoneName: string;           // e.g. التجمع الخامس, الشيخ زايد, وسط البلد, المعادي
  fee: number;                // EGP
  estimatedTravelMinutes: number;
  active: boolean;
}

export interface CompanionGroomItem {
  name: string;
  count: number;
  pricePerPerson: number;
  total: number;
}

export interface BarberBookingDetails {
  barberId: string;
  barberName: string;
  assistantBarberIds?: string[];
  assistantBarberNames?: string[];
  serviceId?: string;
  packageName?: string;
  serviceCategory: BarberServiceCategory;
  locationType: 'shop' | 'home_visit' | 'venue';
  locationAddress?: string;
  travelZoneId?: string;
  travelFee: number;
  companionCount: number;
  companionServices?: CompanionGroomItem[];
  companionTotal: number;
  isWalkIn: boolean;
  chairNumber?: number;
  groomPreparationDate?: string;
  readyByTime?: string;      // ميعاد اكتمال تجهيز العريس للزفة
  selectedAddonIds?: string[];
  addonsPrice: number;
  basePrice: number;
  discountAmount: number;
  bufferMinutesBefore: number;
  bufferMinutesAfter: number;
  preparationStartTime?: string;
  postSessionEndTime?: string;
  specialRequests?: string;
}

export interface BarberPricingParams {
  basePrice: number;
  companionTotal?: number;
  travelFee?: number;
  addonsPrice?: number;
  discountAmount?: number;
  taxRate: number;
  isTaxEnabled: boolean;
  depositPercentage?: number;
}

export interface BarberPricingResult {
  basePrice: number;
  companionTotal: number;
  travelFee: number;
  addonsPrice: number;
  subtotalBeforeDiscount: number;
  discount: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  depositAmount: number;
  remainingAmount: number;
}

export * from './v2';
