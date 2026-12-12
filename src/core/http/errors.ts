/**
 * Your Day Core — HTTP Client Error Taxonomy
 *
 * Every failure crossing the Core boundary is represented by exactly one of
 * these types. Callers never see a raw `TypeError: Failed to fetch`, a raw
 * server body, or an unclassified exception.
 *
 * Invariant: no error carries a password, an access token, or a refresh token.
 */

export type CoreErrorCode =
  | 'AUTH_INVALID_CREDENTIALS'
  | 'ACCOUNT_LOCKED'
  | 'AUTH_SESSION_EXPIRED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_FAILED'
  | 'SLOT_CONFLICT'
  | 'IDEMPOTENCY_CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'CONFIG_ERROR'
  | 'NOT_IMPLEMENTED';

/**
 * What the UI should *do* with an error — decoupled from how it was raised.
 * The mapper decides this; screens only switch on the behaviour.
 */
export type CoreErrorBehavior =
  | 'inline_field'          // show next to the offending field
  | 'reload_availability'   // slot taken / conflict — refresh the calendar
  | 'retry_same_key'        // transient — safe to retry with the same key
  | 'reauth'                // session gone — return to login
  | 'not_implemented'       // endpoint absent from Core
  | 'fatal';                // misconfiguration, cannot continue

export interface CoreErrorPayload {
  code: string;
  messageAr?: string;
  messageEn?: string;
  requestId?: string;
  details?: Record<string, unknown>;
}

/** Base for every error thrown by the Core client. */
export class CoreError extends Error {
  readonly code: CoreErrorCode;
  readonly behavior: CoreErrorBehavior;
  readonly httpStatus?: number;
  readonly requestId?: string;
  readonly details?: Record<string, unknown>;
  /** Arabic message safe to render. Never the raw server string. */
  readonly messageAr: string;
  readonly retryable: boolean;
  /**
   * Core's own machine code, verbatim (`phone_already_registered`, `YD050`, …).
   *
   * `code` above is the *catalogue's* classification; it collapses many server
   * codes into one behaviour. When the server sends something the catalogue does
   * not know — a registration conflict, a Google-auth misconfiguration — this is
   * the only faithful record of what it actually said. Purely additive: no
   * existing code or name changes.
   */
  readonly serverCode?: string;
  /** Core's own human message, verbatim. Shown when the catalogue has no copy. */
  readonly serverMessage?: string;
  /** HTTP status as received, when the failure came from a request. */
  readonly status?: number;

  constructor(args: {
    code: CoreErrorCode;
    behavior: CoreErrorBehavior;
    messageAr: string;
    httpStatus?: number;
    requestId?: string;
    details?: Record<string, unknown>;
    retryable?: boolean;
    serverCode?: string;
    serverMessage?: string;
    status?: number;
  }) {
    // The JS `message` is the Arabic text so logging tools show something
    // meaningful; it never contains credentials because we never put any in.
    super(args.messageAr);
    this.name = 'CoreError';
    this.code = args.code;
    this.behavior = args.behavior;
    this.messageAr = args.messageAr;
    this.httpStatus = args.httpStatus;
    this.requestId = args.requestId;
    this.details = args.details;
    this.retryable = args.retryable ?? false;
    this.serverCode = args.serverCode;
    this.serverMessage = args.serverMessage;
    this.status = args.status ?? args.httpStatus;
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      behavior: this.behavior,
      messageAr: this.messageAr,
      httpStatus: this.httpStatus,
      requestId: this.requestId,
      details: this.details,
      retryable: this.retryable,
      serverCode: this.serverCode,
      serverMessage: this.serverMessage,
      status: this.status,
    };
  }
}

/**
 * Thrown by gateway methods whose Core endpoint does not exist yet.
 *
 * Deliberately loud: these must never be served from local data and presented
 * as if they came from Core. Screens render "غير متاح بعد".
 */
export class CoreNotImplementedError extends CoreError {
  readonly operation: string;

  constructor(operation: string) {
    super({
      code: 'NOT_IMPLEMENTED',
      behavior: 'not_implemented',
      messageAr: `هذه العملية غير متاحة بعد في خدمة Core (${operation}).`,
    });
    this.name = 'CoreNotImplementedError';
    this.operation = operation;
  }
}

/** Misconfiguration detected at boot. Fails fast rather than silently degrading. */
export class CoreConfigError extends CoreError {
  constructor(messageAr: string) {
    super({ code: 'CONFIG_ERROR', behavior: 'fatal', messageAr });
    this.name = 'CoreConfigError';
  }
}
