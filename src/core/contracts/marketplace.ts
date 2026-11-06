/**
 * Your Day Core — Marketplace & Catalog Contract
 * Provides safe, customer-facing public representations of verified businesses,
 * published services, and rental/sale products without leaking internal ERP margins or vendor costs.
 */

import { BusinessType, Service, Product } from '../../types';

export interface PublicBusinessCard {
  businessId: string;
  providerId: string;
  name: string;
  nameEn: string;
  type: BusinessType;
  city: string;
  address?: string;
  phone: string;
  logo?: string;
  coverImage?: string;
  description?: string;
  rating: number; // 0 to 5
  reviewCount: number;
  startingPrice: number;
  branchesCount: number;
  marketplaceStatus: 'connected' | 'paused';
}

export interface PublicServiceItem {
  id: string;
  businessId: string;
  branchId?: string;
  name: string;
  category: string;
  description: string;
  durationMinutes?: number;
  publicPrice: number; // Stripped of internal cost details
  businessType: BusinessType;
  isAvailable: boolean;
}

export interface PublicProductItem {
  id: string;
  businessId: string;
  branchId?: string;
  sku: string;
  name: string;
  category: string;
  rentalPrice?: number;
  salePrice?: number;
  condition: 'new' | 'excellent' | 'good' | 'maintenance';
  status: 'available' | 'rented' | 'reserved' | 'out_of_stock';
  businessType: BusinessType;
  isAvailableForRent: boolean;
  isAvailableForSale: boolean;
}

export interface MarketplaceSearchFilter {
  sector?: BusinessType;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  searchQuery?: string;
  eventDate?: string;
  limit?: number;
  offset?: number;
}

export interface CoreMarketplaceContract {
  listBusinesses(filter?: MarketplaceSearchFilter): Promise<PublicBusinessCard[]>;
  getBusinessDetails(businessId: string): Promise<{
    business: PublicBusinessCard;
    services: PublicServiceItem[];
    products: PublicProductItem[];
  } | null>;
  searchCatalog(filter: MarketplaceSearchFilter): Promise<{
    services: PublicServiceItem[];
    products: PublicProductItem[];
    total: number;
  }>;
}
