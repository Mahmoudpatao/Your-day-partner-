// DJ & Entertainment Module Types

export type DJGenre =
  | 'arabic'
  | 'egyptian'
  | 'shaabi'
  | 'mahraganat'
  | 'pop'
  | 'international'
  | 'house'
  | 'edm'
  | 'rnb'
  | 'oldies'
  | 'mixed';

export const DJ_GENRE_LABELS: Record<DJGenre, string> = {
  arabic: 'عربي رومانسي وكلاسيك',
  egyptian: 'مصري طربي وبوب',
  shaabi: 'شعبي أفراح راقي',
  mahraganat: 'مهرجانات وإيقاعات حديثة',
  pop: 'بوب عالمي وعربي (Pop)',
  international: 'غربي وعالمي (International)',
  house: 'هاوس وديب هاوس (Deep House)',
  edm: 'إلكترونيك دانس ميوزيك (EDM)',
  rnb: 'آر أند بي وهيب هوب (R&B)',
  oldies: 'أولديز ونوستالجيا التسعينات',
  mixed: 'ميكس كوكتيل شامل للمناسبات',
};

export type DJEquipmentCategory =
  | 'sound'        // سماعات، مكبرات صوت، مكسرات
  | 'lighting'     // موفينج هيد، بار ليد، ليزر
  | 'effects'      // دخان جاف، سباركلر بارد، فقاعات
  | 'stage'        // مسرح، ترسات معدنية، كابينة دي جي
  | 'screens';     // شاشات عرض ليد، بروجكتور

export interface DJProfile {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name: string;
  displayName: string;
  description: string;
  phone: string;
  email?: string;
  genres: DJGenre[];
  languages: string[];
  experienceYears: number;
  rating: number;
  active: boolean;
  avatarUrl?: string;
  soundStyle?: string;
  isTeam?: boolean;
  teamMembersCount?: number;
  hourlyRate?: number;
  instagramHandle?: string;
  // V2 Extensions
  employeeId?: string;
  isExternalFreelance?: boolean;
  compensationBasis?: 'monthly_salary' | 'per_event' | 'hourly' | 'per_shift';
  defaultCompensationRate?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface DJPackage {
  id: string;
  businessId: string;
  branchId?: string; // empty means available in all branches
  name: string;
  nameEn?: string;
  description: string;
  durationHours: number;
  basePrice: number;
  includedServices: string[];
  soundEquipmentSummary: string;
  lightingEquipmentSummary: string;
  mcIncluded: boolean;
  defaultMcName?: string;
  setupMinutes: number;    // buffer time before event for setup
  teardownMinutes: number; // buffer time after event for teardown
  genres: DJGenre[];
  active: boolean;
  featured?: boolean;
  createdAt: string;
}

export interface DJEquipmentItem {
  id: string;
  businessId: string;
  branchId?: string;
  providerId?: string;
  name: string;
  nameEn?: string;
  category: DJEquipmentCategory;
  quantity: number;
  availableQuantity: number;
  rentalPrice: number; // Extra rental fee if booked as add-on
  powerWatt?: number;
  specs?: string;
  status: 'available' | 'in_use' | 'maintenance' | 'reserved' | 'dispatched' | 'at_event' | 'returned' | 'lost' | 'damaged' | 'retired';
  // V2 Extensions
  brand?: string;
  model?: string;
  isSerialized?: boolean;
  serialNumber?: string;
  unitCost?: number;
  replacementValue?: number;
  storageLocation?: string;
  purchaseDate?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DJSongRequests {
  entranceSong?: string;
  firstDanceSong?: string;
  cakeSong?: string;
  brideEntranceSong?: string;
  groomEntranceSong?: string;
  requestedSongs?: string[];
  doNotPlaySongs?: string[];
  preferredGenres?: DJGenre[];
  notes?: string;
}

export interface DJBookingDetails {
  djId: string;
  djName: string;
  isTeam?: boolean;
  packageId?: string;
  packageName?: string;
  eventDate: string;       // YYYY-MM-DD
  startTime: string;       // HH:mm
  endTime: string;         // HH:mm
  durationHours: number;
  setupStartTime?: string; // HH:mm (calculated with setup buffer)
  teardownEndTime?: string;// HH:mm (calculated with teardown buffer)
  venueName: string;
  venueAddress?: string;
  isOutdoor?: boolean;
  expectedGuests?: number;
  mcIncluded: boolean;
  mcName?: string;
  selectedEquipmentIds?: string[];
  songRequests?: DJSongRequests;
  basePackagePrice: number;
  mcFee: number;
  equipmentAddonsPrice: number;
  discountAmount?: number;
  notes?: string;
  // V2 Extensions
  pricingSnapshot?: any;
  musicBriefSnapshot?: any;
  eventsCount?: number;
  venueProfileId?: string;
}

export * from './v2';
