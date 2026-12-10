/**
 * Sync-layer tests.
 *
 * The failure this guards against: writes reached Core while screens kept
 * rendering the seeded browser store, so a booking appeared to vanish after
 * reloadData(). Two properties matter — http mode must actually fetch and
 * replace, and local mode must issue **zero** network calls.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { syncFromCore, CoreSyncError, CORE_SYNC_EVENT, onCoreSynced } from './coreDataSync';
import { storage } from '../../services/storage';
import * as configModule from '../http/config';
import * as indexModule from '../index';
import { BOOKINGS_PAGE, INVOICES_PAGE, PAYMENTS_PAGE, CUSTOMERS_PAGE } from '../http/__fixtures__/coreResponses';

/**
 * Minimal DOM surface. The sync layer only dispatches a CustomEvent; stubbing
 * it here avoids adding jsdom as a dependency for one assertion.
 */
class FakeEventTarget extends EventTarget {}
const fakeWindow = new FakeEventTarget() as unknown as Window & typeof globalThis;
(globalThis as { window?: unknown }).window = fakeWindow;

describe('syncFromCore', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('local mode: does nothing and makes no Core call', async () => {
    vi.spyOn(configModule, 'isHttpMode').mockReturnValue(false);
    const getOrders = vi.fn();
    const getInvoices = vi.fn();
    const getPayments = vi.fn();
    const getPrivateCustomers = vi.fn();
    vi.spyOn(indexModule, 'coreGateway', 'get').mockReturnValue({
      getOrders,
      getInvoices,
      getPayments,
      getPrivateCustomers,
    } as never);

    const result = await syncFromCore();

    expect(result).toBeNull();
    expect(getOrders).not.toHaveBeenCalled();
    expect(getInvoices).not.toHaveBeenCalled();
    expect(getPayments).not.toHaveBeenCalled();
    expect(getPrivateCustomers).not.toHaveBeenCalled();
  });

  it('http mode: fetches all four lists at limit 100 and replaces the snapshot', async () => {
    vi.spyOn(configModule, 'isHttpMode').mockReturnValue(true);
    const getOrders = vi.fn().mockResolvedValue(BOOKINGS_PAGE.items);
    const getInvoices = vi.fn().mockResolvedValue(INVOICES_PAGE.items);
    const getPayments = vi.fn().mockResolvedValue(PAYMENTS_PAGE.items);
    const getPrivateCustomers = vi.fn().mockResolvedValue(CUSTOMERS_PAGE.items);
    vi.spyOn(indexModule, 'coreGateway', 'get').mockReturnValue({
      getOrders,
      getInvoices,
      getPayments,
      getPrivateCustomers,
    } as never);

    const replace = vi.spyOn(storage, 'replaceCoreSnapshot');

    const result = await syncFromCore();

    expect(getOrders).toHaveBeenCalledWith({ limit: 100 });
    expect(getInvoices).toHaveBeenCalledWith({ limit: 100 });
    expect(getPayments).toHaveBeenCalledWith({ limit: 100 });

    expect(replace).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ bookings: 1, invoices: 1, payments: 1, customers: 1 });
  });

  it('http mode: a failure never writes and surfaces as CoreSyncError', async () => {
    vi.spyOn(configModule, 'isHttpMode').mockReturnValue(true);
    vi.spyOn(indexModule, 'coreGateway', 'get').mockReturnValue({
      getOrders: vi.fn().mockRejectedValue(new Error('boom')),
      getInvoices: vi.fn().mockResolvedValue([]),
      getPayments: vi.fn().mockResolvedValue([]),
      getPrivateCustomers: vi.fn().mockResolvedValue([]),
    } as never);

    const replace = vi.spyOn(storage, 'replaceCoreSnapshot');

    await expect(syncFromCore()).rejects.toBeInstanceOf(CoreSyncError);
    // A failed sync must not blank the cache.
    expect(replace).not.toHaveBeenCalled();
  });

  it('dispatches the sync event and notifies subscribers', async () => {
    vi.spyOn(configModule, 'isHttpMode').mockReturnValue(true);
    vi.spyOn(indexModule, 'coreGateway', 'get').mockReturnValue({
      getOrders: vi.fn().mockResolvedValue([]),
      getInvoices: vi.fn().mockResolvedValue([]),
      getPayments: vi.fn().mockResolvedValue([]),
      getPrivateCustomers: vi.fn().mockResolvedValue([]),
    } as never);
    vi.spyOn(storage, 'replaceCoreSnapshot').mockImplementation(() => {});

    const listener = vi.fn();
    const unsubscribe = onCoreSynced(listener);
    let dispatched = 0;
    fakeWindow.addEventListener(CORE_SYNC_EVENT, () => {
      dispatched += 1;
    });

    await syncFromCore();

    expect(dispatched).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });
});
