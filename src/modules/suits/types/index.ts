export type SuitCategory =
  | 'classic'          // كلاسيك راقي / Classic
  | 'tuxedo'           // تاكسيدو سهرة ملكي / Royal Tuxedo
  | 'slim_fit'         // سليم فيت عصري / Slim Fit
  | 'modern_fit'       // مودرن فيت مريح / Modern Fit
  | 'three_piece'      // ثلاث قطع مع صدرية فيست / Three Piece
  | 'double_breasted'  // دبل بريستيد كلاسيك / Double Breasted
  | 'wedding'          // بدلة زفاف كوتور للعريس / Wedding Groom Suit
  | 'formal'           // رسمي فاخر للمناسبات / Formal Luxury
  | 'evening';         // سهرة بلاك تاي / Evening Black Tie

export type SuitStatus =
  | 'available'        // متاح للحجز
  | 'reserved'         // محجوز لمناسبة
  | 'rented'           // مؤجر حالياً
  | 'fitting'          // في البروفة والتجربة
  | 'alteration'       // قيد التعديل والخياطة
  | 'cleaning'         // تنظيف جاف وتعقيم
  | 'maintenance'      // صيانة وترميم
  | 'damaged'          // تالف / بانتظار الفحص
  | 'inactive';        // مؤرشف / غير نشط

export type SuitGalleryViewType =
  | 'front'            // إطلالة أمامية كاملة
  | 'back'             // إطلالة خلفية
  | 'side'             // جانبية
  | 'lapel_details'    // تفاصيل الياقة والصدر
  | 'fabric_closeup'   // تفاصيل ملمس القماش
  | 'vest_inner'       // الصدرية والبطانة الداخلية
  | 'accessories';     // تنسيق الإكسسوارات مع البدلة

export interface SuitGalleryItem {
  id: string;
  url: string;
  caption: string;
  viewType: SuitGalleryViewType;
  displayOrder: number;
}

// قياسات العريس الشخصية المفصلة
export interface GroomMeasurements {
  height?: number;         // الطول الكلي بالسم
  weight?: number;         // الوزن بالكجم
  chest?: number;          // محيط الصدر بالسم
  waist?: number;          // محيط الخصر بالسم
  shoulder?: number;       // عرض الأكتاف بالسم
  sleeveLength?: number;   // طول الكم بالسم
  jacketLength?: number;   // طول الجاكيت بالسم
  trouserWaist?: number;   // محيط خصر البنطلون بالسم
  trouserLength?: number;  // طول البنطلون بالسم
  thigh?: number;          // محيط الفخذ بالسم
  neck?: number;           // محيط الرقبة بالسم
  notes?: string;          // ملاحظات المقاسات (مثلاً: أكتاف عريضة، تفضيل بنطلون سليم)
}

export interface SuitPricing {
  rentalPrice: number;       // سعر الإيجار الأساسي بالجنيه
  salePrice?: number;        // سعر البيع إن وجد
  depositAmount: number;     // قيمة التأمين المسترد (Security Deposit)
  fittingFee?: number;       // رسوم البروفة إن وجدت
  alterationIncluded: boolean; // هل التعديلات القياسية مشمولة في السعر
}

export interface Suit {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name: string;
  nameEn: string;
  code: string;              // SKU / كود البدلة
  designer: string;          // المصمم أو دار الأزياء
  brand?: string;            // الماركة (مثلاً: Ermenegildo Zegna, Hugo Boss, Oscar)
  collectionId?: string;     // معرف الكولكشن
  category: SuitCategory;
  style: string;             // الستايل (إيطالي، إنجليزي كلاسيك، تركي عصري)
  color: string;             // اللون الأساسي (أسود ملكي، كحلي داكن، فيراني، أبيض عاجي)
  fabric: string;            // الخامة (صوف إيطالي سوبر 150، حرير موهير، مخمل فاخر)
  description: string;
  standardSizes: string[];   // المقاسات المتوفرة ['46', '48', '50', '52', '54', '56']
  measurements?: GroomMeasurements; // القياسات الافتراضية للبدلة
  pricing: SuitPricing;
  status: SuitStatus;
  coverImage: string;
  gallery: SuitGalleryItem[];
  fittingNotes?: string;
  careNotes?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SuitCollection {
  id: string;
  businessId: string;
  name: string;
  nameEn: string;
  seasonYear: string;        // مثلاً: "شتاء / ربيع 2026"
  description: string;
  coverImage: string;
  isActive: boolean;
  designer?: string;
  tags: string[];
  createdAt: string;
}

export type SuitFittingStatus =
  | 'scheduled'        // مجدول
  | 'confirmed'        // مؤكد
  | 'completed'        // مكتمل بنجاح
  | 'cancelled'        // ملغي
  | 'no_show';         // لم يحضر

export interface SuitFitting {
  id: string;
  businessId: string;
  branchId: string;
  customerId: string;
  weddingId?: string;
  suitId: string;
  bookingId?: string;
  fittingDate: string;       // YYYY-MM-DD
  fittingTime: string;       // HH:mm
  fittingStage: 'first_trial' | 'measurements_taking' | 'final_fitting' | 'pickup_trial';
  measurements: GroomMeasurements;
  fittingNotes: string;
  status: SuitFittingStatus;
  assignedEmployeeId: string; // الترزي أو استشاري المظهر
  nextFittingDate?: string;
  createdAt: string;
}

export type SuitAlterationType =
  | 'shortening'           // تقصير البنطلون أو الجاكيت
  | 'sleeve_adjustment'    // تعديل أكمام الجاكيت
  | 'waist_adjustment'     // تضييق / توسيع خصر البنطلون
  | 'trouser_adjustment'   // تعديل وسع أرجل البنطلون
  | 'jacket_adjustment'    // تجسيم / توسيع الجاكيت والأكتاف
  | 'vest_adjustment'      // تعديل مقاس الصدرية (الفيست)
  | 'buttons_zipper'       // تغيير أزرار / تصليح سحاب
  | 'other';               // تعديل كوتور خاص

export type SuitAlterationStatus =
  | 'requested'        // مطلوب
  | 'in_progress'      // قيد التعديل والخياطة
  | 'completed'        // مكتمل وجاهز
  | 'cancelled';       // ملغي

export interface SuitAlteration {
  id: string;
  businessId: string;
  branchId: string;
  suitId: string;
  customerId: string;
  bookingId?: string;
  fittingId?: string;
  types: SuitAlterationType[];
  description: string;
  notes?: string;
  estimatedCost: number;
  status: SuitAlterationStatus;
  assignedEmployeeId: string; // الترزي المسؤول
  dueDate: string;
  completedDate?: string;
  createdAt: string;
}

export type SuitAccessoryCategory =
  | 'tie'              // كرافتة كلاسيك
  | 'bow_tie'          // بابيون سهرة
  | 'shirt'            // قميص سهرة زفاف قطن مصري فاخر
  | 'vest'             // صدرية فيست إضافية
  | 'cufflinks'        // أزرار أكمام كبس فضة أو بلاتين
  | 'pocket_square'    // منديل جيب حريري
  | 'belt'             // حزام جلد طبيعي
  | 'shoes'            // حذاء زفاف رسمي لامع
  | 'suspenders';      // حمالات سوسبندر كلاسيك

export interface SuitAccessoryAddon {
  id: string;
  businessId: string;
  name: string;
  category: SuitAccessoryCategory;
  rentalPrice: number;
  salePrice?: number;
  isIncluded: boolean;       // هل مشمول مجاناً ضمن العرض
  description?: string;
  coverImage?: string;
}

export type SuitReturnStatus =
  | 'pending_return'   // بانتظار استرجاع البدلة بعد المناسبة
  | 'returned'         // تم الاسترجاع وبحالة ممتازة
  | 'cleaning'         // في التنظيف الجاف والتعقيم
  | 'damaged'          // وجود تلف أو بقع تستدعي رسوم
  | 'repair'           // قيد الصيانة والترميم
  | 'ready_again';     // جاهز للحجز مجدداً

export type SuitReturnCondition =
  | 'perfect'          // حالة ممتازة ومثالية
  | 'minor_wear'       // تجاعيد طبيعية تحتاج كي فقط
  | 'stained'          // بقع تحتاج تنظيف متخصص
  | 'torn'             // تمزق في البطانة أو القماش
  | 'damaged'          // تلف يستدعي خصم من التأمين
  | 'missing_items';   // زرار مفقود أو بابيون ضائع

export interface SuitReturnRecord {
  id: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  suitId: string;
  customerId: string;
  expectedReturnDate: string;
  actualReturnDate?: string;
  returnStatus: SuitReturnStatus;
  condition?: SuitReturnCondition;
  damageNotes?: string;
  cleaningStatus: 'not_needed' | 'in_cleaning' | 'completed';
  repairStatus: 'not_needed' | 'in_repair' | 'completed';
  lateDays?: number;
  lateCharge: number;
  damageCharge: number;
  cleaningCharge: number;
  repairCharge: number;
  additionalChargesTotal: number;
  depositAmount: number;
  depositRefundedAmount: number;
  depositRefundStatus: 'pending' | 'partially_refunded' | 'fully_refunded' | 'forfeited';
  inspectedByEmployeeId?: string;
  createdAt: string;
}

// تفاصيل حجز البدلة الملحقة بالكيان المركزي Booking
export interface SuitBookingDetails {
  suitId: string;
  suitName: string;
  suitCode: string;
  selectedSize: string;
  measurements?: GroomMeasurements;
  rentalStartDate: string;   // تاريخ استلام البدلة
  rentalEndDate: string;     // تاريخ إعادة البدلة للأتيليه
  pickupDate?: string;       // تاريخ الاستلام الفعلي
  expectedReturnDate: string;
  actualReturnDate?: string;
  fittingAppointmentDates?: string[];
  alterationCost: number;
  alterationsDetails?: {
    types: SuitAlterationType[];
    description: string;
    cost: number;
    assignedEmployeeId?: string;
    dueDate: string;
  };
  selectedAccessories?: {
    id: string;
    name: string;
    category: SuitAccessoryCategory;
    price: number;
  }[];
  depositAmount: number;     // مبلغ التأمين المسترد (منفصل منطقياً عن الإيراد)
  depositRefundStatus?: 'pending' | 'partially_refunded' | 'fully_refunded' | 'forfeited';
  depositRefundedAmount?: number;
  returnStatus: SuitReturnStatus;
  conditionOnReturn?: SuitReturnCondition;
  damageNotes?: string;
  lateDays?: number;
  lateCharge?: number;
  damageCharge?: number;
  cleaningCharge?: number;
  repairCharge?: number;
  additionalChargesTotal?: number;
  careInstructions?: string;
}

export * from './v2';
