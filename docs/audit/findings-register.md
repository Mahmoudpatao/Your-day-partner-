# Findings register

Severity: **C**ritical (blocks safe integration) · **H**igh · **M**edium · **L**ow.
Each finding cites the evidence observed at commit `3b2a588`.

| ID | Sev | Finding | Evidence | Impact | Phase |
|---|---|---|---|---|---|
| F-01 | C | Commission computed in **two** places; the second is arithmetic-duplicated and can silently diverge | `utils/money.ts` `computeBreakdown`; `core/gateway/LocalFakeCore.ts:763` fallback | Depending on path, commission may differ from the contracted 3%-of-gross | 1 |
| F-02 | C | VAT fallback hard-codes a **1.14** divisor instead of using provider rate | `LocalFakeCore.ts:758-759` | Wrong net/VAT for any provider with `taxRate != 14` or tax disabled | 1 |
| F-03 | C | "Core" is a **browser localStorage adapter**, not a backend; no network layer exists | `LocalFakeCore.ts:1` (`TEMPORARY STAND-IN`); grep: no `fetch`/`axios`/`env` in `src/` | No cross-client integration is possible until a real Core exists | 3 |
| F-04 | C | Authentication accepts **no credential**; identity is a localStorage pointer; any user can be assumed | `AuthContext.login(email)` ignores password; `Topbar.tsx:503-506` `switchUser`; `AuthView` prefills `password123` | Total account takeover; cannot expose any API to Android | 3 |
| F-05 | C | Multiple degenerate implementations in the Core adapter would pass a demo and fail production | `verifyCommercialCredentials` = length ≥ 4; `registerNewProvider` creates no user/subscription; `getNotifications(userId,isProvider)` ignores both args; `logout` stub; messaging/notification are same-browser | Fake verification, orphan providers, cross-user notification leakage | 3 |
| F-06 | C | **Single-tenant hard-wiring**: `getProviders()[0]` in 8 live paths (3 in Core adapters) **plus** the seeded provider literal `prov_egypt_1` hard-coded 336 times (86 in `storage.ts`) | `localCoreAdapter.ts:466,559,1319`; `accessoryStorage.ts:765`; `barberStorage.ts:516`; `flowerStorage.ts:594`; `makeupStorage.ts:692`; `grep -c prov_egypt_1` | Cross-provider data exposure — fatal for a multi-tenant SaaS. Literal ids also make seed/reset and multi-provider provisioning unsafe | 2 |
| F-07 | **C** | **Deposit policy has no single owner — three competing conventions coexist**: canonical 20% (`money.ts:90`), provider-configurable 25%/30% defaults (halls `HallModal.tsx:111`, seed `demoData.ts:70,115,160`, makeup, flowers `FlowerBookingModal.tsx:297`), and hardcoded 25% (cars `carStorage.ts:720`, DJ `djStorage.ts:402`, quotation `QuotationModal.tsx:89`) | measured: 20% ×67 sites, 30% ×55, 25% ×6 | Providers see different deposits for the same booking shape; invoices cannot be reconciled against a stated platform rule | 1 |
| F-08 | H | **Duplicate catalogue model**: canonical `Service`/`Product` unused in practice; module catalogues are the real data (`CatalogView` writes the canonical ones only) | only `CatalogView.tsx` uses `getServices/getProducts`; 18 module storage services hold real catalogues | Marketplace cannot be populated consistently; risk of publishing wrong price/photo | 5 |
| F-09 | H | **No payment integration**; `paymentProviderName` is a free-text label | grep: only literals `'إنستاباي InstaPay'`, no PSP SDK/webhook | Cannot take deposits online; commission cannot be settled | 8 |
| F-10 | H | RBAC enforced in UI; gateway permission check falls back to the seeded first user when unauthenticated | `LocalFakeCore.ts:74-75`, `enforcePermission` | Privilege escalation via direct service calls | 3 |
| F-11 | H | **Marketplace publication does not exist**; `marketplaceStatus` hard-coded `'connected'` | `localCoreAdapter.ts:595,624`; "publish" only appears in a comment | Providers cannot publish offerings; requirement 5 unmet | 5 |
| F-12 | H | `Employee` and `User` are unrelated collections; employees created in the UI can never log in | `EmployeesView.tsx:68`; no FK in types | Identity management incomplete; duplicate people records | 2 |
| F-13 | H | Client-fabricated session tokens are trusted | `verifySession` parses `tok_cust_<id>_<ts>` | Forgery of any identity | 3 |
| F-14 | M | Gemini/AI capability declared but never implemented; deterministic advisors presented as "AI" | `@google/genai` unused; `.env.example`, `metadata.json` declare the capability | Misleading capability claims; no server-side AI path | 9 |
| F-15 | M | Idempotency store is an **in-memory Map**; lost on reload, per-browser | `LocalFakeCore.ts` `idempotencyStore` | Duplicate bookings/payments after reload or across devices | 3 |
| F-16 | M | Audit log is client-writable and therefore non-trustworthy | `platformAuditService` → localStorage | No compliance trail; repudiation possible | 3 |
| F-17 | M | No file/media pipeline; image fields are strings | `halls/types:142`, `dresses/types:189`, `accessories/types:79-80` | Providers cannot upload own photos (requirement 4) | 5 |
| F-18 | M | No cross-client contract artifact; types are entangled with module internals and React-adjacent code | `contracts/booking.ts` imports 8 module types | Android and Partner will drift; hand-maintained DTOs | 0 |
| F-19 | M | Build is not reproducible from a clean clone: no lockfile; `npm install` fails on a peer conflict | `?? package-lock.json`; `vite@8.4.1` vs `esbuild@^0.25.0`; needs `--legacy-peer-deps` | CI unreliable; environment drift | 0 |
| F-20 | M | `Customer.providerId` models a customer as owned by a provider | `types/index.ts` `Customer` | A bride booking 9 providers needs 9 identities — violates "unified identity" and invites entity duplication | 2 |
| F-21 | L | Chat and notifications are same-browser simulations | `storage.sendMessage`, `addNotification` | Requirement 11 not genuinely met | 9 |
| F-22 | L | `express`/`dotenv` declared but unused; `clean` script deletes a non-existent `server.js` | `package.json` | Confusing intent; dead config | 0 |
| F-23 | L | Sector-comment inconsistency: `LocalFakeCore` header claims invariants that are only partly enforced (VAT divisor, duplicate commission) | `LocalFakeCore.ts:1-13` vs `758-763` | Documentation overstates guarantees | 1 |
| F-24 | L | Root-level 43 KB `test-cars-audit.ts` duplicates `scripts/cars-audit-test.ts` | repo root | Maintenance noise | 0 |

## What is *not* a finding (verified healthy — do not "fix")

These were checked and are genuinely sound; touching them would be a regression:

- **Money representation**: integer piastres, explicit conversions, no float
  accumulation in the canonical path (`money.ts`).
- **Booking convergence**: all 9 modules persist to one canonical `ydp_bookings`
  with typed sector facets — a good model; keep it.
- **Financial invariants**: negative/NaN/overpayment rejection and idempotent
  re-save are implemented and proven (`STORE-FIN-01..06`).
- **Idempotency semantics**: replay-returns-original and conflict-on-different-payload
  are correctly specified (`IDEM-01..04`).
- **Multi-vendor batch safety**: preflight validation commits zero bookings on
  failure (`MV-01..04`).
- **Public projection design**: `PublicServiceItem`/`PublicProductItem` already
  exclude `costPrice` — the "don't leak ERP margins" rule is already encoded.
- **SaaS subscription layer**: plans, entitlements, trial/grace/renewal, and a
  first-class `MarketplaceConnectionStatus`; independent of commission as required
  (30/30 audit).
- **Type safety**: `tsc --noEmit` clean; `vite build` succeeds; 2403 modules.
- **Module audits**: 18 scripts, all 0 failures.
- **The three-concern separation** (ERP-private / public projection / revenue)
  already exists conceptually in the code — the integration promotes it rather
  than inventing it.

## Business-rule compliance summary

| Rule | Status | Note |
|---|---|---|
| Partner is independent ERP SaaS | ✅ Honoured | 9 deep modules + subscription layer; preserve |
| Providers manage own business/content | ⚠️ Partial | ERP yes; Core-scoped ownership and uploads missing (F-06, F-17) |
| ERP subscription ≠ marketplace commission | ✅ Honoured | separate layers/tables; keep separate ledgers |
| Commission = 3% (300 bps) of **total invoice**, not deposit | ⚠️ Base correct, implementation duplicated | `money.ts` correct; `FakeCore.ts:763` must be removed (F-01) |
| Do not introduce another commission model | ❌ Currently violated in code | duplicate formula (F-01/F-02) |
| Preserve specialised modules | ✅ Honoured by this audit | no module internals touched |
| No duplicate canonical entities | ⚠️ Catalogue duplication | F-08 must be resolved by projection, not merge |

## Cross-session findings (Android audit cross-check, 2026-12-07)

A parallel audit of the Android repository (opened as PR #1 on
`Mahmoudpatao/Your-day`) reported findings that were cross-checked against this
repository. Results:

**Confirmed (no Partner change required):**

| Claim from Android audit | Partner-side verification | Verdict |
|---|---|---|
| Commission rate drifted to `0.02` in commit `7450483` (`platformCommissionRate`) | `grep -rn "0.02\|platformCommissionRate" src/` → **no match** outside unrelated demo quantities (`flowers/data/demoDataV2.ts:501`, `halls/data/demoDataV2.ts:403` are material waste factors, not money) | The `0.02` drift is **Android-only**. Partner has exactly one commission constant: 3% (`money.ts:97`) plus the duplicate float fallback (`FakeCore.ts:763`). Fixing BR-1 requires **no Partner change**; it unblocks the Android side. |
| Rule BR-1: commission = 3% of gross | `money.ts:97` `calculateCommission(grossPiastres, ratePercent = 3)`, integer piastres | **Already correct in Partner.** |

**Corrected (must not be implemented as stated):**

| Claim from Android audit | Correction from Partner evidence | Required action |
|---|---|---|
| BR-2: deposit is fixed at **20%**, so `HallPricingConfig.depositPercentage = 25` is "cancelled" | Partner does **not** implement deposit as a fixed rule. It models deposit as a **provider-configurable per-hall / per-service field** whose defaults are 25 or 30 (`hall.pricing.depositPercentage`, `HallModal.tsx:111`; seeds at 25 and 30), with 20% used only by the canonical `Money.calculateDeposit`. Enforcing a global 20% would **remove a working ERP feature** that providers use to set their own terms. | Resolve as a **two-tier policy** before Phase 1: (a) marketplace checkout uses the platform default (20%); (b) the provider's own invoice may use their configured rate within approved bounds. If a single global 20% is truly intended, it must be listed as a *feature removal* with provider notice — not presented as "already the rule". This is decision **D-5**. |

**New risk discovered by cross-check:**

| ID | Sev | Finding | Evidence | Impact |
|---|---|---|---|---|
| F-25 | H | **Schema divergence between clients**: the Android audit references a `HallPricingConfig` type for hall deposit configuration, but **no such type exists in Partner**. Partner carries the same concept as `hall.pricing.depositPercentage` inline on the `Hall` type. Two names, two shapes, one concept. | `grep -rn "HallPricingConfig" src/` → **no match**; `demoData.ts:70,115,160` `depositPercentage` on hall pricing | If Core adopts the Android shape, Partner's halls module silently loses its pricing config on migration — classic duplicate-entity failure the brief forbids. Must be reconciled into **one** canonical `HallPricing` shape before Phase 5. |
| F-26 | M | The Android audit found a deleted in-app ERP (**34,726 lines at commit `d22114e`**) built on `Double` money and its own enums. Its removal is correct, but its *schema* is being cited as a spec source for Core while Partner already holds the authoritative equivalents. | reported by Android audit; not verifiable from this repo | Two "spec sources" for the same schema. Core must treat **Partner's canonical types** (`src/types/index.ts`) as the reference, not the deleted Android ERP, or it will re-import `Double`-money and duplicate enums. |
