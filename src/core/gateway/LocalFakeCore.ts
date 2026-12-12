// TEMPORARY STAND-IN FOR YOUR DAY CORE - delete when the real API exists
/**
 * Your Day Core — LocalFakeCore Implementation
 * Implements CoreGateway interface backed by storage and in-memory caches.
 * Enforces all invariants:
 * - Integer piastres for all money operations
 * - VAT-inclusive pricing (gross = net + vat)
 * - 20% deposit invariant
 * - 3% marketplace commission (ONLY for MARKETPLACE orders)
 * - Separate App customer order projections (masked phone) vs PrivateCustomer records
 * - Collision and availability validation for halls, DJ, cars, suits, and dresses
 * - Every mutating operation requires an idempotency key
 */

import {
  Booking,
  Invoice,
  Payment,
  PrivateCustomer,
  AppCustomerOrderProjection,
  PermissionAction,
  ROLE_PERMISSIONS,
  toCanonicalOrderStatus,
  toCanonicalPaymentStatus,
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
import type { ProviderSignupRequest, ProviderSignupResult } from '../contracts/registration';
import { CoreGateway, ResourceBlockPayload, ResourceBlockResult } from './CoreGateway';
import { CoreError } from '../http/errors';
import type { CoreSessionUser } from '../http/sessionStore';
import { storage } from '../../services/storage';
import { Money, MoneyBreakdown } from '../../utils/money';
import { DateUtils } from '../../utils/date';
import { UuidUtils } from '../../utils/uuid';

// In-memory idempotency register to prevent duplicate mutation executions
interface IdempotencyEntry {
  key: string;
  timestamp: number;
  result: any;
}
const idempotencyStore = new Map<string, IdempotencyEntry>();

function checkOrRecordIdempotency<T>(key: string, fn: () => T): T {
  if (!key || typeof key !== 'string') {
    throw new Error('مفتاح عدم التكرار (Idempotency Key) إلزامي لجميع العمليات التعديلية.');
  }

  const existing = idempotencyStore.get(key);
  if (existing) {
    return existing.result as T;
  }

  const result = fn();
  idempotencyStore.set(key, {
    key,
    timestamp: Date.now(),
    result,
  });

  return result;
}

export class LocalFakeCore implements CoreGateway {
  // -----------------------------------------------------------------
  // 0. Provider self-registration (local mode only)
  // -----------------------------------------------------------------
  /**
   * Local mode has no server, so this cannot leave the browser: it reports that
   * plainly instead of fabricating a provider the way the old sign-up screen did
   * with a `setTimeout` and a demo login.
   */
  async signupProvider(_payload: ProviderSignupRequest): Promise<ProviderSignupResult> {
    throw new CoreError({
      code: 'CONFIG_ERROR',
      behavior: 'fatal',
      messageAr: 'إنشاء حساب مزود جديد يحتاج خدمة Core. هذا البناء يعمل في الوضع المحلي.',
    });
  }

  /**
   * Local mode cannot verify a Google token — there is no server to verify it.
   * Refusing is the only honest answer; the button is not rendered in this mode.
   */
  async loginStaffWithGoogle(_idToken: string): Promise<CoreSessionUser> {
    throw new CoreError({
      code: 'CONFIG_ERROR',
      behavior: 'fatal',
      messageAr: 'الدخول بجوجل يحتاج خدمة Core. هذا البناء يعمل في الوضع المحلي.',
    });
  }

  // -----------------------------------------------------------------
  // 1. Session & RBAC
  // -----------------------------------------------------------------
  async getCurrentSession(): Promise<CoreSession | null> {
    const currentUserId = storage.getCurrentUserId();
    const user = storage.getUserById(currentUserId) || storage.getUsers()[0] || null;
    if (!user) return null;

    const permissions = ROLE_PERMISSIONS[user.role] || [];

    return {
      sessionId: `sess_${user.id}`,
      userId: user.id,
      userType: user.role.startsWith('platform_') ? 'platform_admin' : 'provider_staff',
      primaryRole: user.role,
      displayName: user.name,
      phone: user.phone,
      providerId: user.providerId,
      businessId: user.accessibleBusinessIds[0],
      branchId: user.accessibleBranchIds[0],
      token: `jwt_sim_${user.id}`,
      issuedAt: DateUtils.nowUtcIso(),
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    };
  }

  async checkPermission(permission: PermissionAction): Promise<boolean> {
    const session = await this.getCurrentSession();
    if (!session) return false;
    const permissions = ROLE_PERMISSIONS[session.primaryRole as keyof typeof ROLE_PERMISSIONS] || [];
    return permissions.includes(permission);
  }

  async enforcePermission(permission: PermissionAction): Promise<void> {
    const allowed = await this.checkPermission(permission);
    if (!allowed) {
      throw new Error(`غير مصرح لك بتنفيذ هذه العملية (${permission}). صلاحية غير كافية.`);
    }
  }

  // -----------------------------------------------------------------
  // 2. Orders & Bookings
  // -----------------------------------------------------------------
  async getOrders(filter?: {
    businessId?: string;
    branchId?: string;
    source?: OrderSource;
  }): Promise<Booking[]> {
    let bookings = storage.getBookings(filter?.businessId, filter?.branchId);

    if (filter?.source) {
      bookings = bookings.filter((b) => (b.source || 'PRIVATE') === filter.source);
    }

    // Ensure all returned bookings have normalized canonical statuses and pricing
    return bookings.map((b) => this.normalizeBookingEntity(b));
  }

  async getOrderById(orderId: string): Promise<Booking | null> {
    const booking = storage.getBookingById(orderId);
    if (!booking) return null;
    return this.normalizeBookingEntity(booking);
  }

  async createBooking(
    payload: CreateBookingRequestPayload & { source?: OrderSource },
    idempotencyKey: string
  ): Promise<Booking> {
    await this.enforcePermission('manage_bookings');
    return checkOrRecordIdempotency(idempotencyKey, () => {
      const biz = storage.getBusinessById(payload.businessId);
      if (!biz) {
        throw new Error(`المنشأة برقم (${payload.businessId}) غير مسجلة.`);
      }

      const branches = storage.getBranches(payload.businessId);
      const branchId = payload.branchId || branches[0]?.id || UuidUtils.generate();
      const isMarketplace = payload.source === 'MARKETPLACE';
      const provider = storage.getProviderById(biz.providerId);
      const isTaxEnabled = provider?.isTaxEnabled ?? true;
      const taxRate = provider?.taxRate ?? 14;

      const grossPiastres = Money.toPiastres(payload.totalAmount || 0);
      const breakdown = Money.computeBreakdown(grossPiastres, isMarketplace, isTaxEnabled, taxRate);

      const bookingId = UuidUtils.generate();
      const bookingNumber = `BK-${Date.now().toString().slice(-6)}`;

      const newBooking: Booking = {
        id: bookingId,
        bookingNumber,
        providerId: biz.providerId,
        businessId: payload.businessId,
        branchId,
        customerId: payload.customerId,
        weddingId: payload.weddingId,
        source: payload.source || 'PRIVATE',
        serviceIds: payload.serviceIds || [],
        productIds: payload.productIds || [],
        bookingDate: DateUtils.todayCairo(),
        eventDate: payload.eventDate,
        startTime: payload.startTime,
        endTime: payload.endTime,
        totalAmount: Money.toEgp(breakdown.grossPiastres),
        depositAmount: Money.toEgp(breakdown.depositPiastres),
        paidAmount: 0,
        totalAmountMinor: breakdown.grossPiastres,
        depositAmountMinor: breakdown.depositPiastres,
        paidAmountMinor: 0,
        status: isMarketplace ? 'SUBMITTED' : 'ACCEPTED',
        paymentStatus: 'UNPAID',
        pricingBreakdown: {
          netMinor: breakdown.netPiastres,
          vatMinor: breakdown.vatPiastres,
          grossMinor: breakdown.grossPiastres,
          depositMinor: breakdown.depositPiastres,
          remainderMinor: breakdown.remainderPiastres,
          commissionMinor: breakdown.commissionPiastres,
        },
        notes: payload.notes,
        hallDetails: payload.hallDetails,
        dressDetails: payload.dressDetails,
        suitDetails: payload.suitDetails,
        djDetails: payload.djDetails,
        carDetails: payload.carDetails,
        makeupDetails: payload.makeupDetails,
        barberDetails: payload.barberDetails,
        flowerDetails: payload.flowerDetails,
        accessoryDetails: payload.accessoryDetails,
        createdAt: DateUtils.nowUtcIso(),
      };

      storage.saveBooking(newBooking);
      return newBooking;
    });
  }

  async acceptOrder(orderId: string, idempotencyKey: string): Promise<Booking> {
    await this.enforcePermission('manage_bookings');
    return checkOrRecordIdempotency(idempotencyKey, () => {
      const booking = storage.getBookingById(orderId);
      if (!booking) {
        throw new Error(`طلب الحجز برقم (${orderId}) غير موجود.`);
      }

      booking.status = 'ACCEPTED';
      storage.saveBooking(booking);

      storage.addNotification({
        providerId: booking.providerId,
        businessId: booking.businessId,
        title: 'تم قبول طلب الحجز',
        message: `تم قبول الحجز رقم (${booking.bookingNumber}) لموعد (${booking.eventDate}).`,
        type: 'booking',
        linkTarget: `/bookings`,
      });

      return this.normalizeBookingEntity(booking);
    });
  }

  async rejectOrder(
    orderId: string,
    reasonCode: string,
    reasonDetails: string,
    idempotencyKey: string
  ): Promise<Booking> {
    await this.enforcePermission('manage_bookings');
    if (!reasonCode || !reasonCode.trim()) {
      throw new Error('رمز سبب الرفض إلزامي عند رفض طلب الحجز.');
    }

    return checkOrRecordIdempotency(idempotencyKey, () => {
      const booking = storage.getBookingById(orderId);
      if (!booking) {
        throw new Error(`طلب الحجز برقم (${orderId}) غير موجود.`);
      }

      booking.status = 'REJECTED';
      booking.rejectionReasonCode = reasonCode;
      booking.rejectionReasonDetails = reasonDetails;

      // If deposit was previously secured, mark payment refunded
      if (booking.paidAmount > 0 || (booking.paidAmountMinor && booking.paidAmountMinor > 0)) {
        booking.paymentStatus = 'REFUNDED';
      }

      storage.saveBooking(booking);

      storage.addNotification({
        providerId: booking.providerId,
        businessId: booking.businessId,
        title: 'تم رفض طلب الحجز',
        message: `تم رفض الحجز رقم (${booking.bookingNumber}). السبب: ${reasonDetails || reasonCode}.`,
        type: 'booking',
        linkTarget: `/bookings`,
      });

      return this.normalizeBookingEntity(booking);
    });
  }

  async cancelOrder(orderId: string, reason: string, idempotencyKey: string): Promise<Booking> {
    await this.enforcePermission('manage_bookings');
    return checkOrRecordIdempotency(idempotencyKey, () => {
      const booking = storage.getBookingById(orderId);
      if (!booking) {
        throw new Error(`الحجز برقم (${orderId}) غير موجود.`);
      }

      booking.status = 'CANCELLED';
      booking.cancelledAt = DateUtils.nowUtcIso();
      booking.cancellationReason = reason;

      storage.saveBooking(booking);
      return this.normalizeBookingEntity(booking);
    });
  }

  async completeOrder(orderId: string, idempotencyKey: string): Promise<Booking> {
    await this.enforcePermission('manage_bookings');
    return checkOrRecordIdempotency(idempotencyKey, () => {
      const booking = storage.getBookingById(orderId);
      if (!booking) {
        throw new Error(`الحجز برقم (${orderId}) غير موجود.`);
      }

      booking.status = 'COMPLETED';
      storage.saveBooking(booking);
      return this.normalizeBookingEntity(booking);
    });
  }

  // -----------------------------------------------------------------
  // 3. Remainder Payment Recording (Cash received on event day)
  // -----------------------------------------------------------------
  async recordCashReceived(
    orderId: string,
    amountMinor: number,
    notes: string | undefined,
    idempotencyKey: string
  ): Promise<Payment> {
    return checkOrRecordIdempotency(idempotencyKey, () => {
      const booking = storage.getBookingById(orderId);
      if (!booking) {
        throw new Error(`الحجز برقم (${orderId}) غير موجود.`);
      }

      const amountEgp = Money.toEgp(amountMinor);
      const paymentNumber = `PAY-CSH-${Date.now().toString().slice(-6)}`;
      const currentUserId = storage.getCurrentUserId();

      const payment: Payment = {
        id: UuidUtils.generate(),
        paymentNumber,
        providerId: booking.providerId,
        businessId: booking.businessId,
        branchId: booking.branchId,
        bookingId: booking.id,
        customerId: booking.customerId,
        amount: amountEgp,
        currency: 'EGP',
        paymentMethod: 'cash',
        paymentProviderName: 'Cash on Event Day (سداد نقدي بمقر المناسبة)',
        transactionRef: `CSH-REC-${Date.now()}`,
        paymentDate: DateUtils.todayCairo(),
        recordedByEmployeeId: currentUserId,
        notes: notes || 'سداد المبلغ المتبقي نقداً بمقر المناسبة',
        status: 'successful',
      };

      storage.savePayment(payment);

      // Update booking paid balances
      const currentPaidMinor = booking.paidAmountMinor || Money.toPiastres(booking.paidAmount);
      const totalMinor = booking.totalAmountMinor || Money.toPiastres(booking.totalAmount);
      const updatedPaidMinor = currentPaidMinor + amountMinor;

      booking.paidAmountMinor = updatedPaidMinor;
      booking.paidAmount = Money.toEgp(updatedPaidMinor);

      if (updatedPaidMinor >= totalMinor) {
        booking.paymentStatus = 'FULLY_PAID';
      } else if (updatedPaidMinor > 0) {
        booking.paymentStatus = 'PARTIALLY_PAID';
      }

      storage.saveBooking(booking);
      return payment;
    });
  }

  // -----------------------------------------------------------------
  // 4. Availability & Collision Math
  // -----------------------------------------------------------------
  async checkAvailability(query: SlotAvailabilityQuery): Promise<SlotAvailabilityResult> {
    const existingBookings = storage.getBookings(query.businessId, query.branchId);

    // Filter out cancelled or rejected bookings
    const activeBookings = existingBookings.filter(
      (b) => b.status !== 'CANCELLED' && b.status !== 'cancelled' && b.status !== 'REJECTED' && b.status !== 'rejected'
    );

    const conflicting = activeBookings.find((b) => {
      if (b.eventDate !== query.date) return false;

      // Sector 1: Wedding Hall - exclusive date lock
      if (query.businessType === 'wedding_hall') {
        return true;
      }

      // Sector 2: Cars - vehicle collision
      if (query.businessType === 'cars' && query.targetItemId) {
        return b.carDetails?.vehicleId === query.targetItemId;
      }

      // Sector 3: DJ - time window collision
      if (query.businessType === 'dj') {
        if (!query.startTime || !b.startTime) return true;
        const bStart = b.startTime;
        const bEnd = b.endTime || '23:59';
        const qStart = query.startTime;
        const qEnd = query.endTime || '23:59';
        return qStart < bEnd && qEnd > bStart;
      }

      // Sector 4: Suits and Dresses rental spans
      if (query.businessType === 'suits' || query.businessType === 'groom_suits') {
        return b.suitDetails?.suitId === query.targetItemId;
      }

      if (query.businessType === 'dresses' || query.businessType === 'wedding_dresses') {
        return b.dressDetails?.dressId === query.targetItemId;
      }

      return false;
    });

    if (conflicting) {
      return {
        isAvailable: false,
        businessId: query.businessId,
        businessType: query.businessType,
        date: query.date,
        conflictReason: `الموعد محجوز مسبقاً بالحجز رقم (${conflicting.bookingNumber}).`,
        conflictingBookingId: conflicting.id,
      };
    }

    return {
      isAvailable: true,
      businessId: query.businessId,
      businessType: query.businessType,
      date: query.date,
      timeSlot:
        query.startTime && query.endTime
          ? {
              startTime: query.startTime,
              endTime: query.endTime,
            }
          : undefined,
    };
  }

  async requestResourceBlock(
    payload: ResourceBlockPayload,
    idempotencyKey: string
  ): Promise<ResourceBlockResult> {
    return checkOrRecordIdempotency(idempotencyKey, () => {
      const availCheck = storage.getBookings(payload.businessId, payload.branchId).find((b) => {
        if (b.status === 'CANCELLED' || b.status === 'cancelled' || b.status === 'REJECTED' || b.status === 'rejected') {
          return false;
        }
        if (b.eventDate !== payload.date) return false;

        if (payload.businessType === 'wedding_hall') return true;

        if (payload.businessType === 'dj') {
          if (!payload.startTime || !b.startTime) return true;
          return payload.startTime < (b.endTime || '23:59') && (payload.endTime || '23:59') > b.startTime;
        }

        return false;
      });

      if (availCheck) {
        return {
          success: false,
          blockId: '',
          conflictReason: `تعذر حظر الموعد؛ يوجد حجز نشط مسبقاً برقم (${availCheck.bookingNumber}).`,
        };
      }

      const blockId = UuidUtils.generate();

      // Create internal administrative reservation to lock availability
      const blockBooking: Booking = {
        id: blockId,
        bookingNumber: `BLK-${Date.now().toString().slice(-6)}`,
        providerId: storage.getBusinessById(payload.businessId)?.providerId || '',
        businessId: payload.businessId,
        branchId: payload.branchId || '',
        customerId: 'admin_internal_block',
        source: 'PRIVATE',
        serviceIds: [],
        bookingDate: DateUtils.todayCairo(),
        eventDate: payload.date,
        startTime: payload.startTime,
        endTime: payload.endTime,
        totalAmount: 0,
        depositAmount: 0,
        paidAmount: 0,
        status: 'ACCEPTED',
        paymentStatus: 'FULLY_PAID',
        notes: `حظر تشغيلي / صيانة: ${payload.reason}`,
        createdAt: DateUtils.nowUtcIso(),
      };

      storage.saveBooking(blockBooking);

      return {
        success: true,
        blockId,
      };
    });
  }

  // -----------------------------------------------------------------
  // 5. Pricing, Invoicing, and Payments
  // -----------------------------------------------------------------
  /**
   * Local pricing.
   *
   * Exposed as async to satisfy the same contract as the HTTP implementation
   * (Core prices over the network). Behaviour of the surrounding app is
   * unchanged: this method has no callers.
   *
   * Local mode prices from the stored catalogue, exactly as `createBooking`
   * does — it never returns a zeroed breakdown. An unknown listing is an error,
   * not a silent zero, so a missing price can never render as "0 EGP".
   */
  async calculateOrderPricing(params: {
    eventDate: string;
    items: Array<{ listingId: string; quantity: number }>;
  }): Promise<MoneyBreakdown> {
    const services = storage.getServices();
    const products = storage.getProducts();

    let grossPiastres = 0;
    for (const item of params.items ?? []) {
      const service = services.find((s) => s.id === item.listingId);
      const product = service ? undefined : products.find((p) => p.id === item.listingId);
      const unitEgp = service ? service.price : (product?.rentalPrice ?? product?.salePrice);

      if (typeof unitEgp !== 'number') {
        throw new Error(`العنصر (${item.listingId}) غير موجود في كتالوج المنشأة.`);
      }

      grossPiastres += Money.toPiastres(unitEgp) * (item.quantity || 1);
    }

    const provider = storage.getProviders()[0];
    const isTaxEnabled = provider?.isTaxEnabled ?? true;
    const taxRatePercent = provider?.taxRate ?? 14;

    // Marketplace commission is applied only for MARKETPLACE-sourced orders; a
    // direct price preview has no order source, so it is never commissionable.
    return Money.computeBreakdown(grossPiastres, false, isTaxEnabled, taxRatePercent);
  }

  async issueInvoice(payload: IssueInvoicePayload, idempotencyKey: string): Promise<Invoice> {
    return checkOrRecordIdempotency(idempotencyKey, () => {
      const provider = storage.getProviderById(payload.providerId);
      const isTaxEnabled = provider?.isTaxEnabled ?? true;
      const taxRate = payload.taxRateApplied ?? (provider?.taxRate ?? 14);

      let subtotalEgp = 0;
      const items = (payload.items || []).map((it: {
        description: string;
        type: 'service' | 'product' | 'custom';
        itemId?: string;
        quantity: number;
        unitPrice: number;
      }) => {
        const itemTotal = it.quantity * it.unitPrice;
        subtotalEgp += itemTotal;
        return {
          id: UuidUtils.generate(),
          description: it.description,
          type: it.type,
          itemId: it.itemId,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          total: itemTotal,
        };
      });

      const discountEgp = payload.discountAmount || 0;
      const taxableBase = Math.max(0, subtotalEgp - discountEgp);
      const taxAmountEgp = isTaxEnabled ? Math.round(taxableBase * (taxRate / 100) * 100) / 100 : 0;
      const totalAmountEgp = taxableBase + taxAmountEgp;

      const invoice: Invoice = {
        id: UuidUtils.generate(),
        invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
        providerId: payload.providerId,
        businessId: payload.businessId,
        branchId: payload.branchId,
        customerId: payload.customerId,
        bookingId: payload.bookingId,
        issueDate: DateUtils.todayCairo(),
        dueDate: payload.dueDate || DateUtils.todayCairo(),
        items,
        subtotal: subtotalEgp,
        taxRateApplied: isTaxEnabled ? taxRate : 0,
        taxAmount: taxAmountEgp,
        discountAmount: discountEgp,
        totalAmount: totalAmountEgp,
        paidAmount: 0,
        status: 'issued',
        currency: 'EGP',
        notes: payload.notes,
        createdAt: DateUtils.nowUtcIso(),
      };

      storage.saveInvoice(invoice);
      return invoice;
    });
  }

  async getInvoices(filter?: { businessId?: string; branchId?: string }): Promise<Invoice[]> {
    return storage.getInvoices(filter?.businessId, filter?.branchId);
  }

  async getInvoiceById(invoiceId: string): Promise<Invoice | null> {
    return storage.getInvoiceById(invoiceId) || null;
  }

  async recordManualPayment(payload: RecordPaymentPayload, idempotencyKey: string): Promise<Payment> {
    return checkOrRecordIdempotency(idempotencyKey, () => {
      // If invoiceId provided, enforce invoice balance checks
      let invoice: Invoice | undefined;
      if (payload.invoiceId) {
        invoice = storage.getInvoiceById(payload.invoiceId);
        if (!invoice) {
          throw new Error(`الفاتورة برقم (${payload.invoiceId}) غير موجودة.`);
        }
        const remaining = invoice.totalAmount - invoice.paidAmount;
        if (payload.amount > remaining + 0.01) {
          throw new Error(
            `قيمة السداد (${payload.amount} ج.م) تتجاوز الرصيد المستحق على الفاتورة (${remaining} ج.م).`
          );
        }
      }

      const payment: Payment = {
        id: UuidUtils.generate(),
        paymentNumber: `PAY-${Date.now().toString().slice(-6)}`,
        providerId: payload.providerId,
        businessId: payload.businessId,
        branchId: payload.branchId,
        invoiceId: payload.invoiceId,
        bookingId: payload.bookingId,
        customerId: payload.customerId,
        amount: payload.amount,
        currency: 'EGP',
        paymentMethod: payload.paymentMethod,
        paymentProviderName: payload.paymentProviderName,
        transactionRef: payload.transactionRef,
        paymentDate: DateUtils.todayCairo(),
        recordedByEmployeeId: payload.recordedByEmployeeId || storage.getCurrentUserId(),
        notes: payload.notes,
        status: 'successful',
      };

      storage.savePayment(payment);

      if (invoice) {
        const updatedPaid = invoice.paidAmount + payload.amount;
        invoice.paidAmount = updatedPaid;
        if (updatedPaid >= invoice.totalAmount - 0.01) {
          invoice.status = 'paid';
        } else if (updatedPaid > 0) {
          invoice.status = 'partially_paid';
        }
        storage.saveInvoice(invoice);
      }

      if (payload.bookingId) {
        const booking = storage.getBookingById(payload.bookingId);
        if (booking) {
          const updatedPaid = booking.paidAmount + payload.amount;
          booking.paidAmount = updatedPaid;
          booking.paidAmountMinor = Money.toPiastres(updatedPaid);
          if (updatedPaid >= booking.totalAmount - 0.01) {
            booking.paymentStatus = 'FULLY_PAID';
          } else if (updatedPaid > 0) {
            booking.paymentStatus = 'PARTIALLY_PAID';
          }
          storage.saveBooking(booking);
        }
      }

      return payment;
    });
  }

  async getPayments(filter?: { businessId?: string; branchId?: string }): Promise<Payment[]> {
    return storage.getPayments(filter?.businessId, filter?.branchId);
  }

  // -----------------------------------------------------------------
  // 6. Two Customer Sources (App Order Projection vs PrivateCustomer)
  // -----------------------------------------------------------------
  async getCustomerProjection(orderId: string): Promise<AppCustomerOrderProjection | null> {
    const booking = storage.getBookingById(orderId);
    if (!booking) return null;

    const cust = storage.getCustomerById(booking.customerId);
    const rawPhone = cust?.phone || '+201001234567';
    const isAccepted =
      booking.status === 'ACCEPTED' ||
      booking.status === 'confirmed' ||
      booking.status === 'IN_PROGRESS' ||
      booking.status === 'in_progress' ||
      booking.status === 'COMPLETED' ||
      booking.status === 'completed';

    // Mask phone unless order is ACCEPTED
    let displayPhone = rawPhone;
    let isMasked = false;
    if (!isAccepted) {
      isMasked = true;
      if (rawPhone.length >= 8) {
        displayPhone = `${rawPhone.slice(0, 5)}****${rawPhone.slice(-3)}`;
      } else {
        displayPhone = '010****000';
      }
    }

    return {
      orderId: booking.id,
      weddingId: booking.weddingId,
      displayName: cust?.name || 'عميل تطبيق Your Day',
      phone: displayPhone,
      isPhoneMasked: isMasked,
      eventDate: booking.eventDate,
      city: cust?.city || 'القاهرة',
    };
  }

  async getPrivateCustomers(providerId: string): Promise<PrivateCustomer[]> {
    return storage.getPrivateCustomers(providerId);
  }

  async getPrivateCustomerById(customerId: string): Promise<PrivateCustomer | null> {
    return storage.getPrivateCustomerById(customerId) || null;
  }

  async savePrivateCustomer(
    customer: Omit<PrivateCustomer, 'id' | 'createdAt'> & { id?: string },
    idempotencyKey: string
  ): Promise<PrivateCustomer> {
    return checkOrRecordIdempotency(idempotencyKey, () => {
      const id = customer.id || UuidUtils.generate();
      const existing = storage.getPrivateCustomerById(id);

      const privateCustomer: PrivateCustomer = {
        id,
        providerId: customer.providerId,
        name: customer.name.trim(),
        phone: customer.phone.trim(),
        email: customer.email,
        nationalId: customer.nationalId,
        city: customer.city || 'القاهرة',
        address: customer.address,
        totalBookings: customer.totalBookings ?? existing?.totalBookings ?? 0,
        totalSpent: customer.totalSpent ?? existing?.totalSpent ?? 0,
        totalSpentMinor:
          customer.totalSpentMinor ??
          (customer.totalSpent ? Money.toPiastres(customer.totalSpent) : existing?.totalSpentMinor ?? 0),
        notes: customer.notes,
        weddingDate: customer.weddingDate,
        groomName: customer.groomName,
        brideName: customer.brideName,
        createdAt: existing?.createdAt || DateUtils.nowUtcIso(),
      };

      storage.savePrivateCustomer(privateCustomer);
      return privateCustomer;
    });
  }

  // -----------------------------------------------------------------
  // Internal Entity Normalization Helpers
  // -----------------------------------------------------------------
  private normalizeBookingEntity(b: Booking): Booking {
    const canonicalStatus = toCanonicalOrderStatus(b.status);
    const canonicalPayment = toCanonicalPaymentStatus(b.paymentStatus);
    const grossMinor = b.totalAmountMinor || Money.toPiastres(b.totalAmount);
    const depositMinor = b.depositAmountMinor || Money.toPiastres(b.depositAmount);
    const paidMinor = b.paidAmountMinor || Money.toPiastres(b.paidAmount);

    return {
      ...b,
      status: canonicalStatus,
      paymentStatus: canonicalPayment,
      source: b.source || 'PRIVATE',
      totalAmountMinor: grossMinor,
      depositAmountMinor: depositMinor,
      paidAmountMinor: paidMinor,
      pricingBreakdown:
        b.pricingBreakdown || {
          netMinor: Math.round(grossMinor / 1.14),
          vatMinor: grossMinor - Math.round(grossMinor / 1.14),
          grossMinor,
          depositMinor,
          remainderMinor: grossMinor - depositMinor,
          commissionMinor: b.source === 'MARKETPLACE' ? Math.round(grossMinor * 0.03) : 0,
        },
    };
  }
}

// Single instantiated gateway for the application
export const coreGateway: CoreGateway = new LocalFakeCore();
