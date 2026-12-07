# G. Required API contracts and shared entities

## G.0 Principles

1. **The existing contracts are the source of truth.** `src/core/contracts/*.ts`
   and `CoreGateway.ts` already define most of the surface. Core should publish
   them as OpenAPI + JSON Schema, and both clients generate from that artifact.
2. **One shared contract package, zero hand-copied types.** The current problem is
   that types live in `src/types` and import from `src/modules/*/types`;
   Android cannot see them. Extract to `packages/contracts` (pure TS, no React,
   no DOM, no localStorage) consumed by Partner, by Core, and code-generated into
   Kotlin.
3. **Envelopes are uniform** for every endpoint:

```jsonc
// success
{ "data": { ... }, "requestId": "req_...", "meta": { "page": {...} } }
// error
{ "error": { "code": "SLOT_TAKEN", "message": "...", "details": {...},
             "requestId": "req_..." } }
```

4. **Required headers:**

| Header | Who | Purpose |
|---|---|---|
| `Authorization: Bearer <jwt>` | A, P | identity |
| `Idempotency-Key: <uuid>` | A, P on all POST/PATCH/PUT that mutate | replay safety |
| `X-Request-Id: <uuid>` | A, P | tracing (echoed back) |
| `If-Match: <etag>` | P on updates | optimistic concurrency |
| `X-Client: partner-web/1.x` \| `android/1.x` | both | client policy, deprecation warnings |
| `Accept-Language: ar \| en` | both | localized errors/notifications |

5. **Error codes are a closed set** (client-switchable), including at minimum:
   `UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, VALIDATION_FAILED, IDEMPOTENCY_CONFLICT,
   SLOT_TAKEN, STATE_TRANSITION_INVALID, TENANT_MISMATCH, ENTITLEMENT_REQUIRED,
   PAYMENT_REQUIRED, RATE_LIMITED, CONFLICT_VERSION`.

6. **Versioning:** path-based `/v1`. Additive changes only within a version;
   removals require `/v2` and a deprecation window with `Sunset` headers.

## G.1 Shared entity set (canonical, existing → Core)

These already exist in `src/types/index.ts` and are adopted by Core nearly
unchanged. The `ms` suffix columns are new and mandatory in Core.

| Entity | Existing type | Core changes |
|---|---|---|
| Provider | `Provider` | `id: provider_id` (server), `status` gains `verified`; CR/TRN immutable once verified |
| Business | `Business` | + `marketplace_opt_in`, `public_slug`, `published_at` |
| Branch | `Branch` | unchanged; + `timezone`, `geo` |
| User/Account | `User` | split credentials from profile; `providerId` nullable for customers; unique `(lower(email))`, unique `phone_e164` |
| Employee | `Employee` | + `userId?` FK to account (fixes the orphan duplication, F-12) |
| Customer | `Customer` | becomes Core `customer_account`; `providerId` **removed** (a customer is not owned by a provider — see G.4) |
| PrivateCustomer | `PrivateCustomer` | stays **ERP-only**, not in Core public schema; may be a Core table but never readable by customers |
| Wedding | `Wedding` | unchanged |
| Service | `Service` | + `costPrice` moves to ERP-private; Core keeps `publicPrice` |
| Product | `Product` | same split as Service |
| Booking/Order | `Booking` | + `status_history`, `source`, `idempotency_key`, `version`; ints for money (`*Minor` become authoritative, EGP floats deprecated) |
| Invoice | `Invoice` | + `commission_ledger_id?`, `issued_by`, immutability after issue |
| Payment | `Payment` | + `psp_intent_id?`, `webhook_event_id?`, `collection_channel` |
| Message/Conversation | `Message`, `Conversation` | + `thread_id`, `seq`, delivery state |
| Notification | `Notification` | + `channel`, `delivery_attempts`, `read_at` |
| BusinessSubscription | `BusinessSubscription` | + `charges[]` ledger separate from commission |
| (new) MediaAsset | — | `id, ownerType, ownerId, purpose, state, checksum, renditions[]` |
| (new) Publication | — | `id, entityType, entityId, businessId, state, publicFields, mediaIds[]` |
| (new) AvailabilityHold | — | `id, businessId, resourceId, date, start, end, expiresAt` |
| (new) ResourceBlock | — | `id, businessId, resourceId, date, start, end, reason` |
| (new) CommissionLedgerEntry | — | `id, invoiceId, grossMinor, rateBps, commissionMinor, status` |
| (new) IdempotencyKey | — | `key, endpoint, actorId, requestHash, responseCode, responseBody, createdAt` |
| (new) OutboxEvent | — | `id, aggregate, type, payload, attempt, nextAttemptAt, status` |
| (new) AuditEvent | — | `id, actorId, actorType, action, entity, before, after, ip, at` |

**Rule applied:** no entity is invented where a canonical one exists. The five
"new" entities are *infrastructure* records that the client-side prototype cannot
have (it has no durable delivery, locks, or ledger), not business-domain
duplicates.

## G.2 Endpoint surface (tagged: ✔ = contract already exists in repo)

### Auth / Identity
| Method | Path | Body / notes | Existing contract |
|---|---|---|---|
| POST | `/v1/auth/customer/otp` | `{ phone }` → send OTP | ✔ `CoreAuthCredentials.phone` |
| POST | `/v1/auth/customer/verify` | `{ phone, otpCode }` → `CoreSession` | ✔ `CoreAuthContract.loginWithPhone` |
| POST | `/v1/auth/staff/login` | `{ emailOrPhone, password }` | ✔ `loginStaff` |
| POST | `/v1/auth/platform/login` | `{ email, password }` (+ MFA) | ✔ `loginPlatformAdmin` |
| POST | `/v1/auth/refresh` | `{ refreshToken }` → new access token | new |
| POST | `/v1/auth/logout` | revoke session | ✔ `logout` |
| GET | `/v1/auth/me` | `CoreUnifiedProfile` | ✔ `verifySession` |

### Providers / tenancy
| Method | Path | Notes | Existing |
|---|---|---|---|
| POST | `/v1/providers` | `ProviderRegistrationRequest` → `ProviderRegistrationResult` (single TX) | ✔ |
| GET | `/v1/providers/{id}` | provider | ✔ |
| GET | `/v1/providers/{id}/businesses` | list | ✔ |
| GET | `/v1/businesses/{id}/branches` | list | ✔ |
| POST | `/v1/businesses/{id}/branches` | create | new (ERP capability) |
| PATCH | `/v1/providers/{id}` | VAT/currency/invoice settings | ✔ (type exists) |
| POST | `/v1/providers/{id}/verification` | submit/submit-review CR/TRN docs | new (today `verifyCommercialCredentials` is a length check — F-05) |

### Catalogue + publication
| Method | Path | Notes | Existing |
|---|---|---|---|
| GET/POST/PATCH | `/v1/businesses/{id}/services` | CRUD, ERP scope | ✔ `Service` |
| GET/POST/PATCH | `/v1/businesses/{id}/products` | CRUD, ERP scope | ✔ `Product` |
| POST | `/v1/media/uploads` · `/v1/media/{id}/complete` | upload flow | new (F-08) |
| POST | `/v1/businesses/{id}/publications` | publish/unpublish a service/product | new (F-11) |
| PATCH | `/v1/businesses/{id}/marketplace` | opt-in state | ✔ `MarketplaceConnectionStatus` |
| GET | `/v1/public/businesses` | search | ✔ `MarketplaceSearchFilter` |
| GET | `/v1/public/businesses/{id}` | details | ✔ `getBusinessDetails` |
| GET | `/v1/public/catalog/search` | services+products | ✔ `searchCatalog` |

### Availability
| Method | Path | Existing |
|---|---|---|
| POST | `/v1/availability/check` | ✔ `checkSlotAvailability` |
| GET | `/v1/availability/dates?businessId=&month=` | ✔ `getAvailableDates` |
| POST | `/v1/holds` · `DELETE /v1/holds/{id}` | new (needed for checkout) |
| POST | `/v1/availability/blocks` · `DELETE` | ✔ `requestResourceBlock` |
| GET | `/v1/availability/changes?since=` | new (sync cursor) |

### Orders / bookings
| Method | Path | Existing |
|---|---|---|
| GET | `/v1/orders?businessId=&branchId=&source=&status=&cursor=` | ✔ `getOrders` |
| GET | `/v1/orders/{id}` | ✔ |
| POST | `/v1/orders` | ✔ `createBooking` |
| POST | `/v1/orders/{id}/accept` \| `reject` \| `cancel` \| `complete` | ✔ (`acceptOrder`…) |
| GET | `/v1/orders/{id}/history` | new (status history) |
| GET | `/v1/orders/{id}/customer-projection` | ✔ `getCustomerProjection` |
| GET | `/v1/me/orders` (customer scope) | ✔ `getBookingsByCustomer` |
| POST | `/v1/baskets/{id}/items`, `/v1/baskets/{id}/submit` | ✔ `CoreBasketContract` |
| GET/POST | `/v1/weddings`, `/v1/weddings/{id}` | ✔ `CoreWeddingContract` |

### Finance / payments
| Method | Path | Existing |
|---|---|---|
| POST | `/v1/invoices` | ✔ `issueInvoice` |
| GET | `/v1/invoices?businessId=`, `/v1/invoices/{id}` | ✔ |
| POST | `/v1/payments/manual` | ✔ `recordManualPayment` |
| GET | `/v1/payments?businessId=` | ✔ |
| POST | `/v1/orders/{id}/payment-intents` | new (PSP, F-09) |
| POST | `/v1/webhooks/psp/{provider}` | new, signature-verified |
| GET | `/v1/commission/ledger?businessId=&from=&to=` | new (3% ledger) |
| GET | `/v1/subscriptions`, `POST /v1/subscriptions` | ✔ subscription types |

### Comms
| Method | Path | Existing |
|---|---|---|
| GET | `/v1/threads`, `/v1/threads/{id}/messages` | ✔ `getCustomerConversations`, `getConversationMessages` |
| POST | `/v1/threads/{id}/messages` | ✔ `sendMessage` |
| POST | `/v1/threads/{id}/read` | ✔ `markMessagesAsRead` |
| GET | `/v1/notifications`, `POST /v1/notifications/{id}/read` | ✔ |
| POST | `/v1/devices` (push token registry) | new |

### Platform admin
| Method | Path | Existing |
|---|---|---|
| GET | `/v1/admin/overview` | ✔ platform services |
| GET/PATCH | `/v1/admin/providers/{id}` (suspend/restore) | ✔ platform permissions |
| GET | `/v1/admin/audit?actor=&action=&from=&to=` | ✔ `platformAuditService` |
| GET/PATCH | `/v1/admin/feature-flags` | ✔ `platformFeatureFlagService` |
| GET | `/v1/admin/health` | ✔ `platformHealthService` |

## G.3 Authorization matrix (must be enforced server-side)

| Endpoint class | Customer | Provider owner/manager | Branch manager | Accountant | Employee/staff | Platform admin |
|---|---|---|---|---|---|---|
| Public catalogue | read | — | — | — | — | read |
| Own basket/orders (customer) | RW own | — | — | — | — | read |
| Business orders | — | RW | RW if branch-scoped | read | RW if granted | read |
| Accept/reject order | — | ✔ | ✔ (branch) | — | ✖ | ✔ w/ reason |
| Invoices | read own | RW | RW branch | RW | ✖ | read |
| Commission ledger | ✖ | read own | ✖ | read own | ✖ | read all |
| Provider/business settings | ✖ | RW own provider | ✖ | ✖ | ✖ | ✔ |
| Publication/opt-in | ✖ | RW own | ✖ | ✖ | ✖ | ✔ + override |
| Subscriptions | ✖ | read own | ✖ | read own | ✖ | RW + override |
| Platform admin APIs | ✖ | ✖ | ✖ | ✖ | ✖ | ✔ per platform role |

Tenant scoping is **not** a row-level UI filter — every query is constrained by
the server-derived `provider_id` (and business/branch when the role requires it),
and a mismatch returns `403 TENANT_MISMATCH`, never an empty list that leaks
existence.

## G.4 The identity model decision that must be made before codes

The current `Customer` type carries `providerId`:

```ts
export interface Customer {
  id: string;
  providerId: string;   // ← PROBLEM for a shared customer account
  …
}
```

That models a customer as *owned by a provider*, which is correct for
`PrivateCustomer` (a walk-in the provider created) and wrong for a unified
customer identity (one bride must be able to book 9 different providers and chat
with each without 9 duplicate accounts — and the brief explicitly asks for
"unified customer and provider identity management" and forbids duplicate
entities).

**Recommendation:**

- `customer_account` — global identity (phone-unique), owned by Core.
- `private_customer` — provider-scoped CRM record, stays as-is, optionally
  linked to a `customer_account` by phone match **with explicit provider consent**
  (never auto-merge, because phone numbers are reused).
- `booking.customer_id` → `customer_account`; `booking.private_customer_id` for
  walk-ins. Both may be present for a returning walk-in who later installs the app.

This is the single most consequential schema decision in the project and should
be approved explicitly (open decision D-1).

---

# H. Database synchronization strategy

## H.0 The governing rule

> **There is no bidirectional database replication between the two applications.**

Synchronisation in this architecture is **event-driven projection**, not
database mirroring:

- **Core's database is the single source of truth** for: identity, provider
  tenancy, published catalogue, availability reservations, orders and their
  status, invoices/payments, commission ledger, threads/notifications,
  subscriptions.
- **Partner's local store remains the source of truth for ERP-only operational
  data** (inventory, BOM, work orders, alterations, dispatch, recipes, chairs,
  payroll, expenses, P&L). That data never leaves the ERP and is never needed by
  Android.
- Android holds **no authoritative data** beyond a local cache of public content
  and its own orders. It writes only through the API.

Anything else — e.g. syncing the whole `ydp_*` namespace both ways — would
recreate the three-truth-source problem (B.3) at network scale and is explicitly
rejected.

## H.1 What migrates from `localStorage` to Core, and how

| Current key(s) | Target | Migration type |
|---|---|---|
| `ydp_users`, `ydp_providers`, `ydp_businesses`, `ydp_branches`, `ydp_employees` | `account, provider, business, branch, employee` | one-time import + ongoing API |
| `ydp_customers` | split → `customer_account` **and** `private_customer` (G.4) | one-time, needs owner decision D-1 |
| `ydp_services`, `ydp_products` | `service, product` (+ publication projections) | one-time import |
| Module catalogues (`ydp_halls_*`, `ydp_dresses_*`, … 159 keys) | stay ERP-side; **published subset** projected to `publication`/`public_*` | additive publication flow |
| `ydp_bookings` | `order` + `order_sector_detail` (9 typed facets) + `status_history` | one-time import; then API only |
| `ydp_invoices`, `ydp_payments` | `invoice`, `invoice_line`, `payment` + `commission_ledger` backfill for existing `source=MARKETPLACE` rows (currently only seed data) | one-time |
| `ydp_weddings` | `wedding` | one-time |
| `ydp_messages`, `ydp_conversations` | `thread`, `message` | one-time (low value; may be dropped with notice) |
| `ydp_notifications` | `notification` (historical only) | one-time |
| `ydp_current_*` (session pointers) | **deleted concept** — replaced by server session | drop |
| SaaS/plan/trial (`subscriptionStorage`) | `plan`, `business_subscription`, `subscription_charge` | one-time |
| Platform audit/flags/health/settings | `audit_event`, `feature_flag`, `system_setting` | one-time |
| `idempotencyStore` (in-memory Map) | `idempotency_key` table | replace |

**Import mechanics (once, per environment):**

1. Export each collection from a browser profile (or a seeded admin script) as
   JSON, stamped with schema version.
2. Validate against the Core JSON Schemas; reject the batch on any violation
   (no partial imports).
3. Write with a stable mapping table `legacy_id ↔ core_id` for every entity, so
   every cross-reference (`businessId`, `branchId`, `customerId`, `bookingId`)
   is remapped deterministically and is re-runnable (idempotent by
   `(legacy_table, legacy_id)`).
4. Verify: row counts, FK orphan report, sum(totalAmountMinor) vs
   sum(invoice.totalMinor), and a per-provider "no data from another provider"
   check.
5. Freeze the source: after cut-over, the browser store becomes read-only
   archive. Do **not** run dual-write.

## H.2 Ongoing synchronisation patterns

| Data | Direction | Mechanism | Consistency |
|---|---|---|---|
| Public catalogue (services/products/photos) | C → A | read-through/CQRS projection + CDN cache ETag; `PublicationUpdated` invalidates | eventual (seconds), acceptable |
| Availability | P ↔ C ↔ A | pessimistic: Core holds + DB constraints; `AvailabilityChanged` events update ERP cache | strong at the reservation point |
| Orders | A → C (create) then C → both (status) | request/response + `OrderStatusChanged` events; sequence numbers | strong on write, eventual read |
| Invoices/payments | P → C | request/response; `InvoiceIssued`/`PaymentReceived` events; PSP webhooks | strong |
| Subscriptions | P ↔ C | request/response; entitlements embedded in session/context | strong |
| Messages/notifications | both → C, C → both | insert + outbox → push/poll/SSE; `seq` per thread | eventual (ordering preserved by `seq`) |
| ERP operational data | stays in P | none | n/a |

**Concurrency:** optimistic locking with `version`/`ETag` on every mutable entity.
Two ERP tabs or an ERP + Android race produce `409 CONFLICT_VERSION` and require
re-read; the server never last-write-wins a status or a price.

**Ordering:** every outbox event carries `(aggregateId, sequence)`. Consumers
track a per-aggregate high-water mark and ignore stale events. This is mandatory
because "out-of-order status event resurrects a cancelled booking" is the classic
failure of naive event sync.

## H.3 Partner's post-migration storage model

Two options; both are legitimate, and the choice is a team decision (D-3):

**Option A — thin Partner (recommended for Phase 3+):**
Partner is a pure client of Core for shared data, plus an **IndexedDB read cache**
for offline field use, with a bounded write-out queue (idempotent replay).
Pros: one source of truth, no reconciliation code, simplest security story.
Cons: ERP screens need offline-first design; some V2 modules currently assume
synchronous writes.

**Option B — Partner keeps a local operational DB (IndexedDB/SQLite-WASM) and
syncs shared entities to Core:**
Pros: ERP stays fast/offline-capable; least disruptive to 104 kLOC of modules.
Cons: reintroduces a synchronisation surface — must be strictly one-way for
shared entities (Partner → Core) with conflict = server rejects and Partner
refreshes. Requires careful mapping of ids.

**Recommendation:** Option A for shared entities + retain module-local storage
**only for ERP-private operational data** (inventory, work orders, recipes,
dispatch, expenses). That hybrid preserves every working module while ensuring
shared truth has exactly one owner. Concretely: `storage.saveBooking` becomes an
API call; `hallStorage.saveHall` stays local (with published fields projected to
Core via the publication flow).

## H.4 Anti-patterns that must be prevented (each maps to an existing risk)

| Anti-pattern | Why it is likely here | Prevention |
|---|---|---|
| Dual-write to localStorage + API | cheapest-looking migration | API-first facade; single writer per entity; no `storage.*` writes for shared entities after cut-over |
| Client recomputes commission/VAT | already happens (`FakeCore.ts:758-763`) | Core returns computed values; clients render only |
| Client-generated ids for canonical entities | already happens (`prov_${Date.now()}`, `biz_${Date.now()}` in `localCoreAdapter`) | server-generated ULIDs; client ids only for idempotency keys |
| Client-trusted tenant id | already happens (8 `getProviders()[0]` paths, 336 `prov_egypt_1` literals) | tenant from token only |
| Last-write-wins on status | module drawers write `booking.status` directly | status writes only via `/orders/{id}/*` transitions |
| Syncing ERP inventory to the marketplace | tempting for "availability" | publish an availability projection (count/slot), never raw stock/cost |
| Treating `PrivateCustomer` as a Core customer | types are adjacent and look compatible | keep separate (G.4), link only by explicit consent |

## H.5 Migration safety gates

1. **Dry-run import** into a staging Core; diff counts and checksums.
2. **Shadow read**: Partner reads from Core behind a flag while still writing
   locally; compare responses (`/v1/orders` vs `storage.getBookings`) and log
   every divergence. Zero unexplained divergence required before write cut-over.
3. **Write cut-over per domain** (orders → invoices → catalogue → identity),
   never all at once, each revertible by config flag.
4. **Reconciliation job** (scheduled): invoice totals vs payment totals vs
   commission ledger; orphan orders without invoice; bookings in the ERP absent
   from Core and vice versa. Alert, never auto-fix.
5. **Rollback:** keep the frozen localStorage archive for one release cycle;
   documented rollback procedure per domain.
