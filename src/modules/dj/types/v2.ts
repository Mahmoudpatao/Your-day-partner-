// Wedding DJ & Entertainment V2 Domain Types

import { DJGenre, DJEquipmentCategory } from './index';

// -------------------------------------------------------------
// 1. DJ CRM & Lead Pipeline
// -------------------------------------------------------------
export type DJLeadStatus =
  | 'lead'           // طلب جديد
  | 'contacted'      // تم التواصل الأولي
  | 'consultation'   // جلسة استماع واختيار الأغاني
  | 'quotation'      // تم إرسال عرض الأسعار
  | 'negotiation'    // قيد التفاوض والمراجعة
  | 'confirmed'      // تم التأكيد والتعاقد
  | 'completed'      // تم إحياء الحفل بنجاح
  | 'lost';          // ملغي أو اعتذر العميل

export type DJLeadSource =
  | 'social_media'   // انستغرام وتيك توك
  | 'referral'       // ترشيح من عميل سابق
  | 'walk_in'        // زيارة للمقر
  | 'wedding_fair'   // معرض زفاف
  | 'direct_call'    // اتصال مباشر
  | 'website'        // الموقع الإلكتروني
  | 'other';

export interface DJLead {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  eventType: 'wedding' | 'engagement' | 'private_party' | 'corporate' | 'festival';
  eventDate?: string;                  // YYYY-MM-DD
  venue?: string;
  guestCount?: number;
  estimatedBudget?: number;            // EGP
  preferredMusicStyle?: DJGenre[];
  requestedServices?: string[];
  source: DJLeadSource;
  status: DJLeadStatus;
  notes?: string;
  nextFollowUpDate?: string;           // YYYY-MM-DD
  assignedEmployeeId?: string;         // Link to Core Employee
  convertedCustomerId?: string;        // Link to canonical Core Customer
  convertedBookingId?: string;         // Link to canonical Core Booking
  createdAt: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// 2. Music & Event Brief (Client Entertainment Preferences)
// -------------------------------------------------------------
export type MusicLanguage = 'arabic' | 'english' | 'international' | 'oriental' | 'egyptian' | 'mixed';
export type TempoPreference = 'slow' | 'medium' | 'upbeat' | 'high_energy' | 'progressive';

export interface DJMusicBriefMoments {
  entranceSong?: string;               // زفة الدخول العامة / دخلة الصالة
  brideEntranceSong?: string;          // زفة العروسة
  groomEntranceSong?: string;          // دخلة العريس
  firstDanceSong?: string;             // السلو (First Dance)
  cakeCuttingSong?: string;            // فقرة تقطيع التورتة
  bouquetTossSong?: string;            // فقرة رمي البوكيه
  dinnerMusicGenre?: string;           // موسيقى البوفيه والعشاء
  openingSong?: string;                // افتتاحية الحفل
  closingSong?: string;                // ختام الحفل
  specialPerformanceNotes?: string;    // فقرات غنائية أو استعراضية خاصة
}

export interface DJMusicBrief {
  id: string;
  bookingId: string;
  businessId: string;
  branchId: string;
  musicLanguages: MusicLanguage[];
  musicStyles: DJGenre[];
  mustPlayList: string[];
  doNotPlayList: string[];
  specialRequests: string[];
  moments: DJMusicBriefMoments;
  atmosphereMood: string;              // أجواء الحفل (ملكي، شبابي صاخب، رومانسي راقي)
  preferredTempo: TempoPreference;
  culturalPreferences?: string;        // عادات خاصة، زفة صعيدي، زفة نوبي، إلخ
  mcRequirements?: {
    needed: boolean;
    preferredLanguage?: 'arabic' | 'english' | 'bilingual';
    specialAnnouncements?: string[];
  };
  microphoneRequirements?: {
    wirelessMicsCount: number;
    standNeeded: boolean;
  };
  lightingPreferences?: string;
  venueNoiseRestrictions?: {
    soundCutoffTime?: string;          // توقيت إيقاف الدي جي بالفندق
    maxDecibels?: number;
    restrictionsNotes?: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface DJMusicBriefSnapshot {
  capturedAt: string;
  musicBriefId: string;
  musicLanguages: MusicLanguage[];
  musicStyles: DJGenre[];
  mustPlayList: string[];
  doNotPlayList: string[];
  moments: DJMusicBriefMoments;
  atmosphereMood: string;
  preferredTempo: TempoPreference;
  mcNeeded: boolean;
}

// -------------------------------------------------------------
// 3. Operational DJ Event Entity (1 Booking -> N Events)
// -------------------------------------------------------------
export type DJEventStatus =
  | 'scheduled'    // مجدول رسمياً
  | 'setup'        // مرحلة النقل وتركيب الترسات والمسرح
  | 'soundcheck'   // مرحلة ضبط الترددات وفحص الصوت
  | 'live'         // الحفل لايف قيد التنفيذ
  | 'breakdown'    // تفكيك المعدات بعد انتهاء الفرح
  | 'completed'    // مكتمل ومستلم بالمخزن
  | 'cancelled';   // ملغي

export interface DJEventTimelineMilestone {
  id: string;
  label: string;
  plannedTime: string;                 // HH:mm
  actualTime?: string;                 // HH:mm
  completed: boolean;
  notes?: string;
}

export interface DJEvent {
  id: string;
  bookingId: string;
  bookingNumber: string;
  businessId: string;
  branchId: string;
  providerId: string;
  eventDate: string;                   // YYYY-MM-DD
  setupStartTime: string;              // HH:mm (وصول مهندسي الصوت وتركيب التجهيزات)
  soundcheckStartTime: string;         // HH:mm (فحص المايكات وتوازن الصوت)
  eventStartTime: string;              // HH:mm (انطلاق الحفل واستقبال المدعوين)
  eventEndTime: string;                // HH:mm (نهاية الحفل)
  breakdownEndTime: string;            // HH:mm (انتهاء فك المعدات وتحميل السيارات)
  crossesMidnight?: boolean;
  preparationBufferMinutes: number;    // دقائق التجهيز قبل الحدث
  teardownBufferMinutes: number;       // دقائق الفك والتنزيل
  venueName: string;
  venueAddress?: string;
  venueContactName?: string;
  venueContactPhone?: string;
  eventType: 'wedding' | 'engagement' | 'private_party' | 'corporate' | 'festival';
  operationalStatus: DJEventStatus;
  crewAssignments: DJCrewAssignment[];
  equipmentAssignments: DJEquipmentAssignment[];
  technicalRequirements?: string;
  specialInstructions?: string;
  timelineMilestones?: DJEventTimelineMilestone[];
  actualSetupStartTime?: string;
  actualSoundcheckTime?: string;
  actualEventStartTime?: string;
  actualEventEndTime?: string;
  actualBreakdownEndTime?: string;
  dispatchId?: string;
  preInspectionId?: string;
  postInspectionId?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// 4. Crew Management & Assignments
// -------------------------------------------------------------
export type DJCrewRole =
  | 'main_dj'            // دي جي رئيسي
  | 'warmup_dj'          // دي جي تحمية
  | 'sound_engineer'     // مهندس صوت
  | 'lighting_operator'  // فني إضاءة ومؤثرات
  | 'mc'                 // مقدم فقرات وهايب مان
  | 'technician'         // فني مسرح وكابلات
  | 'assistant';         // مساعد فني

export type DJCrewStatus = 'available' | 'assigned' | 'off_duty' | 'inactive';
export type DJCrewCompensationBasis = 'monthly_salary' | 'per_event' | 'hourly' | 'per_shift';

export interface DJCrewMember {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  employeeId?: string;                 // Link to canonical Core Employee
  name: string;
  phone: string;
  email?: string;
  role: DJCrewRole;
  status: DJCrewStatus;
  isExternalFreelance: boolean;        // فني حر متعاقد خارجي
  compensationBasis: DJCrewCompensationBasis;
  defaultCompensationRate: number;     // EGP
  rating?: number;
  active: boolean;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DJCrewAssignment {
  crewMemberId: string;
  crewName: string;
  role: DJCrewRole;
  compensationAmount: number;          // Actual operating compensation paid to crew
  callTime: string;                    // وقت الحضور للموقع
  releaseTime: string;                 // وقت الانصراف
  notes?: string;
}

// -------------------------------------------------------------
// 5. Equipment Catalog & Serialized Inventory
// -------------------------------------------------------------
export type DJEquipmentStatus =
  | 'available'      // متاح بالمخزن
  | 'reserved'       // محجوز لحدث مستقبلي
  | 'dispatched'     // خرج في سيارة النقل
  | 'at_event'       // داخل القاعة قيد الاستخدام
  | 'returned'       // تم إرجاعه للمخزن
  | 'maintenance'    // في ورشة الصيانة
  | 'lost'           // مفقود
  | 'damaged'        // تالف يحتاج إصلاح
  | 'retired';       // خارج الخدمة نهائياً

export interface DJEquipmentItemV2 {
  id: string;
  businessId: string;
  branchId?: string;
  providerId: string;
  name: string;
  nameEn?: string;
  category: DJEquipmentCategory;
  brand?: string;
  model?: string;
  isSerialized: boolean;               // هل جهاز برقم تسلسلي فريد أم كميات غير مسلسلة
  serialNumber?: string;
  quantity: number;
  availableQuantity: number;
  unitCost: number;                    // تكلفة الشراء أو الاستهلاك (EGP)
  replacementValue: number;            // قيمة الاستبدال التأمينية
  rentalPrice: number;                 // سعر التأجير كإضافة تجارية للعميل
  powerWatt?: number;
  specs?: string;
  status: DJEquipmentStatus;
  storageLocation?: string;            // موقع التخزين بالفرع
  purchaseDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DJEquipmentAssignment {
  equipmentId: string;
  equipmentName: string;
  category: DJEquipmentCategory;
  isSerialized: boolean;
  serialNumber?: string;
  quantity: number;
  rentalPricePerUnit: number;
  status: 'reserved' | 'dispatched' | 'at_event' | 'returned' | 'damaged' | 'missing';
}

// -------------------------------------------------------------
// 6. Equipment Dispatch & Handover Inspections
// -------------------------------------------------------------
export interface DJEquipmentDispatchItem {
  equipmentId: string;
  equipmentName: string;
  isSerialized: boolean;
  serialNumber?: string;
  quantity: number;
  conditionBefore: 'mint' | 'good' | 'minor_wear';
}

export interface DJEquipmentDispatch {
  id: string;
  eventId: string;
  bookingId: string;
  businessId: string;
  branchId: string;
  providerId: string;
  dispatcherName: string;
  dispatchTimestamp: string;
  destinationVenue: string;
  transportVehiclePlate?: string;
  transportDriverName?: string;
  transportNotes?: string;
  items: DJEquipmentDispatchItem[];
  status: 'prepared' | 'dispatched' | 'at_event' | 'returned' | 'closed';
  createdAt: string;
}

export interface DJInspectionReturnItem {
  equipmentId: string;
  equipmentName: string;
  dispatchedQty: number;
  returnedQty: number;
  status: 'returned' | 'missing' | 'damaged';
  damageNotes?: string;
  assessedRepairFee?: number;          // EGP
}

export interface DJEquipmentInspection {
  id: string;
  dispatchId?: string;
  eventId: string;
  bookingId: string;
  businessId: string;
  branchId: string;
  providerId: string;
  type: 'pre_event' | 'post_event';
  inspectorName: string;
  timestamp: string;
  items: DJInspectionReturnItem[];
  cleanliness: 'spotless' | 'good' | 'dusty' | 'dirty';
  workingCondition: 'fully_operational' | 'has_issues' | 'failed';
  notes?: string;
  createdAt: string;
}

// -------------------------------------------------------------
// 7. Equipment Maintenance Work Orders
// -------------------------------------------------------------
export type DJMaintenanceCategory =
  | 'preventive'       // صيانة وقائية دورية
  | 'corrective'       // إصلاح عطل مفاجئ
  | 'electrical'       // فحص محولات وكهرباء
  | 'speaker'          // صيانة ووفرات وتويترات السماعات
  | 'microphone'       // فحص كبسولات وهوائيات الوايرلس
  | 'lighting'         // تبديل ليد ومحركات الموفينج هيد
  | 'cables'           // فحص ولحام كابلات الصوت والكهرباء
  | 'controller'       // تنظيف وصيانة مكسرات وكروت صوت
  | 'mixer'            // فحص الفيدرات والديجيتال بروسيسور
  | 'cleaning'         // تنظيف وفلاتر هواء
  | 'inspection'       // معايرة سنوية
  | 'other';

export interface DJMaintenanceRecord {
  id: string;
  businessId: string;
  branchId: string;
  providerId: string;
  equipmentId: string;
  equipmentName: string;
  category: DJMaintenanceCategory;
  title: string;
  description: string;
  scheduledDate: string;               // YYYY-MM-DD
  startTime: string;                   // HH:mm
  endTime: string;                     // HH:mm
  cost: number;                        // EGP
  vendorOrTechnicianName?: string;
  invoiceRef?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  completedDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// 8. Venue Technical Profiles
// -------------------------------------------------------------
export interface DJVenueTechnicalProfile {
  id: string;
  businessId: string;
  branchId?: string;
  providerId: string;
  venueName: string;
  venueAddress?: string;
  isOutdoor: boolean;
  stageSize?: string;
  powerAvailability: 'direct_3phase' | 'standard_single_phase' | 'generator_required' | 'limited';
  powerCapacityAmps?: number;
  soundRestrictionsNotes?: string;
  noiseCutoffTime?: string;            // HH:mm
  setupAreaDescription?: string;
  loadingAccess: 'ground_level' | 'ramp' | 'freight_elevator' | 'stairs_only';
  parkingAvailable: boolean;
  venueContactName?: string;
  venueContactPhone?: string;
  technicalNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// 9. Operational Expenses & Cost Tracking
// -------------------------------------------------------------
export type DJExpenseCategory =
  | 'equipment_procurement'   // شراء معدات أو قطع غيار
  | 'equipment_maintenance'   // تكاليف ورش الصيانة
  | 'crew_compensation'       // أجور وبدلات طاقم الدي جي والفنيين
  | 'transportation'          // تكلفة سيارات نقل المعدات
  | 'fuel'                    // بنزين مولدات وسيارات الحركة
  | 'parking'                 // كارتات ورسوم انتظار الفنادق
  | 'venue_fee'               // رسوم دخول كهرباء أو نقابة بالقاعة
  | 'consumables'             // سوائل دخان، بطاريات مايك، شيكرتون
  | 'repairs'                 // إصلاحات طارئة بالموقع
  | 'other_operational';

export interface DJExpenseLog {
  id: string;
  businessId: string;
  branchId: string;
  providerId: string;
  eventId?: string;
  bookingId?: string;
  equipmentId?: string;
  crewMemberId?: string;
  category: DJExpenseCategory;
  amount: number;                      // EGP
  expenseDate: string;                 // YYYY-MM-DD
  paymentMethod: 'cash_petty' | 'company_card' | 'bank_transfer';
  receiptReference?: string;
  notes?: string;
  createdAt: string;
}

// -------------------------------------------------------------
// 10. Historical Pricing Snapshot (Frozen Commercial Reality)
// -------------------------------------------------------------
export interface DJPricingSnapshot {
  calculatedAt: string;
  pricingEngineVersion: '2.0';
  currency: string;
  basePackagePrice: number;
  packageSnapshot?: {
    id: string;
    name: string;
    durationHours: number;
  };
  mcIncluded: boolean;
  mcFee: number;
  equipmentAddonsPrice: number;
  equipmentSnapshots?: {
    equipmentId: string;
    name: string;
    quantity: number;
    rentalPrice: number;
  }[];
  extraHoursCount: number;
  extraHoursPrice: number;
  subtotalBeforeDiscount: number;
  discountAmount: number;
  subtotal: number;
  taxRateApplied: number;
  taxAmount: number;
  totalAmount: number;
  depositRequired: number;
}

// -------------------------------------------------------------
// 11. Analytics & Profitability Models
// -------------------------------------------------------------
export interface DJEventProfitability {
  eventId: string;
  bookingId: string;
  bookingNumber: string;
  eventDate: string;
  venueName: string;
  customerRevenue: number;             // EGP from Booking
  directCrewCompensation: number;      // EGP paid to crew
  directEquipmentCosts: number;        // EGP equipment consumables/procurement
  maintenanceAllocated: number;        // EGP
  transportAndFuelCosts: number;       // EGP
  venueAndPermitFees: number;          // EGP
  otherDirectExpenses: number;         // EGP
  totalOperatingCosts: number;         // Sum of OPEX
  netOperationalProfit: number;        // Revenue - OPEX
  profitMarginPercent: number;         // (Profit / Revenue) * 100
}

export interface DJEquipmentUtilizationMetric {
  equipmentId: string;
  equipmentName: string;
  category: DJEquipmentCategory;
  isSerialized: boolean;
  totalEventsUsed: number;
  totalHoursActive: number;
  downtimeHours: number;
  utilizationRatePercent: number;      // (Active Hours / Available Hours) * 100
  directMaintenanceCost: number;
  totalRevenueGenerated: number;
}

export interface DJCrewWorkloadMetric {
  crewMemberId: string;
  crewName: string;
  role: DJCrewRole;
  isExternalFreelance: boolean;
  totalEventsAssigned: number;
  totalHoursWorked: number;
  totalCompensationPaid: number;       // EGP
}

export interface DJAnalyticsMetrics {
  reportingWindow: { start: string; end: string };
  totalBookingsCount: number;
  confirmedEventsCount: number;
  completedEventsCount: number;
  cancelledEventsCount: number;
  totalCustomerRevenue: number;
  totalPaymentsCollected: number;
  averageBookingValue: number;
  totalCrewCompensation: number;
  totalEquipmentMaintenanceCost: number;
  totalTransportAndFuelCost: number;
  totalDirectExpenses: number;
  netOperationalProfit: number;
  overallProfitMarginPercent: number;
  overallEquipmentUtilizationPercent: number;
  eventsProfitability: DJEventProfitability[];
  equipmentUtilization: DJEquipmentUtilizationMetric[];
  crewWorkload: DJCrewWorkloadMetric[];
  isSufficientData: boolean;
}

// -------------------------------------------------------------
// 12. Deterministic AI Grounded Insights
// -------------------------------------------------------------
export interface DJAIInsight {
  id: string;
  type: 'utilization' | 'maintenance' | 'crew_workload' | 'cross_sell' | 'risk' | 'summary';
  title: string;
  description: string;
  metricBadge?: string;
  actionLabel?: string;
  traceableMetric: {
    category: string;
    keyMetricValue: number | string;
    thresholdApplied: number | string;
  };
}
