export type HallType =
  | 'wedding_hall'
  | 'ballroom'
  | 'open_air'
  | 'garden'
  | 'rooftop'
  | 'hotel_hall'
  | 'event_venue';

export type HallStatus =
  | 'available'
  | 'temporarily_unavailable'
  | 'maintenance'
  | 'closed';

export interface HallGalleryItem {
  id: string;
  url: string;
  caption: string;
  category: 'hall' | 'stage' | 'entrance' | 'outdoor' | 'tables';
  displayOrder: number;
}

export interface HallAmenity {
  id: string;
  name: string;
  nameEn: string;
  iconName: string;
  isAvailable: boolean;
}

export interface HallPricing {
  basePrice: number;            // Base hall rental fee in EGP
  pricePerPerson?: number;      // Optional per guest surcharge
  weekendSurcharge?: number;    // Thursday/Friday supplement in EGP
  depositPercentage: number;    // Recommended deposit % (e.g. 25%)
  minimumSpend?: number;        // Minimum spend requirement in EGP
}

export interface Hall {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name: string;
  nameEn: string;
  code: string;
  hallType: HallType;
  capacity: number;
  minCapacity: number;
  maxCapacity: number;
  location: string;
  address: string;
  city: string;
  description: string;
  status: HallStatus;
  coverImage: string;
  gallery: HallGalleryItem[];
  amenities: string[]; // List of amenity IDs or tags
  pricing: HallPricing;
  notes?: string;
  createdAt: string;
}

export type HallServicePricingType = 'fixed' | 'per_person' | 'per_hour';

export interface HallService {
  id: string;
  businessId: string;
  hallIds: string[]; // which halls this service applies to, empty array = all
  name: string;
  nameEn?: string;
  category:
    | 'decoration'
    | 'stage'
    | 'lighting'
    | 'sound'
    | 'screens'
    | 'catering'
    | 'cake'
    | 'welcome_area'
    | 'bridal_room'
    | 'parking'
    | 'security'
    | 'valet'
    | 'entertainment'
    | 'photography';
  description: string;
  price: number;
  pricingType: HallServicePricingType;
  isIncludedInBase: boolean;
  isAvailable: boolean;
}

export interface WeddingPackage {
  id: string;
  businessId: string;
  hallIds: string[]; // Halls where this package is offered
  name: string;
  nameEn: string;
  description: string;
  price: number;
  minGuests: number;
  maxGuests: number;
  includedServiceIds: string[];
  menuId?: string;
  cakeId?: string;
  decorationId?: string;
  entertainmentIds?: string[];
  isCustomizable: boolean;
  isActive: boolean;
  badgeText?: string; // e.g. "الأكثر طلباً", "باقة VIP"
  createdAt: string;
}

export interface WeddingMenuItem {
  id: string;
  name: string;
  category: 'starters' | 'mains' | 'grills' | 'desserts' | 'beverages';
  description?: string;
}

export type WeddingMenuCategory = 'buffet' | 'set_menu' | 'cocktail' | 'oriental' | 'vip_international';

export interface WeddingMenu {
  id: string;
  businessId: string;
  name: string;
  category: WeddingMenuCategory;
  description: string;
  pricePerPerson: number;
  minGuests: number;
  maxGuests: number;
  items: WeddingMenuItem[];
  isAvailable: boolean;
}

export interface WeddingCake {
  id: string;
  businessId: string;
  name: string;
  image: string;
  description: string;
  tiers: number;
  servings: number;
  price: number;
  includedInPackage: boolean;
  additionalPrice: number;
  flavor?: string;
}

export interface WeddingDecoration {
  id: string;
  businessId: string;
  name: string;
  theme: string;
  description: string;
  image: string;
  price: number;
  includedInPackage: boolean;
  additionalPrice: number;
  isAvailable: boolean;
}

export interface WeddingEntertainment {
  id: string;
  businessId: string;
  name: string;
  type: 'dj' | 'live_band' | 'singer' | 'dancer' | 'fire_show' | 'traditional_zaffa' | 'other';
  description: string;
  price: number;
  durationMinutes: number;
  isAvailable: boolean;
}

export interface BlockedDate {
  id: string;
  hallId: string;
  date: string;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export * from './v2';

