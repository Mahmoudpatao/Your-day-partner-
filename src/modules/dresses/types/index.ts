export type DressCategory =
  | 'princess'         // برنسيس / أميري
  | 'a_line'           // إيه لاين / قصة ألف
  | 'mermaid'          // حورية البحر / ميرميد
  | 'ball_gown'        // كرة ملكية / بول جاون
  | 'sheath'           // عمودي مستقيم / شيث
  | 'empire'           // إمبراطوري / إمباير
  | 'minimal'          // بسيط كلاسيكي / مينيمال
  | 'classic'          // كلاسيكي فاخر
  | 'modern'           // عصري حديث
  | 'modest'           // محتشم
  | 'hijab_friendly'   // محجبات راقي
  | 'custom';          // تفصيل كوتور خاص

export type DressStatus =
  | 'available'        // متاح للحجز
  | 'reserved'         // محجوز
  | 'rented'           // مؤجر حالياً
  | 'fitting'          // في البروفة
  | 'alteration'       // قيد التعديل والخياطة
  | 'cleaning'         // تنظيف جاف وتعقيم
  | 'maintenance'      // صيانة وترميم
  | 'sold'             // تم البيع
  | 'archived'         // مؤرشف
  | 'returned'         // تم الاسترجاع
  | 'inspection'       // قيد الفحص
  | 'repair'           // قيد الإصلاح
  | 'unavailable';     // غير متاح

export type DressGalleryViewType =
  | 'front'
  | 'back'
  | 'side'
  | 'details'
  | 'fabric'
  | 'accessories';

export interface DressGalleryItem {
  id: string;
  url: string;
  caption: string;
  viewType: DressGalleryViewType;
  displayOrder: number;
}

export interface DressMeasurements {
  bust?: number;       // محيط الصدر بالسم
  waist?: number;      // محيط الخصر بالسم
  hips?: number;       // محيط الأرداف بالسم
  length?: number;     // الطول من الكتف بالسم
  sleeveLength?: number; // طول الكم بالسم
  shoulder?: number;   // عرض الكتفين بالسم
  notes?: string;
}

export interface DressPricing {
  rentalPrice: number;       // سعر الإيجار الأساسي بالجنيه
  salePrice?: number;        // سعر البيع في حال توفره للبيع
  depositAmount: number;     // قيمة التأمين المسترد بالجنيه
  fittingFee?: number;       // رسوم البروفة (إن وجدت)
  alterationIncluded: boolean; // هل التعديلات القياسية مشمولة
}

export interface Dress {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name: string;
  nameEn: string;
  code: string;              // SKU / كود الفستان
  designer: string;          // المصمم
  brand?: string;            // الماركة أو دار الأزياء
  collectionId?: string;     // معرف الكولكشن
  category: DressCategory;
  style: string;             // ستايل الفستان
  colors: string[];          // الألوان المتاحة (أوف وايت، عاجي، لؤلؤي، أبيض ناصع)
  fabric: string;            // خامة القماش (دانتيل فرنسي، ميكادو، تول إيطالي، ساتان حرير)
  description: string;
  standardSizes: string[];   // المقاسات المتوفرة ['36', '38', '40', '42']
  isCustomFit: boolean;      // هل يقبل التعديل للمقاس الخاص
  measurements?: DressMeasurements;
  pricing: DressPricing;
  status: DressStatus;
  coverImage: string;
  gallery: DressGalleryItem[];
  fittingNotes?: string;
  careNotes?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DressCollection {
  id: string;
  businessId: string;
  name: string;
  nameEn: string;
  seasonYear: string;        // e.g. "ربيع/صيف 2026"
  description: string;
  coverImage: string;
  isActive: boolean;
  designer?: string;
  tags: string[];
  createdAt: string;
}

export type FittingStatus =
  | 'scheduled'
  | 'completed'
  | 'rescheduled'
  | 'cancelled'
  | 'requires_alteration';

export interface DressFitting {
  id: string;
  businessId: string;
  branchId: string;
  customerId: string;
  weddingId?: string;
  dressId: string;
  bookingId?: string;
  fittingDate: string;       // YYYY-MM-DD
  fittingTime: string;       // HH:mm
  fittingStage: 'first_look' | 'initial_measurements' | 'secondary_fit' | 'final_trial' | 'delivery_pickup';
  measurements: DressMeasurements;
  fittingNotes: string;
  alterationRequirements: string[];
  status: FittingStatus;
  assignedEmployeeId: string;
  nextFittingDate?: string;
  createdAt: string;
}

export type AlterationType =
  | 'sleeve'               // تعديل طول أو تصميم الأكمام
  | 'waist'                // تضييق / توسيع الخصر
  | 'length'               // تقصير / ضبط طول الفستان والذيل
  | 'bust'                 // ضبط محيط الصدر
  | 'shoulder'             // ضبط الأكتاف
  | 'zipper'               // تغيير / إصلاح السحاب أو الأزرار
  | 'veil_attachment'      // تثبيت الطرحة والإكسسوارات
  | 'cups_padding'         // حشوات كب الصدر
  | 'corset_tightening'    // شد وتعديل الكورسيه
  | 'custom';              // تعديل كوتور مخصص

export type AlterationStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface DressAlteration {
  id: string;
  businessId: string;
  branchId: string;
  dressId: string;
  customerId: string;
  bookingId?: string;
  fittingId?: string;
  types: AlterationType[];
  description: string;
  notes?: string;
  estimatedCost: number;
  status: AlterationStatus;
  assignedEmployeeId: string; // الترزي أو خياط الأتيليه
  dueDate: string;
  completedDate?: string;
  createdAt: string;
}

export type AccessoryCategory =
  | 'veil'          // طرحة زفاف
  | 'belt'          // حزام مطرز
  | 'gloves'        // قفازات
  | 'train'         // ذيل إضافي قابل للفصل
  | 'underskirt'    // جيبونة / بتيكوت
  | 'cape'          // كاب / شال عروس
  | 'headpiece';    // هيدبيس

export interface DressAccessoryAddon {
  id: string;
  businessId: string;
  name: string;
  category: AccessoryCategory;
  description: string;
  rentalPrice: number;
  isIncluded: boolean;
  image?: string;
}

export type DressReturnStatus =
  | 'pending_return'   // في انتظار الاسترجاع
  | 'returned'         // تم الاسترجاع وبحالة ممتازة
  | 'late'             // تأخير عن الموعد
  | 'damaged'          // وجود تلف أو بقع تستدعي رسوم
  | 'cleaning'         // في التنظيف والتعقيم
  | 'ready_again';     // جاهز للحجز مجدداً

export type DressReturnCondition =
  | 'perfect'          // حالة ممتازة
  | 'minor_wear'       // استخدام خفيف طبيعي
  | 'stained'          // بقع تحتاج تنظيف متخصص
  | 'torn'             // تمزق في القماش أو الدانتيل
  | 'damaged'          // تلف يستدعي خصم من التأمين
  | 'missing_items';   // إكسسوار مفقود

export interface DressReturnRecord {
  id: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  dressId: string;
  customerId: string;
  expectedReturnDate: string;
  actualReturnDate?: string;
  returnStatus: DressReturnStatus;
  condition?: DressReturnCondition;
  damageNotes?: string;
  missingAccessoryNotes?: string;
  cleaningStatus: 'not_needed' | 'in_cleaning' | 'completed';
  lateDays?: number;
  lateFee: number;
  damageFee: number;
  cleaningFee: number;
  additionalChargesTotal: number;
  depositAmount: number;
  depositRefundedAmount: number;
  depositRefundStatus: 'pending' | 'partially_refunded' | 'fully_refunded' | 'forfeited';
  inspectedByEmployeeId?: string;
  createdAt: string;
}

// Extension details attached to Core Booking
export interface DressBookingDetails {
  dressId: string;
  dressName: string;
  dressCode: string;
  selectedSize: string;
  isCustomFit: boolean;
  measurements?: DressMeasurements;
  rentalStartDate: string;   // تاريخ استلام الفستان
  rentalEndDate: string;     // تاريخ إعادة الفستان للأتيليه
  fittingAppointmentDates?: string[];
  alterationCost: number;
  alterationsDetails?: {
    types: AlterationType[];
    description: string;
    cost: number;
    assignedEmployeeId?: string;
    dueDate: string;
  };
  selectedAccessories?: {
    id: string;
    name: string;
    category: AccessoryCategory;
    price: number;
  }[];
  depositAmount: number;     // مبلغ التأمين المسترد
  depositRefundStatus?: 'pending' | 'partially_refunded' | 'fully_refunded' | 'forfeited';
  depositRefundedAmount?: number;
  returnStatus: DressReturnStatus;
  expectedReturnDate: string;
  actualReturnDate?: string;
  conditionOnReturn?: DressReturnCondition;
  damageNotes?: string;
  lateFee?: number;
  damageFee?: number;
  cleaningFee?: number;
  additionalChargesTotal?: number;
  careInstructions?: string;
}

export * from './v2';
