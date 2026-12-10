/**
 * Your Day Core — Error Catalog
 *
 * NOTE: the integration specification referenced an existing `errorCatalog`
 * and `errorMapper`. Neither existed in this repository, so they are
 * introduced here as the canonical, single place where a Core failure becomes
 * a user-facing Arabic message and a UI behaviour.
 *
 * Rule: **server-supplied text is never rendered.** Messages below are the only
 * source of user-facing copy. The server's `code` is used only to select an
 * entry, never to build text. This prevents reflected content, internal detail
 * leakage, and English strings surfacing in an Arabic UI.
 */

import type { CoreErrorCode, CoreErrorBehavior } from './errors';

export interface CatalogEntry {
  code: CoreErrorCode;
  behavior: CoreErrorBehavior;
  messageAr: string;
  retryable: boolean;
}

/** Fallback used when the server returns a code we do not know. */
export const UNKNOWN_ERROR_ENTRY: CatalogEntry = {
  code: 'SERVER_ERROR',
  behavior: 'retry_same_key',
  messageAr: 'حدث خطأ غير متوقع في الخدمة. يمكنك المحاولة مرة أخرى.',
  retryable: true,
};

/**
 * Keyed by the server's machine code. Several aliases are listed per entry
 * because Core's spec uses snake_case for some codes and UPPER_SNAKE for
 * others; matching is done case-insensitively after normalisation.
 */
const CATALOG: Record<string, CatalogEntry> = {
  // ---- Authentication -------------------------------------------------
  invalid_credentials: {
    code: 'AUTH_INVALID_CREDENTIALS',
    behavior: 'inline_field',
    // Deliberately generic: does not reveal whether the identifier exists
    // or whether the account is suspended. Forbidden by spec to distinguish.
    messageAr: 'بيانات الدخول غير صحيحة.',
    retryable: false,
  },
  unauthorized: {
    code: 'AUTH_SESSION_EXPIRED',
    behavior: 'reauth',
    messageAr: 'انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.',
    retryable: false,
  },
  token_expired: {
    code: 'AUTH_SESSION_EXPIRED',
    behavior: 'reauth',
    messageAr: 'انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.',
    retryable: false,
  },
  account_locked: {
    code: 'ACCOUNT_LOCKED',
    behavior: 'inline_field',
    messageAr: 'تم قفل الحساب مؤقتًا بسبب محاولات دخول فاشلة متكررة. حاول لاحقًا.',
    retryable: false,
  },
  forbidden: {
    code: 'FORBIDDEN',
    behavior: 'inline_field',
    messageAr: 'لا تملك صلاحية تنفيذ هذه العملية.',
    retryable: false,
  },
  tenant_mismatch: {
    code: 'FORBIDDEN',
    behavior: 'inline_field',
    messageAr: 'هذه البيانات لا تخص منشأتك.',
    retryable: false,
  },

  // ---- Resources ------------------------------------------------------
  not_found: {
    code: 'NOT_FOUND',
    behavior: 'inline_field',
    messageAr: 'العنصر المطلوب غير موجود.',
    retryable: false,
  },
  validation_failed: {
    code: 'VALIDATION_FAILED',
    behavior: 'inline_field',
    messageAr: 'بيانات غير صحيحة. يرجى مراجعة الحقول المطلوبة.',
    retryable: false,
  },

  // ---- Domain conflicts ----------------------------------------------
  slot_taken: {
    code: 'SLOT_CONFLICT',
    behavior: 'reload_availability',
    messageAr: 'هذا الموعد لم يعد متاحًا. تم تحديث الإتاحة، يرجى اختيار موعد آخر.',
    retryable: false,
  },
  availability_conflict: {
    code: 'SLOT_CONFLICT',
    behavior: 'reload_availability',
    messageAr: 'يوجد تعارض في الموعد. تم تحديث الإتاحة، يرجى اختيار موعد آخر.',
    retryable: false,
  },
  idempotency_conflict: {
    code: 'IDEMPOTENCY_CONFLICT',
    behavior: 'inline_field',
    messageAr: 'تم إرسال هذا الطلب سابقًا ببيانات مختلفة. يرجى إعادة تحميل الصفحة والمحاولة.',
    retryable: false,
  },
  state_transition_invalid: {
    code: 'VALIDATION_FAILED',
    behavior: 'inline_field',
    messageAr: 'لا يمكن تنفيذ هذا الإجراء على الحالة الحالية للحجز.',
    retryable: false,
  },

  // ---- Infrastructure --------------------------------------------------
  rate_limited: {
    code: 'RATE_LIMITED',
    behavior: 'retry_same_key',
    messageAr: 'عدد المحاولات كبير. يرجى الانتظار قليلًا ثم المحاولة.',
    retryable: true,
  },
  internal_error: {
    code: 'SERVER_ERROR',
    behavior: 'retry_same_key',
    messageAr: 'حدث خطأ في الخدمة. يمكنك المحاولة مرة أخرى.',
    retryable: true,
  },
};

/** Normalise a server code for lookup: lowercase, collapse separators. */
function normalise(raw: string): string {
  return raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

export const errorCatalog = {
  /** Resolve a server machine-code to a catalog entry (never throws). */
  lookup(serverCode?: string | null): CatalogEntry | null {
    if (!serverCode) return null;
    const key = normalise(serverCode);
    if (CATALOG[key]) return CATALOG[key];
    // Try the UPPER_SNAKE form mapped to our snake_case table
    const snake = key.replace(/_/g, '_');
    return CATALOG[snake] ?? null;
  },

  /** All known server codes — used by tests to assert coverage. */
  knownCodes(): string[] {
    return Object.keys(CATALOG);
  },
};
