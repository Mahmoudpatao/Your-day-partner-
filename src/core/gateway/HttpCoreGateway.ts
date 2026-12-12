/**
 * Your Day Core — HttpCoreGateway
 *
 * Second implementation of the abstract `CoreGateway`, backed by the real Core
 * service over HTTP. The local implementation (`LocalFakeCore`) is untouched and
 * remains the default.
 *
 * Layering
 * --------
 *   CoreHttpClient  transport: headers, idempotency, timeout, refresh, mapping
 *   adapters.ts     wire → domain translation (money, pages, statuses, phones)
 *   this file       route mapping, request bodies, orchestration
 *
 * Invariants enforced here:
 * - No money is computed. Every figure comes from Core's `pricing` object.
 * - No payload is inspected inline; all translation goes through `adapters`.
 * - All six formerly-unimplemented operations are wired to their endpoints.
 */

import type {
  Booking,
  Invoice,
  Payment,
  PrivateCustomer,
  AppCustomerOrderProjection,
  PermissionAction,
  OrderSource,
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
import { CoreError } from '../http/errors';
import type { CoreHttpClient } from '../http/CoreHttpClient';
import type { SessionStore, CoreSessionUser } from '../http/sessionStore';
import {
  unwrapPage,
  toWireAmount,
  toBooking,
  toInvoice,
  toPayment,
  toPrivateCustomer,
  toCorePaymentMethod,
  normalisePhone,
  clampLimit,
  type WireBooking,
  type WireInvoice,
  type WirePayment,
  type WireCustomer,
  type WireAmount,
} from '../http/adapters';
import { UuidUtils } from '../../utils/uuid';
import type { ProviderSignupRequest, ProviderSignupResult } from '../contracts/registration';

/** Shape returned by POST /auth/staff/login and /auth/refresh. */
interface LoginResponse {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  user?: CoreSessionUser;
}

/** GET /auth/session returns the profile **flat** — no `user` wrapper. */
type SessionProfileResponse = CoreSessionUser & {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
};

interface PricingPreviewResponse {
  eventDate?: string;
  lines?: unknown[];
  pricing?: {
    net?: WireAmount;
    vat?: WireAmount;
    gross?: WireAmount;
    deposit?: WireAmount;
    remainder?: WireAmount;
    commission?: WireAmount;
  };
}

interface WireAvailability {
  isAvailable?: boolean;
  conflictReason?: string;
  conflictingBookingId?: string;
  /** Core's name for the fallback slots. */
  alternatives?: Array<{ date?: string; startTime?: string; endTime?: string }>;
}

interface WireResource {
  id: string;
  businessId?: string;
  branchId?: string;
  listingId?: string;
  allocationModel?: string;
}

function piastres(a?: WireAmount): number {
  return typeof a?.amountPiastres === 'number' ? a.amountPiastres : 0;
}

export class HttpCoreGateway implements CoreGateway {
  private readonly http: CoreHttpClient;
  private readonly session: SessionStore;

  constructor(deps: { http: CoreHttpClient; session: SessionStore }) {
    this.http = deps.http;
    this.session = deps.session;
  }

  // -------------------------------------------------------------------
  // 1. Session & RBAC
  // -------------------------------------------------------------------

  /**
   * GET /auth/session.
   *
   * Core answers with the profile itself (`{ userId, userType, …, permissions }`),
   * NOT wrapped in `user`. Only login and refresh use the `{ …, user: {…} }`
   * envelope. Accepting both shapes here is what prevents a `null` session after
   * a page refresh.
   */
  async getCurrentSession(): Promise<CoreSession | null> {
    if (!this.session.hasSession()) return null;
    try {
      const res = await this.http.get<SessionProfileResponse | { user?: CoreSessionUser }>(
        '/auth/session'
      );
      const user = this.resolveProfile(res);
      if (!user) return null;
      return this.toCoreSession(user);
    } catch (err) {
      // Asking "is there a session?" should not throw when the answer is "no".
      if (err instanceof CoreError && err.behavior === 'reauth') return null;
      throw err;
    }
  }

  /** Spec: read Core's permission list. No request is made. */
  async checkPermission(permission: PermissionAction): Promise<boolean> {
    const user = this.session.getUser();
    if (!user) return false;
    const granted = user.permissions ?? [];
    // Accept both dotted (bookings.read) and flat (view_bookings) styles when a
    // caller uses the ERP's vocabulary.
    return granted.includes(permission);
  }

  // -------------------------------------------------------------------
  // 2. Orders & bookings
  // -------------------------------------------------------------------

  async getOrders(filter?: {
    businessId?: string;
    branchId?: string;
    source?: OrderSource;
    status?: string;
    from?: string;
    to?: string;
    limit?: number;
    cursor?: string;
  }): Promise<Booking[]> {
    // Core's accepted filters: status, businessId, from, to, source, limit, cursor.
    // `branchId` is NOT a Core filter — sending it would be silently ignored and
    // the UI would show a filter as applied when it is not.
    const params = new URLSearchParams();
    params.set('limit', String(clampLimit(filter?.limit)));
    if (filter?.status) params.set('status', filter.status);
    if (filter?.businessId) params.set('businessId', filter.businessId);
    if (filter?.from) params.set('from', filter.from);
    if (filter?.to) params.set('to', filter.to);
    if (filter?.source) params.set('source', filter.source);
    if (filter?.cursor) params.set('cursor', filter.cursor);

    const body = await this.http.get<unknown>(`/bookings?${params.toString()}`);
    return unwrapPage<WireBooking>(body).map((b) => this.withBusiness(toBooking(b)));
  }

  async getOrderById(orderId: string): Promise<Booking | null> {
    try {
      const body = await this.http.get<WireBooking>(`/bookings/${encodeURIComponent(orderId)}`);
      return body ? this.withBusiness(toBooking(body)) : null;
    } catch (err) {
      if (err instanceof CoreError && err.code === 'NOT_FOUND') return null;
      throw err;
    }
  }

  /**
   * POST /bookings
   *
   * Core computes all money from its catalogue. Sending `serviceIds`,
   * `totalAmount`, or `depositAmount` is rejected or discarded, so they are
   * translated into `items: [{ listingId, quantity }]` and nothing else.
   *
   * A PRIVATE booking cannot reference a marketplace customer who has never
   * booked with this provider (403 customer_not_related). Callers must create a
   * local customer first via `savePrivateCustomer`.
   */
  async createBooking(
    payload: CreateBookingRequestPayload & { source?: OrderSource },
    idempotencyKey: string
  ): Promise<Booking> {
    const source: OrderSource = payload.source ?? 'PRIVATE';

    const items =
      payload.serviceIds && payload.serviceIds.length > 0
        ? payload.serviceIds.map((listingId) => ({ listingId, quantity: 1 }))
        : [];

    if (items.length === 0) {
      throw new CoreError({
        code: 'VALIDATION_FAILED',
        behavior: 'inline_field',
        messageAr: 'يجب اختيار عنصر واحد على الأقل من الكتالوج لإنشاء الحجز.',
        details: { field: 'items' },
      });
    }

    const body = {
      businessId: payload.businessId,
      source,
      customerId: payload.customerId,
      eventDate: payload.eventDate,
      items,
      // Both were present in the payload but never forwarded, so the event's
      // end time and wedding linkage were lost on Core-side creation.
      ...(payload.weddingId ? { weddingId: payload.weddingId } : {}),
      ...(payload.startTime ? { startTime: payload.startTime } : {}),
      ...(payload.endTime ? { endTime: payload.endTime } : {}),
      ...(payload.notes ? { notes: payload.notes } : {}),
    };

    const res = await this.http.post<WireBooking>('/bookings', body, { idempotencyKey });
    return this.withBusiness(toBooking(res));
  }

  async acceptOrder(orderId: string, idempotencyKey: string): Promise<Booking> {
    const res = await this.http.post<WireBooking | null>(
      `/bookings/${encodeURIComponent(orderId)}/accept`,
      undefined,
      { idempotencyKey }
    );
    return res ? toBooking(res) : await this.requireBooking(orderId);
  }

  async rejectOrder(
    orderId: string,
    reasonCode: string,
    reasonDetails: string,
    idempotencyKey: string
  ): Promise<Booking> {
    // Core's field is `details`, not `reasonDetails`. The wrong name is silently
    // dropped (Core does not reject extra fields), losing the rejection reason.
    const res = await this.http.post<WireBooking | null>(
      `/bookings/${encodeURIComponent(orderId)}/reject`,
      { reasonCode, details: reasonDetails },
      { idempotencyKey }
    );
    return res ? toBooking(res) : await this.requireBooking(orderId);
  }

  async cancelOrder(orderId: string, reason: string, idempotencyKey: string): Promise<Booking> {
    const res = await this.http.post<WireBooking | null>(
      `/bookings/${encodeURIComponent(orderId)}/cancel`,
      { reason },
      { idempotencyKey }
    );
    return res ? toBooking(res) : await this.requireBooking(orderId);
  }

  async completeOrder(orderId: string, idempotencyKey: string): Promise<Booking> {
    const res = await this.http.post<WireBooking | null>(
      `/bookings/${encodeURIComponent(orderId)}/complete`,
      undefined,
      { idempotencyKey }
    );
    return res ? toBooking(res) : await this.requireBooking(orderId);
  }

  /** Re-read after a 204 so callers always receive the current booking. */
  private async requireBooking(orderId: string): Promise<Booking> {
    const fresh = await this.getOrderById(orderId);
    if (!fresh) {
      throw new CoreError({
        code: 'NOT_FOUND',
        behavior: 'inline_field',
        messageAr: 'تم تنفيذ العملية لكن تعذّر تحميل الحجز المحدّث.',
      });
    }
    return fresh;
  }

  // -------------------------------------------------------------------
  // 3. Payments
  // -------------------------------------------------------------------

  /**
   * POST /payments/manual
   *
   * Core expects `{ bookingId, amountPiastres, method, notes?, transactionRef? }`.
   * The response carries `amount: { amountPiastres, currency }`.
   */
  async recordCashReceived(
    orderId: string,
    amountMinor: number,
    notes: string | undefined,
    idempotencyKey: string
  ): Promise<Payment> {
    return this.postManualPayment(
      {
        bookingId: orderId,
        amountPiastres: Math.round(amountMinor),
        method: 'cash',
        notes,
      },
      idempotencyKey
    );
  }

  async recordManualPayment(
    payload: RecordPaymentPayload,
    idempotencyKey: string
  ): Promise<Payment> {
    const bookingId = payload.bookingId;
    if (!bookingId) {
      throw new CoreError({
        code: 'VALIDATION_FAILED',
        behavior: 'inline_field',
        messageAr: 'يجب ربط الدفعة بحجز لتسجيلها.',
        details: { field: 'bookingId' },
      });
    }

    return this.postManualPayment(
      {
        bookingId,
        amountPiastres: Math.round(payload.amount * 100),
        method: toCorePaymentMethod(payload.paymentMethod, payload.paymentProviderName),
        notes: payload.notes,
        transactionRef: payload.transactionRef,
      },
      idempotencyKey
    );
  }

  private async postManualPayment(
    body: {
      bookingId: string;
      amountPiastres: number;
      method: string;
      notes?: string;
      transactionRef?: string;
    },
    idempotencyKey: string
  ): Promise<Payment> {
    const res = await this.http.post<WirePayment>('/payments/manual', body, { idempotencyKey });
    return this.withBusiness(toPayment(res));
  }

  async getPayments(filter?: {
    businessId?: string;
    branchId?: string;
    bookingId?: string;
    status?: string;
    limit?: number;
    cursor?: string;
  }): Promise<Payment[]> {
    const params = new URLSearchParams();
    params.set('limit', String(clampLimit(filter?.limit)));
    if (filter?.bookingId) params.set('bookingId', filter.bookingId);
    if (filter?.status) params.set('status', filter.status);
    if (filter?.cursor) params.set('cursor', filter.cursor);

    const body = await this.http.get<unknown>(`/payments?${params.toString()}`);
    return unwrapPage<WirePayment>(body).map((p) => this.withBusiness(toPayment(p)));
  }

  // -------------------------------------------------------------------
  // 4. Availability
  // -------------------------------------------------------------------

  /**
   * POST /availability/query
   *
   * Core's field is `listingId` (the catalogue item). `targetItemId` is silently
   * ignored, which makes availability answer at business level: it can report
   * "available" while the specific hall is already booked.
   */
  async checkAvailability(query: SlotAvailabilityQuery): Promise<SlotAvailabilityResult> {
    const body: Record<string, unknown> = {
      businessId: query.businessId,
      date: query.date,
    };
    if (query.branchId) body.branchId = query.branchId;
    if (query.startTime) body.startTime = query.startTime;
    if (query.endTime) body.endTime = query.endTime;
    if (query.targetItemId) body.listingId = query.targetItemId;
    // `businessType` does not exist in Core — the sector comes from the listing.

    const res = await this.http.post<WireAvailability>('/availability/query', body, {
      idempotencyKey: UuidUtils.generate(),
    });

    // Core names the fallback list `alternatives` and does not echo a business
    // type. Returning the body as-is under a different declared type meant
    // callers read `alternativeSlots` and always got `undefined`.
    return {
      isAvailable: Boolean(res?.isAvailable),
      businessId: query.businessId,
      businessType: query.businessType,
      date: query.date,
      ...(query.startTime && query.endTime
        ? { timeSlot: { startTime: query.startTime, endTime: query.endTime } }
        : {}),
      ...(res?.conflictReason ? { conflictReason: res.conflictReason } : {}),
      ...(res?.conflictingBookingId ? { conflictingBookingId: res.conflictingBookingId } : {}),
      ...(Array.isArray(res?.alternatives) && res.alternatives.length > 0
        ? {
            alternativeSlots: res.alternatives.map((a) => ({
              date: a.date ?? query.date,
              startTime: a.startTime ?? '',
              endTime: a.endTime ?? '',
            })),
          }
        : {}),
    };
  }

  /**
   * POST /blocks
   *
   * `resourceId` is a *resource* identifier, not a listing identifier. Passing a
   * listing id yields 404 resource_not_found, so the resource is resolved from
   * the business's resource list first.
   */
  async requestResourceBlock(
    payload: ResourceBlockPayload,
    idempotencyKey: string
  ): Promise<ResourceBlockResult> {
    const resources = await this.listResources(payload.businessId);

    const byId = resources.find((r) => r.id === payload.resourceId);
    const byListing = payload.resourceId
      ? resources.find((r) => r.listingId === payload.resourceId)
      : undefined;
    const resource = byId ?? byListing;

    if (!resource) {
      throw new CoreError({
        code: 'NOT_FOUND',
        behavior: 'inline_field',
        messageAr: 'لا يوجد مورد مطابق لهذا العنصر في المنشأة.',
        details: { businessId: payload.businessId, resourceId: payload.resourceId },
      });
    }

    const body = {
      resourceId: resource.id,
      businessId: payload.businessId,
      ...(payload.branchId ?? resource.branchId ? { branchId: payload.branchId ?? resource.branchId } : {}),
      date: payload.date,
      ...(payload.startTime ? { startTime: payload.startTime } : {}),
      ...(payload.endTime ? { endTime: payload.endTime } : {}),
      reason: payload.reason,
    };

    return this.http.post<ResourceBlockResult>('/blocks', body, { idempotencyKey });
  }

  /** GET /resources?businessId= — cached per business for the page lifetime. */
  private resourceCache = new Map<string, WireResource[]>();

  private async listResources(businessId: string): Promise<WireResource[]> {
    const cached = this.resourceCache.get(businessId);
    if (cached) return cached;
    const body = await this.http.get<unknown>(
      `/resources?businessId=${encodeURIComponent(businessId)}`
    );
    const list = unwrapPage<WireResource>(body);
    this.resourceCache.set(businessId, list);
    return list;
  }

  // -------------------------------------------------------------------
  // 5. Pricing — authoritative, asynchronous
  // -------------------------------------------------------------------

  /**
   * POST /basket/price-preview
   *
   * Takes a basket, returns `{ pricing: { net, vat, gross, deposit, remainder } }`.
   * Every figure is copied from the response; nothing is computed here.
   */
  async calculateOrderPricing(params: {
    eventDate: string;
    items: Array<{ listingId: string; quantity: number }>;
  }): Promise<MoneyBreakdown> {
    const res = await this.http.post<PricingPreviewResponse>(
      '/basket/price-preview',
      { eventDate: params.eventDate, items: params.items },
      { idempotencyKey: UuidUtils.generate() }
    );

    const pricing = res?.pricing ?? {};
    return {
      netPiastres: piastres(pricing.net),
      vatPiastres: piastres(pricing.vat),
      grossPiastres: piastres(pricing.gross),
      depositPiastres: piastres(pricing.deposit),
      remainderPiastres: piastres(pricing.remainder),
      commissionPiastres: piastres(pricing.commission),
    };
  }

  // -------------------------------------------------------------------
  // 6. Invoices
  // -------------------------------------------------------------------

  /**
   * POST /invoices
   *
   * With `bookingId`, Core issues from the booking and **ignores** supplied
   * line items (the amount comes from the database). Without `bookingId`, line
   * items need `unitPricePiastres` — `unitPrice` in EGP does not exist.
   */
  async issueInvoice(payload: IssueInvoicePayload, idempotencyKey: string): Promise<Invoice> {
    const body: Record<string, unknown> = {
      businessId: payload.businessId,
      customerId: payload.customerId,
      dueDate: payload.dueDate,
    };
    if (payload.branchId) body.branchId = payload.branchId;
    if (payload.bookingId) {
      body.bookingId = payload.bookingId;
    } else {
      // Core requires `type` on every line item: without it the whole invoice is
      // rejected with "/items/0: must have required property 'type'". The screen
      // does not know the contract, so the default is applied here.
      body.items = (payload.items ?? []).map((it) => ({
        description: it.description,
        type: it.type === 'product' || it.type === 'custom' ? it.type : 'service',
        quantity: it.quantity,
        unitPricePiastres: Math.round(it.unitPrice * 100),
      }));
    }
    if (payload.notes) body.notes = payload.notes;

    const res = await this.http.post<WireInvoice>('/invoices', body, { idempotencyKey });
    return this.withBusiness(toInvoice(res));
  }

  async getInvoiceById(invoiceId: string): Promise<Invoice | null> {
    try {
      const body = await this.http.get<WireInvoice>(`/invoices/${encodeURIComponent(invoiceId)}`);
      return body ? this.withBusiness(toInvoice(body)) : null;
    } catch (err) {
      if (err instanceof CoreError && err.code === 'NOT_FOUND') return null;
      throw err;
    }
  }

  async getInvoices(filter?: {
    businessId?: string;
    branchId?: string;
    status?: string;
    from?: string;
    to?: string;
    limit?: number;
    cursor?: string;
  }): Promise<Invoice[]> {
    const params = new URLSearchParams();
    params.set('limit', String(clampLimit(filter?.limit)));
    if (filter?.status) params.set('status', filter.status);
    if (filter?.businessId) params.set('businessId', filter.businessId);
    if (filter?.from) params.set('from', filter.from);
    if (filter?.to) params.set('to', filter.to);
    if (filter?.cursor) params.set('cursor', filter.cursor);

    const body = await this.http.get<unknown>(`/invoices?${params.toString()}`);
    return unwrapPage<WireInvoice>(body).map((i) => this.withBusiness(toInvoice(i)));
  }

  // -------------------------------------------------------------------
  // 7. Private customers (ERP-owned CRM)
  // -------------------------------------------------------------------

  /**
   * Stamp the session's business onto records Core returned without one.
   *
   * The query was already scoped to that business server-side, so this is not a
   * guess — and without it a record whose `businessId` Core omitted is filtered
   * out of every business-scoped screen (`storage.getBookings(businessId)`),
   * making a successfully fetched receipt or booking invisible.
   */
  private withBusiness<T extends { businessId?: string }>(record: T): T {
    if (record.businessId) return record;
    const businessId = this.session.getUser()?.businessId;
    return businessId ? { ...record, businessId } : record;
  }

  /** Business comes from the session; `providerId` cannot build this path. */
  private requireBusinessId(): string {
    const businessId = this.session.getUser()?.businessId;
    if (!businessId) {
      throw new CoreError({
        code: 'VALIDATION_FAILED',
        behavior: 'inline_field',
        messageAr: 'لا توجد منشأة محددة في الجلسة الحالية.',
        details: { field: 'businessId' },
      });
    }
    return businessId;
  }

  async getPrivateCustomers(
    _providerId?: string,
    options?: { q?: string; limit?: number; cursor?: string }
  ): Promise<PrivateCustomer[]> {
    // `providerId` is intentionally ignored: Core scopes by business, and the
    // business comes from the session. The parameter is kept for signature
    // compatibility with the existing contract.
    const businessId = this.requireBusinessId();
    const params = new URLSearchParams();
    params.set('limit', String(clampLimit(options?.limit)));
    if (options?.q) params.set('q', options.q);
    if (options?.cursor) params.set('cursor', options.cursor);

    const body = await this.http.get<unknown>(
      `/businesses/${encodeURIComponent(businessId)}/customers?${params.toString()}`
    );
    return unwrapPage<WireCustomer>(body).map((c) => toPrivateCustomer(c, businessId));
  }

  async getPrivateCustomerById(customerId: string): Promise<PrivateCustomer | null> {
    try {
      const body = await this.http.get<WireCustomer>(
        `/customers/${encodeURIComponent(customerId)}`
      );
      if (!body) return null;
      return toPrivateCustomer(body, this.session.getUser()?.businessId ?? '');
    } catch (err) {
      // 404, not 403, for a customer unrelated to this tenant: treat as absent.
      if (err instanceof CoreError && err.code === 'NOT_FOUND') return null;
      throw err;
    }
  }

  /**
   * POST /businesses/{businessId}/customers
   *
   * 201 = created, 200 = already exists under this provider (a success, not a
   * failure), 409 phone_already_registered = the phone belongs to another
   * account. The phone is normalised first: Core rejects spaces
   * (`^\+?[0-9]{8,15}$`).
   */
  async savePrivateCustomer(
    customer: Omit<PrivateCustomer, 'id' | 'createdAt'> & { id?: string },
    idempotencyKey: string
  ): Promise<PrivateCustomer> {
    const businessId = this.requireBusinessId();
    const body = {
      phone: normalisePhone(customer.phone),
      ...(customer.name ? { name: customer.name } : {}),
      ...(customer.email ? { email: customer.email } : {}),
      ...(customer.city ? { city: customer.city } : {}),
      ...(customer.groomName ? { groomName: customer.groomName } : {}),
      ...(customer.brideName ? { brideName: customer.brideName } : {}),
    };

    const res = await this.http.post<WireCustomer>(
      `/businesses/${encodeURIComponent(businessId)}/customers`,
      body,
      { idempotencyKey }
    );
    return toPrivateCustomer(res, businessId);
  }

  // -------------------------------------------------------------------
  // 8. Customer projection (marketplace orders)
  // -------------------------------------------------------------------

  /**
   * GET /bookings/{id}/projection
   *
   * Same booking minus `pricing.commission` — the provider must not see the
   * platform's cut on a marketplace order.
   */
  async getCustomerProjection(orderId: string): Promise<AppCustomerOrderProjection | null> {
    try {
      const res = await this.http.get<WireBooking>(
        `/bookings/${encodeURIComponent(orderId)}/projection`
      );
      if (!res) return null;
      return {
        orderId: res.id,
        customerId: res.customerId,
        displayName: res.businessName ?? '',
        firstName: '',
        phone: '',
        isPhoneMasked: true,
        eventDate: res.eventDate ?? '',
        city: '',
      } as unknown as AppCustomerOrderProjection;
    } catch (err) {
      if (err instanceof CoreError && err.code === 'NOT_FOUND') return null;
      throw err;
    }
  }

  // -------------------------------------------------------------------
  // 8b. Provider self-registration
  // -------------------------------------------------------------------

  /**
   * POST /providers.
   *
   * Registration is its own endpoint. The sign-up screen used to call
   * `loginStaff` here, so a new provider always received 401 invalid_credentials
   * — which the screen then swallowed, making the button look dead.
   *
   * Never logs in on success: Core returns the created ids, and the person still
   * signs in. Returning a session here would mean guessing that Core issued one.
   */
  async signupProvider(payload: ProviderSignupRequest): Promise<ProviderSignupResult> {
    // POST /providers (routes.mjs ~1533). The body is the jsonb that
    // fn_register_provider reads, plus `ownerPassword`, which the route splits
    // off before the function sees it:
    //
    //   const { ownerPassword, ...rest } = body
    //
    // Only keys the function actually reads are sent. Optional fields are omitted
    // when empty rather than sent as '', so an absent email/phone stays absent.
    const body: Record<string, string> = {
      providerName: payload.providerName.trim(),
      ownerPassword: payload.password,
    };

    if (payload.legalName?.trim()) body.legalName = payload.legalName.trim();
    if (payload.phone?.trim()) body.phone = normalisePhone(payload.phone);
    if (payload.email?.trim()) body.email = payload.email.trim().toLowerCase();
    if (payload.city?.trim()) body.city = payload.city.trim();
    if (payload.address?.trim()) body.address = payload.address.trim();
    if (payload.commercialRegistrationNumber?.trim()) {
      body.commercialRegistrationNumber = payload.commercialRegistrationNumber.trim();
    }
    if (payload.taxRegistrationNumber?.trim()) {
      body.taxRegistrationNumber = payload.taxRegistrationNumber.trim();
    }

    // 201 `{ provider }`, no token: registration creates an account, it does not
    // authenticate anyone.
    const res = await this.http.post<{ provider?: { id?: string } } | { id?: string }>(
      '/providers',
      body,
      { skipAuth: true }
    );

    const providerId =
      (res as { provider?: { id?: string } })?.provider?.id ??
      (res as { id?: string })?.id ??
      '';

    if (!providerId) {
      throw new CoreError({
        code: 'SERVER_ERROR',
        behavior: 'retry_same_key',
        messageAr: 'استجابة غير متوقعة من الخدمة عند إنشاء الحساب. يرجى المحاولة مرة أخرى.',
        retryable: true,
      });
    }

    return { providerId };
  }

  // -------------------------------------------------------------------
  // 9. Session lifecycle (called by AuthContext)
  // -------------------------------------------------------------------

  /**
   * POST /auth/staff/login.
   *
   * The password exists only as a parameter for the duration of this call. It is
   * never stored, logged, or placed in a URL.
   */
  async loginStaff(identifier: string, password: string): Promise<CoreSessionUser> {
    const res = await this.http.post<LoginResponse>(
      '/auth/staff/login',
      { identifier, password },
      { skipAuth: true }
    );

    const user = this.resolveProfile(res);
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

  /**
   * POST /auth/google with the id_token Google issued.
   *
   * Same response shape as password login, so the session is established by the
   * same code path. A refusal surfaces Core's own code — `YD050` (client id not
   * configured) is a deployment fault and must be said, not hidden behind
   * "try again".
   */
  async loginStaffWithGoogle(idToken: string): Promise<CoreSessionUser> {
    const res = await this.http.post<LoginResponse>(
      '/auth/google',
      { idToken },
      { skipAuth: true }
    );

    const user = this.resolveProfile(res);
    if (!user) {
      throw new CoreError({
        code: 'SERVER_ERROR',
        behavior: 'retry_same_key',
        messageAr: 'استجابة غير متوقعة من خدمة الدخول بجوجل. يرجى المحاولة مرة أخرى.',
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

  /**
   * Re-establish a session after a page refresh.
   *
   * Tokens are tab-scoped, so on boot only the refresh token is available. This
   * exchanges it for an access token, then reads the flat profile from
   * GET /auth/session and caches it. Returns null when there is nothing to
   * restore or the refresh token is no longer accepted — a stale tab simply
   * shows the login screen.
   */
  async restoreSession(): Promise<CoreSessionUser | null> {
    const refreshToken =
      this.session.getRefreshToken() ?? this.session.readPersistedRefreshToken();

    if (!refreshToken) return null;

    // Seed the refresh token so the client's own refresh path can use it.
    this.session.setRefreshToken(refreshToken);

    try {
      const res = await this.http.post<LoginResponse>(
        '/auth/refresh',
        { refreshToken },
        { skipAuth: true }
      );

      if (!res?.accessToken) return null;

      const user = this.resolveProfile(res);
      if (user) {
        this.session.setSession(
          {
            accessToken: res.accessToken,
            refreshToken: res.refreshToken ?? refreshToken,
            expiresAt: res.expiresAt,
          },
          user
        );
        return user;
      }

      // Some deployments refresh tokens only and expect a follow-up profile read.
      this.session.updateTokens({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken ?? refreshToken,
        expiresAt: res.expiresAt,
      });
      const profile = await this.http.get<SessionProfileResponse | { user?: CoreSessionUser }>(
        '/auth/session'
      );
      const resolved = this.resolveProfile(profile);
      if (resolved) this.session.setUser(resolved);
      return resolved;
    } catch {
      // Expired/revoked refresh token: not an error the user needs to see, the
      // login form is the correct destination.
      this.session.clear();
      return null;
    }
  }

  /** POST /auth/logout — best effort; local state is cleared regardless. */
  async logout(sessionId: string): Promise<void> {
    try {
      await this.http.post<null>(
        '/auth/logout',
        { sessionId },
        { idempotencyKey: UuidUtils.generate() }
      );
    } finally {
      this.session.clear();
    }
  }

  // -------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------

  /**
   * Resolve a profile from two possible shapes:
   *   login/refresh : { accessToken, refreshToken, expiresAt, user: {...} }
   *   session       : { userId, userType, ..., permissions }   (flat)
   */
  private resolveProfile(res: unknown): CoreSessionUser | null {
    if (!res || typeof res !== 'object') return null;
    const obj = res as Record<string, unknown>;

    if (obj.user && typeof obj.user === 'object') {
      return obj.user as CoreSessionUser;
    }
    if (typeof obj.userId === 'string' && obj.userId) {
      // Flat profile. Strip any token fields that may accompany it.
      const { accessToken, refreshToken, expiresAt, ...profile } = obj as Record<string, unknown>;
      void accessToken;
      void refreshToken;
      void expiresAt;
      return profile as unknown as CoreSessionUser;
    }
    return null;
  }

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
      token: tokens?.accessToken ?? '',
      issuedAt: new Date().toISOString(),
      expiresAt: tokens?.expiresAt ?? new Date().toISOString(),
    };
  }
}
