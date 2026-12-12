/**
 * Provider self-registration — the contract the sign-up screen sends to Core.
 *
 * Verified against Core's own route file (docs/core/reference/src/routes.mjs,
 * ~line 1533): **POST /providers**, body = the provider record plus
 * `ownerPassword`. The service splits it:
 *
 *     const { ownerPassword, ...rest } = body
 *     … hash(ownerPassword) … fn_register_provider(rest, hash)
 *
 * so the field name must be exactly `ownerPassword`, and the reply is
 * **201 `{ provider }` with no token**. Registration therefore creates an
 * account and hands the person to the sign-in screen; it never authenticates.
 *
 * The jsonb keys are fixed by fn_register_provider (schema-halls-v1.sql ~2232):
 *
 *   providerName                    required — btrim with no coalesce, so a blank
 *                                   or missing value fails the whole call
 *   legalName  phone  email         optional (email is lowercased server-side)
 *   city  address                   optional
 *   commercialRegistrationNumber    optional
 *   taxRegistrationNumber           optional
 *
 * There is no ownerName, businessName or businessType in the contract. Core
 * creates a **provider only** — no business, no branch, no listing — so the
 * screen must not promise one. Sending invented keys would not fail loudly; they
 * would simply be ignored, and the person would wonder where their business went.
 *
 * A trial subscription is created automatically (first plan with trial_days > 0,
 * today → today + trial_days). If no such plan exists Core answers YD043.
 *
 * It is also not `/auth/staff/login`: the screen that called that was reporting a
 * 401 as "the button does nothing".
 */

/**
 * Exactly the keys fn_register_provider reads, plus `ownerPassword`.
 *
 * No `ownerName`, `businessName` or `businessType`: they are not in the contract.
 */
export interface ProviderSignupRequest {
  /** Required. btrim without coalesce — blank fails the call. */
  providerName: string;
  /** Split off by routes.mjs and hashed before the function sees the payload. */
  password: string;

  legalName?: string;
  phone?: string;
  email?: string;
  city?: string;
  address?: string;
  commercialRegistrationNumber?: string;
  taxRegistrationNumber?: string;
}

export interface ProviderSignupResult {
  providerId: string;
}

/** Shown after a 201. Core created a provider — nothing else yet. */
export const SIGNUP_SUCCESS_MESSAGE_AR =
  'تم إنشاء حساب المزوّد — أكمل بيانات المنشأة من لوحة التحكم.';

/** Core's error name for "this email already has an account". */
export const ACCOUNT_EXISTS_CODE = 'ACCOUNT_EXISTS';
/** Core: no trial plan exists, so no subscription could be created. */
export const NO_TRIAL_PLAN_CODE = 'YD043';
export const NO_TRIAL_PLAN_MESSAGE_AR =
  'لا توجد خطة تجريبية مُعرَّفة على الخدمة، فلم يُنشأ اشتراك (YD043). ' +
  'تواصل مع مسؤول الخدمة لتفعيل خطة تجريبية ثم أعد المحاولة.';
export const ACCOUNT_EXISTS_MESSAGE_AR = 'الحساب موجود بالفعل. سجّل الدخول بهذا البريد بدلًا من إنشاء حساب جديد.';

/**
 * Turn a failure from the registration endpoint into something a person can act
 * on. Never swallows: every branch returns a sentence.
 *
 * `serverCode` is Core's verbatim code, so a 409 with an unknown body still
 * yields the account-exists sentence rather than a generic apology.
 */
export function describeSignupFailure(err: {
  status?: number;
  serverCode?: string;
  serverMessage?: string;
  messageAr?: string;
  code?: string;
}): string {
  // Core's own sentence wins over anything written here — for 409 most of all.
  // A conflict reason the client did not anticipate ("this CR number is already
  // registered") is more useful than a generic "account exists".
  const serverSaid = err.serverMessage?.trim();
  if (serverSaid) {
    const code = err.serverCode ? ` (${err.serverCode})` : '';
    return `${serverSaid}${code}`;
  }
  if (err.serverCode === NO_TRIAL_PLAN_CODE) return NO_TRIAL_PLAN_MESSAGE_AR;
  if (err.status === 409 || err.serverCode === 'email_already_registered') {
    return ACCOUNT_EXISTS_MESSAGE_AR;
  }
  if (err.serverCode) return `${err.messageAr ?? 'تعذّر إنشاء الحساب.'} (${err.serverCode})`;
  if (err.messageAr?.trim()) return err.messageAr;
  if (err.status === 400) return 'بيانات التسجيل غير مكتملة أو غير صالحة. راجع الحقول وحاول مرة أخرى.';
  if (err.status === 422) return 'رفضت الخدمة بيانات التسجيل. راجع البريد والهاتف وكلمة المرور.';
  return 'تعذّر إنشاء الحساب. تحقّق من الاتصال ثم أعد المحاولة.';
}
