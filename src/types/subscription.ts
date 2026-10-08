/**
 * SaaS Subscription Types for Your Day Partner Core Ecosystem
 * Defines BusinessSubscription, SubscriptionPlan, Entitlements,
 * and PlatformSubscriptionConfig.
 */

export type SubscriptionStatus =
  | 'trial'
  | 'active'
  | 'past_due'
  | 'expired'
  | 'suspended'
  | 'cancelled';

export type SubscriptionBillingCycle = 'monthly' | 'yearly';

export type MarketplaceConnectionStatus = 'not_connected' | 'connected' | 'paused';

export interface SubscriptionEntitlements {
  maxBranches: number; // -1 means unlimited
  maxEmployees: number; // -1 means unlimited
  maxUsers: number;
  reports: boolean;
  advancedReports: boolean;
  analytics: boolean;
  inventory: boolean;
  multiBranch: boolean;
  marketplaceConnection: boolean;
  customBranding?: boolean;
  apiAccess?: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  nameEn?: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: 'EGP';
  trialDays: number;
  features: string[];
  entitlements: SubscriptionEntitlements;
  isActive: boolean;
}

export interface BusinessSubscription {
  id: string;
  businessId: string;
  providerId: string;
  planId: string;
  status: SubscriptionStatus;
  billingCycle: SubscriptionBillingCycle;
  startDate: string;
  trialStartDate?: string;
  trialEndDate?: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  price: number;
  currency: 'EGP';
  autoRenew: boolean;
  marketplaceConnectionStatus: MarketplaceConnectionStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSubscriptionConfig {
  defaultTrialDays: number;
  allowedTrialDurations: number[];
  autoTrialOnBusinessCreation: boolean;
  gracePeriodDays: number;
  updatedAt: string;
}
