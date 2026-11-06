/**
 * Your Day Core — Customer Domain Contract
 * Manages Bride & Groom profiles, wedding planning preferences, budget allocations,
 * and cross-vendor contact synchronization between Customer App and Provider ERP.
 */

import { Customer } from '../../types';

export interface CustomerWeddingPreferences {
  weddingDate: string; // YYYY-MM-DD
  city: string;
  venueName?: string;
  guestCount?: number;
  totalBudget?: number;
  budgetAllocations?: {
    hall?: number;
    dresses?: number;
    suits?: number;
    dj?: number;
    cars?: number;
    makeup?: number;
    barber?: number;
    flowers?: number;
    accessories?: number;
  };
  notes?: string;
}

export interface CustomerAccountDetails {
  id: string;
  phone: string;
  name: string;
  email?: string;
  nationalId?: string;
  city: string;
  address?: string;
  groomName?: string;
  brideName?: string;
  preferences?: CustomerWeddingPreferences;
  registeredAt: string;
}

export interface CoreCustomerContract {
  getCustomerById(customerId: string): Promise<CustomerAccountDetails | null>;
  getCustomerByPhone(phone: string): Promise<CustomerAccountDetails | null>;
  updateCustomerProfile(
    customerId: string,
    updates: Partial<Omit<CustomerAccountDetails, 'id' | 'registeredAt'>>
  ): Promise<CustomerAccountDetails>;
  syncWithProviderCustomer(
    canonicalCustomerId: string,
    providerId: string
  ): Promise<Customer>;
}
