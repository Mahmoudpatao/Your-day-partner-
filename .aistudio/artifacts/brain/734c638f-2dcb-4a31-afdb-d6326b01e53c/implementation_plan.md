# Dresses V2: Advanced Bridal Atelier ERP Expansion

An end-to-end architectural expansion of the Dresses module within Your Day Partner, evolving it from a venue booking and dress rental tool into a comprehensive, multi-dimensional **Advanced Bridal Atelier ERP (منظومة إدارة أتيليه ودار فساتين الزفاف المتكاملة)**.

---

## Executive Summary & Non-Regression Mandate

This document presents the complete architectural analysis, data contracts, integration topology, and controlled 12-phase implementation plan for **Dresses V2**.

### Absolute System Invariants
1. **Zero Core Entity Duplication**: No shadow entities for `Customer`, `Booking`, `Invoice`, `Payment`, `Employee`, `Branch`, `Business`, `Provider`, or `Subscription`. All operations bind directly to existing canonical Core entities.
2. **Registration & Registry Protection**: The global 9-activity selector in Business Registration (`BUSINESS_ACTIVITIES`) and the `BUSINESS_MODULES` registry remain untouched. `dresses` remains the canonical business activity type, preserving legacy aliases (`wedding_dresses`) safely.
3. **Historical Snapshot Immutability**: Modifying or archiving a dress in the catalog will never alter historical `booking.dressDetails`, historical measurements, or previous invoices.
4. **Isolated Storage Namespacing**: All new V2 collections are strictly namespaced under `ydp_dresses_v2_*`, preserving existing `ydp_dresses*` V1 keys without breaking data backwards compatibility.
5. **Marketplace Independence**: The Atelier ERP operational workflow operates independently of marketplace listing states.
6. **Design System Consistency**: Egyptian wedding-tech aesthetic: Cairo font, RTL Arabic-first, deep purple `#582F8E` accent, light backgrounds `#F8FAFC`, zero dark mode, zero yellow/gold styling.

---

## 1. Architectural Inspection of Dresses V1

### Existing Files & Components Structure
```
src/modules/dresses/
├── types/
│   └── index.ts                 # Dress, DressCollection, DressFitting, DressAlteration, DressAccessoryAddon, DressReturnRecord, DressBookingDetails
├── services/
│   └── dressStorage.ts          # LocalStorage CRUD, interval availability check, pricing engine
├── data/
│   └── demoData.ts              # Egyptian bridal seed collections and dresses (Hany El Behairy, Sara Onsi, Marmar Halim)
├── components/
│   ├── DressCard.tsx            # Dress preview card
│   ├── DressModal.tsx           # Create / Edit dress dialog
│   ├── CollectionModal.tsx      # Create / Edit collection dialog
│   ├── FittingModal.tsx         # Schedule fitting dialog
│   ├── AlterationModal.tsx      # Create alteration dialog
│   ├── ReturnInspectionModal.tsx# Inspection, late/damage fee deduction & deposit settlement
│   ├── DressDetailsDrawer.tsx   # Side drawer for dress specifications
│   ├── DressBookingModal.tsx    # End-to-end booking with Core Invoice & Payment creation
│   └── DressBookingDetailsDrawer.tsx # View contract & booking details
└── pages/
    ├── DressDashboardView.tsx   # High-level KPIs, upcoming fittings & returns
    ├── DressesListView.tsx      # Catalog filterable grid with status filters
    ├── DressCollectionsView.tsx # Designer collections view
    ├── DressFittingsView.tsx    # Tabular fitting appointments
    ├── DressAlterationsView.tsx # Tailoring task list
    ├── DressAvailabilityView.tsx# Monthly availability calendar
    ├── DressReturnsView.tsx     # Return inspection records
    └── DressReportsView.tsx     # Revenue, utilization, and returns reports
```

### Analysis of Existing Data Model & Gaps to V2
1. **Dress Entity & Status Lifecycle**:
   - *Current*: Dress status has simple states (`available`, `reserved`, `rented`, `fitting`, `alteration`, `cleaning`, `maintenance`, `sold`, `archived`).
   - *V2 Requirement*: Complete atelier lifecycle: `available` → `reserved` → `fitting` → `alteration` → `rented` → `returned` → `inspection` → `cleaning` → `repair` → `available`. Support garment measurements (bust, waist, hips, length, hollow-to-hem, train length, closure type, silhouette, fabric), condition tracking, acquisition cost, and fine-grained maintenance logs.
2. **Measurement Profiles**:
   - *Current*: Flat measurements directly embedded in `DressFitting` or `DressBookingDetails`.
   - *V2 Requirement*: Dedicated `BridalMeasurementProfile` linked to canonical Core `Customer` and `Booking`. Support versioned measurement history (bust, waist, hip, shoulder, arm, sleeve, height, heel height, hollow-to-hem, train preference, recordedByEmployeeId, notes). Immutable snapshots per booking.
3. **Alteration & Tailoring Workflow**:
   - *Current*: Single `DressAlteration` record with a list of string types.
   - *V2 Requirement*: Complete `AlterationWorkOrder` system supporting multiple discrete alteration tasks per dress/booking (waist adjustment, hem, sleeve, bust adjustment, shoulder, zipper, buttons, train, lining) with individual tailor assignments, priority, estimated vs actual cost, due date, status workflow (`pending` → `assigned` → `in_progress` → `ready_for_fitting` → `approved` → `completed` → `cancelled`), and before/after references.
4. **Accessories & Add-ons**:
   - *Current*: Flat accessory add-ons with rental price and inclusion flag.
   - *V2 Requirement*: Full Atelier Accessories inventory (veil, tiara, crown, gloves, belt, jewelry, earrings, necklace, shawl, bolero, petticoat, hair accessories, shoes, bridal bag) with stock counts, condition, rental/return/damage tracking, and "Dress → Recommended Accessories" pairing configurations.
5. **Smart Fitting Scheduler**:
   - *Current*: Basic date/time picker without collision prevention.
   - *V2 Requirement*: Interval-based `[start, end)` collision engine checking:
     - Employee/stylist overlap
     - Fitting room/booth overlap
     - Dress unit conflict
     - Atelier workload calculation (Normal, Busy, Overloaded)
     - Day/Week/Month timeline and resource utilization views.
6. **Lookbook & Private Client Gallery**:
   - *Current*: Generic gallery URLs in dress modal.
   - *V2 Requirement*: Public/atelier Lookbook (multi-angle, fabric, details, accessory pairings) AND Private Client Gallery for each bride/booking (selected dress, fitting references, alteration progression, accessory pairings, final look). Strict multi-tenant customer scoping.
7. **Deposits, Damage Deductions & Financial Settlement**:
   - *Current*: ReturnInspectionModal calculates net refund and updates booking.
   - *V2 Requirement*: Formal deposit lifecycle integrating with canonical `Invoice` (supplementary invoice line for excess damage/late fees) and `Payment` (refund receipt for deposit return), idempotency safeguards, and photographic damage inspection logs.
8. **Operational & Financial Analytics**:
   - *Current*: Basic invoice sum and booking count.
   - *V2 Requirement*: Rental revenue, accessory revenue, alteration revenue, late fees, damage charges, dress utilization, rental frequency, fitting volume, alteration volume, late return rate, cleaning/repair workload, outstanding deposits, and gross margin estimates with mandatory `"Operational Estimate / تقديري"` label.
9. **AI Atelier Assistant**:
   - *Current*: None.
   - *V2 Requirement*: Data-grounded AI engine operating on actual atelier data across 7 distinct capabilities (Dress Recommendation, Fitting Risk Detection, Atelier Workload Prediction, Dress Utilization Insights, Pricing Insights, Maintenance Prediction, Accessory Cross-Sell). Strict fallback to `"البيانات المتاحة غير كافية لتقديم تحليلات ذكية مؤكدة"` when data is insufficient.

---

## 2. Reusable Core Services & Integration Architecture

The Dresses V2 module leverages the existing canonical Core architecture without duplication:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          Core Foundation Services                           │
├─────────────────────────────────────────────────────────────────────────────┤
│  • Storage: storage.getCustomers, saveCustomer, getBookings, saveBooking    │
│  • Finance: storage.getInvoices, saveInvoice, getPayments, savePayment      │
│  • HR & Org: storage.getEmployees, getBranches, getBusinesses, getProviders │
│  • Security: useAuth() -> currentUser, hasPermission (RBAC), multi-tenancy   │
│  • Localization: useLanguage() -> t(), Egyptian VAT & Currency context      │
└──────────────────────┬───────────────────────────────┬──────────────────────┘
                       │                               │
                       ▼                               ▼
┌────────────────────────────────────────┐ ┌──────────────────────────────────┐
│      Dresses V1 (Preserved Safe)       │ │     Dresses V2 Expansion Layer   │
├────────────────────────────────────────┤ ├──────────────────────────────────┤
│  • ydp_dresses (Catalog)               │ │  • ydp_dresses_v2_measurements   │
│  • ydp_dress_collections               │ │  • ydp_dresses_v2_work_orders    │
│  • ydp_dress_accessories               │ │  • ydp_dresses_v2_fittings       │
│  • ydp_dress_fittings                  │ │  • ydp_dresses_v2_fitting_rooms  │
│  • ydp_dress_alterations               │ │  • ydp_dresses_v2_accessories    │
│  • ydp_dress_returns                   │ │  • ydp_dresses_v2_client_media   │
│  • booking.dressDetails                │ │  • ydp_dresses_v2_maintenance    │
│                                        │ │  • ydp_dresses_v2_recommendations│
└────────────────────────────────────────┘ └──────────────────────────────────┘
```

---

## 3. Potential Architectural Conflicts & Defenses

| Conflict Scenario | Architectural Risk | V2 Engineered Solution |
| :--- | :--- | :--- |
| **Simultaneous Booking Conflict** | Two brides booking the same dress on overlapping rental dates | Strict half-open interval overlap check `[startA, endB)`. The engine rejects conflicting reservations with explicit booking number references. |
| **Measurement Overwrite** | Modifying measurements for fitting #2 erases original measurements | Dedicated `BridalMeasurementProfile` with immutable snapshot history. Each fitting and booking stores its own historical snapshot. |
| **Catalog Edits Corrupting Past Contracts** | Atelier manager updates dress rental price or photos | Core `Booking.dressDetails` preserves a complete immutable snapshot of dress name, SKU, price, measurements, and accessories as of booking date. |
| **Fitting Room & Tailor Double-Booking** | Two brides assigned to same fitting booth or same tailor at 4:00 PM | Scheduling engine validates resource availability `[start, end)` across fitting room ID and tailor employee ID before confirming. |
| **Shadow Accounting** | Managing damages and deposit refunds outside Core finance | All financial consequences map directly to Core `Invoice` (supplementary invoice for damage/late fees) and Core `Payment` (refund receipt). Idempotent transaction IDs prevent duplicate billing. |
| **Profit Hallucination** | Presenting operational margins as audited accounting data | Mandatory banner: `"Operational Estimate / تقديري"` on all margin and cost calculations when acquisition or tailoring costs are approximated. |
| **Multi-Tenant Leakage** | Branch A accessing Branch B's fitting appointments | Storage accessors enforce strict `businessId` and optional `branchId` filtering on both read and write operations. |

---

## 4. V2 Entities & TypeScript Interfaces

To be created in `src/modules/dresses/types/v2.ts` and re-exported from `src/modules/dresses/types/index.ts`:

### A. Extended Dress Lifecycle & Maintenance
```typescript
export type DressCondition = 'brand_new' | 'excellent' | 'good' | 'needs_minor_repair' | 'needs_major_repair' | 'retired';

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
```

### B. Bridal Measurement Profile
```typescript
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
```

### C. Alteration Work Order System
```typescript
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
```

### D. Accessories & Add-ons Inventory
```typescript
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
  recommendedWithDressIds: string[]; // توصيات الاقتران
  createdAt: string;
}
```

### E. Smart Fitting Scheduler & Collision Engine
```typescript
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
```

### F. Lookbook & Private Client Gallery
```typescript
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
```

### G. Deposit Settlement, Damage & Deductions
```typescript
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
  additionalDueAmount: number; // In case damages exceed original deposit
  settlementStatus: 'pending' | 'refunded' | 'forfeited' | 'supplementary_invoice_issued';
  coreInvoiceId?: string;      // Supplementary invoice for excess damage
  coreRefundPaymentId?: string;// Core payment receipt for refund
  settlementDate: string;
  notes: string;
}
```

### H. AI Atelier Insights
```typescript
export interface AIAtelierInsight {
  id: string;
  category: 'dress_recommendation' | 'fitting_risk' | 'workload_prediction' | 'utilization' | 'pricing' | 'maintenance' | 'accessory_cross_sell';
  title: string;
  actualData: string;             // 1. Actual Data
  calculatedMetric: string;       // 2. Calculated Metric
  interpretation: string;         // 3. AI Interpretation
  actionableRecommendation: string;// 4. Actionable Recommendation
  confidenceScore: number;
  severity?: 'low' | 'medium' | 'high' | 'info';
  isDataSufficient: boolean;      // If false -> fallback message
  createdAt: string;
}
```

---

## 5. Storage Strategy & Namespacing

All Dresses V2 data will reside in isolated localStorage namespaces under `ydp_dresses_v2_*`:
- `ydp_dresses_v2_measurements`: Array of `BridalMeasurementProfile`
- `ydp_dresses_v2_work_orders`: Array of `DressAlterationWorkOrder`
- `ydp_dresses_v2_fittings`: Array of `SmartFittingAppointment`
- `ydp_dresses_v2_fitting_rooms`: Array of `FittingRoom`
- `ydp_dresses_v2_accessories`: Array of `AtelierAccessoryItem`
- `ydp_dresses_v2_client_media`: Array of `PrivateClientMediaItem`
- `ydp_dresses_v2_settlements`: Array of `AtelierDepositSettlement`
- `ydp_dresses_v2_lookbooks`: Array of `DressLookbookItem`
- `ydp_dresses_v2_maintenance`: Array of `DressMaintenanceLog`

The central `dressV2Storage` service encapsulates all CRUD, multi-tenant isolation, branch scoping, interval collision math, and Core synchronization.

---

## 6. Navigation & Grouped Workspace

In `Sidebar.tsx`, the dresses navigation will be organized into an elegant grouped workspace reflecting a real Egyptian bridal couture atelier:

```
├── لوحة المؤشرات (Dashboard)
│   └── نظرة عامة على الأتيليه (Dashboard)
│
├── 1. المبيعات والعملاء (Sales & Clients)
│   ├── كتالوج واختيار الفساتين (Dresses Catalog & Lookbook)
│   ├── الحجوزات والتعاقدات (Bookings & Contracts)
│   └── العرائس والعملاء (Bridal Clients)
│
├── 2. المقاسات والبروفات (Fittings & Measurements)
│   ├── ملفات القياسات الرقمية (Bridal Measurements)
│   ├── جدول البروفات الذكي (Smart Fitting Schedule)
│   └── غرف القياس وتوزيع المواعيد (Fitting Rooms & Capacity)
│
├── 3. التعديلات والخياطة (Alterations & Tailoring)
│   ├── أوامر تشغيل الخياطة (Alteration Work Orders)
│   └── متابعة ورشة التطريز والتعديل (Tailoring Workshop)
│
├── 4. الإكسسوارات والملحقات (Accessories & Add-ons)
│   ├── كتالوج ومخزون الإكسسوارات (Accessories Inventory)
│   └── باقات وتوصيات التنسيق (Styling Recommendations)
│
├── 5. التشغيل والإرجاع والتأمين (Operations, Returns & Deposits)
│   ├── تسليم واستلام الفساتين (Dress Pickup & Returns)
│   ├── فحص الجودة والتنظيف والصيانة (Quality, Cleaning & Repair)
│   └── تسوية التأمينات والغرامات (Deposit Settlement & Invoicing)
│
├── 6. المالية والاشتراكات (Finance & SaaS)
│   ├── الفواتير وسندات القبض (Invoices & Payments)
│   └── اشتراكات المنظومة (SaaS Subscription)
│
└── 7. التقارير والذكاء الاصطناعي (Analytics & AI Atelier)
    ├── لوحة تحليلات الأتيليه (Atelier Analytics)
    └── المساعد الذكي للأتيليه (AI Atelier Insights)
```

---

## 7. Controlled 12-Phase Implementation Roadmap

- **Phase 1: Architecture & Data Contracts**
  - Create `src/modules/dresses/types/v2.ts` with complete interfaces.
  - Re-export V2 types from `src/modules/dresses/types/index.ts`.
  - Implement `src/modules/dresses/data/demoDataV2.ts` with rich Egyptian atelier seed data (fitting rooms, measurement profiles, alteration tasks, accessories inventory, lookbooks, client galleries).

- **Phase 2: Storage Service & Multi-Tenant Engine**
  - Implement `src/modules/dresses/services/dressV2Storage.ts` handling all V2 stores, multi-tenant isolation by `businessId`/`branchId`, interval collision math, and Core hooks.

- **Phase 3: Bridal Measurement Profiles & Historical Snapshots**
  - Implement `MeasurementProfileModal.tsx` and `DressMeasurementsView.tsx`.
  - Bind measurements to Core `Customer` and `Booking`.
  - Guarantee historical snapshots immutability.

- **Phase 4: Alteration & Tailoring Work Orders**
  - Implement `AlterationWorkOrderModal.tsx` and `DressAlterationsV2View.tsx`.
  - Multi-task management (waist, hem, bust, shoulder, zipper, lining, beading), tailor assignment, cost tracking, before/after photos.

- **Phase 5: Accessories & Add-ons Catalog & Recommendations**
  - Implement `AccessoryModal.tsx` and `DressAccessoriesView.tsx`.
  - Stock control, category filtering, and "Dress → Recommended Accessories" pairing.

- **Phase 6: Smart Fitting Scheduler with Collision Detection**
  - Implement `SmartFittingModal.tsx`, `FittingRoomModal.tsx`, and `DressSmartFittingsView.tsx`.
  - Conflict checking: `[start, end)` interval overlap for room, tailor, and dress unit.
  - Atelier workload indicators: Normal, Busy, Overloaded.

- **Phase 7: Dress Lifecycle, Maintenance & Cleaning/Repair**
  - Implement `DressLifecycleDrawer.tsx` and `DressMaintenanceView.tsx`.
  - Transition flow: Available → Reserved → Fitting → Alteration → Rented → Returned → Inspection → Cleaning → Repair → Available.

- **Phase 8: Lookbook & Private Client Gallery**
  - Implement `DressLookbookView.tsx` and `PrivateClientGalleryView.tsx`.
  - Multi-angle views, styling combinations, and private-by-default client photo vaults.

- **Phase 9: Deposit Settlement, Damage Deductions & Financial Integration**
  - Implement `DepositSettlementModal.tsx` and `DressSettlementsView.tsx`.
  - Photographic evidence capture, deduction calculations, supplementary invoice creation for excess damage, and refund receipt generation via Core `Invoice`/`Payment`.

- **Phase 10: Atelier Financial & Operational Analytics**
  - Implement `DressAtelierAnalyticsView.tsx`.
  - Sales metrics, rental utilization, repair costs, late fee tracking, and prominent `"Operational Estimate / تقديري"` cost-of-goods labeling.

- **Phase 11: AI Atelier Assistant (Data-Grounded Insights)**
  - Implement `DressAIAtelierView.tsx`.
  - Grounded AI engine across all 7 capabilities: recommendations, fitting risks, workload predictions, utilization analysis, pricing insights, maintenance prediction, and accessory cross-sell.
  - Insufficient-data fallback banner.

- **Phase 12: Workspace Integration, Navigation & System Regression Verification**
  - Update `Sidebar.tsx` and `ProviderWorkspaceLayout.tsx` with the new grouped views and RBAC permission guards.
  - Verify full compile with `npx tsc --noEmit` and `npm run build`.
  - Run independent regression audit verifying all other 8 modules, Core auth, SaaS billing, and existing V1 bookings remain 100% operational.

---

## 8. Testing & Audit Verification Strategy

| Test Domain | Assertion Criteria |
| :--- | :--- |
| **Multi-Tenancy** | Business A (`biz_dresses_1`) cannot access fittings, measurements, or work orders of Business B. |
| **Branch Isolation** | Branch Korba (`br_dresses_korba`) cannot view Zamalek fittings when scoped to Korba. |
| **Fitting Collision** | Scheduling two fittings for the same room or same tailor on `[16:00, 17:00)` throws conflict error. |
| **Rental Overlap** | Attempting to book a dress already reserved for an overlapping date range fails validation. |
| **Measurement Immutability** | Updating a customer's active profile leaves historical booking measurement snapshots unaltered. |
| **Financial Integrity** | Deposit deductions accurately generate either a net refund payment or a supplementary invoice. |
| **Analytics Sanity** | Gross margin displays `"Operational Estimate / تقديري"` if any cost element is approximated. |
| **AI Safeguards** | Zero hallucinations; displays `"البيانات المتاحة غير كافية لتقديم تحليلات ذكية مؤكدة"` when sample size is low. |
| **Global Non-Regression** | 9-Activity registration dropdown untouched. Halls V2, Suits, DJ, Cars, Makeup, Barbers, Flowers, Accessories unaffected. |

---

## 9. Identified Risks & Mitigations

1. **Risk: Large Form Inputs on Mobile for Measurement Profiles**
   - *Mitigation*: Group bridal measurements into collapsible tabs (الصورة العامة والارتفاع، محيطات الجسم العلوية، الخصر والأرداف، تفاصيل الكم والأكتاف) with input masks in centimeters.
2. **Risk: LocalStorage Quota with Photo URLs**
   - *Mitigation*: Use lightweight image URLs (Unsplash / CDN image references) rather than raw base64 data strings.
3. **Risk: Legacy Booking Compatibility**
   - *Mitigation*: The `booking.dressDetails` contract remains backwards compatible. Old bookings without V2 work orders or measurement profiles continue to render gracefully without crashes.

---

## Conclusion & Gate Status

The architecture is fully planned, non-destructive to Core, strictly isolated to the `dresses` module, and ready for execution upon user approval.
