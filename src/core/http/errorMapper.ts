/**
 * Your Day Core — Error Mapper
 *
 * Turns an HTTP outcome (status + parsed body) or a transport failure into
 * exactly one `CoreError`. Introduced here because the specification
 * referenced an existing mapper that did not exist in this repository.
 *
 * Deliberately pure and side-effect free so it can be unit-tested without a
 * network. It never reads credentials and never logs.
 */

import {
  CoreError,
  type CoreErrorCode,
  type CoreErrorBehavior,
  type CoreErrorPayload,
} from './errors';
import { errorCatalog, UNKNOWN_ERROR_ENTRY, type CatalogEntry } from './errorCatalog';

/** Pull a machine code out of a Core error body defensively. */
function extractServerCode(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  for (const field of ['code', 'errorCode', 'error_code', 'type']) {
    const v = b[field];
    if (typeof v === 'string' && v.trim()) return v;
  }
  // Nested shape: { error: { code } }
  const nested = b.error;
  if (nested && typeof nested === 'object') {
    const nc = (nested as Record<string, unknown>).code;
    if (typeof nc === 'string' && nc.trim()) return nc;
  }
  return null;
}

function extractRequestId(body: unknown, headerValue?: string | null): string | undefined {
  if (headerValue) return headerValue;
  if (!body || typeof body !== 'object') return undefined;
  const b = body as Record<string, unknown>;
  const rid = b.requestId ?? b.request_id;
  return typeof rid === 'string' ? rid : undefined;
}

function extractDetails(body: unknown): Record<string, unknown> | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const d = (body as Record<string, unknown>).details;
  return d && typeof d === 'object' ? (d as Record<string, unknown>) : undefined;
}

/**
 * Default entry per HTTP status when the server omitted a usable code.
 * Covers the statuses the integration spec cares about.
 */
function entryForStatus(status: number): CatalogEntry {
  if (status === 401) {
    return {
      code: 'AUTH_SESSION_EXPIRED',
      behavior: 'reauth',
      messageAr: 'انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.',
      retryable: false,
    };
  }
  if (status === 403) {
    return {
      code: 'FORBIDDEN',
      behavior: 'inline_field',
      messageAr: 'لا تملك صلاحية تنفيذ هذه العملية.',
      retryable: false,
    };
  }
  if (status === 404) {
    return {
      code: 'NOT_FOUND',
      behavior: 'inline_field',
      messageAr: 'العنصر المطلوب غير موجود.',
      retryable: false,
    };
  }
  if (status === 409) {
    // Generic fallback only. A 409 is NOT necessarily a booking conflict: it may
    // be a duplicate phone number, an immutable financial document, or a state
    // machine violation. Those need `inline_field` (keep the user's input), so
    // the safe default is inline — never reload_availability, which would
    // discard what they typed. Known codes are resolved by the catalog before
    // this fallback is reached.
    return {
      code: 'VALIDATION_FAILED',
      behavior: 'inline_field',
      messageAr: 'تعذّر تنفيذ العملية بسبب تعارض في البيانات. يرجى مراجعة المدخلات.',
      retryable: false,
    };
  }
  if (status === 422 || status === 400) {
    return {
      code: 'VALIDATION_FAILED',
      behavior: 'inline_field',
      messageAr: 'بيانات غير صحيحة. يرجى مراجعة الحقول المطلوبة.',
      retryable: false,
    };
  }
  if (status === 429) {
    return {
      code: 'RATE_LIMITED',
      behavior: 'retry_same_key',
      messageAr: 'عدد المحاولات كبير. يرجى الانتظار قليلًا ثم المحاولة.',
      retryable: true,
    };
  }
  if (status >= 500) {
    return {
      code: 'SERVER_ERROR',
      behavior: 'retry_same_key',
      messageAr: 'حدث خطأ في الخدمة. يمكنك المحاولة مرة أخرى.',
      retryable: true,
    };
  }
  return UNKNOWN_ERROR_ENTRY;
}

/**
 * Map a non-2xx HTTP response to a CoreError.
 *
 * Precedence: an explicit, known server code wins (it is more specific than the
 * status); otherwise fall back to the status. Server prose is discarded.
 */
export function mapHttpError(args: {
  status: number;
  body: unknown;
  requestIdHeader?: string | null;
}): CoreError {
  const { status, body } = args;
  const serverCode = extractServerCode(body);
  const catalogEntry = errorCatalog.lookup(serverCode);
  const fallback = entryForStatus(status);
  const entry = catalogEntry ?? fallback;

  const parsed: CoreErrorPayload | null =
    body && typeof body === 'object' ? (body as CoreErrorPayload) : null;
  void parsed; // server messages intentionally unused for rendering

  return new CoreError({
    code: entry.code,
    behavior: entry.behavior,
    messageAr: entry.messageAr,
    httpStatus: status,
    requestId: extractRequestId(body, args.requestIdHeader),
    details: extractDetails(body),
    retryable: entry.retryable,
  });
}

/** Map an AbortController timeout. */
export function mapTimeout(timeoutMs: number): CoreError {
  return new CoreError({
    code: 'TIMEOUT',
    behavior: 'retry_same_key',
    messageAr: 'استغرق الطلب وقتًا أطول من المتوقع. يمكنك المحاولة مرة أخرى.',
    details: { timeoutMs },
    retryable: true,
  });
}

/**
 * Map a transport failure (offline, DNS, CORS, connection reset).
 *
 * A raw `TypeError` from fetch is never rethrown: callers must be able to
 * distinguish "retry is safe" from an application error.
 */
export function mapNetworkFailure(cause: unknown): CoreError {
  const err = new CoreError({
    code: 'NETWORK_ERROR',
    behavior: 'retry_same_key',
    messageAr: 'تعذّر الاتصال بالخدمة. تحقّق من الشبكة ثم أعد المحاولة.',
    retryable: true,
  });
  // Preserve the cause for devtools without exposing it to the UI layer.
  if (cause instanceof Error) {
    (err as Error & { cause?: unknown }).cause = cause;
  }
  return err;
}

/**
 * Map a session that could not be renewed (second 401).
 * Distinct constructor so callers can clear state before surfacing it.
 */
export function mapSessionExpired(): CoreError {
  const entry: { code: CoreErrorCode; behavior: CoreErrorBehavior } = {
    code: 'AUTH_SESSION_EXPIRED',
    behavior: 'reauth',
  };
  return new CoreError({
    code: entry.code,
    behavior: entry.behavior,
    messageAr: 'انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.',
    httpStatus: 401,
    retryable: false,
  });
}

export const errorMapper = {
  fromHttp: mapHttpError,
  fromTimeout: mapTimeout,
  fromNetworkFailure: mapNetworkFailure,
  sessionExpired: mapSessionExpired,
};
