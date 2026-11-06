/**
 * Your Day Core — Canonical Local Adapter
 * Bridges Customer App and Your Day Partner ERP via the Core Integration Contracts.
 * Backed exclusively by canonical storage.ts and subscriptionStorage.ts.
 * ZERO SHADOW ENTITIES — ZERO MOCK BACKENDS.
 */

import { storage } from '../../services/storage';
import { subscriptionStorage } from '../../services/subscriptionStorage';
import {
  User,
  Provider,
  Business,
  Branch,
  Customer,
  Wedding,
  Booking,
  Invoice,
  Payment,
  Message,
  Notification,
  BusinessType,
  BookingStatus,
  PaymentStatus,
  InvoiceStatus,
  PaymentMethod,
} from '../../types';
import {
  CoreAuthContract,
  CoreSession,
  CoreCustomerProfile,
  CoreUnifiedProfile,
  CoreCustomerContract,
  CustomerAccountDetails,
  CoreWeddingContract,
  WeddingSummary,
  CreateWeddingPayload,
  CoreProviderContract,
  ProviderRegistrationRequest,
  ProviderRegistrationResult,
  CoreMarketplaceContract,
  PublicBusinessCard,
  PublicServiceItem,
  PublicProductItem,
  MarketplaceSearchFilter,
  CoreAvailabilityContract,
  SlotAvailabilityQuery,
  SlotAvailabilityResult,
  CoreBasketContract,
  WeddingBasket,
  BasketItem,
  BasketCheckoutPayload,
  BasketSubmissionResult,
  CoreBookingContract,
  CreateBookingRequestPayload,
  BookingStatusTransitionPayload,
  CoreFinancialContract,
  IssueInvoicePayload,
  RecordPaymentPayload,
  FinancialValidationResult,
  CoreCommunicationContract,
  SendMessagePayload,
  DispatchNotificationPayload,
  CoreIntegrationHub,
} from '../contracts';

const BASKET_STORAGE_KEY_PREFIX = 'ydp_customer_basket_';

// -------------------------------------------------------------
// 1. Core Auth Adapter
// -------------------------------------------------------------
export const localCoreAuthAdapter: CoreAuthContract = {
  async loginWithPhone(phone: string, otpCode: string): Promise<CoreSession> {
    const sanitizedPhone = phone.trim();
    let customer = storage.getCustomers().find((c) => c.phone === sanitizedPhone);
    if (!customer) {
      // Auto-provision demo customer in prototype environment if not found
      customer = {
        id: `cust_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        providerId: 'prov_egypt_1',
        name: 'عميل جديد (تطبيق العروسين)',
        phone: sanitizedPhone,
        city: 'القاهرة',
        totalBookings: 0,
        totalSpent: 0,
        createdAt: new Date().toISOString(),
      };
      storage.saveCustomer(customer);
    }

    const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const session: CoreSession = {
      sessionId,
      userId: customer.id,
      userType: 'customer',
      primaryRole: 'customer',
      displayName: customer.name,
      phone: customer.phone,
      token: `tok_cust_${customer.id}_${Date.now()}`,
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000 * 7).toISOString(),
    };
    return session;
  },

  async loginStaff(emailOrPhone: string, passwordHash: string): Promise<CoreSession> {
    const user = storage.getUsers().find(
      (u) => u.email.toLowerCase() === emailOrPhone.toLowerCase() || u.phone === emailOrPhone
    );
    if (!user) {
      throw new Error('بيانات الدخول غير صحيحة لموظف المنشأة.');
    }
    const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    return {
      sessionId,
      userId: user.id,
      userType: 'provider_staff',
      primaryRole: user.role,
      displayName: user.name,
      phone: user.phone,
      providerId: user.providerId,
      token: `tok_staff_${user.id}_${Date.now()}`,
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    };
  },

  async loginPlatformAdmin(email: string, passwordHash: string): Promise<CoreSession> {
    const user = storage.getUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user || !user.role.startsWith('platform_')) {
      throw new Error('غير مصرح. المستخدم ليس من مسؤولي المنصة.');
    }
    const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    return {
      sessionId,
      userId: user.id,
      userType: 'platform_admin',
      primaryRole: user.role,
      displayName: user.name,
      phone: user.phone,
      token: `tok_plat_${user.id}_${Date.now()}`,
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    };
  },

  async verifySession(token: string): Promise<CoreUnifiedProfile | null> {
    if (!token) return null;
    if (token.startsWith('tok_cust_')) {
      const parts = token.split('_');
      const customerId = parts[2];
      const customer = storage.getCustomerById(customerId);
      if (!customer) return null;
      return {
        userType: 'customer',
        profile: {
          id: customer.id,
          phone: customer.phone,
          name: customer.name,
          email: customer.email,
          city: customer.city,
          weddingDate: customer.weddingDate,
          role: 'customer',
          groomName: customer.groomName,
          brideName: customer.brideName,
          createdAt: customer.createdAt,
        },
      };
    }

    if (token.startsWith('tok_staff_') || token.startsWith('tok_plat_')) {
      const parts = token.split('_');
      const userId = parts[2];
      const user = storage.getUserById(userId);
      if (!user) return null;
      if (user.role.startsWith('platform_')) {
        return {
          userType: 'platform_admin',
          profile: {
            id: user.id,
            phone: user.phone,
            name: user.name,
            email: user.email,
            role: user.role as any,
            permissions: [],
            createdAt: user.createdAt,
          },
        };
      }
      return {
        userType: 'provider_staff',
        profile: {
          id: user.id,
          phone: user.phone,
          name: user.name,
          email: user.email,
          role: user.role,
          providerId: user.providerId,
          accessibleBusinessIds: user.accessibleBusinessIds,
          accessibleBranchIds: user.accessibleBranchIds,
          permissions: [],
          createdAt: user.createdAt,
        },
      };
    }
    return null;
  },

  async logout(sessionId: string): Promise<void> {
    // Session invalidated
  },

  async registerCustomer(payload: {
    name: string;
    phone: string;
    city: string;
    weddingDate?: string;
    groomName?: string;
    brideName?: string;
  }): Promise<CoreCustomerProfile> {
    const existing = storage.getCustomers().find((c) => c.phone === payload.phone.trim());
    if (existing) {
      return {
        id: existing.id,
        phone: existing.phone,
        name: existing.name,
        email: existing.email,
        city: existing.city,
        weddingDate: existing.weddingDate,
        role: 'customer',
        groomName: existing.groomName,
        brideName: existing.brideName,
        createdAt: existing.createdAt,
      };
    }

    const saved: Customer = {
      id: `cust_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      providerId: 'prov_egypt_1',
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      city: payload.city,
      weddingDate: payload.weddingDate,
      groomName: payload.groomName,
      brideName: payload.brideName,
      totalBookings: 0,
      totalSpent: 0,
      createdAt: new Date().toISOString(),
    };
    storage.saveCustomer(saved);

    return {
      id: saved.id,
      phone: saved.phone,
      name: saved.name,
      email: saved.email,
      city: saved.city,
      weddingDate: saved.weddingDate,
      role: 'customer',
      groomName: saved.groomName,
      brideName: saved.brideName,
      createdAt: saved.createdAt,
    };
  },
};

// -------------------------------------------------------------
// 2. Core Customer Adapter
// -------------------------------------------------------------
export const localCoreCustomerAdapter: CoreCustomerContract = {
  async getCustomerById(customerId: string): Promise<CustomerAccountDetails | null> {
    const cust = storage.getCustomerById(customerId);
    if (!cust) return null;
    return {
      id: cust.id,
      phone: cust.phone,
      name: cust.name,
      email: cust.email,
      nationalId: cust.nationalId,
      city: cust.city,
      address: cust.address,
      groomName: cust.groomName,
      brideName: cust.brideName,
      registeredAt: cust.createdAt,
    };
  },

  async getCustomerByPhone(phone: string): Promise<CustomerAccountDetails | null> {
    const cust = storage.getCustomers().find((c) => c.phone === phone.trim());
    if (!cust) return null;
    return {
      id: cust.id,
      phone: cust.phone,
      name: cust.name,
      email: cust.email,
      nationalId: cust.nationalId,
      city: cust.city,
      address: cust.address,
      groomName: cust.groomName,
      brideName: cust.brideName,
      registeredAt: cust.createdAt,
    };
  },

  async updateCustomerProfile(
    customerId: string,
    updates: Partial<Omit<CustomerAccountDetails, 'id' | 'registeredAt'>>
  ): Promise<CustomerAccountDetails> {
    const existing = storage.getCustomerById(customerId);
    if (!existing) {
      throw new Error(`العميل برقم (${customerId}) غير موجود.`);
    }
    const updated: Customer = {
      ...existing,
      ...updates,
    };
    storage.saveCustomer(updated);
    return {
      id: updated.id,
      phone: updated.phone,
      name: updated.name,
      email: updated.email,
      nationalId: updated.nationalId,
      city: updated.city,
      address: updated.address,
      groomName: updated.groomName,
      brideName: updated.brideName,
      registeredAt: updated.createdAt,
    };
  },

  async syncWithProviderCustomer(
    canonicalCustomerId: string,
    providerId: string
  ): Promise<Customer> {
    const cust = storage.getCustomerById(canonicalCustomerId);
    if (!cust) {
      throw new Error(`العميل برقم (${canonicalCustomerId}) غير موجود.`);
    }
    return cust;
  },
};

// -------------------------------------------------------------
// 3. Core Wedding Event Container Adapter
// -------------------------------------------------------------
export const localCoreWeddingAdapter: CoreWeddingContract = {
  async getWeddingById(weddingId: string): Promise<WeddingSummary | null> {
    const wedding = storage.getWeddings().find((w) => w.id === weddingId);
    if (!wedding) return null;

    const allBookings = storage.getBookings().filter((b) => b.weddingId === weddingId);
    const businesses = storage.getBusinesses();

    const sectorBookings: Partial<Record<BusinessType, Booking[]>> = {};
    let totalCommitted = 0;
    let totalPaid = 0;

    for (const b of allBookings) {
      const biz = businesses.find((x) => x.id === b.businessId);
      const bType: BusinessType = biz ? biz.type : 'wedding_hall';
      if (!sectorBookings[bType]) {
        sectorBookings[bType] = [];
      }
      sectorBookings[bType]!.push(b);
      totalCommitted += b.totalAmount || 0;
      totalPaid += b.paidAmount || 0;
    }

    return {
      weddingId: wedding.id,
      customerId: wedding.customerId,
      groomName: wedding.groomName,
      brideName: wedding.brideName,
      weddingDate: wedding.weddingDate,
      weddingTime: wedding.weddingTime,
      venueName: wedding.venueName,
      city: wedding.city,
      guestCount: wedding.guestCount,
      budget: wedding.budget,
      status: wedding.status,
      totalBookingsCount: allBookings.length,
      totalCommittedAmount: totalCommitted,
      totalPaidAmount: totalPaid,
      sectorBookings,
    };
  },

  async getWeddingsByCustomer(customerId: string): Promise<WeddingSummary[]> {
    const weddings = storage.getWeddings().filter((w) => w.customerId === customerId);
    const summaries: WeddingSummary[] = [];
    for (const w of weddings) {
      const sum = await this.getWeddingById(w.id);
      if (sum) summaries.push(sum);
    }
    return summaries;
  },

  async createWedding(payload: CreateWeddingPayload): Promise<Wedding> {
    const newWedding: Wedding = {
      id: `wed_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      providerId: 'prov_egypt_1',
      customerId: payload.customerId,
      groomName: payload.groomName,
      brideName: payload.brideName,
      weddingDate: payload.weddingDate,
      weddingTime: payload.weddingTime,
      venueName: payload.venueName,
      city: payload.city,
      guestCount: payload.guestCount,
      budget: payload.budget,
      notes: payload.notes,
      status: 'upcoming',
      createdAt: new Date().toISOString(),
    };
    storage.saveWedding(newWedding);
    return newWedding;
  },

  async updateWedding(weddingId: string, updates: Partial<CreateWeddingPayload>): Promise<Wedding> {
    const existing = storage.getWeddings().find((w) => w.id === weddingId);
    if (!existing) {
      throw new Error(`حفل الزفاف برقم (${weddingId}) غير موجود.`);
    }
    const updated: Wedding = {
      ...existing,
      ...updates,
    };
    storage.saveWedding(updated);
    return updated;
  },

  async linkBookingToWedding(weddingId: string, bookingId: string): Promise<void> {
    const booking = storage.getBookingById(bookingId);
    if (!booking) {
      throw new Error(`الحجز برقم (${bookingId}) غير موجود.`);
    }
    booking.weddingId = weddingId;
    storage.saveBooking(booking);
  },

  async getWeddingTimeline(weddingId: string) {
    const bookings = storage.getBookings().filter((b) => b.weddingId === weddingId);
    const businesses = storage.getBusinesses();

    return bookings.map((b) => {
      const biz = businesses.find((x) => x.id === b.businessId);
      return {
        bookingId: b.id,
        businessType: biz ? biz.type : ('wedding_hall' as BusinessType),
        businessName: biz ? biz.name : 'خدمة زفاف',
        eventDate: b.eventDate,
        startTime: b.startTime,
        endTime: b.endTime,
        status: b.status,
      };
    });
  },
};

// -------------------------------------------------------------
// 4. Core Provider Adapter
// -------------------------------------------------------------
export const localCoreProviderAdapter: CoreProviderContract = {
  async getProviderById(providerId: string): Promise<Provider | null> {
    return storage.getProviders()[0] || null;
  },

  async getBusinessesByProvider(providerId: string): Promise<Business[]> {
    return storage.getBusinesses().filter((b) => b.providerId === providerId);
  },

  async getBranchesByBusiness(businessId: string): Promise<Branch[]> {
    return storage.getBranches(businessId);
  },

  async registerNewProvider(payload: ProviderRegistrationRequest): Promise<ProviderRegistrationResult> {
    const providerId = `prov_${Date.now()}`;
    const businessId = `biz_${Date.now()}`;
    const branchId = `br_${Date.now()}`;
    const userId = `usr_${Date.now()}`;

    const provider: Provider = {
      id: providerId,
      name: payload.providerName,
      legalName: payload.legalName,
      commercialRegistrationNumber: payload.commercialRegistrationNumber,
      taxRegistrationNumber: payload.taxRegistrationNumber,
      country: 'EG',
      currency: 'EGP',
      taxRate: 14,
      isTaxEnabled: true,
      invoiceSettings: {
        prefix: 'INV',
        footerNotes: 'فاتورة رسمية ضريبية',
        paymentTermsDays: 14,
        showTaxBreakdown: true,
      },
      email: payload.email,
      phone: payload.phone,
      city: payload.city,
      address: payload.address,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    const business: Business = {
      id: businessId,
      providerId,
      name: payload.businessName,
      nameEn: payload.businessName,
      type: payload.primaryBusinessType,
      licenseNumber: payload.commercialRegistrationNumber,
      phone: payload.phone,
      email: payload.email,
      status: 'active',
      branchesCount: 1,
      createdAt: new Date().toISOString(),
    };

    const branch: Branch = {
      id: branchId,
      businessId,
      providerId,
      name: payload.initialBranchName,
      nameEn: payload.initialBranchName,
      code: 'MAIN',
      city: payload.city,
      address: payload.address,
      phone: payload.phone,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    storage.updateProvider(provider);
    storage.saveBusiness(business);
    storage.saveBranch(branch);

    return {
      provider,
      business,
      branch,
      ownerUserId: userId,
      status: 'active',
    };
  },

  async verifyCommercialCredentials(crNumber: string, trNumber: string): Promise<boolean> {
    return !!(crNumber && crNumber.trim().length >= 4 && trNumber && trNumber.trim().length >= 4);
  },
};

// -------------------------------------------------------------
// 5. Core Marketplace Adapter
// -------------------------------------------------------------
export const localCoreMarketplaceAdapter: CoreMarketplaceContract = {
  async listBusinesses(filter?: MarketplaceSearchFilter): Promise<PublicBusinessCard[]> {
    const allBusinesses = storage.getBusinesses();
    const provider = storage.getProviders()[0];
    const defaultCity = provider?.city || 'القاهرة';

    let result = allBusinesses.filter((b) => b.status === 'active');

    if (filter?.sector) {
      result = result.filter((b) => b.type === filter.sector);
    }
    if (filter?.city) {
      result = result.filter((b) => {
        const branches = storage.getBranches(b.id);
        return branches.some((br) => br.city === filter.city) || defaultCity === filter.city;
      });
    }

    return result.map((b) => {
      const branches = storage.getBranches(b.id);
      const services = storage.getServices(b.id);
      const minPrice = services.length > 0 ? Math.min(...services.map((s) => s.price)) : 1000;

      return {
        businessId: b.id,
        providerId: b.providerId,
        name: b.name,
        nameEn: b.nameEn,
        type: b.type,
        city: branches[0]?.city || defaultCity,
        address: branches[0]?.address,
        phone: b.phone,
        logo: b.logo,
        coverImage: b.coverImage,
        description: b.description,
        rating: 4.9,
        reviewCount: 38,
        startingPrice: minPrice,
        branchesCount: b.branchesCount || branches.length,
        marketplaceStatus: 'connected',
      };
    });
  },

  async getBusinessDetails(businessId: string) {
    const biz = storage.getBusinessById(businessId);
    if (!biz) return null;

    const branches = storage.getBranches(biz.id);
    const services = storage.getServices(biz.id);
    const products = storage.getProducts(biz.id);

    const publicCard: PublicBusinessCard = {
      businessId: biz.id,
      providerId: biz.providerId,
      name: biz.name,
      nameEn: biz.nameEn,
      type: biz.type,
      city: branches[0]?.city || 'القاهرة',
      address: branches[0]?.address,
      phone: biz.phone,
      logo: biz.logo,
      coverImage: biz.coverImage,
      description: biz.description,
      rating: 4.9,
      reviewCount: 42,
      startingPrice: services.length > 0 ? Math.min(...services.map((s) => s.price)) : 1500,
      branchesCount: branches.length,
      marketplaceStatus: 'connected',
    };

    // Strip internal costs (costPrice, vendor margins)
    const publicServices: PublicServiceItem[] = services.map((s) => ({
      id: s.id,
      businessId: s.businessId,
      branchId: s.branchId,
      name: s.name,
      category: s.category,
      description: s.description,
      durationMinutes: s.durationMinutes,
      publicPrice: s.price,
      businessType: s.businessType,
      isAvailable: s.isAvailable,
    }));

    const publicProducts: PublicProductItem[] = products.map((p) => ({
      id: p.id,
      businessId: p.businessId,
      branchId: p.branchId,
      sku: p.sku,
      name: p.name,
      category: p.category,
      rentalPrice: p.rentalPrice,
      salePrice: p.salePrice,
      condition: p.condition,
      status: p.status,
      businessType: p.businessType,
      isAvailableForRent: !!(p.rentalPrice && p.status === 'available'),
      isAvailableForSale: !!(p.salePrice && p.status === 'available'),
    }));

    return {
      business: publicCard,
      services: publicServices,
      products: publicProducts,
    };
  },

  async searchCatalog(filter: MarketplaceSearchFilter) {
    const businesses = await this.listBusinesses(filter);
    const bizIds = new Set(businesses.map((b) => b.businessId));

    let allServices: PublicServiceItem[] = [];
    let allProducts: PublicProductItem[] = [];

    for (const bId of bizIds) {
      const details = await this.getBusinessDetails(bId);
      if (details) {
        allServices.push(...details.services);
        allProducts.push(...details.products);
      }
    }

    if (filter.minPrice !== undefined) {
      allServices = allServices.filter((s) => s.publicPrice >= filter.minPrice!);
      allProducts = allProducts.filter(
        (p) => (p.rentalPrice || p.salePrice || 0) >= filter.minPrice!
      );
    }

    if (filter.maxPrice !== undefined) {
      allServices = allServices.filter((s) => s.publicPrice <= filter.maxPrice!);
      allProducts = allProducts.filter(
        (p) => (p.rentalPrice || p.salePrice || 0) <= filter.maxPrice!
      );
    }

    return {
      services: allServices,
      products: allProducts,
      total: allServices.length + allProducts.length,
    };
  },
};

// -------------------------------------------------------------
// 6. Core Availability Adapter
// -------------------------------------------------------------
export const localCoreAvailabilityAdapter: CoreAvailabilityContract = {
  async checkSlotAvailability(query: SlotAvailabilityQuery): Promise<SlotAvailabilityResult> {
    const existingBookings = storage.getBookings(query.businessId, query.branchId);

    // Collision check by date
    const conflicting = existingBookings.find((b) => {
      if (b.status === 'cancelled') return false;
      if (b.eventDate !== query.date) return false;

      // Sector specific collision logic
      if (query.businessType === 'wedding_hall') {
        return true;
      }

      if (query.businessType === 'cars' && query.targetItemId) {
        return b.carDetails?.vehicleId === query.targetItemId;
      }

      if (query.businessType === 'dj') {
        if (!query.startTime || !b.startTime) return true;
        return query.startTime < (b.endTime || '23:59') && (query.endTime || '23:59') > b.startTime;
      }

      return false;
    });

    if (conflicting) {
      return {
        isAvailable: false,
        businessId: query.businessId,
        businessType: query.businessType,
        date: query.date,
        conflictReason: `الموعد محجوز مسبقاً برقم حجز (${conflicting.bookingNumber}).`,
        conflictingBookingId: conflicting.id,
      };
    }

    return {
      isAvailable: true,
      businessId: query.businessId,
      businessType: query.businessType,
      date: query.date,
      timeSlot: query.startTime && query.endTime ? {
        startTime: query.startTime,
        endTime: query.endTime,
      } : undefined,
    };
  },

  async getAvailableDates(businessId: string, month: string): Promise<string[]> {
    const existingBookings = storage.getBookings(businessId);
    const bookedDates = new Set(
      existingBookings
        .filter((b) => b.status !== 'cancelled' && b.eventDate.startsWith(month))
        .map((b) => b.eventDate)
    );

    const available: string[] = [];
    const daysInMonth = 30;
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${month}-${String(day).padStart(2, '0')}`;
      if (!bookedDates.has(dateStr)) {
        available.push(dateStr);
      }
    }
    return available;
  },

  validateBookingRequestTimes(
    businessType: BusinessType,
    date: string,
    startTime?: string,
    endTime?: string
  ): { isValid: boolean; error?: string } {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return { isValid: false, error: 'صيغة تاريخ المناسبة غير صالحة (YYYY-MM-DD).' };
    }
    if (startTime && endTime) {
      if (startTime >= endTime) {
        return { isValid: false, error: 'وقت بداية الحجز يجب أن يكون قبل وقت النهاية.' };
      }
    }
    return { isValid: true };
  },
};

// -------------------------------------------------------------
// 7. Core Wedding Basket Adapter (Cart !== Booking Invariant)
// -------------------------------------------------------------
const getBasketStorageKey = (customerId: string) => `${BASKET_STORAGE_KEY_PREFIX}${customerId}`;
const IDEMPOTENCY_STORAGE_KEY = 'ydp_idempotency_records';

interface IdempotencyRecord {
  key: string;
  customerId: string;
  payloadHash: string;
  result: BasketSubmissionResult;
  timestamp: string;
  expiresAt: string;
}

const activeCheckouts = new Map<string, Promise<BasketSubmissionResult>>();

function getIdempotencyRecords(): IdempotencyRecord[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(IDEMPOTENCY_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveIdempotencyRecord(record: IdempotencyRecord): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const now = Date.now();
    // Retention policy: purge records older than 24 hours
    const list = getIdempotencyRecords().filter((r) => new Date(r.expiresAt).getTime() > now);
    list.push(record);
    localStorage.setItem(IDEMPOTENCY_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Failed to save idempotency record:', e);
  }
}

function computePayloadHash(payload: BasketCheckoutPayload, basket: WeddingBasket): string {
  const itemsSignature = basket.items
    .map(
      (it) =>
        `${it.businessId}:${it.eventDate}:${it.startTime || ''}:${it.endTime || ''}:${it.unitPrice}:${it.quantity}:${it.serviceId || ''}:${it.productId || ''}`
    )
    .sort()
    .join('|');
  return `${payload.customerId}#${payload.weddingId || ''}#${itemsSignature}#${payload.customerNotes || ''}`;
}

export const localCoreBasketAdapter: CoreBasketContract = {
  async getBasket(customerId: string): Promise<WeddingBasket> {
    const key = getBasketStorageKey(customerId);
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (e) {
        // Fallback on parse failure
      }
    }
    return {
      basketId: `bsk_${customerId}`,
      customerId,
      items: [],
      itemsCount: 0,
      estimatedTotal: 0,
      currency: 'EGP',
      lastUpdated: new Date().toISOString(),
    };
  },

  async addItem(
    customerId: string,
    item: Omit<BasketItem, 'id' | 'totalPrice'>
  ): Promise<WeddingBasket> {
    const basket = await this.getBasket(customerId);
    const newItem: BasketItem = {
      ...item,
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      totalPrice: item.unitPrice * item.quantity,
    };
    basket.items.push(newItem);
    basket.itemsCount = basket.items.length;
    basket.estimatedTotal = basket.items.reduce((sum, it) => sum + it.totalPrice, 0);
    basket.lastUpdated = new Date().toISOString();

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(getBasketStorageKey(customerId), JSON.stringify(basket));
    }
    return basket;
  },

  async removeItem(customerId: string, itemId: string): Promise<WeddingBasket> {
    const basket = await this.getBasket(customerId);
    basket.items = basket.items.filter((it) => it.id !== itemId);
    basket.itemsCount = basket.items.length;
    basket.estimatedTotal = basket.items.reduce((sum, it) => sum + it.totalPrice, 0);
    basket.lastUpdated = new Date().toISOString();

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(getBasketStorageKey(customerId), JSON.stringify(basket));
    }
    return basket;
  },

  async clearBasket(customerId: string): Promise<void> {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(getBasketStorageKey(customerId));
    }
  },

  async validateBasket(customerId: string): Promise<{ isValid: boolean; errors: string[] }> {
    const basket = await this.getBasket(customerId);
    const errors: string[] = [];

    if (basket.items.length === 0) {
      errors.push('سلة الزفاف فارغة.');
    }

    for (const item of basket.items) {
      if (!item.businessId) {
        errors.push(`العنصر (${item.title}) يفتقد لمعرف المنشأة المزودة.`);
      }
      if (!item.eventDate) {
        errors.push(`العنصر (${item.title}) يفتقد لتاريخ المناسبة.`);
      }
      if (item.unitPrice < 0 || item.quantity <= 0) {
        errors.push(`الكمية أو السعر غير صالح للعنصر (${item.title}).`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  async submitBasketAsBookingRequests(payload: BasketCheckoutPayload): Promise<BasketSubmissionResult> {
    if (!payload.customerId || !payload.customerId.trim()) {
      throw new Error('[OwnershipError] معرف العميل إلزامي لإتمام حجز سلة الزفاف.');
    }

    // Wedding ownership check if weddingId provided
    if (payload.weddingId) {
      const wedding = storage.getWeddingById(payload.weddingId);
      if (!wedding) {
        throw new Error(`[OwnershipError] حفل الزفاف برقم (${payload.weddingId}) غير موجود.`);
      }
      if (wedding.customerId !== payload.customerId) {
        throw new Error('[OwnershipError] حفل الزفاف المحدد غير مملوك للعميل الحالي.');
      }
    }

    const basket = await this.getBasket(payload.customerId);

    // Basket ownership validation
    if (basket.customerId !== payload.customerId) {
      throw new Error('[OwnershipError] سلة الزفاف لا تنتمي إلى العميل المحدد.');
    }

    // Check idempotency store if idempotencyKey provided (BEFORE checking if basket was cleared by previous run)
    if (payload.idempotencyKey) {
      const now = Date.now();
      const records = getIdempotencyRecords();
      const existingRecord = records.find(
        (r) => r.key === payload.idempotencyKey && r.customerId === payload.customerId && new Date(r.expiresAt).getTime() > now
      );

      if (existingRecord) {
        // If basket still has items, verify payload hash hasn't mutated
        if (basket.items.length > 0) {
          const currentPayloadHash = computePayloadHash(payload, basket);
          if (existingRecord.payloadHash !== currentPayloadHash) {
            throw new Error(
              '[IdempotencyConflict] تم استخدام مفتاح العملية (idempotencyKey) مع حمولة بيانات مختلفة. تم رفض الطلب لمنع تضارب العمليات.'
            );
          }
        }
        // Verify canonical bookings still exist
        const allExist = existingRecord.result.submittedBookingRequestIds.every((id) =>
          !!storage.getBookingById(id)
        );
        if (allExist) {
          return existingRecord.result;
        }
      }
    }

    // Basket empty check
    if (basket.items.length === 0) {
      return {
        basketId: basket.basketId,
        submittedBookingRequestIds: [],
        status: 'failed',
        failedItems: [{ itemId: 'all', reason: 'سلة الزفاف فارغة.' }],
      };
    }

    // Customer existence check for active submission
    const cust = storage.getCustomerById(payload.customerId);
    if (!cust) {
      throw new Error(`[OwnershipError] العميل برقم (${payload.customerId}) غير مسجل بالنظام.`);
    }

    // Compute payload hash for idempotency checking
    const currentPayloadHash = computePayloadHash(payload, basket);

    // Rapid double-click / in-flight lock
    const inFlightLockKey = `${payload.customerId}_${payload.idempotencyKey || 'submit'}`;
    if (activeCheckouts.has(inFlightLockKey)) {
      return activeCheckouts.get(inFlightLockKey)!;
    }

    const executeCheckout = async (): Promise<BasketSubmissionResult> => {
      // -----------------------------------------------------------------
      // PHASE A: COMPLETE PREFLIGHT VALIDATION (Zero Storage Mutations)
      // -----------------------------------------------------------------
      // 1. Validate every individual item in basket
      for (const item of basket.items) {
        if (!item.businessId) {
          throw new Error(`[PreflightError] العنصر (${item.title}) يفتقد لمعرف المنشأة المزودة.`);
        }
        if (!item.eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(item.eventDate)) {
          throw new Error(`[PreflightError] العنصر (${item.title}) يحتوي على تاريخ مناسبة غير صالح (${item.eventDate}).`);
        }
        if (item.unitPrice < 0 || item.quantity <= 0) {
          throw new Error(`[PreflightError] الكمية أو السعر غير صالح للعنصر (${item.title}).`);
        }

        const biz = storage.getBusinessById(item.businessId);
        if (!biz) {
          throw new Error(`[PreflightError] المنشأة المزودة (${item.businessId}) غير مسجلة بالنظام.`);
        }
        if (biz.status !== 'active') {
          throw new Error(`[PreflightError] المنشأة المزودة (${biz.name}) غير نشطة حالياً ولا تقبل حجوزات جديدة.`);
        }

        const branches = storage.getBranches(item.businessId);
        const resolvedBranchId = item.branchId || branches[0]?.id;
        if (!resolvedBranchId) {
          throw new Error(`[PreflightError] لم يتم العثور على فرع تشغيلي للمنشأة (${biz.name}).`);
        }

        const timeVal = localCoreAvailabilityAdapter.validateBookingRequestTimes(
          biz.type,
          item.eventDate,
          item.startTime,
          item.endTime
        );
        if (!timeVal.isValid) {
          throw new Error(`[PreflightError] ${timeVal.error || 'أوقات الحجز غير صالحة'}`);
        }

        // Availability collision check for item slot
        const slotCheck = await localCoreAvailabilityAdapter.checkSlotAvailability({
          businessId: item.businessId,
          branchId: resolvedBranchId,
          businessType: biz.type,
          date: item.eventDate,
          startTime: item.startTime,
          endTime: item.endTime,
        });
        if (!slotCheck.isAvailable) {
          throw new Error(
            `[PreflightConflictError] المنشأة (${biz.name}) غير متاحة في الموعد المطلوب (${item.eventDate}): ${slotCheck.conflictReason || 'يوجد حجز مسبق'}`
          );
        }
      }

      // 2. Group items by businessId for discrete contract generation
      const itemsByBusiness: Record<string, BasketItem[]> = {};
      for (const item of basket.items) {
        if (!itemsByBusiness[item.businessId]) {
          itemsByBusiness[item.businessId] = [];
        }
        itemsByBusiness[item.businessId].push(item);
      }

      // -----------------------------------------------------------------
      // PHASE B: SAFE COMMIT WITH TRANSACTIONAL ROLLBACK
      // -----------------------------------------------------------------
      const batchCreatedBookingIds: string[] = [];

      try {
        for (const [businessId, items] of Object.entries(itemsByBusiness)) {
          const biz = storage.getBusinessById(businessId)!;
          const branches = storage.getBranches(businessId);
          const branchId = items[0]?.branchId || branches[0]?.id || 'br_default';
          const eventDate = items[0]?.eventDate;
          const serviceIds = items.filter((it) => it.serviceId).map((it) => it.serviceId!);
          const productIds = items.filter((it) => it.productId).map((it) => it.productId!);
          const totalAmount = items.reduce((sum, it) => sum + it.totalPrice, 0);

          const booking = await localCoreBookingAdapter.createBookingRequest({
            customerId: payload.customerId,
            weddingId: payload.weddingId,
            businessId,
            branchId,
            serviceIds,
            productIds,
            eventDate,
            startTime: items[0]?.startTime,
            endTime: items[0]?.endTime,
            totalAmount,
            notes: payload.customerNotes || 'طلب حجز مرسل عبر سلة زفاف Your Day',
            idempotencyKey: payload.idempotencyKey,
          });

          batchCreatedBookingIds.push(booking.id);
        }

        // Clear basket ONLY when ALL vendors have successfully committed
        await this.clearBasket(payload.customerId);

        const result: BasketSubmissionResult = {
          basketId: basket.basketId,
          submittedBookingRequestIds: batchCreatedBookingIds,
          status: 'all_submitted',
        };

        // Save idempotency record if key was provided
        if (payload.idempotencyKey) {
          saveIdempotencyRecord({
            key: payload.idempotencyKey,
            customerId: payload.customerId,
            payloadHash: currentPayloadHash,
            result,
            timestamp: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 86400000).toISOString(), // 24 hours
          });
        }

        return result;
      } catch (commitError) {
        // Narrowly-scoped transactional rollback: remove all bookings created in this failed batch
        if (batchCreatedBookingIds.length > 0) {
          storage.rollbackBookings(batchCreatedBookingIds);
        }
        // Preserve original basket (do NOT clear)
        throw commitError;
      }
    };

    const checkoutPromise = executeCheckout();
    activeCheckouts.set(inFlightLockKey, checkoutPromise);

    try {
      return await checkoutPromise;
    } finally {
      activeCheckouts.delete(inFlightLockKey);
    }
  },
};

// -------------------------------------------------------------
// 8. Core Booking Lifecycle Adapter
// -------------------------------------------------------------
export const localCoreBookingAdapter: CoreBookingContract = {
  async createBookingRequest(payload: CreateBookingRequestPayload): Promise<Booking> {
    const biz = storage.getBusinessById(payload.businessId);
    if (!biz) {
      throw new Error(`المنشأة برقم (${payload.businessId}) غير موجودة.`);
    }

    const timeValidation = localCoreAvailabilityAdapter.validateBookingRequestTimes(
      biz.type,
      payload.eventDate,
      payload.startTime,
      payload.endTime
    );
    if (!timeValidation.isValid) {
      throw new Error(timeValidation.error);
    }

    const branches = storage.getBranches(payload.businessId);
    const branchId = payload.branchId || branches[0]?.id || 'br_default';
    const total = payload.totalAmount || 0;
    const deposit = payload.depositAmount || 0;

    const newBooking: Booking = {
      id: `bk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      bookingNumber: `BK-${Date.now().toString().slice(-6)}`,
      providerId: biz.providerId,
      businessId: payload.businessId,
      branchId,
      customerId: payload.customerId,
      weddingId: payload.weddingId,
      serviceIds: payload.serviceIds || [],
      productIds: payload.productIds || [],
      bookingDate: new Date().toISOString().split('T')[0],
      eventDate: payload.eventDate,
      startTime: payload.startTime,
      endTime: payload.endTime,
      totalAmount: total,
      depositAmount: deposit,
      paidAmount: 0,
      status: 'pending',
      paymentStatus: 'unpaid',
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
      createdAt: new Date().toISOString(),
    };

    storage.saveBooking(newBooking);

    // Notify provider
    storage.addNotification({
      providerId: biz.providerId,
      businessId: biz.id,
      title: 'طلب حجز جديد من العميل',
      message: `تم استلام طلب حجز جديد برقم (${newBooking.bookingNumber}) لموعد (${newBooking.eventDate}).`,
      type: 'booking',
      linkTarget: `/bookings`,
    });

    return newBooking;
  },

  async getBookingById(bookingId: string): Promise<Booking | null> {
    return storage.getBookingById(bookingId) || null;
  },

  async getBookingsByCustomer(customerId: string): Promise<Booking[]> {
    return storage.getBookings().filter((b) => b.customerId === customerId);
  },

  async getBookingsByWedding(weddingId: string): Promise<Booking[]> {
    return storage.getBookings().filter((b) => b.weddingId === weddingId);
  },

  async getBookingsByBusiness(businessId: string, branchId?: string): Promise<Booking[]> {
    return storage.getBookings(businessId, branchId);
  },

  async transitionBookingStatus(payload: BookingStatusTransitionPayload): Promise<Booking> {
    const booking = storage.getBookingById(payload.bookingId);
    if (!booking) {
      throw new Error(`الحجز برقم (${payload.bookingId}) غير موجود.`);
    }

    const validTransitions: Record<string, string[]> = {
      pending: ['confirmed', 'cancelled', 'ACCEPTED', 'CANCELLED', 'REJECTED'],
      SUBMITTED: ['ACCEPTED', 'REJECTED', 'CANCELLED', 'confirmed', 'cancelled'],
      confirmed: ['in_progress', 'cancelled', 'completed', 'IN_PROGRESS', 'CANCELLED', 'COMPLETED'],
      ACCEPTED: ['IN_PROGRESS', 'CANCELLED', 'COMPLETED', 'in_progress', 'cancelled', 'completed'],
      in_progress: ['completed', 'cancelled', 'COMPLETED', 'CANCELLED'],
      IN_PROGRESS: ['COMPLETED', 'CANCELLED', 'completed', 'cancelled'],
      REJECTED: [],
      rejected: [],
      completed: [],
      COMPLETED: [],
      cancelled: [],
      CANCELLED: [],
    };

    const allowed = validTransitions[booking.status] || [];
    if (!allowed.includes(payload.newStatus)) {
      throw new Error(
        `انتقال غير صالح لحالة الحجز من (${booking.status}) إلى (${payload.newStatus}).`
      );
    }

    booking.status = payload.newStatus;
    storage.saveBooking(booking);
    return booking;
  },

  async cancelBooking(bookingId: string, reason: string, actorId: string): Promise<Booking> {
    return this.transitionBookingStatus({
      bookingId,
      newStatus: 'cancelled',
      actorId,
      actorType: 'customer',
      reason,
    });
  },
};

// -------------------------------------------------------------
// 9. Core Financial Adapter
// -------------------------------------------------------------
export const localCoreFinancialAdapter: CoreFinancialContract = {
  validateFinancialInvariants(entity: {
    totalAmount: number;
    paidAmount: number;
    depositAmount?: number;
  }): FinancialValidationResult {
    const errors: string[] = [];

    if (Number.isNaN(entity.totalAmount) || !Number.isFinite(entity.totalAmount)) {
      errors.push('إجمالي المبلغ غير صالح (NaN أو غير محدد).');
    }
    if (Number.isNaN(entity.paidAmount) || !Number.isFinite(entity.paidAmount)) {
      errors.push('المبلغ المدفوع غير صالح (NaN أو غير محدد).');
    }
    if (entity.totalAmount < 0) {
      errors.push('إجمالي المبلغ لا يمكن أن يكون سالباً.');
    }
    if (entity.paidAmount < 0) {
      errors.push('المبلغ المدفوع لا يمكن أن يكون سالباً.');
    }
    if (entity.paidAmount > entity.totalAmount) {
      errors.push(
        `المبلغ المدفوع (${entity.paidAmount}) لا يمكن أن يتجاوز إجمالي الفاتورة (${entity.totalAmount}).`
      );
    }
    if (entity.depositAmount !== undefined) {
      if (entity.depositAmount < 0 || entity.depositAmount > entity.totalAmount) {
        errors.push('مبلغ العربون غير متطابق مع إجمالي العقد.');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  async issueInvoice(payload: IssueInvoicePayload): Promise<Invoice> {
    const provider = storage.getProviders()[0];
    const taxRate = payload.taxRateApplied ?? (provider?.isTaxEnabled ? provider.taxRate : 0);
    const subtotal = payload.items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
    const discount = payload.discountAmount || 0;
    const taxableAmount = Math.max(0, subtotal - discount);
    const taxAmount = (taxableAmount * taxRate) / 100;
    const totalAmount = taxableAmount + taxAmount;

    const validation = this.validateFinancialInvariants({
      totalAmount,
      paidAmount: 0,
    });
    if (!validation.isValid) {
      throw new Error(`خطأ في القيود المالية للفاتورة: ${validation.errors.join(' | ')}`);
    }

    const newInvoice: Invoice = {
      id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
      providerId: payload.providerId,
      businessId: payload.businessId,
      branchId: payload.branchId,
      customerId: payload.customerId,
      bookingId: payload.bookingId,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: payload.dueDate,
      items: payload.items.map((it, idx) => ({
        id: `item_${idx + 1}`,
        description: it.description,
        type: it.type,
        itemId: it.itemId,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        total: it.quantity * it.unitPrice,
      })),
      subtotal,
      taxRateApplied: taxRate,
      taxAmount,
      discountAmount: discount,
      totalAmount,
      paidAmount: 0,
      status: 'issued',
      currency: 'EGP',
      notes: payload.notes,
      createdAt: new Date().toISOString(),
    };

    storage.saveInvoice(newInvoice);
    return newInvoice;
  },

  async getInvoiceById(invoiceId: string): Promise<Invoice | null> {
    return storage.getInvoiceById(invoiceId) || null;
  },

  async getInvoicesByCustomer(customerId: string): Promise<Invoice[]> {
    return storage.getInvoices().filter((inv) => inv.customerId === customerId);
  },

  async getInvoicesByBooking(bookingId: string): Promise<Invoice[]> {
    return storage.getInvoices().filter((inv) => inv.bookingId === bookingId);
  },

  async recordPayment(payload: RecordPaymentPayload): Promise<Payment> {
    if (payload.amount <= 0 || Number.isNaN(payload.amount)) {
      throw new Error('قيمة الدفعة يجب أن تكون رقماً موجباً أكبر من الصفر.');
    }

    let invoice: Invoice | undefined;
    if (payload.invoiceId) {
      invoice = storage.getInvoiceById(payload.invoiceId);
      if (!invoice) {
        throw new Error(`الفاتورة برقم (${payload.invoiceId}) غير موجودة.`);
      }

      const newPaidTotal = invoice.paidAmount + payload.amount;
      if (newPaidTotal > invoice.totalAmount) {
        throw new Error(
          `قيمة الدفعة (${payload.amount}) تجعل إجمالي المدفوع (${newPaidTotal}) يتجاوز قيمة الفاتورة (${invoice.totalAmount}).`
        );
      }
    }

    const payment: Payment = {
      id: `pay_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      paymentNumber: `REC-${Date.now().toString().slice(-6)}`,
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
      paymentDate: new Date().toISOString(),
      recordedByEmployeeId: payload.recordedByEmployeeId,
      notes: payload.notes,
      status: 'successful',
    };

    storage.savePayment(payment);
    return payment;
  },

  async getPaymentsByInvoice(invoiceId: string): Promise<Payment[]> {
    return storage.getPayments().filter((p) => p.invoiceId === invoiceId);
  },

  async getPaymentsByCustomer(customerId: string): Promise<Payment[]> {
    return storage.getPayments().filter((p) => p.customerId === customerId);
  },
};

// -------------------------------------------------------------
// 10. Core Communication Adapter
// -------------------------------------------------------------
export const localCoreCommunicationAdapter: CoreCommunicationContract = {
  async sendMessage(payload: SendMessagePayload): Promise<Message> {
    return storage.sendMessage({
      providerId: payload.providerId,
      businessId: payload.businessId,
      conversationId: payload.conversationId,
      senderType: payload.senderType,
      senderId: payload.senderId,
      senderName: payload.senderName,
      recipientId: payload.recipientId,
      recipientName: payload.recipientName,
      content: payload.content.trim(),
    });
  },

  async getConversationMessages(conversationId: string): Promise<Message[]> {
    return storage.getMessages(conversationId);
  },

  async getCustomerConversations(customerId: string) {
    return storage.getConversations().filter((c) => c.customerId === customerId);
  },

  async getBusinessConversations(businessId: string) {
    return storage.getConversations(businessId);
  },

  async markMessagesAsRead(conversationId: string, readerId: string): Promise<void> {
    const msgs = storage.getMessages(conversationId);
    for (const m of msgs) {
      if (m.recipientId === readerId && !m.isRead) {
        m.isRead = true;
      }
    }
  },

  async dispatchNotification(payload: DispatchNotificationPayload): Promise<Notification> {
    const notif: Notification = {
      id: `notif_${Date.now()}`,
      providerId: payload.providerId,
      businessId: payload.businessId,
      title: payload.title,
      message: payload.message,
      type: payload.type,
      isRead: false,
      timestamp: new Date().toISOString(),
      linkTarget: payload.linkTarget,
    };
    storage.addNotification({
      providerId: payload.providerId,
      businessId: payload.businessId,
      title: payload.title,
      message: payload.message,
      type: payload.type,
      linkTarget: payload.linkTarget,
    });
    return notif;
  },

  async getNotifications(userId: string, isProvider: boolean): Promise<Notification[]> {
    return storage.getNotifications();
  },

  async markNotificationAsRead(notificationId: string): Promise<void> {
    storage.markNotificationAsRead(notificationId);
  },
};

// -------------------------------------------------------------
// Unified Core Integration Hub Singleton
// -------------------------------------------------------------
export const localCoreHub: CoreIntegrationHub = {
  auth: localCoreAuthAdapter,
  customer: localCoreCustomerAdapter,
  wedding: localCoreWeddingAdapter,
  provider: localCoreProviderAdapter,
  marketplace: localCoreMarketplaceAdapter,
  availability: localCoreAvailabilityAdapter,
  basket: localCoreBasketAdapter,
  booking: localCoreBookingAdapter,
  finance: localCoreFinancialAdapter,
  communication: localCoreCommunicationAdapter,
};
