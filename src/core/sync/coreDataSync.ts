/**
 * Core → storage synchronisation — the single read path.
 *
 * In `local` mode storage *is* the source of truth, so this is a no-op.
 * In `http` mode Core is the source of truth and storage is only a cache that
 * screens happen to read. Without this layer, writes reached Core while the
 * lists kept rendering the seeded browser store: a booking was created on
 * Core, the screen called reloadData(), read local storage, and the booking
 * appeared to vanish.
 *
 * Contract:
 *   - One round trip per list, capped at Core's page maximum.
 *   - REPLACEMENT, not merge. Merging duplicates records on every sync.
 *   - Failure never clears the cache and never reports success. The caller gets
 *     the error so it can show "تعذّر تحديث البيانات" and offer a retry.
 */

import { coreGateway } from '../index';
import { isHttpMode } from '../http/config';
import { storage } from '../../services/storage';
import type { Customer } from '../../types';
import { toCustomerRow } from '../http/adapters';

/** Fired after a successful snapshot so screens can re-read storage. */
export const CORE_SYNC_EVENT = 'ydp:core-sync';

/** Core's maximum accepted page size. */
const PAGE_LIMIT = 100;

export interface CoreSyncResult {
  bookings: number;
  invoices: number;
  payments: number;
  customers: number;
}

export class CoreSyncError extends Error {
  readonly cause?: unknown;
  constructor(cause: unknown) {
    super('تعذّر تحديث البيانات من خدمة Core.');
    this.name = 'CoreSyncError';
    this.cause = cause;
  }
}

/**
 * Pull bookings, invoices, and payments from Core into the local cache.
 *
 * @returns counts written, or `null` in local mode (nothing was fetched).
 * @throws CoreSyncError when any list fails — the cache is left untouched.
 */
export async function syncFromCore(): Promise<CoreSyncResult | null> {
  if (!isHttpMode()) return null; // local: the browser store is already the source

  let results;
  try {
    results = await Promise.all([
      coreGateway.getOrders({ limit: PAGE_LIMIT }),
      coreGateway.getInvoices({ limit: PAGE_LIMIT }),
      coreGateway.getPayments({ limit: PAGE_LIMIT }),
      // Customers must come from Core too: the invoice and booking forms pick
      // from this list, and the seeded browser rows (`cust_1`) are not UUIDs.
      coreGateway.getPrivateCustomers(undefined, { limit: PAGE_LIMIT }),
    ]);
  } catch (err) {
    // Deliberately do not touch storage: a failed sync must not blank the screen.
    throw new CoreSyncError(err);
  }

  const [bookings, invoices, payments, coreCustomers] = results;
  const customers: Customer[] = coreCustomers.map(toCustomerRow);

  // Replacement snapshot, never a merge.
  storage.replaceCoreSnapshot({ bookings, invoices, payments, customers });

  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(CORE_SYNC_EVENT));
    }
  } catch {
    // A listener failure must not fail the sync itself.
  }

  return {
    bookings: bookings.length,
    invoices: invoices.length,
    payments: payments.length,
    customers: customers.length,
  };
}

/**
 * Human-readable message for a Core error, for inline display in screens.
 *
 * Uses the catalogue's Arabic copy; falls back to the error's own message.
 */
export function mapCoreError(err: unknown): string {
  if (err instanceof CoreSyncError) return err.message;
  if (err instanceof Error && 'messageAr' in err) {
    const messageAr = (err as { messageAr?: unknown }).messageAr;
    if (typeof messageAr === 'string' && messageAr) return messageAr;
  }
  if (err instanceof Error && err.message) return err.message;
  return 'حدث خطأ غير متوقّع. يرجى المحاولة مرة أخرى.';
}

/**
 * Subscribe a screen to snapshot updates.
 *
 * Screens read `storage`, so after a sync they must re-read. This keeps that
 * wiring in one place instead of an ad-hoc event listener per view.
 *
 * @returns an unsubscribe function for the effect cleanup.
 */
export function onCoreSynced(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CORE_SYNC_EVENT, listener);
  return () => window.removeEventListener(CORE_SYNC_EVENT, listener);
}
