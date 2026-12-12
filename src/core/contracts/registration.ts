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
 * It is also not `/auth/staff/login`: the screen that called that was reporting a
 * 401 as "the button does nothing".
 */

import type { BusinessType } from '../../types';

export interface ProviderSignupRequest {
  /** The trade name the customer sees. */
  providerName: string;
  /** The owner's full name; becomes the staff display name. */
  ownerName: string;
  email: string;
  phone: string;
  password: string;
  /** First business created under the provider. */
  businessName: string;
  businessType: BusinessType;
}

export interface ProviderSignupResult {
  providerId: string;
  /**
   * Empty: Core's reply carries the provider only. The tenant's business id is
   * not invented here — the screen signs in afterwards and reads the real one
   * from the session.
   */
  businessId: string;
}

/** Core's error name for "this email already has an account". */
export const ACCOUNT_EXISTS_CODE = 'ACCOUNT_EXISTS';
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
  if (err.status === 409 || err.serverCode === 'email_already_registered') {
    return ACCOUNT_EXISTS_MESSAGE_AR;
  }
  if (err.serverCode) return `${err.messageAr ?? 'تعذّر إنشاء الحساب.'} (${err.serverCode})`;
  if (err.messageAr?.trim()) return err.messageAr;
  if (err.status === 400) return 'بيانات التسجيل غير مكتملة أو غير صالحة. راجع الحقول وحاول مرة أخرى.';
  if (err.status === 422) return 'رفضت الخدمة بيانات التسجيل. راجع البريد والهاتف وكلمة المرور.';
  return 'تعذّر إنشاء الحساب. تحقّق من الاتصال ثم أعد المحاولة.';
}
