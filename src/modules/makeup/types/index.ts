/**
 * Domain Types for Makeup Artists & Beauty Studios Module
 * strictly integrated with Your Day Partner Core Architecture
 */

export type ArtistRole = 'lead_artist' | 'senior_artist' | 'artist' | 'assistant';

export type ArtistStatus = 'available' | 'busy' | 'off_duty' | 'leave';

export type MakeupServiceCategory =
  | 'bridal'
  | 'engagement'
  | 'soiree'
  | 'companion'
  | 'photoshoot'
  | 'hair_styling'
  | 'skincare';

export type ServiceLocationType = 'studio' | 'home' | 'venue' | 'both';

export type TargetAudience = 'bride' | 'mother_of_bride' | 'bridesmaids' | 'guest';

export interface MakeupArtist {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name: string;
  roleTitle: ArtistRole;
  phone: string;
  email: string;
  bio?: string;
  specialties: string[];
  instagramHandle?: string;
  experienceYears: number;
  rating: number;
  avatarUrl?: string;
  active: boolean;
  status: ArtistStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface MakeupService {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string; // empty means all branches
  name: string;
  description: string;
  category: MakeupServiceCategory;
  targetAudience: TargetAudience;
  locationType: ServiceLocationType;
  durationMinutes: number;
  bufferMinutesBefore: number; // e.g. 30 mins for sterilization and skin prep
  bufferMinutesAfter: number;  // e.g. 30 mins for sanitizing brushes & tools
  price: number;              // EGP
  depositRequired: number;    // EGP or minimum deposit
  includedServices: string[];
  trialSessionIncluded: boolean;
  trialSessionPrice?: number;
  active: boolean;
  createdAt: string;
}

export interface MakeupAddon {
  id: string;
  providerId: string;
  businessId: string;
  name: string;
  description?: string;
  price: number;              // EGP
  durationMinutes: number;
  category: 'lashes' | 'hair' | 'skin' | 'touchup' | 'lenses' | 'nails';
  active: boolean;
}

export interface MakeupPortfolioItem {
  id: string;
  providerId: string;
  businessId: string;
  artistId?: string;
  title: string;
  category: 'bridal' | 'engagement' | 'veiled' | 'natural_glam' | 'bold_glam' | 'hair';
  imageUrl: string;
  beforeAfterUrl?: string;
  description?: string;
  tags: string[];
  isFeatured: boolean;
  createdAt: string;
}

export interface MakeupSupplyItem {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  name: string;
  brand: string;              // e.g. Dior, Huda Beauty, MAC, Charlotte Tilbury
  category: 'foundation' | 'lashes' | 'powder' | 'brushes' | 'skincare' | 'hygiene' | 'lipstick' | 'hair_product';
  quantity: number;
  minThreshold: number;
  unit: string;               // e.g. عبوة, قطعة, طقم
  expirationDate?: string;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  notes?: string;
}

export interface MakeupTravelZone {
  id: string;
  providerId: string;
  businessId: string;
  zoneName: string;           // e.g. القاهرة الجديدة, الشيخ زايد, الإسكندرية
  fee: number;                // EGP
  minimumBookingAmount?: number;
  active: boolean;
}

export interface CompanionServiceItem {
  name: string;
  count: number;
  pricePerPerson: number;
  total: number;
}

export interface MakeupBookingDetails {
  artistId: string;
  artistName: string;
  assistantIds?: string[];
  assistantNames?: string[];
  packageId?: string;
  packageName?: string;
  serviceCategory: MakeupServiceCategory;
  locationType: 'studio' | 'home' | 'venue';
  locationAddress?: string;
  travelZoneId?: string;
  travelFee: number;
  companionCount: number;
  companionServices?: CompanionServiceItem[];
  companionTotal: number;
  trialSessionDate?: string;
  trialSessionStatus?: 'none' | 'scheduled' | 'completed' | 'cancelled';
  readyByTime?: string;      // ميعاد جهوزية العروس للزفة (Ready-by Time)
  skinTypeNotes?: string;    // نوع البشرة والملاحظات
  hairStylistNotes?: string; // ملاحظات تصفيف الشعر والحجاب
  selectedAddonIds?: string[];
  addonsPrice: number;
  basePrice: number;
  discountAmount: number;
  bufferMinutesBefore: number;
  bufferMinutesAfter: number;
  preparationStartTime?: string;
  postSessionEndTime?: string;
  specialRequests?: string;
  inspirationImages?: string[];
}

export interface MakeupPricingParams {
  basePrice: number;
  companionTotal?: number;
  travelFee?: number;
  addonsPrice?: number;
  discountAmount?: number;
  taxRate: number;
  isTaxEnabled: boolean;
  depositPercentage?: number;
}

export interface MakeupPricingResult {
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

// Re-export Makeup V2 Specialized Types
export * from './v2';
