/**
 * Your Day Core — Provider & Business Domain Contract
 * Governs Provider registration, legal entity representation, branch topologies,
 * and ERP tenant isolation boundaries.
 */

import { Provider, Business, Branch, BusinessType } from '../../types';

export interface ProviderRegistrationRequest {
  providerName: string;
  legalName: string;
  commercialRegistrationNumber: string;
  taxRegistrationNumber: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  primaryBusinessType: BusinessType;
  businessName: string;
  initialBranchName: string;
}

export interface ProviderRegistrationResult {
  provider: Provider;
  business: Business;
  branch: Branch;
  ownerUserId: string;
  status: 'active' | 'pending';
}

export interface CoreProviderContract {
  getProviderById(providerId: string): Promise<Provider | null>;
  getBusinessesByProvider(providerId: string): Promise<Business[]>;
  getBranchesByBusiness(businessId: string): Promise<Branch[]>;
  registerNewProvider(payload: ProviderRegistrationRequest): Promise<ProviderRegistrationResult>;
  verifyCommercialCredentials(crNumber: string, trNumber: string): Promise<boolean>;
}
