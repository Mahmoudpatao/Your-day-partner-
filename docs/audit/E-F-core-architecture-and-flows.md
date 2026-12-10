# E. Recommended Your Day Core architecture

## E.1 Design constraints taken from the brief

1. Core is **independent**: own backend, own database, own auth, own business logic.
2. **Neither frontend touches the other's database.**
3. Nothing may be assumed to exist — so Core is specified as **to be built**, not
   "already deployed". No invented infrastructure is claimed as present.
4. Partner remains an **independent ERP SaaS** — it must keep working standalone
   (offline-capable field operations) and degrade gracefully if Core is unreachable.
5. **3% commission on total vendor invoice** (300 bps), separate from ERP
   subscription revenue. One commission implementation only.
6. Preserve the 9 sector modules and the canonical entities.
7. Security, integrity, idempotency, authorization are mandatory, not later.

## E.2 Logical topology

```
┌────────────────────────┐          ┌──────────────────────────┐
│  Your Day (Android)    │          │  Your Day Partner (web)  │
│  Customer app           │          │  Provider ERP SaaS       │
│  · browse, basket       │          │  · 9 sector ERPs         │
│  · request bookings     │          │  · inventory/HR/finance  │
│  · pay deposits         │          │  · subscriptions         │
└──────────┬─────────────┘          └────────────┬─────────────┘
           │ HTTPS/JSON, OAuth2+PKCE/OTP          │ HTTPS/JSON, OAuth2
           │ (customer scopes)                    │ (staff scopes)
           ▼                                      ▼
     ╔═══════════════════════════════════════════════════════════════╗
     ║                     YOUR DAY CORE (new service)               ║
     ║                                                               ║
     ║  API Gateway / Edge                                           ║
     ║   ├─ AuthN (OIDC issuer: OTP for customers, password/SSO staff)║
     ║   ├─ AuthZ (policy engine over the existing RBAC catalogue)   ║
     ║   ├─ Rate limit, request-id, idempotency middleware           ║
     ║   └─ Versioned REST (/v1) + OpenAPI from shared contracts     ║
     ║                                                               ║
     ║  Domain services (modular monolith, one deployable)           ║
     ║   ├─ Identity      (accounts, sessions, roles, providers)     ║
     ║   ├─ Tenancy       (provider/business/branch/employee)        ║
     ║   ├─ Catalogue     (services, products, photos, pricing)      ║
     ║   ├─ Publication   (public projections, moderation, opt-in)   ║
     ║   ├─ Availability  (slots, capacity, blackout, locks)         ║
     ║   ├─ Orders        (booking request → accept/reject/complete) ║
     ║   ├─ Finance       (invoices, VAT, deposits, commission)      ║
     ║   ├─ Payments      (PSP, webhooks, settlement, payouts)       ║
     ║   ├─ Comms         (threads, messages, notifications)         ║
     ║   └─ Subscriptions (ERP SaaS plans/entitlements — no overlap   ║
     ║                     with commission ledger)                   ║
     ║                                                               ║
     ║  Cross-cutting                                                ║
     ║   ├─ Outbox + worker (events, webhooks, push/email/SMS)       ║
     ║   ├─ Audit log (append-only)                                  ║
     ║   └─ Object storage adapter (media)                           ║
     ╚═══════════════════════════════════════════════════════════════╝
                │                                  │
        ┌───────▼────────┐              ┌──────────▼─────────┐
        │ Relational DB  │              │ Object storage     │
        │ (Postgres-class│              │ (S3-compatible)    │
        │  w/ tx + FK)   │              │                    │
        └────────────────┘              └────────────────────┘
```

**Why a modular monolith and not microservices now:** the domain is one bounded
context (wedding commerce) with heavy cross-entity transactions (booking +
availability + invoice + commission + outbox must commit together). The codebase
is a single 128 kLOC SPA with no deployable boundary yet. Splitting first would
force distributed transactions before the invariants are even durable. Modules
above are logical seams inside one deployable; each has its own schema and
service interface so extraction later is mechanical.

**Technology choice is deliberately unbound.** The brief forbids assuming
Postgres/Firebase is operational. Requirements instead of products: relational
with ACID + foreign keys + unique constraints + row-level tenant scoping;
managed identity provider or in-house OIDC; S3-compatible object storage; a
durable queue. If you prefer Postgres + Node/NestJS + Redis, or Postgres +
.NET, or a serverless stack, the architecture is unchanged — only the mapping
of the boxes changes. **Recommendation:** reuse the team's existing strength
(strong TypeScript), so the Core can share the *contracts and Money module
verbatim* with Partner and reduce drift risk.

## E.3 Core domain boundaries and owned data

| Service | Owns (canonical, authoritative) | Explicitly does **not** own |
|---|---|---|
| Identity | accounts, credentials/OTP challenges, sessions/tokens, roles, user↔provider↔business↔branch grants | employee payroll details |
| Tenancy | provider (legal entity, CR/TRN, VAT config, currency), business, branch, employee **link**, provider registration state | per-sector operational records |
| Catalogue | canonical `service`, `product`, `media_asset`, price books, publish flags | per-sector inventory ledgers, BOMs, work orders (remain ERP-private) |
| Publication | `public_business_card`, `public_service`, `public_product`, moderation state, marketplace opt-in per business | cost/margin fields (never projected) |
| Availability | slot definitions, capacity, blackout dates, **reservations/locks** | ERP staff rosters and chair/station plans |
| Orders | booking requests, status history, transitions, cancellation/rejection reasons, sector detail snapshots | sector work orders, alterations, dispatch |
| Finance | invoices, invoice lines, VAT, deposits, receipts, **commission ledger** | ERP expense/P&L (ERP-private) |
| Payments | PSP transactions, webhooks, refunds, payouts, reconciliation | invoice line composition |
| Comms | threads, messages, read receipts, notifications, delivery attempts | ERP internal notes |
| Subscriptions | plans, entitlements, business subscription, trials | commission |

The 9 sector ERPs keep their internal operational records **in Partner's own
store, not in Core.** Core only needs what both clients must agree on. This is
how "preserve specialised modules" and "single source of truth" coexist.

## E.4 The one hard invariant to centralise: money

Single module, integer minor units, no floats anywhere:

```
money.computeBreakdown(grossMinor, { isMarketplace, taxEnabled, taxRatePercent })
  netMinor        = round(grossMinor / (1 + rate))
  vatMinor        = grossMinor - netMinor
  depositMinor    = round(grossMinor * 0.20)          // one rate constant
  remainderMinor  = grossMinor - depositMinor
  commissionMinor = isMarketplace ? round(grossMinor * 0.03) : 0   // 300 bps of gross
```

Rules enforced in Core, not in either client:

- Commission base is **invoice gross**, never deposit/installment (already true in
  `money.ts`; must be made the *only* code path — kill `FakeCore.ts:763`).
- Commission is computed **once**, at accepted-invoice time, and written to a
  ledger row; never recomputed for display from a client formula.
- ERP subscription charges never enter the commission ledger, and commission never
  enters the subscription ledger (two ledgers, two revenue models).
- Deposit percentage is a **policy constant** with one owner (today it is 20% in
  `money.ts` and 25% in cars/DJ/quotation paths — F-07).

This module is a direct port of `src/utils/money.ts`, which already implements
`calculateVatInclusive`, `calculateDeposit`, `calculateCommission`,
`computeBreakdown` correctly with integers. **No redesign needed — only
exclusivity.**

## E.5 ERP compatibility mode (protects the working product)

Partner must never hard-depend on Core for its standalone ERP value. Introduce a
single **dependency seam** in Partner (see K.2):

```
Partner UI ──► ProviderService / OrderService / CatalogueService (facade)
                        │
                        ├── CoreHttpAdapter   (when Core reachable & authenticated)
                        └── LocalAdapter      (existing localStorage behaviour)
```

Both implement the same facade interface. Today the facade is backed only by
`LocalAdapter` (the current code); after cut-over, `CoreHttpAdapter` is primary
and `LocalAdapter` remains for offline field use with a documented, bounded sync
queue. This keeps backward compatibility (a stated restriction) and makes the
migration incremental and revertible — no big-bang rewrite.

## E.6 Non-goals (explicitly out of scope for Core)

- Re-hosting the ERP's 9 sector operational ledgers.
- Replacing Partner's UI or its subscription/trial logic.
- A second CRM: `PrivateCustomer` (walk-in, ERP-owned) is legitimate and stays;
  it is *distinct from* a Core customer account and must remain so (the type is
  already separate — preserve the distinction rather than merging them).
- A separate marketplace app; Android is the customer app.

---

# F. Exact data flow between Android, Core, and Partner

## F.0 Conventions used below

- `A` = Your Day Android (customer), `P` = Your Day Partner (ERP UI),
  `C` = Your Day Core, `DB` = Core database, `PSP` = payment provider.
- Every mutating call carries `Idempotency-Key` (client-generated UUID) and
  `X-Request-Id`; every read carries the bearer token.
- "Reveal" = a field crossing a privacy boundary; these are the audited points.
- Items tagged **`AWAITING-ANDROID-CONFIRMATION`** describe what Android *must*
  do; whether the current Android build does it cannot be verified yet.

## F.1 Provider onboarding and publication (P → C → A)

```
P  Settings/Business form  (ProviderRegistrationRequest: name, legalName, CR#, TRN#,
                            email, phone, city, address, primaryBusinessType,
                            businessName, initialBranchName)
   └─► POST /v1/providers  (Idempotency-Key)
        C: BEGIN TX
           insert provider(status=pending) + business + branch + owner account
           insert provider_verification(CR#, TRN#, status=unverified)
           insert subscription(business_id, plan=trial, status=trial)
           outbox: ProviderRegistered
        C: COMMIT → returns Provider/ Business/Branch/ownerUserId/status
   └─► P stores provider_id + business_id from Core, never a client-chosen id
```

Then, per business, the provider explicitly opts into the marketplace:

```
P  BusinessSubscriptionView → "marketplace connection" toggle
   └─► PATCH /v1/businesses/{id}/marketplace  {status: not_connected|connected|paused}
        C: entitlement check (plan.entitlements.marketplaceConnection)
           if connected → publication_state = 'draft' (NOT live yet)
```

Publication is a **separate, deliberate step** per catalogue item (this is the
missing capability, F-11):

```
P  Catalogue item (service/product/package) → "Publish"
   └─► POST /v1/businesses/{id}/publications  { entityType, entityId,
                                                 publicTitle, publicDescription,
                                                 publicPrice, mediaAssetIds[],
                                                 branchIds[] }
        C: validate ownership + completeness + media moderation state
           create/refresh public projection row (NO costPrice, NO stock internals)
           outbox: PublicationUpdated
   └─► A sees the item only when projection is 'published' AND
       business.marketplace = 'connected' AND subscription not suspended
```

**Privacy invariant enforced in C, not in either client:** `PublicServiceItem`
and `PublicProductItem` (already defined in `contracts/marketplace.ts`) omit
`Product.costPrice` and any margin field. Core must build projections from an
explicit allow-list, never by serialising the ERP entity.

## F.2 Customer discovery (A → C, read-only)

```
A  Home/Search
   └─► GET /v1/public/businesses?sector=&city=&minPrice=&maxPrice=&q=&limit=&offset=
        C: read public_business_card (+ branch count, starting price from published
           services only) — never reads ERP operating tables
   └─► GET /v1/public/businesses/{businessId}
        C: business card + published services + published products + media
   └─► GET /v1/public/businesses/{businessId}/availability?date=YYYY-MM-DD
        C: availability service → slots (respecting blackout + capacity + holds)
```

Public endpoints are unauthenticated-or-anonymous-token, cached, rate-limited, and
must **not** expose provider phone numbers, employee names, or internal ids beyond
public ids. (Today `PublicBusinessCard.phone` is the business phone — that is
acceptable; staff phones and `PrivateCustomer` data are not.)

## F.3 Availability synchronisation (bidirectional, the hardest flow)

Two writers can consume the same resource (an ERP-internal booking, or an
Android request). The rule: **Core owns the authoritative lock; Partner owns
internal operations.**

**A → C (customer requesting a slot):**
```
A  selects date/time
   └─► POST /v1/availability/check  (SlotAvailabilityQuery)
        C: evaluate capacity, blackout, existing holds/confirmations
        → SlotAvailabilityResult { isAvailable, conflictReason?, alternativeSlots? }
   If available, A may place a short-lived HOLD:
   └─► POST /v1/holds { businessId, branchId, itemId, date, start, end, ttl: 900s }
        C: insert hold with unique constraint on (resource, date, [start,end))
           → 409 SLOT_TAKEN if a conflicting hold/booking exists
```

**P → C (ERP staff creating an internal/private booking, or blocking a resource):**
```
P  Booking form / blocked-date form / resource block
   └─► POST /v1/availability/reservations  (source=PRIVATE, idempotent)
        C: same constraint check; source recorded so it never becomes a
           marketplace commission event
   └─► POST /v1/availability/blocks { resourceId, businessId, date, start, end, reason }
        C: insert block (staff leave, maintenance, private event)
```

**C → P (propagation back into the ERP):**
```
C  emits AvailabilityChanged(resource, dateRange)
   └─► P worker pulls GET /v1/availability/changes?since=cursor  (or receives webhook)
        P updates its local calendar cache
        Rule: Partner NEVER overwrites a Core-authored reservation; it may only
              display it and is blocked from double-selling that resource.
```

**Conflict resolution rule (must be implemented in C with DB constraints, not in
JS):** unique per `(business_id, resource_id, date)` for whole-day resources and
an exclusion-style constraint on `[start,end)` for time-sliced resources. The
existing in-memory collision logic (`LocalFakeCore.checkAvailability`,
module calendars) is retained as a *pre-flight UX check only*.

**`AWAITING-ANDROID-CONFIRMATION`:** whether Android has its own local
availability cache and how it currently prevents double-booking.

## F.4 Booking request (A → C → P) — the central flow

```
1. A  Basket (customer collects items from multiple businesses; cart ≠ booking)
      └─► POST /v1/baskets/{id}/items            (per item)
2. A  Checkout
      └─► POST /v1/baskets/{id}/submit  { itemsToSubmit[], notes, Idempotency-Key }
        C: BEGIN TX
           for each item: validate business published + availability + price snapshot
           insert order(status=SUBMITTED, source=MARKETPLACE) per business item
           insert order_item(s), status_history(SUBMITTED, actor=customer)
           reserve availability hold (convert hold → pending reservation)
           outbox: OrderSubmitted(orderId) per business
           invalid items → BasketSubmissionResult.failedItems (no booking written)
        C: COMMIT → { bookingRequestIds[], status: all|partially|failed }
3. C  → P: OrderSubmitted event
      P: Appears in Partner "Bookings" inbox with source=MARKETPLACE
         Partner sees AppCustomerOrderProjection ONLY:
           orderId, weddingId?, displayName, phone MASKED, eventDate, city,
           governorate  (never full phone, never email/address/national id)
```

Failure semantics that already exist in the contract and must survive into Core:
- Idempotent retry returns the **same** order ids, never duplicates
  (`IDEM-02` proves the intended behaviour).
- Validation is all-or-nothing per submission batch, or partial with explicit
  `failedItems` — and **zero bookings** are written for failed items (`MV-01..04`).

## F.5 Accept / reject and identity reveal (P → C → A)

```
P  Booking inbox → Accept
   └─► POST /v1/orders/{id}/accept  { Idempotency-Key }
        C: verify transition SUBMITTED → ACCEPTED (state machine)
           verify actor has orders.accept on business/branch
           BEGIN TX
             order.status = ACCEPTED
             status_history(ACCEPTED, actor=provider, actorId)
             mask_reveal_event: customer.phone/name unlocked for THIS business
             hold → confirmed reservation
             outbox: OrderAccepted(orderId)
           COMMIT
P  Booking inbox → Reject
   └─► POST /v1/orders/{id}/reject { reasonCode: DATE_UNAVAILABLE|PRICE_MISMATCH|
                                     OUT_OF_CAPACITY|LOGISTICAL_CONFLICT|
                                     CUSTOMER_REQUEST|OTHER, reasonDetails }
        C: transition → REJECTED, release reservation, outbox OrderRejected

C → A:  push notification + GET /v1/me/orders shows ACCEPTED/REJECTED
        On ACCEPTED only, A may call GET /v1/me/orders/{id}/provider-contact
        which returns the provider's public contact (never other customers).
```

Reveal is **asymmetric and one-way per order**: the provider learns the
customer's identity on accept; the customer learns the provider's contact on
accept. Before accept, both sides see a projection. This is already the intent of
`AppCustomerOrderProjection` / `isPhoneMasked`; Core must persist the reveal as an
auditable event, not as a UI conditional.

## F.6 Booking status synchronisation (single writer, multi-reader)

Actors: `customer | provider | platform_admin` (already in
`BookingStatusTransitionPayload`).

```
Canonical states: SUBMITTED → ACCEPTED → IN_PROGRESS → COMPLETED
                  SUBMITTED/ACCEPTED → REJECTED | CANCELLED (terminal)
```

Every transition:
1. Validated against the transition table (reuse
   `localCoreBookingAdapter.validTransitions`).
2. Authorised by actor + scope (customer may cancel own; provider may
   accept/reject/start/complete; platform admin may intervene with reason).
3. Written with `status_history` (from, to, actor, reason, at) in the same TX.
4. Emitted to the outbox as `OrderStatusChanged`.

Both clients **only read** status; only Core writes it. Partner's
`BookingsView`/module drawers must stop writing `booking.status` directly
(today they write via `storage.saveBooking` — K.1). Android must render from
Core, not from a local mirror it mutates.

**Department-level vs order-level split:** the ERP's internal milestones
(alterations, fittings, dispatch, cleaning — V2 modules) **stay inside Partner**
as a private sub-state machine attached to a Core `orderId`. They are not
published to Android except as coarse, customer-meaningful progress (e.g.
"fitting scheduled 12 Mar"). This preserves ERP depth without leaking ops.

## F.7 Invoice and commission (P → C) — the 3% rule

```
P  Order → "Issue invoice"
   └─► POST /v1/invoices  (IssueInvoicePayload, Idempotency-Key)
        C: items → subtotal (integer minor)
           VALIDATE total ≥ 0, deposit ≤ total, paid ≤ total
           breakdown = money.computeBreakdown(grossMinor, {isMarketplace, tax...})
           insert invoice + invoice_lines
           IF order.source == MARKETPLACE:
              insert commission_ledger  { invoiceId, grossMinor,
                                          rateBps: 300,
                                          commissionMinor: round(gross*0.03),
                                          status: 'accrued' }
              // base = INVOICE GROSS, never deposit or installment
           outbox: InvoiceIssued
        → Invoice
P  Order → "Record cash received"
   └─► POST /v1/payments/manual (RecordPaymentPayload, Idempotency-Key)
        C: insert payment, recompute paid/partially_paid, outbox PaymentRecorded
```

Commission lifecycle (single ledger, single writer):

```
accrued  → (invoice paid in full or per policy) → invoiced_to_provider → settled
         → (refund/void) → reversed
```

- **Base:** total vendor invoice gross (VAT-inclusive), 300 bps. Not the 20%
  deposit, not an installment. The existing `Money.calculateCommission(gross,
  3)` is already correct and is the only formula allowed.
- **Separation:** `commission_ledger` and `subscription_charges` are different
  tables with different reporting; a report may show both but neither derives
  from the other.
- **Idempotency:** issuing the same invoice twice with the same key returns the
  same invoice and never accrues commission twice.

## F.8 Deposit payment (A → C → PSP → C → P)

```
A  Order → Pay deposit
   └─► POST /v1/orders/{id}/payment-intents { amountMinor, method }
        C: verify amount ≤ depositMinor and invoice/order state
           create payment_intent(status=pending, idempotency)
           → { clientSecret / redirectUrl, intentId }
A  completes PSP flow
PSP→ C: POST /v1/webhooks/psp  (signature-verified, idempotent by event id)
        C: mark intent paid → insert payment → recompute invoice state
           outbox: PaymentReceived → P sees "deposit paid" on the order
        C: never trust the client's "I paid" callback
```

**Not implemented today (F-09).** No PSP exists; `paymentProviderName` is a
label. This flow must be built, not simulated. Until it exists, deposits are
recorded as **manual/offline** with an explicit
`collection_channel: 'manual'` marker — never presented as an online payment.

## F.9 Notifications and customer↔provider messaging

```
Order events (C) → outbox → delivery worker
   ├─ Push:  FCM/APNs to A (token registry in Core)
   ├─ Email/SMS: provider + customer (template + locale ar/en)
   └─ In-app: notification row read by P (poll or SSE/WebSocket)

Messaging:
A  Chat with provider
   └─► POST /v1/threads/{id}/messages { content }  (sender=customer)
        C: authorise participation, insert message, outbox MessageCreated
P  MessagesView
   └─► GET /v1/threads?businessId=...   /  GET /v1/threads/{id}/messages?before=
        P: send reply → POST /v1/threads/{id}/messages { sender=provider }
```

Rules: thread is scoped to (customer account, business) and only exists after
contact; message content is stored server-side with retention policy; read
receipts are per-side; **no PII in push payloads**. Today this is same-browser
`ydp_messages` (F-05) and must be replaced.

**`AWAITING-ANDROID-CONFIRMATION`:** whether Android has an existing chat surface
and its expectations (threading model, attachments).

## F.10 Media / content upload (P → C → A)

```
P  uploads photos for a service/product/hall/dress
   └─► POST /v1/media/uploads { contentType, size, checksum, purpose }
        C: validate type/size/quota → returns pre-signed PUT URL + mediaId
   └─► PUT {preSignedUrl}         (client uploads directly to object storage)
   └─► POST /v1/media/{mediaId}/complete  { checksum }
        C: verify object, strip EXIF, generate renditions, set state=ready
   Publication references mediaId; A reads CDN URLs from public projections only.
```

Ordering, quotas, and provider ownership are enforced in C; the ERP never holds
the bucket credentials.

## F.11 Subscription lifecycle (P ↔ C, ERP revenue — never marketplace)

```
P  BusinessSubscriptionView → choose plan / renew
   └─► POST /v1/subscriptions { businessId, planId, billingCycle }
        C: entitlement enforcement (maxBranches/Employees/modules/marketplaceConnection)
           trial → active on payment; grace → past_due → suspended
           outbox: SubscriptionChanged
C → P: entitlements in every authenticated response context so the UI can gate
       modules exactly as AuthContext does today
```

Hard rule: entering `suspended`/`expired` on the ERP subscription **must not**
silently cancel live marketplace orders; it restricts *new* publication and new
erp entitlements, with an explicit policy for in-flight bookings. This policy
must be written down before implementation (open decision D-2).

## F.12 Failure, offline, and reconciliation modes

| Failure | Required behaviour |
|---|---|
| Core unreachable, Partner online | Partner runs in `degraded` mode: ERP functions work from local store; marketplace/accept/reject disabled with a visible banner; queued intents stored with idempotency keys and replayed on reconnect |
| Core unreachable, Android online | Public pages serve from CDN cache; checkout disabled with explicit message; no fake success |
| Duplicate submit (retry) | Same idempotency key → same result; different payload with same key → `IdempotencyConflict` (`IDEM-03`) |
| Race on a slot | DB constraint rejects the loser with `409 SLOT_TAKEN`; UI offers `alternativeSlots` |
| PSP webhook replayed | Dedupe by PSP event id; never double-credit |
| Partial batch failure | `BasketSubmissionResult.failedItems`; no phantom bookings |
| Out-of-order status events | `status_history` with monotonic sequence; clients ignore stale transitions |
