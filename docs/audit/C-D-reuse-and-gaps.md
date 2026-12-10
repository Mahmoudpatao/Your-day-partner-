# C. Existing functionality that can be reused

The objective says: build on the actual projects, do not rewrite. This section is
the "what survives" list, ordered by integration value.

## C.1 Reuse as-is (no logic change, only a data-source swap later)

| Asset | Why it is safe to keep |
|---|---|
| **Canonical entity model** (`src/types/index.ts`, 1,955 lines) and **subscription model** (`types/subscription.ts`) | Well-shaped, already imports 9 sector booking-detail types into one `Booking`, already has integer-minor fields (`totalAmountMinor`, `depositAmountMinor`, `paidAmountMinor`) alongside legacy EGP floats, and already defines `OrderSource`. This is the schema the server should adopt, not replace. |
| **`Money` utility** (`src/utils/money.ts`) | Correct approach: integer piastres, VAT-inclusive derivation, explicit `calculateDeposit` / `calculateCommission` with rate parameters. Port this file verbatim (or near-verbatim) into the Core service as the single money module. Tested by the passing financial audits. |
| **Static RBAC** (`PermissionAction` union + `ROLE_PERMISSIONS` + per-sector verbs) | ~200 permissions already grouped per sector and per role. Becomes the authoritative permission catalogue and the source for AGT policy strings in Core. |
| **Idempotency pattern** (`checkOrRecordIdempotency` in `LocalFakeCore`) | The *concept and call signature* are right: every mutating gateway method takes an explicit key; missing key throws; replay returns the stored result. Replace the `Map` with a persistent `idempotency_keys` table in Core, keep the interface. |
| **Status machine** (`validTransitions` map in `localCoreBookingAdapter.transitionBookingStatus`) | Canonical order statuses `SUBMITTED → ACCEPTED → IN_PROGRESS → COMPLETED` with `REJECTED`/`CANCELLED` terminals, plus `toCanonicalOrderStatus` / `toCanonicalPaymentStatus` normalizers. Reuse the transition table as a Core invariant. |
| **Financial invariants** (`validateFinancialInvariants`) | Rejects NaN/negative/overpayment/deposit>total; already proven by `STORE-FIN-01..06`. Move to Core unchanged. |
| **Phone masking projection** (`getCustomerProjection`) | Correct privacy behaviour: mask customer phone until order is `ACCEPTED`/`IN_PROGRESS`/`COMPLETED`; `AppCustomerOrderProjection` shape is the right thing for Android-origin orders. Keep, harden, and test. |
| **SaaS subscription layer** (`subscriptionStorage.ts`, 3 plans, entitlements, trial/grace/renewal, `MarketplaceConnectionStatus`) | Complete and independent of commission, exactly as the business rules require. Only the storage backend changes. |
| **Provider registration shape** (`ProviderRegistrationRequest/Result`) | CR/TRN/legal name → Provider → Business → Branch → owner user in one payload. Right aggregate boundary for a transactional Core endpoint (behaviour needs replacing, shape does not — see F-05). |
| **Availability contract** (`SlotAvailabilityQuery/Result` with `conflictingBookingId`, `alternativeSlots`) | The right API for the hardest cross-client problem (double-booking). Keep the contract; move collision math into Core with DB-level locking. |
| **Basket contract** (`basket.ts`) | Explicit `Cart !== Booking`, `idempotencyKey` on checkout, `BasketSubmissionResult` with partial-failure reporting. Unusual maturity for an ERP prototype — keep it. |

## C.2 Reuse the modules' domain depth (wrap, do not re-derive)

The 9 sector modules (104k lines) contain domain logic that would be expensive to
rebuild and is explicitly protected by the business rules:

- **Halls:** halls, packages, menus, cakes, decoration, entertainment, leads,
  quotations, contracts, vendors, settlements, availability calendar.
- **Dresses / Suits:** collections, garments, fittings, fittings rooms,
  alterations + work orders, measurements, returns & return inspection, deposits
  & settlement, cleaning, handover, lookbook, private client gallery.
- **DJ:** equipment, crew, events, playlist/song requests, waybills,
  inspections, maintenance, leads.
- **Cars:** vehicles, drivers, chauffeur trip sheets, trip dispatch, milestones,
  inspections, maintenance, expenses.
- **Makeup:** artists, portfolio, trials, bridal party, kits, supplies, mobile
  ops, profiles.
- **Barber:** barbers, chairs, squad, recipes/BOM, workflows, waybills, radar.
- **Flowers:** arrangements, designs, briefs, BOM, procurement, production,
  dispatch, suppliers, delivery zones.
- **Accessories:** products, sets, variants, custom orders, returns,
  purchasing, suppliers.
- **Platform:** audit, feature flags, health, security, settings.

Reuse strategy: these stay **exactly where they are** in the ERP UI. Integration
does not move them. It adds a **projection layer** that reads from them for
publication (F-11) and a **Core write-back path** for orders/availability. The
modules keep their internal V1/V2 namespaces; those become the ERP's private
operational tables in the target schema (see H.3).

## C.3 Reusable as specification only (do not reuse the implementation)

| Asset | Reuse | Why not the implementation |
|---|---|---|
| `CoreGateway` interface | **Yes — as the API surface.** It is already the right shape: session/RBAC, orders with accept/reject/cancel/complete, availability, pricing, invoices, payments, customer projections, private customers. | It is synchronous-in-memory and lacks pagination, ETags, rate limits. |
| The 10 `core/contracts` files | **Yes — as OpenAPI source of truth.** | They import from `../../types` and `../../modules/*/types`, so published contracts must be extracted into a shared, framework-free package. |
| `LocalFakeCore` | **As an executable spec / conformance test target.** It encodes intended invariants and already passes 54 assertions. | It is `localStorage`-backed and single-tenant. |
| `localCoreAdapter` | **Partially** — the financial, status-machine, and getCustomerById paths are portable. | Contains degenerate implementations (F-03, F-05, F-06). |

## C.4 The key architectural asset: three already-separated concerns

The codebase already distinguishes the three things the target architecture
needs, which is why the "Core" does not have to be invented:

1. **ERP-private operational data** — module namespaces, inventory, HR,
   procurement, cost/margin.
2. **Public marketplace projections** — `PublicBusinessCard`, `PublicServiceItem`,
   `PublicProductItem`. Note they already **exclude** `costPrice`
   (`marketplace.ts` vs `types.Product.costPrice`). The "don't leak ERP margins"
   rule is already encoded.
3. **Revenue separation** — `BusinessSubscription` (ERP SaaS) vs
   `pricingBreakdown.commissionMinor` (marketplace 3%).

The integration work is therefore **promotion of existing seams to a real
service boundary**, not redesign.

---

# D. Missing infrastructure required for integration

Ordered by blocking severity. Each item states why it is missing (evidence) and
what "present" would look like.

## D.1 No server of any kind (BLOCKER)

- Evidence: no `server.*` file; `express`/`dotenv` in `package.json` unused; zero
  network calls in `src/`; `tsc`/`vite` only.
- Missing: an HTTP service, a runtime host, a process manager, health checks,
  env/secret management, deployment descriptors.

## D.2 No database (BLOCKER)

- Evidence: `storage.ts` uses `localStorage.getItem/setItem` guarded by
  `typeof localStorage !== 'undefined'`; module storages do the same.
- Missing: a relational store with transactions, constraints, foreign keys,
  unique indexes, and migrations. Nothing today can enforce
  "one accepted booking per hall per date" at the storage layer.

## D.3 No real authentication or session issuance (BLOCKER)

- Evidence: `AuthContext.login(email: string): boolean` finds a user by email and
  sets `ydp_current_user_id`. The password argument is declared and ignored;
  `AuthView` ships `password123` pre-filled. `switchUser(userId)` lets the UI
  become any user. `verifySession(token)` parses a client-fabricated
  `tok_cust_<id>_<ts>` string and trusts the embedded id.
- Missing: credential verification (OTP issue/verify for customers, password or
  SSO for staff), server-issued signed tokens with expiry/rotation, refresh
  flow, revocation, stolen-token handling, MFA for platform admins.

## D.4 No tenant isolation enforcement (BLOCKER for multi-provider)

- Evidence: `getProviders()[0]` occurs in **8** live code paths — 3 in Core
  adapters (`localCoreAdapter.ts:466,559,1319`) and 5 in modules — and the seeded
  provider literal `prov_egypt_1` is hard-coded in **336** places, 86 of them in
  `services/storage.ts`. `getProviderById(providerId)` ignores its argument and
  returns `getProviders()[0]`.
- Missing: tenant context derived from the verified token, and every query
  scoped by `provider_id`/`business_id` at the data-access layer.

## D.5 No API layer, versioning, or contract publication

- Evidence: `CoreGateway` is an in-process TS interface.
- Missing: versioned HTTP/JSON (or gRPC) endpoints, OpenAPI document generated
  from the shared contracts, pagination, filtering, error envelope, rate
  limiting, request IDs, deprecation policy.

## D.6 No idempotency persistence

- Evidence: `idempotencyStore = new Map<string, IdempotencyEntry>()` — process
  memory, lost on reload, per-browser.
- Missing: durable `idempotency_keys` table with (key, endpoint, actor,
  request_hash, response, status, created_at) and a uniqueness constraint, plus
  a replay policy and conflict detection (the audit already proves the ERP's
  *intended* semantics, `IDEM-01..04`).

## D.7 No outbox / event bus / webhook delivery

- Evidence: no queue, no worker, no scheduler, no `setInterval` for delivery.
- Missing: transactional outbox + at-least-once delivery with dedupe, retry with
  backoff, DLQ; webhook signature/verification; push (FCM/APNs) and email/SMS
  providers for notifications.

## D.8 No file/media storage

- Evidence: image fields are `string` (`halls/types:142`, `dresses/types:189`,
  `accessories/types:79-80`); no upload code, no bucket config.
- Missing: object storage (S3-compatible), upload flow with pre-signed URLs,
  image validation/limits, virus scanning, CDN, per-provider quota, EXIF/PII
  stripping, and a moderation/publish state.

## D.9 No payment integration

- Evidence: `paymentProviderName` is a free-text label defaulting to
  `'إنستاباي InstaPay'`; no gateway SDK, no webhook handler, no reconciliation.
- Missing: PSP integration for deposits/installments, webhook ingestion with
  signature verification, idempotent settlement recording, refunds, payout/
  settlement ledger to providers, commission invoicing.

## D.10 No audit log persistence or compliance trail

- Evidence: `platformAuditService` writes to `localStorage`, i.e. the audited
  party can edit the audit log.
- Missing: append-only audit table (actor, action, entity, before/after, IP,
  request id), tamper evidence, retention policy.

## D.11 No observability

- Missing: structured logs, metrics (booking accept latency, webhook failures,
  commission totals), tracing, alerting, error tracking, on-call runbooks.

## D.12 No shared contract package / code sharing with Android

- Evidence: contracts import from `../../types` and `../../modules/*/types`;
  nothing is published or generated.
- Missing: a language-neutral contract artifact (OpenAPI + JSON Schema) that both
  TypeScript (Partner) and Kotlin (Android) generate/clients from, so the two
  clients cannot drift.

## D.13 No migration tooling and no lockfile

- Evidence: no `package-lock.json` in git (`.gitignore` does not exclude it, it
  is simply absent → `?? package-lock.json` after install); `npm install` fails
  on a clean tree without `--legacy-peer-deps`.
- Missing: committed lockfile, dependency policy, deterministic CI, and (once a
  DB exists) a migration framework with forward/rollback.

## D.14 What is *not* missing (avoid over-building)

Do **not** build: a second RBAC system (one exists), a second money module (one
exists), a second status machine (one exists), a second subscription model (one
exists), or a second entity set (one exists and is good). The integration should
**move** these, not re-create them. Every duplicate created here would be a
future reconciliation defect.
