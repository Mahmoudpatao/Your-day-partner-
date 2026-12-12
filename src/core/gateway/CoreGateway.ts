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
import type { ProviderSignupRequest, ProviderSignupResult } from '../contracts/registration';
import type { CoreSessionUser } from '../http/sessionStore';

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
  /**
   * POST /auth/providers/register — self-registration, not a login.
   *
   * Core creates provider + business + branch + owner credentials atomically.
   * Throws a CoreError carrying the server's own code/message on failure.
   */
  signupProvider(payload: ProviderSignupRequest): Promise<ProviderSignupResult>;
  /**
   * POST /auth/staff/google — exchange a Google id_token for a Core session.
   *
   * Core validates the token and resolves the staff member itself; the client
   * never trusts the profile it can decode locally.
   */
  loginStaffWithGoogle(idToken: string): Promise<CoreSessionUser>;
  checkPermission(permission: PermissionAction): Promise<boolean>;

  // 2. Orders & Bookings (Marketplace & Private)
  /**
   * List bookings.
   *
   * `limit`/`cursor` are the pagination contract (Core caps `limit` at 100).
   * `branchId` is carried for local-mode parity but is NOT a Core filter — the
   * HTTP implementation drops it rather than pretending it was applied.
   */
  getOrders(filter?: {
    businessId?: string;
    branchId?: string;
    source?: OrderSource;
    status?: string;
    from?: string;
    to?: string;
    limit?: number;
    cursor?: string;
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
  /**
   * Authoritative pricing.
   *
   * Asynchronous because Core computes it from its own catalogue and tax policy
   * (`POST /basket/price-preview`). A synchronous signature cannot carry a
   * network result, and returning a locally computed or zeroed breakdown would
   * display a price the server never quoted.
   *
   * `pricing` is the only source of tax, deposit, and commission. Clients must
   * not recompute them.
   */
  calculateOrderPricing(params: {
    eventDate: string;
    items: Array<{ listingId: string; quantity: number }>;
  }): Promise<MoneyBreakdown>;
  issueInvoice(payload: IssueInvoicePayload, idempotencyKey: string): Promise<Invoice>;
  getInvoices(filter?: {
    businessId?: string;
    branchId?: string;
    status?: string;
    from?: string;
    to?: string;
    limit?: number;
    cursor?: string;
  }): Promise<Invoice[]>;
  getInvoiceById(invoiceId: string): Promise<Invoice | null>;
  recordManualPayment(payload: RecordPaymentPayload, idempotencyKey: string): Promise<Payment>;
  getPayments(filter?: {
    businessId?: string;
    branchId?: string;
    bookingId?: string;
    status?: string;
    limit?: number;
    cursor?: string;
  }): Promise<Payment[]>;

  // 6. Two Customer Sources
  getCustomerProjection(orderId: string): Promise<AppCustomerOrderProjection | null>;
  /**
   * `providerId` is retained for signature compatibility only — Core scopes
   * customers by the session's business, not by provider.
   */
  getPrivateCustomers(
    providerId?: string,
    options?: { q?: string; limit?: number; cursor?: string }
  ): Promise<PrivateCustomer[]>;
  getPrivateCustomerById(customerId: string): Promise<PrivateCustomer | null>;
  savePrivateCustomer(
    customer: Omit<PrivateCustomer, 'id' | 'createdAt'> & { id?: string },
    idempotencyKey: string
  ): Promise<PrivateCustomer>;
}
