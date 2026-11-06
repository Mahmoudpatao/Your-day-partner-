/**
 * Your Day Core — Wedding Basket (Cart) Contract
 * Implements the crucial architectural invariant: Cart !== Booking.
 * Allows Bride/Groom to collect packages and items from multiple wedding sectors
 * into a single unified client-side draft basket before requesting bookings.
 */

import { BusinessType } from '../../types';

export interface BasketItem {
  id: string; // client temporary item id
  businessId: string;
  businessName: string;
  businessType: BusinessType;
  branchId?: string;
  serviceId?: string;
  productId?: string;
  title: string;
  eventDate: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
  customDetails?: Record<string, any>;
}

export interface WeddingBasket {
  basketId: string;
  customerId: string;
  weddingId?: string;
  items: BasketItem[];
  itemsCount: number;
  estimatedTotal: number;
  currency: 'EGP';
  lastUpdated: string;
}

export interface BasketCheckoutPayload {
  customerId: string;
  weddingId?: string;
  customerNotes?: string;
  itemsToSubmit?: string[]; // if empty, submit all items
  idempotencyKey?: string;  // Unique client-generated key preventing duplicate submissions
}

export interface BasketSubmissionResult {
  basketId: string;
  submittedBookingRequestIds: string[];
  failedItems?: Array<{
    itemId: string;
    reason: string;
  }>;
  status: 'all_submitted' | 'partially_submitted' | 'failed';
}

export interface CoreBasketContract {
  getBasket(customerId: string): Promise<WeddingBasket>;
  addItem(customerId: string, item: Omit<BasketItem, 'id' | 'totalPrice'>): Promise<WeddingBasket>;
  removeItem(customerId: string, itemId: string): Promise<WeddingBasket>;
  clearBasket(customerId: string): Promise<void>;
  validateBasket(customerId: string): Promise<{
    isValid: boolean;
    errors: string[];
  }>;
  submitBasketAsBookingRequests(payload: BasketCheckoutPayload): Promise<BasketSubmissionResult>;
}
