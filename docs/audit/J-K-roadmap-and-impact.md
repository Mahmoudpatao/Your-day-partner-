# J. Phased implementation roadmap

Sequencing principle: **make the seam trustworthy before anything external
depends on it.** Every phase is independently reviewable, has a rollback, and
leaves both applications working.

Effort is indicative (engineer-weeks, single senior engineer) and excludes
external review/approval latency and Android work (unknown until section A is
unblocked).

---

## Phase 0 — Foundations & guardrails (2–3 weeks)

**Goal:** a reproducible build and the contract package, with zero behaviour
change.

| Deliverable | Detail |
|---|---|
| Committed lockfile + CI | `npm ci` from clean clone; fix `vite`/`esbuild` peer conflict (F-19); typecheck + build + all `scripts/audit_*` as required checks |
| `packages/contracts` | Extract `src/types` (domain part) + `src/core/contracts` into a framework-free package. No React/DOM/localStorage imports. Published OpenAPI + JSON Schema generated from it |
| Golden tests | Convert the existing ad-hoc audits into a versioned suite with fixtures; keep them green as the baseline |
| ADRs | D-1 customer identity, D-2 suspended-subscription policy, D-3 Partner storage model, D-4 Core tech stack |

**Depends on:** nothing. **Risk:** low. **Exit:** CI green on a clean clone;
contracts package importable without a DOM.

---

## Phase 1 — Money & invariant single-sourcing (2 weeks)

**Goal:** one authoritative implementation of the business rules that must never
drift.

| Deliverable | Detail |
|---|---|
| `money` module | Port `src/utils/money.ts` into `packages/contracts/core-money`; delete the duplicate in `FakeCore.ts:758-763` (F-01/F-02) |
| One deposit policy | Resolve 20% vs 25% (F-07) into a single configuration consumed by `carStorage.ts:720`, `djStorage.ts:402`, `QuotationModal.tsx:89`, and `Money` |
| One status machine | Extract `validTransitions` + normalizers; all writers use it |
| Commission rule locked | 300 bps of **invoice gross**, single function, with explicit tests proving it is not applied to deposit/installment |
| Conformance tests | Property tests: `net + vat == gross`; `deposit + remainder == gross`; commission monotonic and source-gated |

**Depends on:** Phase 0 contracts. **Risk:** medium (touching money paths used by
9 modules). **Mitigation:** no rate/behaviour change except unifying the divergent
deposit rates — and that change must be explicitly approved, because it changes
invoices for cars/DJ (open decision D-5).

---

## Phase 2 — Tenant isolation & identity model (3 weeks)

**Goal:** remove the single-tenant assumption from the Core path and prepare the
identity schema.

| Deliverable | Detail |
|---|---|
| Kill `getProviders()[0]` and `prov_egypt_1` literals in Core | `localCoreAdapter.ts:466,559,1319` + 336 literal ids; every read must take an explicit, verified tenant (F-06) |
| Explicit tenant context | A `TenantContext` object threaded through adapters; missing context ⇒ throw, never default |
| Schema design | `account`, `customer_account`, `private_customer` split (G.4), `employee.user_id` link (F-12) — design + migration plan, **not** execution |
| Cross-tenant test suite | Automated: for every read/write, principal of provider A must never observe or affect provider B |

**Depends on:** Phase 1 (invariants stable). **Risk:** medium-high — this is the
most invasive change inside a 128 kLOC app; scope it to the **Core path only**
first (adapters + gateway), leaving module UIs untouched. **Rollback:** feature
flag around `TenantContext` enforcement.

---

## Phase 3 — Core service skeleton (4–6 weeks)

**Goal:** a real backend that speaks the published contracts, with auth and
persistence — no behaviour migration yet.

| Deliverable | Detail |
|---|---|
| Service + DB + migrations | Modular monolith, chosen stack (D-4), relational DB with FKs/constraints |
| AuthN | OTP (customer), password+hash (staff), MFA (platform); token issuance/refresh/revocation; session table |
| AuthZ | Policy layer over the existing permission catalogue; both layers from I.3 |
| Middleware | Idempotency (durable), request-ids, rate limiting, schema validation, error envelope |
| Endpoints (read-only first) | `/v1/public/*`, `/v1/auth/*`, `/v1/auth/me`, `GET /v1/providers|businesses|branches` |
| Audit + outbox tables | Append-only audit, transactional outbox, worker skeleton |
| Test suites | Contract conformance + cross-tenant + idempotency + auth negative tests |

**Depends on:** Phases 0–2 (contracts, money, identity design).
**Risk:** high (new system). **Mitigation:** build read-only endpoints first and
validate against real seeded data before any write path is exposed.

---

## Phase 4 — Partner pilot on Core (4 weeks, one slice)

**Goal:** prove the facade seam with the smallest valuable slice: **orders +
invoices** for one sector (recommend wedding halls — richest, and `BookingsView`
already uses the gateway).

| Deliverable | Detail |
|---|---|
| `CoreHttpAdapter` + facade | Same interface as the current gateway; switches by config |
| Import tooling | Idempotent legacy import with `legacy_id ↔ core_id` map (H.1) |
| Orders + invoices live | Accept/reject/complete, issue invoice, record payment through Core |
| Commission ledger | 3% accrued on invoice gross for MARKETPLACE only; ERP subscription untouched |
| Shadow-read diffing | Log every divergence between Core and local reads until zero |
| Reversible cut-over | Config flag per domain; frozen localStorage archive retained |

**Depends on:** Phase 3. **Risk:** high (first real cut-over). **Mitigation:**
single sector, single domain pair, shadow reads, one-flag rollback.

---

## Phase 5 — Catalogue, publication, media (4–5 weeks)

**Goal:** providers can publish their own offerings; this is the marketplace's
input.

| Deliverable | Detail |
|---|---|
| Object storage + upload flow | Pre-signed uploads, EXIF strip, renditions, quota, moderation state |
| Canonical service/product endpoints | Reconcile module catalogues with canonical `Service`/`Product` (F-08) via explicit mapping, not merge |
| Publication flow | Per-item publish with public field allow-list (no `costPrice`) |
| Marketplace opt-in | Wire the existing `MarketplaceConnectionStatus` and entitlements |
| Public read API + cache | `/v1/public/*` with ETag/CDN invalidation on publication events |

**Depends on:** Phase 3 (and Phase 4 for the tenant/auth patterns it exercises).
**Risk:** medium-high — **F-08 (duplicate catalogue)** is the trap; mapping must be
designed, and "which catalogue wins" is an explicit decision (D-6).

---

## Phase 6 — Availability & booking intake (4–6 weeks)

**Goal:** the marketplace actually transacts: holds, collision-proof reservations,
and order intake from a customer client.

| Deliverable | Detail |
|---|---|
| Holds + reservation constraints | DB-level exclusion/unique constraints; TTL expiry worker (F-15) |
| Availability sync | `AvailabilityChanged` events → ERP cache; ERP blocks propagate to Core |
| Basket → orders | Idempotent multi-vendor submission with partial failure semantics (`BasketSubmissionResult`) |
| Order inbox in Partner | `source=MARKETPLACE` visible with masked projection; accept reveals identity |
| Status sync | Core-only status writes; ERP module drawers stop writing status directly (K.1) |

**Depends on:** Phases 3–5. **Risk:** very high (concurrency + money + privacy).
**Mitigation:** adversarial test suite modelled on the existing `IDEM-*`/`MV-*`
assertions, plus load tests on contended slots.

---

## Phase 7 — Android integration (effort unknown — blocked)

**Goal:** Your Day becomes a real Core client.

| Deliverable | Detail |
|---|---|
| Contract generation | OpenAPI → Kotlin client; no hand-written DTOs |
| Auth | OAuth2 + PKCE via custom tabs; OTP; secure token storage; refresh rotation |
| Discovery + basket + checkout | Public catalogue, baskets, holds, order submission |
| Orders & status | Read-only rendering of Core state; push notifications |
| Chat | Threads with providers post-accept |
| Payments | Deposit payment via PSP (with Phase 8) |

**Depends on:** Phase 6 (intake must be trustworthy) **and** unblocked repository
access for the audit of section A. **Risk:** unknown until inspected — this is the
one phase whose estimate is not credible yet, and I will not produce a fake one.

---

## Phase 8 — Payments, payouts, commission settlement (4–6 weeks)

**Deliverable:** PSP integration, webhook ingestion with signature verification
and dedupe, refunds, commission accrual→settlement→payout ledger, provider
statements, reconciliation job.

**Depends on:** Phase 4 (invoices) + legal/PSP onboarding. **Risk:** high
(external dependency, PCI scope, money correctness). **Note:** no PSP exists in
the codebase today (F-09); this is greenfield, not integration.

---

## Phase 9 — Comms, notifications, platform admin on Core (3–4 weeks)

**Deliverable:** server-side threads/messages, push/email/SMS delivery with
retries, notification preferences, platform audit/flags/health/settings hosted in
Core with the command center reading from it.

**Depends on:** Phase 3. **Risk:** medium.

---

## Phase 10 — Hardening, observability, launch readiness (3–4 weeks)

**Deliverable:** structured logs/metrics/traces/alerts, load & soak tests,
backup/restore drills, disaster recovery, runbooks, penetration test, data
retention/export tooling, cross-tenant red-team, `npm ci` reproducibility, SBOM.

**Depends on:** all. **Risk:** medium. **Exit:** security acceptance criteria
(I.8) all demonstrably true.

---

## Dependency graph

```
P0 ──► P1 ──► P2 ──► P3 ──┬──► P4 ──┬──► P6 ──► P7
                          │         │
                          ├──► P5 ──┘
                          ├──► P8 (needs P4)
                          └──► P9
                                   P10 (after P4..P9)
```

Critical path: **P0 → P1 → P2 → P3 → P4 → P6 → P7**. Phases 5, 8, 9 can run in
parallel with 6 once 3–4 are stable, if there are multiple engineers.

## Top risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Android repo stays inaccessible | Phase 7 unestimable; integration assumptions untested | unblock access before Phase 5; treat Android as a black-box client until then |
| Three-truth-source persistence (B.3) | silent divergence, double bookings | Phase 0/1 single-sourcing; Phase 4 shadow reads |
| Duplicate catalogue (F-08) | marketplace shows wrong prices/photos | explicit mapping + publication allow-list (Phase 5) |
| Commission/VAT drift (F-01/F-02) | provider disputes, audit failure | Phase 1 exclusivity, property tests |
| Deposit rule conflict (F-07) | invoices change for cars/DJ | explicit business decision D-5, announced to providers |
| Tenant leakage (F-06) | cross-provider data exposure — fatal to the SaaS | Phase 2 cross-tenant suite as a release gate |
| Auth retrofit (F-04) | if deferred, every later phase inherits it | do it in Phase 3 before any external client |
| Money-moving auto-migration | irreversible financial corruption | dry run, checksums, shadow reads, one-flag rollback |
| Scope creep into rewriting the ERP | destroys working product | facade pattern; modules untouched except the shared-domain write points (K.1) |
| Payment/PSP delays | marketplace cannot take deposits | ship manual/offline deposits first with explicit labelling, PSP behind a flag |

## Open decisions requiring your approval before Phase 2

| ID | Decision | Recommendation |
|---|---|---|
| D-1 | Customer identity: global `customer_account` vs provider-owned `Customer` | global account + separate `private_customer` (G.4) |
| D-2 | What a suspended ERP subscription does to live marketplace orders | block new publication/intake, honour in-flight bookings; never auto-cancel |
| D-3 | Partner storage: thin client + IndexedDB cache vs local operational DB + one-way sync | hybrid per H.3 |
| D-4 | Core stack and hosting | reuse TypeScript strength; relational DB; managed identity or OIDC |
| D-5 | Deposit policy. **Updated after cross-check** — Partner models deposit as a **provider-configurable per-hall/service field** (defaults 25/30 at `hall.pricing.depositPercentage`, `HallModal.tsx:111`, seeds `demoData.ts`), with 20% only in `Money.calculateDeposit`. Measured spread: 20% ×67 sites, 30% ×55, 25% ×6. A global 20% would remove a working ERP feature. | **Two-tier policy:** marketplace checkout = platform default (20%); provider-issued invoice may use the provider's configured rate within bounds. If a single 20% is intended, log it explicitly as a feature removal with provider notice (see F-07) |
| D-6 | Catalogue authority: canonical `Service/Product` vs module catalogues | module catalogue is authoritative; canonical is the published projection |

---

# K. Files and modules that will need modification, and why

Grouped by change type. **Nothing here has been changed.** Line references are to
the audited commit `3b2a588`.

## K.1 Shared-domain write paths — must route through Core (highest impact)

| File | Why |
|---|---|
| `src/services/storage.ts` (2,682 lines) | The canonical store. `saveBooking/savePayment/saveInvoice/saveCustomer/saveUser/saveService/saveProduct` must become API-backed or facade-delegated. Split into `storage.local` (ERP-private) and `storage.api` (shared) to avoid a rewrite |
| `src/services/subscriptionStorage.ts` | Plans/trials/entitlements move to Core; keep local type + facade |
| `src/core/gateway/LocalFakeCore.ts` (770) | Rename and demote to `local/LocalAdapter` behind the facade; delete duplicate commission/VAT math (`758-763`); replace in-memory idempotency Map with server keys; fix session fallback `74-75` |
| `src/core/gateway/CoreGateway.ts` | Becomes the facade interface; add pagination/cursor/ETag params; keep method names for continuity |
| `src/core/adapters/localCoreAdapter.ts` (1,520) | Demote to local adapter; remove `getProviders()[0]` (`466,559,1319`); replace degenerate `verifyCommercialCredentials` (`549`) and `registerNewProvider` (no user/subscription created); wire `TenantContext` |
| `src/components/views/BookingsView.tsx` | Already gateway-based: extend to accept/reject/complete + history; stop any direct `storage` writes |
| `src/components/views/InvoicesView.tsx` | Already gateway-based: keep; commission read from Core ledger |
| `src/components/views/PaymentsView.tsx` | Route manual payments through Core; introduce `collection_channel` |
| `src/components/views/CatalogView.tsx` | Reconcile with module catalogues (F-08) + publication actions |
| `src/components/views/CustomersView.tsx` | `PrivateCustomer` stays local; but no longer conflated with Core customers |
| `src/components/views/MessagesView.tsx`, `NotificationsView.tsx` | Replace browser store with Core threads/notifications |
| `src/components/views/SettingsView.tsx` | Provider/business settings → `/v1/providers`, `/v1/businesses` |
| `src/components/views/BusinessSubscriptionView.tsx`, `AdminSubscriptionsView.tsx` | Subscriptions via Core; marketplace opt-in via `/marketplace` endpoint |
| `src/components/views/AuthView.tsx` | Replace email-lookup login with OTP (customer) / password (staff); remove prefill `password123` |
| `src/context/AuthContext.tsx` (360) | Replace `login(email)`, `switchUser`, localStorage session pointers with token-based session + server-verified profile; keep the downstream shape (`currentProvider/currentBusiness/currentBranches/hasPermission`) so 100+ consumers do not change |
| `src/components/layout/Topbar.tsx` | Remove the user-switcher (`503-506`); add session/device/impersonation affordances |

## K.2 New Partner files (the isolation seam)

| File | Purpose |
|---|---|
| `src/core/facade/*.ts` | `ProviderService`, `OrderService`, `CatalogueService`, `FinanceService`, `CommsService`, `SubscriptionService` interfaces |
| `src/core/http/CoreClient.ts` | Fetch wrapper: base URL from env, bearer, `Idempotency-Key`, `X-Request-Id`, `If-Match`, error envelope mapping, retry/backoff for safe methods |
| `src/core/http/CoreHttpAdapter.ts` + `LocalAdapter.ts` | The two implementations selected by config |
| `src/core/queue/outbox.ts` | Offline write queue for degraded mode with idempotent replay |
| `src/core/tenant.ts` | `TenantContext` (from session), required by all adapters |
| `packages/contracts/**` | Shared types + OpenAPI/JSON Schema + `money` module |
| `src/core/config.ts` | Environment + feature flags (`USE_CORE_ORDERS`, `USE_CORE_CATALOGUE`, …) |

## K.3 Sector modules — minimal, targeted changes only

The 9 modules are preserved. Only shared-domain edges change:

| Pattern | Files | Change |
|---|---|---|
| `storage.saveBooking(...)` | `hallStorage`/`HallBookingModal`, `HallQuotationsView`, `dressStorage`/`DressBookingModal`/`DepositSettlementModal`, `suitStorage`/`SuitBookingModal`/`suitV2Storage`/`ReturnInspectionModal`, `djStorage`/`djV2Storage`/`DJBookingModal`/`DJBookingDetailsDrawer`, `carStorage`/`CarBookingModal`/`CarBookingDetailsDrawer`, `makeupStorage`/`MakeupBooking*`, `barberStorage`/`barberV2Storage`/`BarberBooking*`, `flowerStorage`/`FlowerBookingDetailsDrawer`, `accessoryStorage` | Go through `OrderService` (Core) — same call signature, different implementation |
| Direct status writes (`booking.status = ...; saveBooking`) | module drawers listed above | Use `/v1/orders/{id}/{transition}` |
| Duplicate deposit math (`* 0.25`) | `carStorage.ts:720`, `djStorage.ts:402`, `QuotationModal.tsx:89` | Use the single money module (D-5) |
| Duplicate provider lookup (`getProviders()[0]`) | `accessoryStorage.ts:765`, `barberStorage.ts:516`, `flowerStorage.ts:594`, `makeupStorage.ts:692`, `AccessoryBookingModal.tsx:179` | Use `TenantContext` |
| Module catalogues | all 18 `*Storage.ts` | Unchanged internally; add a publication mapper for items the provider chooses to publish |

## K.4 Platform command center

| File | Change |
|---|---|
| `src/modules/platform/services/*` (6 services, 1,776 lines) | Read from Core admin endpoints; the audit service must read server audit, never write local |
| `src/modules/platform/components/views/*` (8 views) | Point at the same services; add impersonation + retention + export controls |
| `src/modules/platform/services/platformHealthService.ts` | Health must reflect real Core dependencies, not fabricated uptime |

## K.5 Infrastructure / config files

| File | Change |
|---|---|
| `package.json` | Fix `vite`/`esbuild` peer conflict (`esbuild ^0.25.0` vs `vite@8` needing `^0.27||^0.28`); remove unused `express`/`dotenv` or actually build the BFF; add real test runner |
| `package-lock.json` | **Commit it** (currently absent → `??` after install) |
| `.env.example` | Add `CORE_API_URL`, feature flags; keep `GEMINI_API_KEY` only if the AI capability is actually built server-side (it is currently unused) |
| `vite.config.ts` | Dev proxy to Core (so browser code uses relative URLs), env typing |
| `.gitignore` | Keep; ensure no secrets patterns missed |
| (new) `docs/adr/*.md` | Decisions D-1..D-6 |
| (new) `.github/workflows/ci.yml` | typecheck + build + audits + cross-tenant tests |

## K.6 Documentation to retire or mark obsolete

| File | Action |
|---|---|
| `src/core/gateway/LocalFakeCore.ts` header `// TEMPORARY STAND-IN … delete when the real API exists` | Honour it — this is the intended end-state once Phase 4 lands |
| `.aistudio/artifacts/brain/*/implementation_plan.md` | Keep as history; note that "ZERO SHADOW ENTITIES" holds for bookings/finance but **not** for catalogue (F-08) |
| `test-cars-audit.ts` (43 KB, root) + 18 `scripts/audit_*.ts` | Consolidate into the CI test suite; keep the adversarial style |

## K.7 Explicitly NOT to be modified

- Any sector module's internal operational logic (inventory, BOM, work orders,
  dispatch, recipes, chairs, procurement, production) — preserved by rule.
- `src/utils/money.ts` **math** — ported, not rewritten (only made exclusive).
- `src/types/index.ts` **domain shapes** — adopted by Core; extended, never
  replaced with a parallel model.
- The subscription/entitlement behaviour — moves backend, keeps semantics.
