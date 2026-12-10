# I. Security and authentication strategy

## I.0 The starting position (measured, not assumed)

Security defects present today, in the order they would be exploited:

| # | Defect | Evidence | Severity |
|---|---|---|---|
| S-01 | Login accepts **no credential**: any seeded email logs in | `AuthContext.login(email: string)` ignores password; `AuthView` pre-fills `password123` | Critical |
| S-02 | **Identity switching** from the topbar for any role | `Topbar.tsx:503-506` → `switchUser(u.id)` | Critical |
| S-03 | Client-fabricated **session tokens** are trusted | `verifySession` parses `tok_cust_<id>_<ts>` and trusts the embedded id | Critical |
| S-04 | **Tenant bypass**: any lookup can return the first provider, and the seeded provider id is hard-coded throughout | `getProviders()[0]` ×8 (incl. `localCoreAdapter.ts:466,559,1319`); `prov_egypt_1` ×336 (`storage.ts` ×86) | Critical |
| S-05 | **RBAC is UI-only**; gateway check falls back to seeded user | `LocalFakeCore.ts:74-75`; `enforcePermission` resolves `getUsers()[0]` | High |
| S-06 | **Audit log is client-writable** | `platformAuditService` → localStorage | High |
| S-07 | **CR/TRN verification** is a string-length check | `verifyCommercialCredentials` (`cr.trim().length >= 4`) | High |
| S-08 | **PII in plaintext localStorage** incl. national IDs, salaries | `Customer.nationalId`, `Employee.salary`, `PrivateCustomer.nationalId` | High |
| S-09 | No transport/auth boundary at all (no server exists) | zero network code | High |
| S-10 | Password field collected but never validated or stored hashed (nothing stored) | `AuthView` | Medium (no secrets to breach yet — but shapes future design) |

Note the nuance: because there is no backend, many of these are **not exploitable
in a real deployment yet** (there is nothing to breach). Their danger is that
they establish patterns that would become vulnerabilities the moment a backend
is bolted on. **They must be replaced, not wrapped.**

## I.1 Identity model (three principal types, one issuer)

```
Core is the single OIDC-style issuer.
Principals:
  1. customer        — phone + OTP (no password). Scope: own basket, own orders,
                       own wedding, own threads, public catalogue.
  2. provider_staff  — email/phone + password (or SSO later) + optional TOTP.
                       Scope: derived from role + provider/business/branch grants.
  3. platform_admin  — email + password + MFA mandatory.
                       Scope: platform permissions, read-mostly, all actions audited.
```

This matches `CoreUnifiedProfile` in `contracts/auth.ts` almost exactly; the
union is already the right shape. What changes: it is issued and verified by
Core, never by the client.

**Rules:**
- One phone number = one `customer_account`. One email or phone = one staff
  account. No shared accounts; platform admins are individually named.
- Staff of a provider are `account` rows with grants, not a separate table — the
  current `User` type becomes `account` + `role_grant[]`.
- `Employee` (HR) gains an optional `user_id` so the current orphan duplication
  (UI creates employees who can never log in) is fixed. Not every employee needs
  a login; those who do are explicitly linked.

## I.2 Token strategy

| Token | Lifetime | Storage (client) | Notes |
|---|---|---|---|
| Access JWT | 10–15 min | memory (best) or platform secure storage | claims: `sub, typ(customer/staff/admin), pid(provider), bid(business), brid(branch), roles[], scopes[], sid, iat, exp, jti` |
| Refresh token | 7–30 d, rotating | Android: Keystore/EncryptedSharedPreferences; Web: `HttpOnly; Secure; SameSite=Lax` cookie | one-time use; reuse ⇒ revoke whole family (theft detection) |
| Session record | server | Core DB `session` | allows immediate revocation, device list, force-logout (already a platform permission: `platform.users.force_logout`) |

JWT rules:
- Signed `RS256`/`ES256` with rotating keys (`kid`), short TTL, `aud` per client
  (`yourday-android`, `yourday-partner`), `iss` = Core.
- Never embed permissions that can drift; embed `roles` and resolve the effective
  permission set server-side per request (cheap, cached by `sid`).
- Never put PII (phone, name, national id) in the JWT payload.
- **Android:** must use OAuth2 Authorization Code + PKCE with the system browser
  (Custom Tabs / AppAuth), **never** an embedded WebView. OTP flow issues the same
  token pair.
- **Partner (web):** SPA does **not** hold refresh tokens in localStorage.
  Preferred: BFF pattern — a small server-side session cookie handler that talks
  to Core and keeps tokens server-side. If a BFF is rejected, then
  `HttpOnly` refresh cookie + in-memory access token, and rotate on every use.
  **The current pattern (`ydp_current_user_id` in localStorage as the identity)
  must not survive.**

## I.3 Authorization model

Two layers, both server-side:

1. **Coarse (route-level):** principal type must be allowed for the endpoint
   (e.g. customer cannot call `/v1/orders/{id}/accept`).
2. **Fine (resource-level):** policy over the existing ~200-permission catalogue
   (`PermissionAction` + `ROLE_PERMISSIONS`), evaluated against the *target
   resource's* tenant:
   ```
   allow if  principal.typ == 'platform_admin' && has(platform.*)
        else principal.pid == resource.provider_id
             && principal has required permission for resource business/branch
             && (no branch restriction || resource.branch_id ∈ grants)
   ```

**Anti-enumeration:** unauthorised access to an existing resource returns `403`
with a generic body only when the principal legitimately knows the resource
exists; otherwise `404`. Tenant mismatch always yields `403 TENANT_MISMATCH` where
existence is already known to the caller (list endpoints never leak across
tenants — they filter by the token's tenant, they do not "try and fail").

**Impersonation** (`platform.impersonation.execute` exists in the permission
list): implement as a distinct, short-lived, clearly-labelled token with
`act: {sub: adminId}` claim, mandatory reason, full audit, and a banner in the
UI. Never as "log in as user".

## I.4 Data protection

| Data | Classification | Handling |
|---|---|---|
| Customer phone, name | PII | encrypted at rest (DB/KMS), masked in all provider projections until accept (`AppCustomerOrderProjection`), never in logs |
| National ID | Sensitive PII | encrypt + restrict to roles that need it (`accountant`/`owner`), never exposed to other providers, never in Android API responses |
| Employee salary | Confidential | ERP-only table, `manage_employees`+`view_reports` only, excluded from any marketplace projection |
| CR/TRN, tax IDs | Business confidential | visible to the owning provider + platform finance roles only |
| Media | Public-by-publication | strip EXIF/GPS, validate MIME by content (not extension), size/quota limits, virus scan, moderation state before publication |
| Payment data | PCI scope | **never store card data**; PSP-hosted fields/tokens only; store only PSP references |
| Audit logs | Integrity-critical | append-only, separate write credential, no client access |
| Backups | Confidential | encrypted, restore-tested, documented RPO/RTO |

**Storage:** Partner must stop persisting shared-domain PII in `localStorage`
(S-08). After migration, the ERP keeps only ERP-private data locally; caching of
API responses must redact sensitive fields and expire.

## I.5 Transport and platform hardening

- HTTPS/TLS only, HSTS, no mixed content; certificate pinning on Android.
- CORS allow-list per environment; Partner origin and no wildcard with credentials.
- CSP for the web app (no `unsafe-eval`), `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy`, frame-ancestors restriction.
- Rate limiting per IP **and** per principal; stricter on auth (OTP send/resend,
  login attempts) and payment endpoints; exponential lockout.
- OTP: 6 digits, 5-minute TTL, max 5 attempts, hashed at rest, single use,
  per-phone and per-IP throttles, generic responses to prevent account
  enumeration (`"if this number is registered, a code was sent"`).
- Secrets: environment/secret manager only; no key in the SPA bundle; the
  currently declared `GEMINI_API_KEY` capability must be server-side only if used
  (today it is unused — F-14).
- Input validation: schema validation at the edge for every payload (the
  TypeScript types are compile-time only and vanish at runtime — this is a
  current gap because everything runs in one trusted process).
- Dependency integrity: commit a lockfile, enable audit/SBOM, pin majors, and fix
  the `vite`/`esbuild` peer conflict so `npm ci` is reproducible (F-19).

## I.6 Integrity, idempotency, audit — the three mandatory controls

1. **Integrity**
   - Money: integer minor units end-to-end; `CHECK` constraints
     (`total_minor >= 0`, `paid_minor <= total_minor`, `deposit_minor <= total_minor`);
     commission computed by exactly one function; invoice immutability after issue
     (corrections via credit note, never edit).
   - Availability: DB uniqueness/exclusion constraints so a double sale is
     impossible even under race; the in-memory checks become UX pre-flight only.
   - Referential integrity: FKs for every `provider/business/branch/customer/
     order/invoice/payment` relationship; no orphan employees (add `user_id`).
2. **Idempotency**
   - Every mutating endpoint **requires** `Idempotency-Key`; missing ⇒ `400`.
   - Persist `(key, endpoint, actor, request_hash)` unique; replay with identical
     hash ⇒ return stored response; replay with different hash ⇒
     `409 IDEMPOTENCY_CONFLICT` (matches the intent already proven by `IDEM-01..04`).
   - Webhooks dedupe by PSP event id. Outbox consumers dedupe by event id.
   - Retention: keys expiring after 24–72 h with a documented policy.
3. **Audit**
   - Every state change writes `audit_event` in the same transaction
     (actor, actor_type, action, entity, entity_id, before/after diff, ip,
     request_id, at). Append-only, no update/delete API.
   - Specifically audited: order transitions, invoice issue/void, payment record,
     commission accrual/settlement, publication changes, marketplace opt-in,
     permission/grant changes, impersonation, payout, export of PII.
   - Retention and legal export per Egyptian data-protection expectations; the
     client-side "audit log" (`platformAuditService`) is retained only as a UI
     mirror of server data.

## I.7 Threat model (abbreviated STRIDE) and required controls

| Threat | Example in this system | Control |
|---|---|---|
| Spoofing | client-crafted `tok_cust_*` | Core-issued signed tokens; `verifySession` deleted from client |
| Tampering | ERP edits its own audit log | append-only server audit; separate credential |
| Repudiation | provider denies rejecting a booking | signed status history + audit with actor |
| Information disclosure | provider sees full customer phone pre-accept; one provider sees another's bookings | projection masking; token-derived tenant scoping; PII redaction in logs |
| Denial of service | OTP flooding, booking spam | rate limits, holds with TTL, per-customer active-request caps |
| Elevation of privilege | `switchUser`, UI-only RBAC | server RBAC both layers, impersonation as audited act |
| Business-logic abuse | double-book a hall; commission evasion by marking MARKETPLACE as PRIVATE | DB locks; `source` set by server based on origin channel, never by client; commission ledger on invoice |

**`AWAITING-ANDROID-CONFIRMATION`:** Android's current token storage, OTP
provider, certificate-pinning posture, and whether it currently caches PII
unencrypted.

## I.8 Security acceptance criteria (Phase gates)

No phase is "done" until these are demonstrably true:

1. No code path can authenticate by id/email lookup alone.
2. No endpoint returns data from a provider other than the token's, proven by an
   automated cross-tenant test suite (the repo's adversarial-audit tradition is
   the right model — extend `scripts/` into CI).
3. No client computes money or commission.
4. Every mutating endpoint fails closed without an idempotency key.
5. Every status transition and financial event appears in the audit log.
6. Secrets absent from bundles (automated scan).
7. `npm ci` reproduces the build from a clean clone.
EOF
