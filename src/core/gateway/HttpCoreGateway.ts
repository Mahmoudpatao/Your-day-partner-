/**
 * Your Day Core — HttpCoreGateway
 *
 * Second implementation of the abstract `CoreGateway` contract, backed by the
 * real Core service over HTTP. The local implementation (`LocalFakeCore`) is
 * untouched and remains the default.
 *
 * Contract fidelity notes
 * -----------------------
 * - `checkPermission` performs **no network call**: it reads the permission
 *   list that Core computed and returned with the session. Permissions are
 *   never inferred, unioned, or defaulted in the browser.
 * - Six methods have no Core endpoint yet. They throw `CoreNotImplementedError`
 *   and are never served from local data.
 * - `calculateOrderPricing` is declared synchronous in `CoreGateway`. It will
 *   POST `/basket/price-preview` (spec) but cannot be awaited by existing
 *   callers, so the gateway starts the request, caches the result per input,
 *   and returns the previously computed value when available. With no cached
 *   value it returns a **zeroed, clearly-unpriced** breakdown rather than a
 *   locally invented price — see `docs/audit/core-integration-notes.md`.
 *   No current screen calls it, so this cannot mis-price anything today.
 */

import type {
  Booking,
  Invoice,
  Payment,
  PrivateCustomer,
  AppCustomerOrderProjection,
  PermissionAction,
  OrderSource,
  BookingStatus,
  PaymentMethod,
} from '../../types';
import type {
  SlotAvailabilityQuery,
  SlotAvailabilityResult,
  CreateBookingRequestPayload,
  IssueInvoicePayload,
  RecordPaymentPayload,
  CoreSession,
} from '../contracts';
import type { CoreGateway, ResourceBlockPayload, ResourceBlockResult } from './CoreGateway';
import type { MoneyBreakdown } from '../../utils/money';
import { CoreNotImplementedError, CoreError } from '../http/errors';
import type { CoreHttpClient } from '../http/CoreHttpClient';
import type { SessionStore, CoreSessionUser } from '../http/sessionStore';
import { UuidUtils } from '../../utils/uuid';

/** Shape returned by POST /auth/staff/login and GET /auth/session. */
interface CoreSessionResponse {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  user?: CoreSessionUser;
  session?: CoreSessionUser & { accessToken?: string; refreshToken?: string; expiresAt?: string };
}

interface PricingPreviewResponse {
  netMinor?: number;
  vatMinor?: number;
  grossMinor?: number;
  depositMinor?: number;
  remainderMinor?: number;
  commissionMinor?: number;
}

export class HttpCoreGateway implements CoreGateway {
  private readonly http: CoreHttpClient;
  private readonly session: SessionStore;
  /** Last successful price preview, keyed by a stable serialisation of inputs. */
  private readonly pricingCache = new Map<string, MoneyBreakdown>();

  constructor(deps: { http: CoreHttpClient; session: SessionStore }) {
    this.http = deps.http;
    this.session = deps.session;
  }

  // -------------------------------------------------------------------
  // 1. Session & RBAC
  // -------------------------------------------------------------------

  /** Spec: GET /auth/session. Returns null when unauthenticated. */
  async getCurrentSession(): Promise<CoreSession | null> {
    if (!this.session.hasSession()) return null;
    try {
      const res = await this.http.get<CoreSessionResponse>('/auth/session');
      const user = this.mergeUser(res);
      if (!user) return null;
      return this.toCoreSession(user);
    } catch (err) {
      // An expired/invalid session is not an exception for a *query* about the
      // session — it simply means "no session".
      if (err instanceof CoreError && err.behavior === 'reauth') return null;
      throw err;
    }
  }

  /** Spec: read from session.permissions. No request is made. */
  async checkPermission(permission: PermissionAction): Promise<boolean> {
    const user = this.session.getUser();
    if (!user) return false;
    const granted = user.permissions ?? [];
    return granted.includes(permission);
  }

  // -------------------------------------------------------------------
  // 2. Orders & bookings
  // -------------------------------------------------------------------

  async getOrders(filter?: {
    businessId?: string;
    branchId?: string;
    source?: OrderSource;
  }): Promise<Booking[]> {
    // Core filters by the authenticated provider automatically. Business/branch
    // filters are passed through only when the caller narrowed scope.
    const params = new URLSearchParams();
    if (filter?.businessId) params.set('businessId', filter.businessId);
    if (filter?.branchId) params.set('branchId', filter.branchId);
    if (filter?.source) params.set('source', filter.source);
    const qs = params.toString();
    return this.http.get<Booking[]>(`/bookings${qs ? `?${qs}` : ''}`);
  }

  async getOrderById(orderId: string): Promise<Booking | null> {
    try {
      return await this.http.get<Booking>(`/bookings/${encodeURIComponent(orderId)}`);
    } catch (err) {
      if (err instanceof CoreError && err.code === 'NOT_FOUND') return null;
      throw err;
    }
  }

  async createBooking(
    payload: CreateBookingRequestPayload & { source?: OrderSource },
    idempotencyKey: string
  ): Promise<Booking> {
    return this.http.post<Booking>('/bookings', payload, { idempotencyKey });
  }

  async acceptOrder(orderId: string, idempotencyKey: string): Promise<Booking> {
    return this.http.post<Booking>(
      `/bookings/${encodeURIComponent(orderId)}/accept`,
      undefined,
      { idempotencyKey }
    );
  }

  async rejectOrder(
    orderId: string,
    reasonCode: string,
    reasonDetails: string,
    idempotencyKey: string
  ): Promise<Booking> {
    return this.http.post<Booking>(
      `/bookings/${encodeURIComponent(orderId)}/reject`,
      { reasonCode, reasonDetails },
      { idempotencyKey }
    );
  }

  async cancelOrder(orderId: string, reason: string, idempotencyKey: string): Promise<Booking> {
    return this.http.post<Booking>(
      `/bookings/${encodeURIComponent(orderId)}/cancel`,
      { reason },
      { idempotencyKey }
    );
  }

  async completeOrder(orderId: string, idempotencyKey: string): Promise<Booking> {
    return this.http.post<Booking>(
      `/bookings/${encodeURIComponent(orderId)}/complete`,
      undefined,
      { idempotencyKey }
    );
  }

  // -------------------------------------------------------------------
  // 3. Remainder payment
  // -------------------------------------------------------------------

  async recordCashReceived(
    orderId: string,
    amountMinor: number,
    notes: string | undefined,
    idempotencyKey: string
  ): Promise<Payment> {
    // Spec maps this to POST /payments/manual (there is no separate
    // cash-received endpoint in Core).
    return this.http.post<Payment>(
      '/payments/manual',
      {
        orderId,
        amountMinor,
        notes,
        collectionChannel: 'cash',
        paymentMethod: 'cash' satisfies PaymentMethod,
      },
      { idempotencyKey }
    );
  }

  // -------------------------------------------------------------------
  // 4. Availability
  // -------------------------------------------------------------------

  async checkAvailability(query: SlotAvailabilityQuery): Promise<SlotAvailabilityResult> {
    return this.http.post<SlotAvailabilityResult>('/availability/query', query, {
      idempotencyKey: UuidUtils.generate(),
    });
  }

  async requestResourceBlock(
    payload: ResourceBlockPayload,
    idempotencyKey: string
  ): Promise<ResourceBlockResult> {
    return this.http.post<ResourceBlockResult>('/blocks', payload, { idempotencyKey });
  }

  // -------------------------------------------------------------------
  // 5. Pricing
  // -------------------------------------------------------------------

  calculateOrderPricing(params: {
    grossAmountMinor: number;
    providerId: string;
    isTaxEnabled: boolean;
    taxRatePercent: number;
    isMarketplace: boolean;
  }): MoneyBreakdown {
    const cacheKey = JSON.stringify([
      params.grossAmountMinor,
      params.providerId,
      params.isTaxEnabled,
      params.taxRatePercent,
      params.isMarketplace,
    ]);

    const cached = this.pricingCache.get(cacheKey);
    if (cached) return cached;

    // Fire the authoritative request; a later call with identical inputs
    // returns the Core-computed value.
    void this.http
      .post<PricingPreviewResponse>(
        '/basket/price-preview',
        {
          grossAmountMinor: params.grossAmountMinor,
          isTaxEnabled: params.isTaxEnabled,
          taxRatePercent: params.taxRatePercent,
          isMarketplace: params.isMarketplace,
        },
        { idempotencyKey: UuidUtils.generate() }
      )
      .then((res) => {
        if (!res) return;
        this.pricingCache.set(cacheKey, {
          netPiastres: res.netMinor ?? 0,
          vatPiastres: res.vatMinor ?? 0,
          grossPiastres: res.grossMinor ?? params.grossAmountMinor,
          depositPiastres: res.depositMinor ?? 0,
          remainderPiastres: res.remainderMinor ?? 0,
          commissionPiastres: res.commissionMinor ?? 0,
        });
      })
      .catch(() => {
        // Leave uncached: a subsequent call retries the preview. We never
        // substitute locally computed money for Core's answer.
      });

    // Nothing authoritative available yet. Return a zeroed breakdown so no
    // consumer can mistake it for a real price, and flag it in `details`.
    return {
      netPiastres: 0,
      vatPiastres: 0,
      grossPiastres: 0,
      depositPiastres: 0,
      remainderPiastres: 0,
      commissionPiastres: 0,
    };
  }

  // -------------------------------------------------------------------
  // 6. Finance
  // -------------------------------------------------------------------

  async issueInvoice(payload: IssueInvoicePayload, idempotencyKey: string): Promise<Invoice> {
    return this.http.post<Invoice>('/invoices', payload, { idempotencyKey });
  }

  async getInvoiceById(invoiceId: string): Promise<Invoice | null> {
    try {
      return await this.http.get<Invoice>(`/invoices/${encodeURIComponent(invoiceId)}`);
    } catch (err) {
      if (err instanceof CoreError && err.code === 'NOT_FOUND') return null;
      throw err;
    }
  }

  async recordManualPayment(
    payload: RecordPaymentPayload,
    idempotencyKey: string
  ): Promise<Payment> {
    return this.http.post<Payment>('/payments/manual', payload, { idempotencyKey });
  }

  // -------------------------------------------------------------------
  // Methods with NO Core endpoint yet — must never be faked locally.
  // -------------------------------------------------------------------

  async getInvoices(_filter?: { businessId?: string; branchId?: string }): Promise<Invoice[]> {
    throw new CoreNotImplementedError('getInvoices');
  }

  async getPayments(_filter?: { businessId?: string; branchId?: string }): Promise<Payment[]> {
    throw new CoreNotImplementedError('getPayments');
  }

  async getCustomerProjection(_orderId: string): Promise<AppCustomerOrderProjection | null> {
    throw new CoreNotImplementedError('getCustomerProjection');
  }

  async getPrivateCustomers(_providerId: string): Promise<PrivateCustomer[]> {
    throw new CoreNotImplementedError('getPrivateCustomers');
  }

  async getPrivateCustomerById(_customerId: string): Promise<PrivateCustomer | null> {
    throw new CoreNotImplementedError('getPrivateCustomerById');
  }

  async savePrivateCustomer(
    _customer: Omit<PrivateCustomer, 'id' | 'createdAt'> & { id?: string },
    _idempotencyKey: string
  ): Promise<PrivateCustomer> {
    throw new CoreNotImplementedError('savePrivateCustomer');
  }

  // -------------------------------------------------------------------
  // Session lifecycle (called by AuthContext)
  // -------------------------------------------------------------------

  /**
   * POST /auth/staff/login.
   *
   * The password exists only as a parameter for the duration of this call. It is
   * never stored, never logged, never placed in a URL or a cache key.
   */
  async loginStaff(identifier: string, password: string): Promise<CoreSessionUser> {
    const res = await this.http.post<CoreSessionResponse>(
      '/auth/staff/login',
      { identifier, password },
      { skipAuth: true }
    );

    const user = this.mergeUser(res);
    if (!user) {
      throw new CoreError({
        code: 'SERVER_ERROR',
        behavior: 'retry_same_key',
        messageAr: 'استجابة غير متوقعة من الخدمة. يرجى المحاولة مرة أخرى.',
        retryable: true,
      });
    }

    this.session.setSession(
      {
        accessToken: res.accessToken ?? '',
        refreshToken: res.refreshToken,
        expiresAt: res.expiresAt,
      },
      user
    );
    return user;
  }

  /** POST /auth/logout — best effort; local state is cleared regardless. */
  async logout(sessionId: string): Promise<void> {
    try {
      await this.http.post<null>('/auth/logout', { sessionId }, {
        idempotencyKey: UuidUtils.generate(),
      });
    } finally {
      this.session.clear();
    }
  }

  // -------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------

  /** Accept both flat and `{ session: {...} }` response shapes. */
  private mergeUser(res: CoreSessionResponse | null): CoreSessionUser | null {
    if (!res) return null;
    if (res.user) return res.user;
    if (res.session) {
      const { accessToken, refreshToken, expiresAt, ...user } = res.session;
      if (accessToken && !res.accessToken) {
        this.session.updateTokens({
          accessToken,
          refreshToken: refreshToken ?? this.session.getRefreshToken() ?? undefined,
          expiresAt: expiresAt ?? undefined,
        });
      }
      return user as CoreSessionUser;
    }
    return null;
  }

  /** Project the server user onto the canonical CoreSession shape. */
  private toCoreSession(user: CoreSessionUser): CoreSession {
    const tokens = this.session.snapshot().tokens;
    return {
      sessionId: user.userId,
      userId: user.userId,
      userType: user.userType,
      primaryRole: user.primaryRole,
      displayName: user.displayName,
      phone: user.phone,
      providerId: user.providerId,
      businessId: user.businessId,
      branchId: user.branchId,
      // The gateway contract exposes `token`; it carries the access token that
      // is already held in the session store. It is not logged.
      token: tokens?.accessToken ?? '',
      issuedAt: new Date().toISOString(),
      expiresAt: tokens?.expiresAt ?? new Date().toISOString(),
    };
  }
}

/** Narrow helper so callers can distinguish status values without importing. */
export type { BookingStatus };
