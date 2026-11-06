/**
 * Your Day Core — CoreGateway Interface
 * Single authoritative contract interface for all communication between
 * Your Day Partner ERP and the Core platform.
 */

import {
  Booking,
  Invoice,
  Payment,
  PrivateCustomer,
  AppCustomerOrderProjection,
  PermissionAction,
  BusinessType,
  OrderSource,
} from '../../types';
import {
  SlotAvailabilityQuery,
  SlotAvailabilityResult,
  CreateBookingRequestPayload,
  IssueInvoicePayload,
  RecordPaymentPayload,
  CoreSession,
} from '../contracts';
import { MoneyBreakdown } from '../../utils/money';

export interface ResourceBlockPayload {
  resourceId?: string;
  businessId: string;
  branchId?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  reason: string;
  businessType: BusinessType;
}

export interface ResourceBlockResult {
  success: boolean;
  blockId: string;
  conflictReason?: string;
}

export interface CoreGateway {
  // 1. Session & RBAC
  getCurrentSession(): Promise<CoreSession | null>;
  checkPermission(permission: PermissionAction): Promise<boolean>;

  // 2. Orders & Bookings (Marketplace & Private)
  getOrders(filter?: {
    businessId?: string;
    branchId?: string;
    source?: OrderSource;
  }): Promise<Booking[]>;
  getOrderById(orderId: string): Promise<Booking | null>;
  createBooking(
    payload: CreateBookingRequestPayload & { source?: OrderSource },
    idempotencyKey: string
  ): Promise<Booking>;
  acceptOrder(orderId: string, idempotencyKey: string): Promise<Booking>;
  rejectOrder(
    orderId: string,
    reasonCode: string,
    reasonDetails: string,
    idempotencyKey: string
  ): Promise<Booking>;
  cancelOrder(orderId: string, reason: string, idempotencyKey: string): Promise<Booking>;
  completeOrder(orderId: string, idempotencyKey: string): Promise<Booking>;

  // 3. Remainder Payment Recording (Cash received by provider on event day)
  recordCashReceived(
    orderId: string,
    amountMinor: number,
    notes: string | undefined,
    idempotencyKey: string
  ): Promise<Payment>;

  // 4. Availability & Collision Math
  checkAvailability(query: SlotAvailabilityQuery): Promise<SlotAvailabilityResult>;
  requestResourceBlock(
    payload: ResourceBlockPayload,
    idempotencyKey: string
  ): Promise<ResourceBlockResult>;

  // 5. Financial, VAT, Pricing, Invoices, and Payments
  calculateOrderPricing(params: {
    grossAmountMinor: number;
    providerId: string;
    isTaxEnabled: boolean;
    taxRatePercent: number;
    isMarketplace: boolean;
  }): MoneyBreakdown;
  issueInvoice(payload: IssueInvoicePayload, idempotencyKey: string): Promise<Invoice>;
  getInvoices(filter?: { businessId?: string; branchId?: string }): Promise<Invoice[]>;
  getInvoiceById(invoiceId: string): Promise<Invoice | null>;
  recordManualPayment(payload: RecordPaymentPayload, idempotencyKey: string): Promise<Payment>;
  getPayments(filter?: { businessId?: string; branchId?: string }): Promise<Payment[]>;

  // 6. Two Customer Sources
  getCustomerProjection(orderId: string): Promise<AppCustomerOrderProjection | null>;
  getPrivateCustomers(providerId: string): Promise<PrivateCustomer[]>;
  getPrivateCustomerById(customerId: string): Promise<PrivateCustomer | null>;
  savePrivateCustomer(
    customer: Omit<PrivateCustomer, 'id' | 'createdAt'> & { id?: string },
    idempotencyKey: string
  ): Promise<PrivateCustomer>;
}
