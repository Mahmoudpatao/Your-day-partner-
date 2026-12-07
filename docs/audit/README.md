# Your Day Ecosystem — Integration Architecture Audit

**Status:** Audit only. No source code, schema, migration, or infrastructure was modified.
**Branch:** `arena/34d1d63c-your-day-partner` (from `3b2a588`)
**Date:** 2026-12-07
**Auditor role:** Senior Software Architect / Integration Engineer

---

## 1. Scope and evidence base

Everything in this audit is derived from the actual repository contents of
`Mahmoudpatao/Your-day-partner-`, plus execution of the repository's own
scripts. Every claim is traceable to a file, a symbol, or a command that was
actually run.

**Commands executed (read-only, no source mutation):**

| Check | Command | Result |
|---|---|---|
| TypeScript strict check | `tsc --noEmit` | **0 errors** |
| Production bundle | `vite build` | **Success** (2,403 modules, 3.5 MB JS) |
| Core integration audit | `tsx scripts/audit_core_integration_layer.ts` | **54 / 54 passed** |
| Module audits (18 scripts) | `tsx scripts/audit_*.ts`, `deep_audit_suite.ts` | All reported **0 failures** |

**Dependency note:** `npm install` fails on a clean tree with a genuine peer
conflict (`vite@8.4.1` needs `esbuild@^0.27||^0.28`, project pins
`esbuild@^0.25.0`). Installation only succeeds with `--legacy-peer-deps`.
No lockfile is committed. This is a **reproducibility risk (F-19)**, not a
runtime failure — but it means "it builds" is not currently reproducible from
a clean clone without tribal knowledge.

---

## 2. Headline finding

The repository already contains a **deliberate, well-designed integration
seam** (`src/core/`) that models exactly the architecture the objective asks
for: a canonical entity set, ten domain contracts, a gateway interface with
idempotency, and a marketplace/private order distinction with a 3% commission
rule. It passes its own 54-assertion contract audit.

**But the seam is not yet an implementation boundary.** Concretely:

1. The "Core" is a **browser `localStorage` adapter**, not a backend. It runs
   in the same JS heap as the ERP UI. `src/core/gateway/LocalFakeCore.ts` line 1
   literally reads `// TEMPORARY STAND-IN FOR YOUR DAY CORE - delete when the real API exists`.
2. **Only 2 of 17 screens** consume the gateway (`BookingsView`, `InvoicesView`).
   The other 15, and all 9 provider modules, call `storage.*` and per-module
   `localStorage` services directly.
3. There is **zero network code** in the entire `src/` tree: no `fetch`,
   `axios`, `XMLHttpRequest`, `WebSocket`, no `import.meta.env`/`process.env`
   reads, no server file. The app is a fully client-side SPA.
4. The system is **hard-wired to a single tenant**: the `getProviders()[0]`
   shortcut appears in 8 live code paths including the Core adapters, and the
   literal provider id `prov_egypt_1` is embedded in 336 places (86 of them in
   `services/storage.ts`).
5. **Authentication is cosmetic**: login resolves an email against
   `localStorage` with no credential check (`AuthContext.login(email)` ignores
   the password). A user-switcher menu in the topbar lets anyone assume any
   user's identity.

So: the **contracts are reusable architecture**; the **Core is not yet
infrastructure**; the **ERP is not yet multi-tenant**; the **Android side is
not verifiable from here**.

---

## 3. The blocking limitation: Your Day Android is not accessible

The objective requires auditing two repositories. Only one is reachable:

```
gh repo list              → Mahmoudpatao/Your-day-partner- (private), Mahmoudpatao (profile)
gh api repos/.../Your-day → 403 "Resource not accessible by integration"
git clone .../Your-day.git → 403 (remote exists, Arena GitHub App not installed on it)
```

The Android repository **exists** (GitHub returns 403 for a missing repo vs.
404 for the ones that do not exist), but the Arena GitHub App is installed only
on `Your-day-partner-`. Therefore:

- Section **A** (Android architecture) is reported as **BLOCKED**, not invented.
- Sections **F, G, H, I, K** contain the Android-facing half **as provider-side
  obligations and contracts to be satisfied**, explicitly labelled
  `AWAITING-ANDROID-CONFIRMATION`.
- **No claim is made** about the Android app's stack, database, auth, or
  feature completeness.

To lift this: grant the Arena GitHub App access to `Mahmoudpatao/Your-day`
(Settings → GitHub Apps → Arena → Repository access), then the Android half of
this audit can be completed against real code.

---

## 4. Document map

| File | Covers |
|---|---|
| [`A-B-current-state.md`](./A-B-current-state.md) | **A.** Android status (blocked) · **B.** Partner architecture in full |
| [`C-D-reuse-and-gaps.md`](./C-D-reuse-and-gaps.md) | **C.** What is genuinely reusable · **D.** Missing infrastructure |
| [`E-F-core-architecture-and-flows.md`](./E-F-core-architecture-and-flows.md) | **E.** Recommended Core architecture · **F.** Exact data flows |
| [`G-H-contracts-and-sync.md`](./G-H-contracts-and-sync.md) | **G.** API contracts + shared entities · **H.** Synchronization strategy |
| [`I-security-auth.md`](./I-security-auth.md) | **I.** Security and authentication strategy |
| [`J-K-roadmap-and-impact.md`](./J-K-roadmap-and-impact.md) | **J.** Phased roadmap, dependencies, risks · **K.** Files to modify and why |
| [`findings-register.md`](./findings-register.md) | Severity-ranked defect register with evidence |

---

## 5. Business rules as recorded (and where the code violates them)

| Rule stated by the business | Code reality | Verdict |
|---|---|---|
| Partner is an independent ERP SaaS, not merely a marketplace dashboard | 9 fully-built sector modules, inventory, HR, procurement, production, P&L-style reporting, SaaS subscription + trial layer | **Honoured.** Preserve it. |
| Providers manage their own businesses and upload own content | Single-tenant seed data; no per-provider content isolation in the Core path | **Partially.** ERP-scoped yes, Core-scoped no. |
| ERP subscription and marketplace commission are separate revenue models | `BusinessSubscription` layer is independent of `pricingBreakdown.commissionMinor` | **Honoured** in the model. |
| Commission fixed at **3% / 300 bps of total vendor invoice**, not deposit/installment | `Money.calculateCommission(grossPiastres, 3)` — 3% of **gross**, and `Money.toPiastres` is integer-arithmetic. Correct base. | **Base is correct**, but see drift below. |
| Do not introduce a different commission model | A **second** commission formula exists and disagrees during normalization | **Violated — F-01/F-02.** |
| Preserve specialised provider modules | Untouched by this audit | **Honoured.** |
| No duplicate entities where a canonical one exists | Canonical `Service`/`Product` effectively unused; modules keep their own catalogs; module bookings persist into canonical `Booking` (good) but catalogue does not | **Partially violated — F-08.** |

**The commission drift, precisely.** Two code paths compute commission for the
same order shape:

- `Money.computeBreakdown` → `Math.round(gross * 0.03)` — used on creation
  (`LocalFakeCore.ts:187`) and correct.
- `normalizeBookingEntity` fallback → `Math.round(gross * 0.03)` computed from
  a **float**, and the surrounding VAT uses a hard-coded `1.14` divisor
  (`LocalFakeCore.ts:758-763`).

These agree numerically today, but the second path is (a) duplicated business
logic, (b) float-based, and (c) silently overrides a stored breakdown when
`pricingBreakdown` is absent. When the commission rate, VAT rate, or rounding
policy changes, the two paths diverge with no error raised. Because it is
computed from *gross* rather than *deposit*, the **base is contract-compliant**;
the defect is **single-source-of-truth**, not the percentage.

---

## 6. What this audit recommends first

Do **not** start by writing a backend. Start by making the existing seam
authoritative, because that is the cheapest irreversible-defect prevention:

1. **F-01/F-02** — collapse commission + VAT to one integer function in Core.
2. **F-06** — delete the `getProviders()[0]` tenant shortcut from all Core paths.
3. **F-04** — replace the identity model before any external client authenticates.

Everything else (Core service, Android integration, marketplace intake) is
sequenced in the roadmap and depends on those three.

---

## 7. Review gate

Per instruction, **implementation has not started**. Approval of this assessment
is required before Phase 0 work begins. The roadmap in
[`J-K-roadmap-and-impact.md`](./J-K-roadmap-and-impact.md) is written so that
each phase is independently reviewable and reversible.
