# Core HTTP Integration — Implementation Notes

**Status:** implemented on `arena/34d1d63c-your-day-partner`.
**Scope:** data layer only. No screen layout, styling, or copy was changed.

---

## 1. What was built

| File | Purpose |
|---|---|
| `src/core/http/errors.ts` | Error taxonomy: `CoreError`, `CoreNotImplementedError`, `CoreConfigError`, plus `CoreErrorCode` / `CoreErrorBehavior` |
| `src/core/http/errorCatalog.ts` | Server code → Arabic message + UI behaviour. **Only** source of user-facing copy. |
| `src/core/http/errorMapper.ts` | HTTP outcome / timeout / transport failure → one classified error |
| `src/core/http/config.ts` | Mode + base URL resolution, fail-fast validation |
| `src/core/http/sessionStore.ts` | In-memory token store (optional tab-scoped refresh persistence) |
| `src/core/http/CoreHttpClient.ts` | Transport: auth header, idempotency key, 15s timeout, single refresh + replay |
| `src/core/gateway/HttpCoreGateway.ts` | Second implementation of the 22-method `CoreGateway` |
| `src/core/index.ts` | Mode switch + `createCoreRuntime()` factory |
| `src/core/http/CoreHttpClient.test.ts` | 27 tests (9 mandated scenarios + gateway/session coverage) |
| `src/core/http/config.test.ts` | 7 tests guarding the env-injection failure mode |

Modified (minimal):

| File | Change |
|---|---|
| `src/context/AuthContext.tsx` | `login` → `Promise<boolean>`; Core session injected in http mode; `hasPermission` reads Core's list |
| `src/components/views/AuthView.tsx` | `await login(...)`, passes password, renders catalog message. **No layout change.** |
| `src/components/views/{Bookings,Invoices}View.tsx` | Import `coreGateway` from `../../core` instead of the file that hard-exported `LocalFakeCore` |
| `package.json` | `test`, `test:watch` scripts; `vitest` dev dependency |
| `.env.example` | `VITE_CORE_MODE`, `VITE_CORE_BASE_URL` documented |

---

## 2. Route mapping (16 implemented)

| Gateway method | Core route |
|---|---|
| `getCurrentSession` | `GET /auth/session` |
| `checkPermission` | *(none — reads `session.user.permissions`)* |
| `getOrders` | `GET /bookings` |
| `getOrderById` | `GET /bookings/{id}` |
| `createBooking` | `POST /bookings` |
| `acceptOrder` | `POST /bookings/{id}/accept` |
| `rejectOrder` | `POST /bookings/{id}/reject` |
| `cancelOrder` | `POST /bookings/{id}/cancel` |
| `completeOrder` | `POST /bookings/{id}/complete` |
| `recordCashReceived` | `POST /payments/manual` |
| `checkAvailability` | `POST /availability/query` |
| `requestResourceBlock` | `POST /blocks` |
| `calculateOrderPricing` | `POST /basket/price-preview` |
| `issueInvoice` | `POST /invoices` |
| `getInvoiceById` | `GET /invoices/{id}` |
| `recordManualPayment` | `POST /payments/manual` |

Six methods throw `CoreNotImplementedError` and issue **no** request:
`getInvoices`, `getPayments`, `getCustomerProjection`, `getPrivateCustomers`,
`getPrivateCustomerById`, `savePrivateCustomer`.

---

## 3. Decisions taken where the spec conflicted with the codebase

### 3.1 `errorCatalog` / `errorMapper` did not exist

The spec said "use the existing `errorCatalog`/`errorMapper`". Neither symbol
existed anywhere in `src/`. They were **created**, not assumed. If the intent
was to reuse something from Core's repository, that code is not present here and
the API would need reconciling.

### 3.2 `calculateOrderPricing` cannot be HTTP-backed as declared

`CoreGateway.calculateOrderPricing` is **synchronous** (`): MoneyBreakdown`), but
the spec maps it to `POST /basket/price-preview`, which is asynchronous. A
synchronous method cannot return a network result.

Resolution chosen — **no local money math, no silent stale pricing**:

1. Start the authoritative request in the background.
2. Cache the response per input tuple.
3. Return the cached Core-computed breakdown when available.
4. On a cache miss, return an explicitly **zeroed** breakdown (never a locally
   computed price), and the next call with identical inputs returns Core's
   value.

Rationale: returning locally derived money would violate "no simulating Core
data locally" and would risk mispricing. Returning zeros is honest — no consumer
can mistake it for a real price.

**Impact today: none.** Verified: no file calls `calculateOrderPricing`
(`grep -rn "calculateOrderPricing" src/` returns only its two declarations).

**Recommended follow-up:** change the contract to
`Promise<MoneyBreakdown>` in a separate, reviewed change. That is a breaking
signature change, therefore not bundled into this integration.

### 3.3 Three different `coreGateway` imports

`BookingsView` and `InvoicesView` imported the gateway directly from
`LocalFakeCore.ts`, while `PaymentsView` imported it from `src/core`. That
hard-wire would have bypassed the mode switch and kept two screens on fake data
in http mode. All three now import from `src/core`.

### 3.4 Local storage of PII is intentionally unchanged

Screens such as `CustomersView`, `MessagesView`, `EmployeesView` still read the
local store. Moving them is out of scope ("data layer only, no screen changes")
and they are **not** presented as Core data. In http mode only
session/orders/invoices/payments/availability flow through Core.

### 3.5 Session storage default

Tokens are held **in memory**. An optional tab-scoped `sessionStorage` refresh
token exists but is off by default. `localStorage` is never used for tokens.
Consequence: a page reload requires a fresh login. This is the conservative
default; enabling persistence is a one-line constructor option.

---

## 4. Two real defects found and fixed during implementation

### 4.1 Vite would have silently ignored the configuration

First implementation read env vars dynamically:

```ts
const env = (import.meta as any).env;
const v = env[key];            // ← never replaced
```

Vite replaces `import.meta.env.NAME` by **literal text substitution**. With any
indirection the expression survives into the bundle as a runtime property read
and yields `undefined`. Verified in the built artifact:

```
grep -c "localhost:8090" dist/assets/*.js   → 0     (before fix)
grep -c "VITE_CORE_BASE_URL" dist/assets/*.js → 1   (name leaked as a string)
```

The failure would have been **silent and dangerous**: a configured http
deployment would boot in local mode and show fabricated data. Fixed by writing
the property access literally inside a `try` block, and covered by
`config.test.ts`. Re-verified:

```
grep -c "localhost:8090" dist/assets/*.js   → 1     (after fix)
```

### 4.2 A failed login reported "session expired"

The 401 handler ran before considering *which* request failed, so
`POST /auth/staff/login` returning `401 invalid_credentials` produced
«انتهت الجلسة» — telling a user with a wrong password to sign in again, which
they had just done. It also attempted a refresh on an unauthenticated request.

Fixed: a 401 on a `skipAuth` request is now mapped through the catalog
(`AUTH_INVALID_CREDENTIALS`, generic copy that does not reveal whether the
account exists or is suspended). Covered by a regression test.

---

## 5. Security invariants verified

| Requirement | Status | Evidence |
|---|---|---|
| Password never compared client-side in http mode | ✅ | `AuthContext.login` has no comparison; forwards to Core |
| Password never stored | ✅ | Only a function parameter; not in state, not in the session store |
| Password never logged | ✅ | `grep -rn "console\." src/core/http/` → no matches |
| Password never in URL | ✅ | Sent in JSON body; asserted by test |
| No token in `localStorage` | ✅ | `SessionStore` uses memory (+ optional `sessionStorage` refresh only) |
| Permissions never inferred | ✅ | `checkPermission` reads Core's array; no `ROLE_PERMISSIONS` fallback in http mode |
| Raw server text never rendered | ✅ | Mapper discards `messageEn`; catalog is the only copy source |
| No fake success without a Core response | ✅ | Every method awaits a real response; 6 unimplemented methods throw |
| No local fallback that masks a Core failure | ✅ | Transport errors surface as classified errors, never local reads |

---

## 6. Verification performed

```
tsc --noEmit                    0 errors
vitest run                      34/34 tests passing
vite build (local)              success
vite build (http)               success — base URL correctly inlined
existing audits (12 suites)     all passing, 0 failures
                                (core 54/54, deep 40/40, cross-module 59/59,
                                 subscription 30/30, 8 module V2 suites)
```

The existing audit suite passing unchanged is the evidence that **local mode
behaviour did not change**.

### What could NOT be verified

The real Core service was **not reachable**: `Mahmoudpatao/Your-day` returns
`403` for this sandbox, so `git clone … && node tools/dev-console.mjs` cannot be
run here. End-to-end validation was therefore performed against a
specification-faithful stub (18/18 checks: login → session → orders →
accept(204→null) → invoice → payment → availability → not-implemented →
credential failure → idempotency-key on every mutating POST).

**This means the wire format is verified against the spec, not against the live
service.** First run against real Core should confirm:
`POST /auth/staff/login` response shape, `GET /auth/session` shape, and whether
Core expects `amountMinor` vs `amount` on `/payments/manual`.

---

## 7. Open questions for the Core team

1. **`/auth/session` response shape** — flat `{ user }` or `{ session: { … } }`?
   Both are accepted defensively; confirm which is canonical.
2. **`/payments/manual` field naming** — the gateway sends `amountMinor` (integer
   piastres) per the `MoneyBreakdown` convention, plus `collectionChannel`. Confirm.
3. **`/bookings` pagination** — the contract returns `Booking[]`. Large tenants
   will need cursors; not implemented because no contract exists.
4. **`getInvoices` / `getPayments`** — when Core adds list endpoints, the six
   `CoreNotImplementedError` sites are the only places to change.
5. **CORS** — Core must allow `http://localhost:3000` in development; the client
   never works around CORS.
