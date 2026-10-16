# Wedding Halls V2: End-to-End Venue Management ERP

An end-to-end architectural expansion of the Wedding Halls module within Your Day Partner, evolving it from a venue booking tool into a comprehensive, multi-dimensional Wedding Venue Management ERP.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The plan has been comprehensively updated to incorporate all 14 review directives. The revised architecture strictly adheres to Core stability, vendor master data management, recipe/BOM inventory costing, canonical employee shift rosters, and verified data-grounded AI insights.

- **Primary V2 Core Pillars**:
  1. **CRM & Lead Management**: Full sales funnel with site visit scheduling, converting seamlessly into canonical Core `Customer` and `Booking` entities with zero duplicate records.
  2. **Vendor Master & Management**: Complete external vendor catalog (catering, DJ, photography, floral, zaffa, etc.), vendor services catalog, event assignments, permit tracking, and payment settlement without creating fake Core businesses.
  3. **F&B & Inventory Management**: Menu engineering, Recipes / Bill of Materials (BOM), ingredient stock tracking, purchase orders, expected vs. actual event consumption, waste tracking, and unit costing.
  4. **Event Operations & Employee Shift Roster**: Canonical Core `Employee` shift assignments (Event Manager, Banquet Captain, Waiters, Kitchen, Security, Setup Crew, AV Tech), conflict detection, floor plan 2D layout, wedding timeline, and Banquet Event Orders (BEO).
  5. **Analytics & Profitability**: Multidimensional metrics (sales pipeline, venue revenue, operations occupancy, F&B food cost %, inventory variance, estimated event gross margin).
  6. **AI Insights**: Strict data-grounded interpretation engine clearly separating actual numbers, computed metrics, AI analysis, and concrete recommendations. Never fabricates data; displays "Not enough data available" if metrics are insufficient.
- **Configurable Contract Templates**: Removed all hardcoded legal claims. Venue contracts are now fully customizable templates with configurable policies (cancellation, overtime, outside vendors, catering, curfew, security deposits).
- **Identity Privacy**: Groom/Bride National ID is strictly optional and configurable, never mandatory.
- **Financial Architecture**: Post-event security deposit settlements, overtime fees, and damage claims integrate directly into canonical Core `Invoice` and `Payment` records. No shadow accounting.
- **Module Identity**: Wedding Halls remains strictly ONE business module (`wedding_hall` / "قاعات الزفاف"). None of these ERP sub-features pollute the global 9-business registration selector.

---

## 1. Overview & Core Concept

### What It Delivers
A complete, enterprise-grade venue operating system built for Egyptian wedding halls and ballrooms. It connects the front-of-house sales pipeline (leads, site visits, quotations, contracts) with back-of-house operations (BEO, 2D floor plans, kitchen recipes/BOM, shift scheduling, outside vendor check-ins) and post-event financial settlement.

### Target Personas & Workspaces
- **Venue General Manager & Owner**: Real-time sales visibility, hall occupancy trends, food cost variance, and estimated event margins.
- **Sales & Event Coordinators**: Lead capture, tour scheduling, quotation generation, and digital agreement signing.
- **Banquet Captains & Operations Leads**: Shift rosters, minute-by-minute wedding run of show, 2D table seating, and kitchen BEO execution.
- **F&B & Inventory Stewards**: Ingredient procurement, recipe costing, event consumption auditing, and waste reduction.
- **Accountants**: Security deposit escrows, damage/overtime invoice line items, vendor payouts, and payment reconciliation.

---

## 2. User Experience & Visual Design

### Clean & Structured Navigation (No Sidebar Bloat)
Rather than cluttering the global navigation, the Hall module organizes its rich ERP surface into logical, collapsible workspaces with strict role-based visibility (RBAC):

```text
┌────────────────────────────────────────────────────────┐
│               HALL V2 WORKSPACE STRUCTURE              │
├───────────────────────┬────────────────────────────────┤
│ 1. المبيعات والعملاء   │ • العملاء المحتملون (Leads CRM)│
│    (Sales & CRM)      │ • جولات القاعة (Site Visits)   │
│                       │ • عروض الأسعار (Quotations)    │
│                       │ • العقود الرقمية (Contracts)   │
│                       │ • الحجوزات والتعاقدات (Bookings)│
├───────────────────────┼────────────────────────────────┤
│ 2. التشغيل والعمليات  │ • تقويم القاعات (Availability) │
│    (Event Operations) │ • مخطط القاعة 2D (Floor Plan)  │
│                       │ • أمر تشغيل الحفلة (BEO)       │
│                       │ • جدول المناسبة (Timeline)     │
│                       │ • الموظفون والورديات (Shifts)  │
├───────────────────────┼────────────────────────────────┤
│ 3. إدارة الموردين      │ • دليل الموردين (Vendor Master)│
│    (Vendor Management)│ • خدمات الموردين (Services)    │
│                       │ • تكليفات المناسبات (Assigns)  │
│                       │ • تصاريح الدخول (Permits)      │
│                       │ • مستحقات الموردين (Settlement)│
├───────────────────────┼────────────────────────────────┤
│ 4. المأكولات والمخزون │ • قوائم الطعام (Menus)         │
│    (F&B & Inventory)  │ • الوصفات ومكوناتها (BOM)      │
│                       │ • المستودع والمخزون (Stock)   │
│                       │ • حركات المشتريات (Purchases)  │
│                       │ • استهلاك المناسبات (Usage)    │
│                       │ • الهالك والتوالف (Waste)      │
├───────────────────────┼────────────────────────────────┤
│ 5. المالية والتسوية   │ • الفواتير الضريبية (Invoices) │
│    (Finance & Escrow) │ • سندات القبض (Payments)       │
│                       │ • تسوية التأمين (Settlements)  │
├───────────────────────┼────────────────────────────────┤
│ 6. التقارير والذكاء   │ • لوحة المؤشرات (Dashboard)    │
│    (Analytics & AI)   │ • تقارير الإيرادات والمبيعات   │
│                       │ • تقارير التكاليف والربحية     │
│                       │ • تحليلات الذكاء (AI Insights) │
└───────────────────────┴────────────────────────────────┘
```

### Visual Identity & Aesthetic Standards
- **Design Constitution**: Follows `[App Design System & Global Guidelines]` and `frontend-design` SaaS Dashboard guidelines.
- **Font & Hierarchy**: Cairo font exclusively; `tabular-nums` for all financial figures, quantities, and event timestamps.
- **Color Tokens**: Deep Purple (`#582F8E`) as dominant active accent; Slate (`#1E293B`) text; Neutral Light (`#F8FAFC`) canvas.
- **Zero-Pill Discipline**: Metadata, categories, and timestamps use typographic bullet separators (`·`) without garish static pills.
- **Card Surfaces**: Single-elevation flat panels with crisp `border-neutral-200` outlines and rounded corners (`rounded-[16px]`).

---

## 3. Data Architecture & Canonical Core Integration

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CANONICAL CORE ENTITIES                         │
│                               (LOCKED)                                 │
├────────────────────────────────────────────────────────────────────────┤
│  • Customer (id, name, phone, email, groomName, brideName, weddingDate)│
│  • Booking (id, bookingNumber, customerId, eventDate, totalAmount)     │
│  • Invoice (id, invoiceNumber, customerId, totalAmount, paidAmount)    │
│  • Payment (id, paymentNumber, invoiceId, amount, paymentMethod)       │
│  • Employee (id, name, role, phone, branchId, salary, status)          │
│  • Branch & Business (id, providerId, name, taxRate, currency)         │
└───────────────────────────────────▲────────────────────────────────────┘
                                    │
                                    │ Direct Foreign Key References
                                    │ (Zero Shadow Entities)
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                  WEDDING HALLS V2 EXTENDED SCHEMAS                     │
├────────────────────────────────────────────────────────────────────────┤
│  1. CRM:                                                               │
│     HallLead (id, businessId, branchId, customerId?, status, tours[])  │
│                                                                        │
│  2. Vendor Master:                                                     │
│     HallVendor (id, name, category, contactPerson, phone, terms)       │
│     HallVendorService (id, vendorId, serviceName, basePrice, unit)     │
│     HallEventVendorAssignment (id, bookingId, vendorId, agreedPrice)   │
│     HallVendorPermit (id, bookingId, vendorId, entryTime, passStatus)  │
│                                                                        │
│  3. F&B & Inventory:                                                   │
│     HallRecipeBOM (id, menuItemId, ingredients: {item, qty, unit, cost})│
│     HallInventoryItem (id, name, sku, unit, currentQty, minStock, cost)│
│     HallInventoryMovement (id, itemId, type: 'purchase'|'usage'|'waste')│
│     HallEventConsumption (id, bookingId, expectedCost, actualCost)     │
│                                                                        │
│  4. Operations:                                                        │
│     HallFloorPlan (id, bookingId, tables: {number, type, seats, x, y}) │
│     HallBEO (id, bookingId, runOfShow[], dietaryNotes, captainId)      │
│     HallShiftAssignment (id, bookingId, employeeId, role, start, end)  │
│                                                                        │
│  5. Contracts & Settlement:                                            │
│     HallContractTemplate (id, title, clauses: {id, title, body})       │
│     HallContract (id, bookingId, templateId, terms, signatureDataUrl)  │
│     HallEventSettlement (id, bookingId, deposit, deductions, refund)   │
│                                                                        │
│  6. Analytics & AI:                                                    │
│     HallAnalyticsSnapshot (sales, revenue, fnbCost, occupancyRate)     │
│     HallAIInsight (id, category, metricBasis, observation, suggestion) │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Detailed 10-Stage Implementation Roadmap

### Stage 1: Architecture, Type Contracts & Core Reuse Analysis
- **Core Verification**: Audit existing `storage.ts` and `hallStorage.ts` ensuring all foreign key hooks match canonical `Customer`, `Booking`, `Invoice`, `Payment`, and `Employee`.
- **V2 Schema Definition**: Create `src/modules/halls/types/v2.ts` exporting comprehensive interfaces for:
  - Leads & Tours
  - Vendor Master & Vendor Services
  - Recipes / BOM & Inventory Movements
  - Shift Rosters & Assignments
  - Configurable Contract Templates
  - Post-Event Settlements
  - Analytics & AI Insights Data Models
- **V2 Storage Engine**: Implement `src/modules/halls/services/hallV2Storage.ts` with business/branch isolation, fallback demo seeds, and storage getters/setters.
- **RBAC & Permissions**: Validate role permissions (`manager`, `accountant`, `employee`, `staff`) for each V2 sub-domain.

### Stage 2: CRM & Lead Management Pipeline
- **Sales Funnel Model**:
  - `HallLead` with status pipeline: `new` ➔ `contacted` ➔ `tour_scheduled` ➔ `proposal_sent` ➔ `converted` ➔ `lost`.
  - Lead sources: Walk-in, Instagram, Phone, Facebook, Referral.
- **Site Visit Scheduler**:
  - Book venue walkthrough tours with assigned employee tour guides, customer notes, and date/time tracking.
- **Canonical Customer Conversion**:
  - Converting a lead checks for existing Core Customer by phone/national ID or generates a canonical Core `Customer` record via `storage.saveCustomer()`.
  - Links `lead.customerId` directly to the Core customer, guaranteeing zero record duplication.
- **Components & Views**:
  - `HallLeadsView.tsx`: Pipeline kanban board + dense tabular view with search/status filters.
  - `LeadModal.tsx`: Capture prospect requirements, estimated guest count, budget, and desired wedding dates.
  - `SiteTourModal.tsx`: Schedule and log venue walkthroughs.

### Stage 3: Quotations & Configurable Contract Management
- **Quotation Builder (`HallQuotationsView.tsx`)**:
  - Dynamic proposal generator combining: Base hall rental + Selected menu price per guest + Decoration theme + Cake + AV package + Custom add-on services.
  - Instant pricing calculations with deposit requirements, discount vouchers, and validity dates.
  - Printable branded venue proposal preview.
- **Configurable Contract Templates**:
  - No hardcoded legal advice: Admins can define configurable clauses (cancellation refund windows, curfew cutoffs, outside vendor electrical fees, noise restrictions, security deposit refund terms).
  - Preloaded with editable industry-standard demo clauses that managers can customize or replace.
- **Digital Signing & 1-Click Conversion**:
  - Interactive touch/mouse e-signature canvas.
  - Converting an accepted quotation automatically creates:
    1. Canonical Core `Booking` (with `hallDetails`).
    2. Canonical Core `Invoice` (with deposit & total balance).
    3. Optional deposit `Payment` if collected at contract signing.

### Stage 4: Comprehensive Vendor Management & Master Catalog
- **Vendor Master Catalog (`HallVendorsView.tsx`)**:
  - Manage external partners across 14+ categories: Catering, Photography, DJ, Sound & Lighting, Kosha/Decor, Florist, Zaffa Troupe, Cake Bakery, Security, Valet, Furniture Rental, Cleaning, Maintenance, Other.
  - Track: Company name, category, contact person, phone, email, address, quality rating (1-5 stars), agreed payment terms, and notes.
- **Vendor Services Catalog**:
  - Each vendor can register multiple specialized services with unit prices (e.g. "Full Night Zaffa + 12 Drummers", "Heavy Fog & Cold Spark Machines").
- **Event Vendor Assignment & Permits**:
  - Assign vendors to specific bookings with agreed event prices and arrival schedules.
  - Issue `HallVendorPermit` for venue access, tracking electrical wattage requirements, security deposit holds, and venue rules compliance.
- **Vendor Settlement**:
  - Log payouts, contractor invoices, and settlement statuses for each event.

### Stage 5: F&B Engineering, Recipes/BOM & Inventory Costing
- **Menu & Package Engineering**:
  - Connect existing V1 menus (`WeddingMenu`) and packages (`WeddingPackage`) to granular ingredient-level costing.
- **Recipes & Bill of Materials (BOM)**:
  - Define recipes for banquet dishes (Starters, Main Courses, Grills, Desserts, Beverages).
  - Each recipe specifies: Ingredient ID, required quantity per guest, unit (kg, liter, piece), and standard unit cost.
- **Inventory Stock & Movements**:
  - `HallInventoryItem`: Stock item, SKU, category (produce, meat, dry goods, dairy, beverage, disposable), current quantity, minimum threshold, storage location, and weighted average cost.
  - Stock movements: Purchases, Event Consumption, Returns, Adjustments, Transfers, and Spoilage/Waste.
- **Event Consumption Auditing**:
  - Automatically calculate **Expected Consumption** based on guaranteed guest headcount $\times$ recipe BOM.
  - Log **Actual Consumption** post-event to compute **Consumption Variance** and **Food Waste %**, directly feeding event costing.

### Stage 6: Event Operations, BEO & Canonical Employee Shift Roster
- **Canonical Employee Shift Roster (`HallShiftRosterView.tsx`)**:
  - Uses canonical Core `Employee` records (`storage.getEmployees()`).
  - Roles: Event Manager, Banquet Captain, Floor Supervisor, Receptionist, Waiters, Kitchen Staff, Security, Valet, Cleaning Crew, AV Technician.
  - Shift assignment: `employeeId`, `bookingId`, shift date, start time, end time, scheduled breaks, and status (`scheduled`, `confirmed`, `checked_in`, `completed`, `absent`).
  - **Conflict Detection Engine**: Detects overlapping shifts for the same employee across simultaneous halls or events.
- **Banquet Event Order (BEO) (`HallBEOView.tsx`)**:
  - Comprehensive operational sheet for the event day: Guaranteed headcounts, kitchen prep deadlines, course serving schedule, dietary allergies, stage coordination, and assigned captain.
- **Minute-by-Minute Wedding Run-of-Show**:
  - Timeline milestones (Vendor Load-In, Guest Arrival, Zaffa Entrance, First Dance, Buffet Opening, Cake Cutting, Finale & Load-Out).
- **Interactive 2D Floor Plan & Seating Designer**:
  - 2D canvas displaying stage/kosha, dancefloor, buffet counters, and customizable tables (round 10-person, round 12-person, rectangular VIP, presidential head table).
  - Guest table assignments with real-time seated vs. total guest capacity counters.

### Stage 7: Post-Event Inspection, Overtime & Deposit Settlement
- **Venue Inspection & Handover (`HallSettlementView.tsx`)**:
  - Formal checkout inspection conducted after the wedding.
  - Itemized damage deductions (broken glassware, stained carpets, damaged staging, broken furniture).
  - Overtime fee calculation (agreed curfew vs. actual departure time $\times$ hourly overtime rate).
- **Security Deposit Settlement**:
  - Initial security deposit escrowed at contract signing.
  - Minus: Total damages + overtime fees + unpaid bar/extra services.
  - Equals: Net deposit refund or additional balance owed.
- **Core Invoice & Payment Integration**:
  - Generates a supplementary Core `Invoice` for damages/overtime if deductions exceed the deposit.
  - Records a refund payment or marks the deposit invoice settled, keeping accounting balances completely reconciled with zero shadow ledgers.

### Stage 8: Multidimensional Venue Analytics & Profitability
- **Sales Funnel Metrics**:
  - Total inquiries, Lead-to-Tour conversion rate %, Tour-to-Contract closing rate %, average deal cycle (days), cancellation rate.
- **Revenue & Cash Flow Metrics**:
  - Total billed revenue, collected deposits, outstanding balances, average booking value, revenue per guest.
- **Operations & Venue Occupancy**:
  - Monthly hall occupancy rate %, peak days (Thursdays/Fridays in Egypt), staff utilization hours, vendor participation volume.
- **F&B Costing & Inventory Variance**:
  - Food Cost Total (EGP) and Food Cost % ($\frac{\text{Food Cost}}{\text{F\&B Revenue}} \times 100$).
  - Spoilage/Waste volume and cost, consumption variance (Expected vs. Actual).
- **Estimated Event Profitability**:
  - Only computed when sufficient cost data exists (Hall rental + F&B + Decor/Services minus F&B ingredient cost, shift labor cost, and external vendor fees).
  - Explicitly labeled as **"Estimated Event Gross Margin (تقديري)"** to distinguish from formal audited accounting profit.

### Stage 9: Analytics-Grounded AI Insights Engine
- **Architectural Placement**: Implemented strictly after Analytics, ingesting calculated metrics and validated operational data.
- **Four-Part Analysis Structure**:
  Every generated insight strictly presents:
  1. **Actual Data** (e.g. "3 out of 12 events in October exceeded booked curfew by an average of 75 minutes").
  2. **Calculated Metric** (e.g. "Overtime labor and utility cost totaled 18,500 EGP, recovered damages totaled 12,000 EGP").
  3. **AI Interpretation** (e.g. "Late zaffa arrivals and prolonged cake cutting sequences are the primary cause of curfew overruns").
  4. **Concrete Actionable Recommendation** (e.g. "Introduce an optional pre-booked 1-hour late extension package at quotation stage").
- **Zero Hallucination Safeguard**:
  - If a venue has fewer than 3 events or insufficient cost records, the view displays a clean empty state: *"البيانات المتاحة غير كافية لتقديم تحليلات ذكية مؤكدة (Not enough data available)"*.
  - No generic chatbot prompt interfaces; features domain-specific, actionable operational insights.

### Stage 10: Full System Integration, Isolation & Verification
- **V1 Regression Testing**: Validate that existing Hall V1 views (`HallsListView`, `HallPackagesView`, `HallServicesView`, `HallMenusView`, `HallCakesView`, `HallDecorationView`, `HallEntertainmentView`, `HallAvailabilityView`, `HallBookingModal`) continue to function with zero breaking changes.
- **Core & Cross-Module Isolation**:
  - Verify that the other 8 business modules (Dresses, Suits, DJ, Cars, Makeup, Barbers, Flowers, Accessories) remain 100% untouched and functional.
  - Verify that `AuthView.tsx` 9-activity registration dropdown remains strictly clean without new activities.
- **Tenant & Branch Isolation**:
  - Ensure all V2 data queries filter strictly by `businessId` and active `branchId`.
- **RBAC Audit**:
  - Ensure restricted views (settlements, F&B costs, contracts) require appropriate roles (`manager`, `accountant`).
- **Compilation & Build**:
  - Zero TypeScript compiler errors (`npx tsc --noEmit`).
  - Production build succeeds cleanly (`npm run build`).

---

## 5. Backward Compatibility & Data Migration Strategy

1. **Storage Separation**:
   - V1 storage keys (`ydp_halls_data`, `ydp_halls_packages`, `ydp_halls_services`, `ydp_halls_menus`, etc.) are preserved verbatim.
   - V2 entities use dedicated prefix `ydp_halls_v2_*` via `hallV2Storage.ts`.
2. **Graceful Upgrade for Existing Bookings**:
   - Existing V1 bookings automatically load into V2 views; if an existing booking lacks a BEO, shift roster, or floor plan, the system provides an intuitive "إنشاء أمر تشغيل (Initialize BEO)" button without crashing.
3. **Core Sync Safety**:
   - Every operation that touches a Customer, Booking, Invoice, or Payment uses the canonical `storage` service methods (`storage.saveCustomer`, `storage.saveBooking`, etc.) to trigger central state updates.
