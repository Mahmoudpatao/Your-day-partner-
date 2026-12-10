/**
 * Local mode is the default and must behave exactly as before: no network, no
 * Core data written into the seeded store.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { syncFromCore } from './coreDataSync';
import { storage } from '../../services/storage';
import * as indexModule from '../index';

describe('local mode is inert', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('never touches the network, even with a gateway available', async () => {
    // Default test config is local mode (no VITE_CORE_MODE in env).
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

  it('does not rewrite the seeded snapshot', async () => {
    const replace = vi.spyOn(storage, 'replaceCoreSnapshot');
    await syncFromCore();
    expect(replace).not.toHaveBeenCalled();
  });
});
