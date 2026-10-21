import { Employee, Customer, Booking, Invoice, Payment } from '../../../types';

// ==========================================
// 1. Extended Dress Lifecycle & Maintenance
// ==========================================
export type DressCondition =
  | 'brand_new'
  | 'excellent'
  | 'good'
  | 'needs_minor_repair'
  | 'needs_major_repair'
  | 'retired';

export type ExtendedDressStatus =
  | 'available'       // متاح للحجز
  | 'reserved'        // محجوز لعقد
  | 'fitting'         // في جلسة بروفة
  | 'alteration'      // قيد التعديل والخياطة
  | 'rented'          // مستلم من قبل العروس
  | 'returned'        // تم الاستلام
  | 'inspection'      // قيد الفحص الفني
  | 'cleaning'        // في المغسلة والتطهير
  | 'repair'          // قيد الصيانة والترميم
  | 'unavailable';    // معطل / خارج الخدمة

export interface GarmentDetailedMeasurements {
  bust: number;             // محيط الصدر (سم)
  waist: number;            // محيط الخصر (سم)
  hips: number;             // محيط الأرداف (سم)
  shoulderToWaist: number;  // من الكتف إلى الخصر (سم)
  waistToHem: number;       // من الخصر إلى الأرض (سم)
  hollowToHem: number;      // من عظمة الرقبة إلى الأرض (سم)
  armCircumference: number; // محيط الذراع (سم)
  sleeveLength: number;     // طول الكم (سم)
  trainLength: number;      // طول الذيل (سم)
  silhouette: 'a_line' | 'princess' | 'mermaid' | 'ball_gown' | 'sheath' | 'empire';
  closureType: 'lace_up_corset' | 'zipper' | 'buttons' | 'corset_and_zipper';
  trainType: 'none' | 'sweep' | 'court' | 'chapel' | 'cathedral' | 'royal';
}

export interface DressMaintenanceLog {
  id: string;
  dressId: string;
  businessId: string;
  type: 'cleaning' | 'repair' | 'beadwork' | 'zipper_replacement' | 'inspection';
  cost: number;
  performerNameOrVendor: string;
  notes: string;
  date: string;
  completedDate?: string;
  status: 'pending' | 'in_progress' | 'completed';
}

// ==========================================
// 2. Bridal Measurement Profiles & Snapshots
// ==========================================
export interface BridalMeasurementRecord {
  id: string;
  profileId: string;
  bookingId?: string;
  customerId: string;
  businessId: string;
  bust: number;
  underBust?: number;
  waist: number;
  hips: number;
  highHips?: number;
  shoulderWidth: number;
  armLength: number;
  armHole?: number;
  bicepCircumference?: number;
  heightWithShoes: number;
  heelHeight: number;
  hollowToHem: number;
  neckCircumference?: number;
  trainPreference?: string;
  recordedByEmployeeId: string;
  fittingStage: string;
  notes?: string;
  createdAt: string;
}

export interface BridalMeasurementProfile {
  id: string;
  customerId: string;
  businessId: string;
  currentMeasurements: BridalMeasurementRecord;
  history: BridalMeasurementRecord[];
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// 3. Alteration Work Order System
// ==========================================
export type AlterationTaskType =
  | 'waist_adjustment'      // تضييق / توسيع خصر
  | 'bust_adjustment'       // ضبط الصدر
  | 'hem_adjustment'        // تقصير / ضبط الذيل
  | 'sleeve_adjustment'     // تعديل الأكمام
  | 'shoulder_adjustment'   // رفع الأكتاف
  | 'zipper_repair'         // تغيير أو إصلاح سحاب
  | 'buttons_loops'         // تثبيت أزرار وعراوي
  | 'train_bustle'          // عمل زم أو رفع للذيل
  | 'lining_addition'       // بطانة إضافية / تقفيل محتشم
  | 'corset_tightening'     // شد وتقوية الكورسيه
  | 'beadwork_restoration'  // تثبيت الخرز والترتر
  | 'custom_tailoring';     // تفصيل وتعديل مخصص

export interface AlterationTask {
  id: string;
  taskType: AlterationTaskType;
  description: string;
  assignedTailorId?: string;
  estimatedMinutes?: number;
  estimatedCost: number;
  actualCost: number;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface DressAlterationWorkOrder {
  id: string;
  orderNumber: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  customerId: string;
  dressId: string;
  fittingId?: string;
  priority: 'normal' | 'urgent' | 'critical';
  tasks: AlterationTask[];
  totalEstimatedCost: number;
  totalActualCost: number;
  dueDate: string;
  status: 'pending' | 'assigned' | 'in_progress' | 'ready_for_fitting' | 'approved' | 'completed' | 'cancelled';
  beforePhotos: string[];
  afterPhotos: string[];
  tailorNotes: string;
  approvedByCustomerId?: boolean;
  approvalDate?: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// 4. Accessories & Add-ons Inventory
// ==========================================
export type AtelierAccessoryCategory =
  | 'veil'             // طرحة زفاف (كاتدرائي / كابيل / قصيرة)
  | 'tiara'            // تاج ملكي
  | 'crown'            // تاج دائري
  | 'gloves'           // قفازات دانتيل / ساتان
  | 'belt'             // حزام كريستال
  | 'jewelry_set'      // طقم مجوهرات وزركون
  | 'earrings'         // حلق عروس
  | 'necklace'         // كوليه زفاف
  | 'shawl'            // شال فرو / كشمير
  | 'bolero'           // بوليرو دانتيل
  | 'petticoat'        // جيبونة / بتيكوت
  | 'hair_accessory'   // هيدبيس وتوك شعر
  | 'shoes'            // حذاء زفاف مريح
  | 'bridal_bag';      // حقيبة عروس مطرزة

export interface AtelierAccessoryItem {
  id: string;
  businessId: string;
  branchId: string;
  code: string;
  name: string;
  nameEn: string;
  category: AtelierAccessoryCategory;
  description: string;
  photoUrl: string;
  rentalPrice: number;
  salePrice?: number;
  depositAmount: number;
  totalQuantity: number;
  availableQuantity: number;
  condition: 'new' | 'excellent' | 'good' | 'needs_cleaning';
  recommendedWithDressIds: string[];
  createdAt: string;
}

// ==========================================
// 5. Smart Fitting Scheduler & Collision Engine
// ==========================================
export type FittingTypeV2 =
  | 'initial_consultation' // استشارة وتجربة أولى
  | 'first_fitting'        // بروفة القياس الأولى
  | 'alteration_fitting'   // بروفة تفقد التعديلات
  | 'second_fitting'       // بروفة ثانوية
  | 'final_fitting'        // البروفة النهائية (Final Look)
  | 'pickup'               // استلام الفستان وملحقاته
  | 'return_inspection';   // فحص الإرجاع وتسوية التأمين

export interface FittingRoom {
  id: string;
  businessId: string;
  branchId: string;
  name: string;
  capacity: number;
  hasMirrors360: boolean;
  isActive: boolean;
}

export interface SmartFittingAppointment {
  id: string;
  businessId: string;
  branchId: string;
  customerId: string;
  bookingId?: string;
  dressId: string;
  fittingType: FittingTypeV2;
  fittingDate: string;    // YYYY-MM-DD
  startTime: string;      // HH:mm
  endTime: string;        // HH:mm
  fittingRoomId: string;
  assignedStylistId: string;
  assignedTailorId?: string;
  measurementsSnapshotId?: string;
  status: 'scheduled' | 'checked_in' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  clientNotes?: string;
  internalNotes?: string;
  createdAt: string;
}

export interface AtelierWorkloadMetrics {
  date: string;
  totalAppointments: number;
  totalHoursBooked: number;
  roomUtilizationPct: number;
  stylistUtilizationPct: number;
  workloadStatus: 'normal' | 'busy' | 'overloaded';
}

// ==========================================
// 6. Lookbook & Private Client Gallery
// ==========================================
export interface DressLookbookItem {
  id: string;
  dressId: string;
  frontPhoto: string;
  backPhoto: string;
  sidePhoto: string;
  detailPhotos: string[];
  fabricPhoto?: string;
  modelHeight?: string;
  modelWearingSize?: string;
  stylingTips: string;
  curatedAccessoryIds: string[];
}

export interface PrivateClientMediaItem {
  id: string;
  businessId: string;
  customerId: string;
  bookingId: string;
  mediaType: 'fitting_photo' | 'alteration_progression' | 'accessory_matching' | 'final_look';
  url: string;
  caption: string;
  stage: string;
  uploadedByEmployeeId: string;
  uploadedAt: string;
  isPrivateToClient: boolean;
}

// ==========================================
// 7. Deposit Settlement, Damage & Deductions
// ==========================================
export interface AtelierInspectionDeduction {
  id: string;
  category: 'late_fee' | 'fabric_tear' | 'stain_removal' | 'bead_damage' | 'zipper_damage' | 'missing_accessory' | 'other';
  description: string;
  amount: number;
  evidencePhotoUrl?: string;
}

export interface AtelierDepositSettlement {
  id: string;
  businessId: string;
  branchId: string;
  bookingId: string;
  customerId: string;
  dressId: string;
  originalDepositAmount: number;
  inspectionDate: string;
  inspectedByEmployeeId: string;
  dressCondition: DressCondition;
  deductions: AtelierInspectionDeduction[];
  totalDeductions: number;
  netRefundAmount: number;
  additionalDueAmount: number; // When damages exceed deposit
  settlementStatus: 'pending' | 'refunded' | 'forfeited' | 'supplementary_invoice_issued';
  coreInvoiceId?: string;      // Supplementary invoice for excess damage
  coreRefundPaymentId?: string;// Core payment receipt for refund
  settlementDate: string;
  notes: string;
}

// ==========================================
// 8. AI Atelier Insights
// ==========================================
export interface AIAtelierInsight {
  id: string;
  category: 'dress_recommendation' | 'fitting_risk' | 'workload_prediction' | 'utilization' | 'pricing' | 'maintenance' | 'accessory_cross_sell';
  title: string;
  actualData: string;              // 1. Actual Data
  calculatedMetric: string;        // 2. Calculated Metric
  interpretation: string;          // 3. AI Interpretation
  actionableRecommendation: string;// 4. Actionable Recommendation
  confidenceScore: number;
  severity?: 'low' | 'medium' | 'high' | 'info';
  isDataSufficient: boolean;
  createdAt: string;
}
