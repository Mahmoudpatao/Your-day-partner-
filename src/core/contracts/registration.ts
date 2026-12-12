/**
 * Provider self-registration — the contract the sign-up screen sends to Core.
 *
 * Core creates the provider, the first business, the first branch, and the
 * owner's staff credentials in one transaction (`fn_register_provider`). It is
 * **not** a login call: registration must never reach `/auth/staff/login`, and
 * the screen that did so was reporting a 401 as "the button does nothing".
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
  businessId: string;
  /** Core's own sentence, if it sent one — surfaced before the generic copy. */
  status?: 'active' | 'pending';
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
  if (err.status === 409 || err.serverCode === 'email_already_registered') {
    return ACCOUNT_EXISTS_MESSAGE_AR;
  }
  // The server's own sentence, when it sent one, beats invented wording.
  if (err.serverMessage && err.serverMessage.trim()) {
    const code = err.serverCode ? ` (${err.serverCode})` : '';
    return `${err.serverMessage.trim()}${code}`;
  }
  if (err.serverCode) return `${err.messageAr ?? 'تعذّر إنشاء الحساب.'} (${err.serverCode})`;
  if (err.messageAr?.trim()) return err.messageAr;
  if (err.status === 400) return 'بيانات التسجيل غير مكتملة أو غير صالحة. راجع الحقول وحاول مرة أخرى.';
  if (err.status === 422) return 'رفضت الخدمة بيانات التسجيل. راجع البريد والهاتف وكلمة المرور.';
  return 'تعذّر إنشاء الحساب. تحقّق من الاتصال ثم أعد المحاولة.';
}
