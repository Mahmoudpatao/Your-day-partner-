# A. Your Day Android — current architecture

## A.1 Status: BLOCKED (not audited)

The Android repository is **not accessible** from this environment.

Evidence:

```
$ gh repo list
Mahmoudpatao/Your-day-partner-   private   2026-11-06
Mahmoudpatao/Mahmoudpatao        public

$ gh api repos/Mahmoudpatao/Your-day
{"message":"Resource not accessible by integration","status":403}

$ git clone https://github.com/Mahmoudpatao/Your-day.git
remote: Write access to repository not granted. → HTTP 403
```

Interpretation: the repository **exists** (GitHub returns `404 Not Found` for
names that do not exist and `403` for repositories that exist but are outside
the app's granted scope). The Arena GitHub App is installed on
`Your-day-partner-` only.

## A.2 Why I will not guess

The brief explicitly forbids assuming a backend exists or that a feature exists
because a UI shows it. The same discipline applies one level up: asserting the
Android app's stack (Kotlin/Java, Compose/XML, Room/Firebase/SQLite, MVVM,
Retrofit presence, auth provider, navigation graph, existing endpoints) without
reading it would inject invented facts into an architecture decision that later
phases depend on. **No statement about Android internals is made here.**

## A.3 What is known from the Partner side about the Android consumer

These are facts about *obligations the Partner code expresses*, not facts about
Android's implementation:

1. Core contracts already define the customer-facing surface
   (`src/core/contracts/auth.ts`, `customer.ts`, `basket.ts`, `booking.ts`,
   `wedding.ts`, `marketplace.ts`) — the intended Android consumption points.
2. `AppCustomerOrderProjection` (`src/types/index.ts`) defines what the provider
   ERP may see about a customer-app order: `orderId, weddingId, displayName,
   phone (masked until ACCEPTED), isPhoneMasked, eventDate, city, governorate`.
   This is the privacy boundary the Android app must be designed against.
3. `OrderSource = 'MARKETPLACE' | 'PRIVATE'` exists and is populated in seed
   data (`storage.ts:1256` is the single MARKETPLACE example); every live
   creation path currently writes `'PRIVATE'`. So **Android-origin orders do not
   exist in any running code path yet**.
4. Customer auth shape implied by contracts: phone + OTP
   (`CoreAuthCredentials { phone, otpCode? }`). Android presumably uses phone
   identity; this must be confirmed against the real app.

## A.4 Definition of done for section A

Section A is complete when I can run, against the real repo:

- `find`/tree of the project, Gradle files, manifest
- module list, dependency graph (`build.gradle*`)
- data layer (Room entities / Firebase refs / raw SQLite), DAOs, migrations
- auth implementation (provider, token storage, session handling)
- networking layer and any existing endpoint URLs
- screenshot/nav graph → screen map, to test UI-vs-functionality like I did for
  Partner

Until then, every Android-dependent item in this audit is tagged
`AWAITING-ANDROID-CONFIRMATION`.

---

# B. Your Day Partner — current architecture

## B.1 Runtime and stack (verified)

| Layer | Reality |
|---|---|
| Build | Vite 8.4.1 + `@vitejs/plugin-react` 6, `npm run dev` on `0.0.0.0:3000` |
| Language | TypeScript 7.0.2, `strict`-ish config, `tsc --noEmit` **passes** |
| UI | React 19.0, custom component library (`src/components/common/`), `lucide-react` icons, `motion` |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` |
| State | React Context (`AuthContext`, `LanguageContext`) + direct service calls |
| Persistence | **`window.localStorage` only** |
| Networking | **None.** No `fetch`, `axios`, `XMLHttpRequest`, `WebSocket`, no `/api` calls, no `import.meta.env` reads |
| Server | **None.** `package.json` lists `express`/`dotenv` and a `clean` script removing `server.js`, but no `server.*` file exists |
| AI | `@google/genai` declared in `package.json` but **never imported**; `.env.example` references `GEMINI_API_KEY`; `metadata.json` declares `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` — capability declared, not implemented |
| Tests | Custom assertion scripts in `scripts/` run via `tsx`, with a `localStorage` polyfill (`scripts/setup_polyfill.ts`) — **not** a test framework |

**Consequence:** this is a client-only SPA prototype. There is no server process,
no database, no secret management, and no scheduler. Any "sync", "notification",
or "payment gateway" behaviour that appears in the UI is in-browser simulation.

## B.2 Directory architecture (12.8 kLOC of `.ts/.tsx` in `src`)

```
src/
├── core/                      ← INTEGRATION SEAM (3,036 lines) — the important part
│   ├── contracts/             10 domain contracts + CoreIntegrationHub
│   ├── gateway/CoreGateway.ts typed interface for ERP↔Core (orders, finance, RBAC)
│   ├── gateway/LocalFakeCore.ts  in-browser implementation (TEMPORARY STAND-IN)
│   └── adapters/localCoreAdapter.ts  1,520-line implementation of the 10 contracts
├── services/                  3,521 lines — canonical entity store
│   ├── storage.ts             2,682 lines, 17 canonical collections
│   └── subscriptionStorage.ts SaaS plans / trials / marketplace connection state
├── types/                     1,955 lines canonical domain model
│   ├── index.ts               User, Provider, Business, Branch, Employee, Customer,
│   │                          Wedding, Service, Product, Booking, Invoice, Payment,
│   │                          Message, Conversation, Notification + 200 permission strings
│   └── subscription.ts        SubscriptionPlan, BusinessSubscription, Entitlements
├── components/                10,626 lines — ERP shell + 17 cross-module views
├── context/                   595 lines — AuthContext (RBAC + tenant selection), Language
└── modules/                   104k lines — 9 sector ERPs, each with own storage
    ├── halls/       12,643   ├── bars: dj 13,492, flowers 12,410, dresses 12,907,
    ├── suits/       11,178   ├── makeup 10,754, cars 9,889, barber 9,638,
    └── accessories/  9,454   └── platform 5,657 (super-admin command center)
```

Each of the 9 sectors follows the same internal layout —
`components/` (modals, drawers), `data/` (`demoData.ts`, `demoDataV2.ts`),
`pages/` (views), `services/` (`xStorage.ts` + `xV2Storage.ts`), `types/`.

## B.3 Persistence — three parallel truth sources

That is the single most important structural fact about this codebase.

**Truth source 1 — canonical collections** (`src/services/storage.ts`, all keys
`ydp_*`):

`ydp_users, ydp_providers, ydp_businesses, ydp_branches, ydp_employees,
ydp_customers, ydp_private_customers, ydp_weddings, ydp_services, ydp_products,
ydp_bookings, ydp_invoices, ydp_payments, ydp_messages, ydp_conversations,
ydp_notifications` + three session pointers
(`ydp_current_user_id`, `ydp_current_business_id`, `ydp_current_branch_id`).

**Truth source 2 — per-module catalogues** (18 storage services):
`hallStorage/hallV2Storage, dressStorage/dressV2Storage, suitStorage/suitV2Storage,
djStorage/djV2Storage, carStorage/carV2Storage, makeupStorage/makeupV2Storage,
barberStorage/barberV2Storage, flowerStorage/flowerV2Storage,
accessoryStorage/accessoriesV2Storage`
— collectively **159 distinct `ydp_*` localStorage namespaces** (e.g.
`ydp_halls_data`, `ydp_halls_packages`, `ydp_barber_v2_chairs`,
`ydp_dresses_*`). These hold the real catalogue content: halls, dresses, suits,
DJ packages, vehicles, services, menus, cakes, decorations, inventory, chairs,
recipes, BOMs, work orders, alteration tickets, production tasks, etc.

**Truth source 3 — the Core seam**
`src/core/adapters/localCoreAdapter.ts` reads/writes truth source 1, sometimes
through truth source 2 semantics; `src/core/gateway/LocalFakeCore.ts` also reads
truth source 1.

**How the three reconcile:** inconsistently, and this is the core integration
defect.

- **Bookings do converge.** All 9 modules ultimately call
  `storage.saveBooking(...)`. Verified call sites include
  `HallBookingModal.tsx:231`, `HallQuotationsView.tsx:101`,
  `SuitBookingModal.tsx:336`, `suitV2Storage.ts:561`, `DJBookingModal.tsx:347`,
  `djV2Storage.ts:226,320`, `CarBookingModal.tsx:366`, `carStorage.ts:741,749`,
  `MakeupBookingModal`, `barberStorage.ts:638`, `barberV2Storage.ts:381`,
  `FlowerBookingDetailsDrawer.tsx:49`, `flowerStorage.ts:735`,
  `accessoryStorage.ts:974,1175`, `DressBookingModal.tsx:308`,
  `DepositSettlementModal.tsx:268`, `ReturnInspectionModal` (suit + dress).
  → **One canonical `ydp_bookings` collection is the truth for bookings. Good.**
  Module-specific detail is preserved in typed sub-objects
  (`booking.hallDetails`, `.dressDetails`, `.suitDetails`, `.djDetails`,
  `.carDetails`, `.makeupDetails`, `.barberDetails`, `.flowerDetails`,
  `.accessoryDetails`) — a sound "one booking, sector facet" model.
- **Catalogue does not converge.** Canonical `Service`/`Product` exist in
  `ydp_services`/`ydp_products` and are only touched by `CatalogView.tsx`
  (a generic cross-module screen). Real catalogues live in module storage. Two
  parallel, incompatible catalogue models coexist. See F-08.
- **Finance converges partially.** `storage.savePayment` enforces invariants
  (the audit proves negative/NaN/overpayment rejection and idempotent re-save,
  `STORE-FIN-01..06`), but modules also compute their own deposits directly
  (`carStorage.ts:720` and `djStorage.ts:402` use `totalAmount * 0.25`;
  `QuotationModal.tsx:89` uses 25%), contradicting the canonical 20% deposit
  rule in `Money.calculateDeposit`.

## B.4 The Core seam, precisely

**`src/core/gateway/CoreGateway.ts`** (107 lines) — the intended
ERP→Core interface. Notable: every mutating operation takes an explicit
`idempotencyKey`:

```
getCurrentSession, checkPermission
getOrders, getOrderById, createBooking(payload, key), acceptOrder(id,key),
rejectOrder(id, code, details, key), cancelOrder(id, reason, key),
completeOrder(id, key)
recordCashReceived(orderId, amountMinor, notes, key)
checkAvailability(query), requestResourceBlock(payload, key)
calculateOrderPricing(...)
issueInvoice(payload, key), getInvoices, getInvoiceById,
recordManualPayment(payload, key), getPayments
getCustomerProjection(orderId), getPrivateCustomers,
getPrivateCustomerById, savePrivateCustomer(customer, key)
```

**`src/core/contracts/*`** (10 files) — canonical payload/return types:
`auth` (`CoreSession`, `CoreUnifiedProfile` union of customer / provider_staff /
platform_admin), `customer`, `wedding`, `provider`
(`ProviderRegistrationRequest/Result`), `marketplace` (separate
`PublicBusinessCard` / `PublicServiceItem` / `PublicProductItem` — deliberately
stripped of `costPrice`), `availability` (`SlotAvailabilityQuery/Result` with
`conflictingBookingId`, `alternativeSlots`), `basket` (explicit
`Cart !== Booking` invariant + `idempotencyKey` on checkout), `booking`
(`CreateBookingRequestPayload` carrying all 9 sector detail types +
`BookingStatusTransitionPayload` with `actorType`), `finance`, `communication`.

**`src/core/gateway/LocalFakeCore.ts`** (770 lines) — in-browser implementation.
Its header claims: integer piastres, VAT-inclusive gross = net + VAT, 20% deposit,
3% commission for MARKETPLACE only, masked-phone projections, collision checks,
idempotency on every mutation. **Most of these are genuinely implemented** —
notably `checkOrRecordIdempotency` (Map-based, throws on missing key),
collision detection, and the phone mask in `getCustomerProjection`.

**`src/core/adapters/localCoreAdapter.ts`** (1,520 lines) — implements the 10
contracts against `storage`. It contains real logic (status-machine validation
in `localCoreBookingAdapter.transitionBookingStatus`, financial invariants in
`localCoreFinancialAdapter.validateFinancialInvariants`) **and** several
hard-coded/degenerate implementations that would pass a demo and fail production
— see F-03, F-05, F-06.

## B.5 Consumption of the seam — the decisive measurement

| Consumer | Uses `coreGateway` / `localCoreHub`? |
|---|---|
| `BookingsView.tsx` | **Yes** (`coreGateway.checkAvailability`, `createBooking`, `recordManualPayment`, `issueInvoice`) |
| `InvoicesView.tsx` | **Yes** (`coreGateway`) |
| `DashboardView`, `CalendarView`, `CatalogView`, `CustomersView`, `EmployeesView`, `MessagesView`, `NotificationsView`, `PaymentsView`, `ReportsView`, `SettingsView`, `AdminSubscriptionsView`, `BusinessSubscriptionView`, `AuthView` | No — direct `storage.*` |
| All 9 module ERPs (all pages, modals, drawers) | No — module storage + `storage.saveBooking` |
| `CommandCenterShell` + 8 platform views | No — `platform*/services` read canonical storage directly |

**2 of 17 cross-module views and 0 of 9 sector modules route through Core.**
The seam is therefore a *specification with two pilot consumers*, not a boundary.
That is the single most important thing to preserve-and-promote rather than
rewrite.

## B.6 Identity and access control model (as built)

```
Provider (legal entity: CR, TRN, VAT settings, currency)
  └── Business (1..n per provider; type = wedding_hall | dresses | suits | dj |
                cars | makeup | barber | flowers | accessories)
        └── Branch (address, city, capacity, managerEmployeeId)
              └── Employee (payroll-facing)          ← separate record
User (login identity: role, providerId, accessibleBusinessIds[],
      accessibleBranchIds[] ⊆ branches ∪ {'all'})
```

- **Roles:** 7 platform roles (`platform_super_admin … platform_read_only_auditor`)
  + 6 provider roles (`owner, manager, branch_manager, accountant, employee, staff`).
- **Permissions:** ~200 `PermissionAction` string literals grouped per sector
  (`hall.*`, `dress.*`, `suit.*`, `dj.*`, `cars.*`, `makeup.*`, `barber.*`,
  `flower.*`, `accessory.*`), each with a `ROLE_PERMISSIONS` map. This is a
  substantial, reusable static RBAC model (F-10/F-12 for what is missing).
- **Enforcement:** `AuthContext.hasPermission()` in UI; module storages call
  `this.enforcePermission('x.manage_bookings', actingUserId)` (verified in
  accessories, barber, cars, dj, makeup). `LocalFakeCore.enforcePermission`
  exists but resolves the session from `storage.getCurrentUserId()` with a
  fallback to `storage.getUsers()[0]` (`LocalFakeCore.ts:74-75`) — i.e. an
  unauthenticated call is treated as the first seeded user. **F-04/F-13.**
- **Employee vs User duplication:** `Employee` (HR, salary, join date) and `User`
  (login, permissions) are separate collections with no foreign key between
  them. `EmployeesView.tsx:68` writes `Employee` records that can never log in.
- **Tenant selection:** `AuthContext` picks `currentProvider = getProviderById(
  user.providerId)`, filters businesses/branches by accessible lists, and stores
  the selection in `ydp_current_business_id` / `ydp_current_branch_id`.
  Multi-business switching *within one provider* is genuinely implemented.
  Multi-provider isolation is not: many read paths ignore `providerId` (F-06).

## B.7 SaaS subscription layer (verified, and genuinely good)

`src/services/subscriptionStorage.ts` + `src/types/subscription.ts`:

- 3 plans (`plan_basic`, `plan_pro`, `plan_enterprise`) with `monthlyPrice`,
  `yearlyPrice`, `trialDays`, and a structured `SubscriptionEntitlements`
  (`maxBranches`, `maxEmployees`, `maxUsers`, `multiBranch`, `analytics`,
  `marketplaceConnection`, `apiAccess`, …; `-1` = unlimited).
- `SubscriptionStatus = trial | active | past_due | expired | suspended | cancelled`.
- `MarketplaceConnectionStatus = not_connected | connected | paused` — the
  **marketplace opt-in switch already exists as a first-class concept** and is
  surfaced in `BusinessSubscriptionView` / `AdminSubscriptionsView`.
- Trial auto-creation on business selection, remaining-trial-days, renewal
  countdown, grace period, platform-level config.
- `scripts/audit_subscription_layer.ts`: 30/30 passing.

This is the correct home for "ERP revenue" and it is correctly **separate** from
the commission. It is reusable as-is after moving off `localStorage`.

## B.8 Super-admin command center (verified)

`src/modules/platform/` (5,657 lines, 8 views + 6 services):
`Overview, Organizations, Identity, Operations, Finance, Security, System,
PlatformControl`; services for audit log, feature flags, health, security,
settings, platform data. This maps well onto the "platform_admin" leg of the
identity model in `CoreAuthContract`. Currently reads canonical storage
directly; must become a Core consumer with audit-log persistence server-side.

## B.9 Feature classification — implemented vs UI-only

Ground rule used: a feature is **IMPLEMENTED** only if it persists through a
service, appears in a canonical or namespaced collection, and has at least one
assertion exercised by a passing script. "UI-only" means the screen renders state
that no code path produces or persists. "Simulated" means it looks live but is
in-browser.

| Capability | Status | Evidence |
|---|---|---|
| Provider → business → branch → employee CRUD | **IMPLEMENTED** | `storage.*`, `EmployeesView`, `SettingsView` |
| Multi-business switching per user, branch scoping | **IMPLEMENTED** | `AuthContext.selectBusiness/selectBranch` |
| Static RBAC (~200 permissions, role maps) | **IMPLEMENTED** (static) | `types/index.ts` `ROLE_PERMISSIONS` |
| Authentication | **NOT IMPLEMENTED** — email lookup, no credential check | `AuthContext.login(email)`; `AuthView` pre-fills `password123` |
| Sector catalogues (halls, packages, menus, dresses, suits, DJ, cars, makeup, barber, flowers, accessories) | **IMPLEMENTED** in module storage | 18 storage services, 159 keys |
| Canonical `Service`/`Product` catalogue used by marketplace | **UI-ONLY / parallel** | only `CatalogView` writes them |
| Booking lifecycle per sector | **IMPLEMENTED**, converging on `ydp_bookings` | 31 `storage.saveBooking` sites inside modules (+ cross-module views) |
| Canonical status machine + rejection reason codes | **IMPLEMENTED** in 2 paths, duplicated | `LocalFakeCore`, `transitionBookingStatus` |
| Availability / double-booking prevention | **IMPLEMENTED per module**, plus a Core `checkAvailability` used only by `BookingsView` | `LocalFakeCore.checkAvailability`, module calendars |
| Invoices, VAT, receipts | **IMPLEMENTED**; invariant tests pass | `validateFinancialInvariants`, `STORE-FIN-01..06` |
| Deposit rule 20% | **INCONSISTENT** — 20% canonical, 25% in cars/DJ/quotation | `money.ts:90`, `carStorage.ts:720`, `djStorage.ts:402`, `QuotationModal.tsx:89` |
| Commission 3% of gross | **IMPLEMENTED**, but duplicated with a float fallback | `money.ts:96`, `FakeCore.ts:187`, `FakeCore.ts:763` |
| Payment gateway (Fawry/Paymob/InstaPay/Stripe) | **NOT IMPLEMENTED** — `paymentProviderName` is a free-text label | grep: only string literals |
| Messaging customer↔provider | **SIMULATED** — same-browser `ydp_messages` | `storage.sendMessage` |
| Notifications | **SIMULATED** — in-app list only, no push/email/SMS | `storage.addNotification` |
| AI insights / advisors across modules | **DETERMINISTIC** — rule matrices, no API call | `@google/genai` never imported |
| Image/content upload | **NOT IMPLEMENTED** — `image?: string` fields hold URLs/paths; no upload, no storage backend | `types`, module types |
| Marketplace publish | **NOT IMPLEMENTED** — `marketplaceStatus` hard-coded `'connected'` in adapter | `localCoreAdapter.ts:595,624` |
| Marketplace order intake (Android) | **NOT IMPLEMENTED** — no MARKETPLACE writer exists | only seed `storage.ts:1256` |
| Subscription/trial/entitlements | **IMPLEMENTED** in localStorage | `subscriptionStorage.ts`, 30/30 audit |
| Feature flags / audit / health (platform) | **IMPLEMENTED** in localStorage | `platform/services/*` |

## B.10 Verified build health

```
tsc --noEmit              → 0 errors
vite build                → success, 2,403 modules, 3,507 kB JS (753 kB gzip)
audit_core_integration_layer → 54/54 PASS
audit_cross_module_integration → 59/59 PASS
audit_subscription_layer  → 30/30 PASS
audit_{dresses,suits,dj,cars,makeup,barber,flowers,accessories}_v2
                          → 48, 43, 27, 23, 63, 71, 93, 104 PASS / 0 FAIL
audit_{barber,suits,flowers,dj,accessories}_module → 37, 110, 24, …, 35 PASS / 0 FAIL
deep_audit_suite          → 40/40 PASS
```

Grade: the code is internally consistent and type-clean. The defects below are
**architecture-level**, not compile-level — which is exactly why they must be
fixed before an external client depends on them.
