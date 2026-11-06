/**
 * Your Day Core — Unified Contracts Export Index
 * Hub of all canonical integration interfaces, payloads, models, and invariants.
 */

export * from './auth';
export * from './customer';
export * from './wedding';
export * from './provider';
export * from './marketplace';
export * from './availability';
export * from './basket';
export * from './booking';
export * from './finance';
export * from './communication';

export interface CoreIntegrationHub {
  auth: import('./auth').CoreAuthContract;
  customer: import('./customer').CoreCustomerContract;
  wedding: import('./wedding').CoreWeddingContract;
  provider: import('./provider').CoreProviderContract;
  marketplace: import('./marketplace').CoreMarketplaceContract;
  availability: import('./availability').CoreAvailabilityContract;
  basket: import('./basket').CoreBasketContract;
  booking: import('./booking').CoreBookingContract;
  finance: import('./finance').CoreFinancialContract;
  communication: import('./communication').CoreCommunicationContract;
}
