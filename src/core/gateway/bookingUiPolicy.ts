/**
 * Booking status policy — which buttons a screen may render.
 *
 * Extracted from BookingsView so the rules are testable without React, and so
 * the UI cannot drift away from Core's state machine.
 *
 * Core's machine (from the contract):
 *   SUBMITTED  → ACCEPTED             /accept
 *   SUBMITTED  → REJECTED             /reject { reasonCode, details? }
 *   ACCEPTED   → COMPLETED            /complete
 *   pre-COMPLETED → CANCELLED         /cancel { reason }
 *   ACCEPTED   → REJECTED             REFUSED (409 booking_state)
 *
 * There is no IN_PROGRESS transition: Core moves the booking there itself when
 * work starts. Offering a button for it produced a click that did nothing.
 */

import type { BookingStatus } from '../../types';

export type UiMode = 'local' | 'http';

/** The historical button set. local mode must keep showing exactly these. */
export const ALL_STATUS_BUTTONS: BookingStatus[] = [
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
];

/** ERP status → Core's vocabulary. Single source of truth. */
export function normStatus(status: BookingStatus | string): string {
  switch (status) {
    case 'ACCEPTED':
      return 'confirmed';
    case 'SUBMITTED':
      return 'pending';
    default:
      return String(status).toLowerCase();
  }
}

/** Will Core accept this transition from `from`? */
export function isStatusTransitionAllowed(
  from: BookingStatus | string,
  to: BookingStatus
): boolean {
  const current = normStatus(from);
  if (current === 'cancelled' || current === 'completed' || current === 'rejected') return false;
  if (to === 'confirmed') return current === 'pending';
  if (to === 'completed') return current === 'confirmed' || current === 'in_progress';
  if (to === 'cancelled') return true; // pre-COMPLETED → CANCELLED
  if (to === 'in_progress') return current === 'confirmed'; // display-only
  return false;
}

/**
 * Buttons to render for a booking.
 *
 * local: unchanged — all four, always.
 * http:  only transitions Core accepts, and never IN_PROGRESS (no endpoint).
 */
export function statusButtonsFor(args: { mode: UiMode; status: BookingStatus | string }): BookingStatus[] {
  if (args.mode === 'local') return [...ALL_STATUS_BUTTONS];
  return ALL_STATUS_BUTTONS.filter(
    (to) => to !== 'in_progress' && isStatusTransitionAllowed(args.status, to)
  );
}

/**
 * Show a reject action? Only from SUBMITTED — and only in http mode, because
 * local mode never had a reject action and must not gain one.
 */
export function canReject(args: { mode: UiMode; status: BookingStatus | string }): boolean {
  if (args.mode !== 'http') return false;
  return normStatus(args.status) === 'pending';
}

/** Core's exact rejection-reason enum. */
export const REJECT_REASONS = [
  { code: 'DATE_UNAVAILABLE', label: 'الموعد غير متاح' },
  { code: 'PRICE_MISMATCH', label: 'اختلاف في السعر' },
  { code: 'OUT_OF_CAPACITY', label: 'تجاوز الطاقة الاستيعابية' },
  { code: 'LOGISTICAL_CONFLICT', label: 'تعارض لوجستي' },
  { code: 'CUSTOMER_REQUEST', label: 'طلب من العميل' },
  { code: 'OTHER', label: 'سبب آخر' },
] as const;

export type RejectReasonCode = (typeof REJECT_REASONS)[number]['code'];

export function rejectReasonCodes(): RejectReasonCode[] {
  return REJECT_REASONS.map((r) => r.code);
}

/**
 * The value shown in the "expected total" field.
 *
 * http: Core's gross, or «—» when the basket is empty/not yet priced. The old
 *       code substituted 25,000 EGP, which users read as a real quote.
 * local: unchanged — the historical fallback stays, because local mode has no
 *        pricing endpoint and its behaviour must not shift.
 */
export function expectedTotalDisplay(args: {
  mode: UiMode;
  grossPiastres?: number | null;
  localTotal?: number;
}): number | string {
  if (args.mode === 'local') {
    const local = args.localTotal ?? 0;
    return local > 0 ? local : 25000;
  }
  if (args.grossPiastres === null || args.grossPiastres === undefined) return '—';
  return args.grossPiastres / 100;
}

/**
 * Initial value of the invoice amount field.
 *
 * Deliberately empty. It used to be '25000', so opening the form and pressing
 * submit issued a real tax invoice for a figure nobody chose.
 */
export const INVOICE_AMOUNT_DEFAULT = '';

/** Amount to send, or null when the field is empty/invalid. */
export function parseInvoiceAmount(raw: string): number | null {
  if (!raw.trim()) return null;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}
