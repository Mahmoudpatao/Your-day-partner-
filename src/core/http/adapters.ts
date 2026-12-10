/**
 * Your Day Core — Wire ↔ Domain Translation
 *
 * Core and the ERP model the same concepts differently:
 *
 *   Core (wire)                              ERP (domain)
 *   ---------------------------------------  ---------------------------------
 *   { items, nextCursor }                    T[]
 *   { amountPiastres, currency }             number (EGP) + number (piastres)
 *   { pricing: { net, vat, gross, deposit,   MoneyBreakdown (flat *Piastres)
 *               remainder, commission } }
 *   customer as { id, phone, name, … }       Customer / PrivateCustomer
 *
 * Every conversion lives here so that exactly one module knows the wire format.
 * The gateway never inspects a raw Core payload, and screens never see one.
 *
 * Invariant: **no arithmetic on money happens here.** Amounts are moved between
 * representations only (piastres → piastres, or piastres → EGP for display-shaped
 * fields). Tax, deposit, and commission are never computed client-side; they are
 * read from Core's `pricing` object.
 */

import type { Booking, Invoice, Payment, PrivateCustomer, PaymentMethod, BookingStatus, PaymentStatus, InvoiceStatus } from '../../types';

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

/** Core's money object. Always integer minor units. */
export interface WireAmount {
  amountPiastres: number;
  currency?: string;
}

/** A Core list envelope. */
export interface WirePage<T> {
  items: T[];
  nextCursor: string | null;
}

/**
 * Normalise any list-shaped payload into an array.
 *
 * Core returns `{ items, nextCursor }`. Older/other endpoints may return a bare
 * array. This function tolerates both so a shape change cannot crash a screen
 * (the previous code called `.map` on the envelope and threw immediately).
 */
export function unwrapPage<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (body && typeof body === 'object') {
    const items = (body as { items?: unknown }).items;
    if (Array.isArray(items)) return items as T[];
  }
  return [];
}

/** Extract the cursor from a page envelope, or null. */
export function unwrapCursor(body: unknown): string | null {
  if (body && typeof body === 'object') {
    const c = (body as { nextCursor?: unknown }).nextCursor;
    if (typeof c === 'string' && c.length > 0) return c;
  }
  return null;
}

/** Piastres from a wire amount, tolerant of a bare number. */
export function toPiastres(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value);
  if (value && typeof value === 'object') {
    const p = (value as { amountPiastres?: unknown }).amountPiastres;
    if (typeof p === 'number' && Number.isFinite(p)) return Math.round(p);
  }
  return 0;
}

/** EGP from a wire amount. Derived, never authoritative. */
export function toEgp(value: unknown): number {
  return toPiastres(value) / 100;
}

/** Build a wire amount for an outgoing request. */
export function toWireAmount(amountPiastres: number, currency = 'EGP'): WireAmount {
  return { amountPiastres: Math.round(amountPiastres), currency };
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export const PAGE_LIMIT_DEFAULT = 20;
export const PAGE_LIMIT_MAX = 100;

/** Clamp a caller-supplied limit into Core's accepted range. */
export function clampLimit(limit?: number): number {
  if (!limit || !Number.isFinite(limit) || limit <= 0) return PAGE_LIMIT_DEFAULT;
  return Math.min(Math.floor(limit), PAGE_LIMIT_MAX);
}

// ---------------------------------------------------------------------------
// Payment method mapping
// ---------------------------------------------------------------------------

/**
 * Core's accepted `method` values.
 * ERP's `PaymentMethod` is a narrower union, so a mapping is required — sending
 * an ERP value such as 'electronic_wallet' would be rejected.
 */
export type CorePaymentMethod =
  | 'cash'
  | 'card'
  | 'bank_transfer'
  | 'cheque'
  | 'instapay'
  | 'fawry'
  | 'vodafone_cash'
  | 'other';

export function toCorePaymentMethod(
  method: PaymentMethod | string | undefined,
  providerName?: string
): CorePaymentMethod {
  switch (method) {
    case 'cash':
      return 'cash';
    case 'card':
      return 'card';
    case 'bank_transfer':
      return 'bank_transfer';
    case 'cheque':
      return 'cheque';
    case 'electronic_wallet': {
      // ERP collapses wallets into one option; Core distinguishes them.
      const name = (providerName ?? '').toLowerCase();
      if (name.includes('instapay')) return 'instapay';
      if (name.includes('fawry')) return 'fawry';
      if (name.includes('vodafone')) return 'vodafone_cash';
      return 'other';
    }
    default:
      return 'other';
  }
}

/** Reverse map for rendering a Core payment back into the ERP shape. */
export function fromCorePaymentMethod(method: string): PaymentMethod {
  switch (method) {
    case 'cash':
      return 'cash';
    case 'card':
      return 'card';
    case 'bank_transfer':
      return 'bank_transfer';
    case 'cheque':
      return 'cheque';
    case 'instapay':
    case 'fawry':
    case 'vodafone_cash':
      return 'electronic_wallet';
    default:
      return 'other';
  }
}

// ---------------------------------------------------------------------------
// Status normalisation
// ---------------------------------------------------------------------------

export function toBookingStatus(status: unknown): BookingStatus {
  return String(status ?? 'SUBMITTED').toUpperCase() as BookingStatus;
}

export function toPaymentStatus(status: unknown): PaymentStatus {
  return String(status ?? 'UNPAID').toUpperCase() as PaymentStatus;
}

export function toInvoiceStatus(status: unknown): InvoiceStatus {
  const s = String(status ?? 'issued').toLowerCase();
  const known: InvoiceStatus[] = ['draft', 'issued', 'paid', 'partially_paid', 'overdue', 'cancelled'];
  return (known as string[]).includes(s) ? (s as InvoiceStatus) : 'issued';
}

// ---------------------------------------------------------------------------
// Booking
// ---------------------------------------------------------------------------

interface WirePricing {
  net?: WireAmount;
  vat?: WireAmount;
  gross?: WireAmount;
  deposit?: WireAmount;
  remainder?: WireAmount;
  commission?: WireAmount;
}

export interface WireBooking {
  id: string;
  bookingNumber?: string;
  providerId?: string;
  businessId?: string;
  businessName?: string;
  branchId?: string;
  customerId?: string;
  source?: string;
  eventDate?: string;
  status?: string;
  paymentStatus?: string;
  paymentPolicy?: string;
  pricing?: WirePricing;
  paid?: WireAmount;
  items?: ReadonlyArray<{
    id?: string;
    listingId?: string;
    name?: string;
    quantity?: number;
    unitPrice?: WireAmount;
    lineTotal?: WireAmount;
  }>;
  notes?: string;
  startTime?: string;
  endTime?: string;
  createdAt?: string;
}

/**
 * Project a Core booking onto the ERP `Booking` shape.
 *
 * Money: `pricing.*.amountPiastres` is copied verbatim into `*Minor` fields.
 * Nothing is recomputed. The EGP fields are derived for legacy consumers that
 * still read `totalAmount` — they are display-shaped, not authoritative.
 */
export function toBooking(w: WireBooking): Booking {
  const pricing = w.pricing ?? {};
  const grossMinor = toPiastres(pricing.gross);
  const depositMinor = toPiastres(pricing.deposit);
  const paidMinor = toPiastres(w.paid);

  return {
    id: w.id,
    bookingNumber: w.bookingNumber ?? '',
    providerId: w.providerId ?? '',
    businessId: w.businessId ?? '',
    branchId: w.branchId ?? '',
    customerId: w.customerId ?? '',
    source: w.source === 'MARKETPLACE' ? 'MARKETPLACE' : 'PRIVATE',
    serviceIds: (w.items ?? [])
      .map((i) => i.listingId)
      .filter((v): v is string => Boolean(v)),
    productIds: [],
    bookingDate: (w.createdAt ?? '').slice(0, 10),
    eventDate: w.eventDate ?? '',
    startTime: w.startTime,
    endTime: w.endTime,
    // Display-shaped EGP mirrors of the authoritative piastres.
    totalAmount: toEgp(pricing.gross),
    depositAmount: toEgp(pricing.deposit),
    paidAmount: toEgp(w.paid),
    // Authoritative integer values, read from Core.
    totalAmountMinor: grossMinor,
    depositAmountMinor: depositMinor,
    paidAmountMinor: paidMinor,
    status: toBookingStatus(w.status),
    paymentStatus: toPaymentStatus(w.paymentStatus),
    pricingBreakdown: {
      netMinor: toPiastres(pricing.net),
      vatMinor: toPiastres(pricing.vat),
      grossMinor,
      depositMinor,
      remainderMinor: toPiastres(pricing.remainder),
      commissionMinor: toPiastres(pricing.commission),
    },
    notes: w.notes,
    createdAt: w.createdAt ?? '',
  };
}

// ---------------------------------------------------------------------------
// Invoice
// ---------------------------------------------------------------------------

export interface WireInvoice {
  id: string;
  invoiceNumber?: string;
  providerId?: string;
  businessId?: string;
  branchId?: string;
  customerId?: string;
  bookingId?: string;
  issueDate?: string;
  dueDate?: string;
  status?: string;
  notes?: string;
  items?: ReadonlyArray<{
    id?: string;
    description?: string;
    quantity?: number;
    unitPrice?: WireAmount;
    lineTotal?: WireAmount;
  }>;
  pricing?: WirePricing;
}

export function toInvoice(w: WireInvoice): Invoice {
  const pricing = w.pricing ?? {};
  const grossMinor = toPiastres(pricing.gross);
  const items = (w.items ?? []).map((it, index) => {
    const unitMinor = toPiastres(it.unitPrice);
    const lineMinor = toPiastres(it.lineTotal) || unitMinor * (it.quantity ?? 1);
    return {
      id: it.id ?? `line_${index + 1}`,
      description: it.description ?? '',
      type: 'custom' as const,
      quantity: it.quantity ?? 1,
      // Invoice line amounts are in EGP in the ERP model; derived for display.
      unitPrice: unitMinor / 100,
      total: lineMinor / 100,
    };
  });

  return {
    id: w.id,
    invoiceNumber: w.invoiceNumber ?? '',
    providerId: w.providerId ?? '',
    businessId: w.businessId ?? '',
    branchId: w.branchId ?? '',
    customerId: w.customerId ?? '',
    bookingId: w.bookingId,
    issueDate: w.issueDate ?? '',
    dueDate: w.dueDate ?? w.issueDate ?? '',
    items,
    subtotal: toEgp(pricing.net),
    taxRateApplied: 0, // Core owns the rate; not echoed on the invoice
    taxAmount: toEgp(pricing.vat),
    discountAmount: 0,
    totalAmount: toEgp(pricing.gross),
    paidAmount: 0, // not present on the invoice payload
    status: toInvoiceStatus(w.status),
    currency: 'EGP',
    notes: w.notes,
    createdAt: w.issueDate ?? '',
    // Preserve the authoritative gross so callers never re-derive it.
    _grossMinor: grossMinor,
  } as Invoice & { _grossMinor: number };
}

// ---------------------------------------------------------------------------
// Payment
// ---------------------------------------------------------------------------

export interface WirePayment {
  id: string;
  bookingId?: string;
  invoiceId?: string;
  providerId?: string;
  businessId?: string;
  branchId?: string;
  customerId?: string;
  amount?: WireAmount;
  method?: string;
  status?: string;
  recordedByEmployeeId?: string;
  paidAt?: string;
  transactionRef?: string;
  notes?: string;
}

export function toPayment(w: WirePayment): Payment {
  return {
    id: w.id,
    paymentNumber: '',
    providerId: w.providerId ?? '',
    businessId: w.businessId ?? '',
    branchId: w.branchId ?? '',
    invoiceId: w.invoiceId,
    bookingId: w.bookingId,
    customerId: w.customerId ?? '',
    // ERP `Payment.amount` is EGP; derived from the authoritative piastres.
    amount: toEgp(w.amount),
    currency: 'EGP',
    paymentMethod: fromCorePaymentMethod(w.method ?? 'other'),
    paymentProviderName: w.method,
    transactionRef: w.transactionRef,
    paymentDate: w.paidAt ?? '',
    recordedByEmployeeId: w.recordedByEmployeeId ?? '',
    notes: w.notes,
    status: w.status === 'refunded' ? 'refunded' : w.status === 'pending' ? 'pending' : 'successful',
  } as Payment & { _amountMinor: number };
}

// ---------------------------------------------------------------------------
// Private customer
// ---------------------------------------------------------------------------

export interface WireCustomer {
  id: string;
  phone: string;
  name?: string;
  email?: string;
  city?: string;
  groomName?: string;
  brideName?: string;
  originProviderId?: string;
  createdAt?: string;
}

/**
 * Core validates phone as `^\+?[0-9]{8,15}$` — no spaces, no dashes.
 * `+20 100 123 4567` is a 400. Normalisation happens before sending.
 */
export function normalisePhone(raw: string): string {
  const trimmed = (raw ?? '').trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

export function isValidPhone(raw: string): boolean {
  return /^\+?[0-9]{8,15}$/.test(normalisePhone(raw));
}

export function toPrivateCustomer(w: WireCustomer, providerId: string): PrivateCustomer {
  return {
    id: w.id,
    providerId: w.originProviderId ?? providerId,
    name: w.name ?? '',
    phone: w.phone,
    email: w.email,
    city: w.city ?? '',
    groomName: w.groomName,
    brideName: w.brideName,
    totalBookings: 0,
    totalSpent: 0,
    createdAt: w.createdAt ?? '',
  };
}
