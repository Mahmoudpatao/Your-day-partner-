import { storage } from '../../../services/storage';
import { Booking, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import {
  MakeupArtist,
  MakeupService,
  MakeupAddon,
  MakeupPortfolioItem,
  MakeupSupplyItem,
  MakeupTravelZone,
  MakeupBookingDetails,
  MakeupPricingParams,
  MakeupPricingResult,
  ArtistRole,
  ArtistStatus,
} from '../types';
import {
  initialArtists,
  initialServices,
  initialAddons,
  initialPortfolio,
  initialSupplies,
  initialTravelZones,
} from '../data/demoData';
import {
  isValidTimeFormat,
  isValidDateFormat,
  validateMakeupTimes,
  getEventAbsoluteInterval,
  calcDiffMinutes,
} from './makeupTimeUtils';

export {
  isValidTimeFormat,
  isValidDateFormat,
  validateMakeupTimes,
  getEventAbsoluteInterval,
  calcDiffMinutes,
};

const MAKEUP_STORAGE_KEYS = {
  ARTISTS: 'ydp_makeup_artists',
  SERVICES: 'ydp_makeup_services',
  ADDONS: 'ydp_makeup_addons',
  PORTFOLIO: 'ydp_makeup_portfolio',
  SUPPLIES: 'ydp_makeup_supplies',
  TRAVEL_ZONES: 'ydp_makeup_travel_zones',
};

class MakeupStorageService {
  private memoryStore: Record<string, string> = {};

  private get<T>(key: string, defaultVal: T): T {
    try {
      if (typeof localStorage !== 'undefined') {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultVal;
      }
      const memItem = this.memoryStore[key];
      return memItem ? JSON.parse(memItem) : defaultVal;
    } catch {
      return defaultVal;
    }
  }

  private set<T>(key: string, val: T): void {
    try {
      const serialized = JSON.stringify(val);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, serialized);
      }
      this.memoryStore[key] = serialized;
    } catch (e) {
      console.error(`Failed to write to storage for key: ${key}`, e);
    }
  }

  /**
   * Execution-level RBAC check:
   * Throws an error if the currently active user does not possess the required permission.
   */
  public enforcePermission(requiredAction: PermissionAction, customUserId?: string): void {
    const userId = customUserId || (typeof storage !== 'undefined' ? storage.getCurrentUserId() : '');
    if (!userId) return; // If no session established, permit internal seeding
    const user = storage.getUserById(userId);
    if (user) {
      const allowedActions = ROLE_PERMISSIONS[user.role] || [];
      if (!allowedActions.includes(requiredAction)) {
        throw new Error(
          `[RBACPermissionDenied] تم رفض العملية بمستوى الخدمة. الدور الحالي (${user.role}) لا يملك صلاحية التنفيذ (${requiredAction}).`
        );
      }
    }
  }

  // --- Artists Management ---
  public getArtists(businessId?: string, branchId?: string): MakeupArtist[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<MakeupArtist[]>(MAKEUP_STORAGE_KEYS.ARTISTS, initialArtists);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((a) => a.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((a) => !a.branchId || a.branchId === branchId);
    }
    return list;
  }

  public getArtistById(id: string, businessId?: string): MakeupArtist | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const artist = this.get<MakeupArtist[]>(MAKEUP_STORAGE_KEYS.ARTISTS, initialArtists).find((a) => a.id === id);
    if (!artist) return undefined;
    if (targetBizId && targetBizId !== 'all' && artist.businessId !== targetBizId) {
      return undefined;
    }
    return artist;
  }

  public saveArtist(artist: MakeupArtist, actingUserId?: string): void {
    if (!artist.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ خبيرة التجميل.');
    }
    const resolvedProviderId = artist.providerId || storage.getBusinessById(artist.businessId)?.providerId;
    if (!resolvedProviderId) {
      throw new Error('[ValidationError] معرف المزود (providerId) مطلوب لحفظ خبيرة التجميل.');
    }
    artist.providerId = resolvedProviderId;

    const cleanName = (artist.name || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم خبيرة التجميل مطلوب ولا يمكن أن يكون فارغاً.');
    }
    artist.name = cleanName;

    const list = this.get<MakeupArtist[]>(MAKEUP_STORAGE_KEYS.ARTISTS, initialArtists);
    const existingIndex = list.findIndex((a) => a.id === artist.id);

    if (existingIndex >= 0) {
      this.enforcePermission('makeup.edit', actingUserId);
      list[existingIndex] = {
        ...artist,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.enforcePermission('makeup.create', actingUserId);
      list.push(artist);
    }
    this.set(MAKEUP_STORAGE_KEYS.ARTISTS, list);
  }

  public deleteArtist(id: string, actingUserId?: string): void {
    this.enforcePermission('makeup.delete', actingUserId);
    const list = this.get<MakeupArtist[]>(MAKEUP_STORAGE_KEYS.ARTISTS, initialArtists);
    const filtered = list.filter((a) => a.id !== id);
    this.set(MAKEUP_STORAGE_KEYS.ARTISTS, filtered);
  }

  public setArtistStatus(artistId: string, status: ArtistStatus, actingUserId?: string): void {
    this.enforcePermission('makeup.edit', actingUserId);
    const artist = this.getArtistById(artistId);
    if (artist) {
      artist.status = status;
      this.saveArtist(artist, actingUserId);
    }
  }

  // --- Services & Packages Management ---
  public getServices(businessId?: string, branchId?: string): MakeupService[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<MakeupService[]>(MAKEUP_STORAGE_KEYS.SERVICES, initialServices);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((s) => s.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getServiceById(id: string, businessId?: string): MakeupService | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const service = this.get<MakeupService[]>(MAKEUP_STORAGE_KEYS.SERVICES, initialServices).find((s) => s.id === id);
    if (!service) return undefined;
    if (targetBizId && targetBizId !== 'all' && service.businessId !== targetBizId) {
      return undefined;
    }
    return service;
  }

  public saveService(service: MakeupService, actingUserId?: string): void {
    if (!service.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ الخدمة.');
    }
    const resolvedProviderId = service.providerId || storage.getBusinessById(service.businessId)?.providerId;
    if (!resolvedProviderId) {
      throw new Error('[ValidationError] معرف المزود (providerId) مطلوب لحفظ الخدمة.');
    }
    service.providerId = resolvedProviderId;

    const cleanName = (service.name || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم الخدمة مطلوب ولا يمكن أن يكون فارغاً.');
    }
    service.name = cleanName;

    if (service.price < 0) {
      throw new Error(`[ValidationError] سعر الخدمة لا يمكن أن يكون سالباً (${service.price} ج.م).`);
    }

    if (!service.durationMinutes || service.durationMinutes <= 0) {
      throw new Error(`[ValidationError] مدة الخدمة يجب أن تكون أكبر من صفر (${service.durationMinutes} دقيقة).`);
    }

    const list = this.get<MakeupService[]>(MAKEUP_STORAGE_KEYS.SERVICES, initialServices);
    const existingIndex = list.findIndex((s) => s.id === service.id);

    if (existingIndex >= 0) {
      this.enforcePermission('makeup.manage_services', actingUserId);
      list[existingIndex] = service;
    } else {
      this.enforcePermission('makeup.manage_services', actingUserId);
      list.push(service);
    }
    this.set(MAKEUP_STORAGE_KEYS.SERVICES, list);
  }

  public deleteService(id: string, actingUserId?: string): void {
    this.enforcePermission('makeup.manage_services', actingUserId);
    const list = this.get<MakeupService[]>(MAKEUP_STORAGE_KEYS.SERVICES, initialServices);
    this.set(MAKEUP_STORAGE_KEYS.SERVICES, list.filter((s) => s.id !== id));
  }

  // --- Addons Management ---
  public getAddons(businessId?: string): MakeupAddon[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const list = this.get<MakeupAddon[]>(MAKEUP_STORAGE_KEYS.ADDONS, initialAddons);
    return targetBizId && targetBizId !== 'all' ? list.filter((a) => a.businessId === targetBizId) : list;
  }

  public getAddonById(id: string, businessId?: string): MakeupAddon | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const addon = this.get<MakeupAddon[]>(MAKEUP_STORAGE_KEYS.ADDONS, initialAddons).find((a) => a.id === id);
    if (!addon) return undefined;
    if (targetBizId && targetBizId !== 'all' && addon.businessId !== targetBizId) {
      return undefined;
    }
    return addon;
  }

  public saveAddon(addon: MakeupAddon, actingUserId?: string): void {
    if (!addon.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ الإضافة.');
    }
    const resolvedProviderId = addon.providerId || storage.getBusinessById(addon.businessId)?.providerId;
    if (!resolvedProviderId) {
      throw new Error('[ValidationError] معرف المزود (providerId) مطلوب لحفظ الإضافة.');
    }
    addon.providerId = resolvedProviderId;

    this.enforcePermission('makeup.manage_services', actingUserId);
    const cleanName = (addon.name || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم الإضافة مطلوب ولا يمكن أن يكون فارغاً.');
    }
    addon.name = cleanName;

    if (addon.price < 0) {
      throw new Error(`[ValidationError] سعر الإضافة لا يمكن أن يكون سالباً (${addon.price} ج.م).`);
    }

    if (addon.durationMinutes < 0) {
      throw new Error(`[ValidationError] مدة الإضافة لا يمكن أن تكون سالبة (${addon.durationMinutes} دقيقة).`);
    }

    const list = this.get<MakeupAddon[]>(MAKEUP_STORAGE_KEYS.ADDONS, initialAddons);
    const idx = list.findIndex((a) => a.id === addon.id);
    if (idx >= 0) list[idx] = addon;
    else list.push(addon);
    this.set(MAKEUP_STORAGE_KEYS.ADDONS, list);
  }

  public deleteAddon(id: string, actingUserId?: string): void {
    this.enforcePermission('makeup.manage_services', actingUserId);
    const list = this.get<MakeupAddon[]>(MAKEUP_STORAGE_KEYS.ADDONS, initialAddons);
    this.set(MAKEUP_STORAGE_KEYS.ADDONS, list.filter((a) => a.id !== id));
  }

  // --- Portfolio & Lookbook Management ---
  public getPortfolio(businessId?: string, category?: string): MakeupPortfolioItem[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<MakeupPortfolioItem[]>(MAKEUP_STORAGE_KEYS.PORTFOLIO, initialPortfolio);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((p) => p.businessId === targetBizId);
    }
    if (category && category !== 'all') {
      list = list.filter((p) => p.category === category);
    }
    return list;
  }

  public getPortfolioItemById(id: string, businessId?: string): MakeupPortfolioItem | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const item = this.get<MakeupPortfolioItem[]>(MAKEUP_STORAGE_KEYS.PORTFOLIO, initialPortfolio).find((p) => p.id === id);
    if (!item) return undefined;
    if (targetBizId && targetBizId !== 'all' && item.businessId !== targetBizId) {
      return undefined;
    }
    return item;
  }

  public savePortfolioItem(item: MakeupPortfolioItem, actingUserId?: string): void {
    if (!item.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ العمل.');
    }
    const resolvedProviderId = item.providerId || storage.getBusinessById(item.businessId)?.providerId;
    if (!resolvedProviderId) {
      throw new Error('[ValidationError] معرف المزود (providerId) مطلوب لحفظ العمل.');
    }
    item.providerId = resolvedProviderId;

    this.enforcePermission('makeup.manage_portfolio', actingUserId);
    const list = this.get<MakeupPortfolioItem[]>(MAKEUP_STORAGE_KEYS.PORTFOLIO, initialPortfolio);
    const idx = list.findIndex((p) => p.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.push(item);
    this.set(MAKEUP_STORAGE_KEYS.PORTFOLIO, list);
  }

  public deletePortfolioItem(id: string, actingUserId?: string): void {
    this.enforcePermission('makeup.manage_portfolio', actingUserId);
    const list = this.get<MakeupPortfolioItem[]>(MAKEUP_STORAGE_KEYS.PORTFOLIO, initialPortfolio);
    this.set(MAKEUP_STORAGE_KEYS.PORTFOLIO, list.filter((p) => p.id !== id));
  }

  // --- Supplies & Kit Management ---
  public getSupplies(businessId?: string, branchId?: string): MakeupSupplyItem[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<MakeupSupplyItem[]>(MAKEUP_STORAGE_KEYS.SUPPLIES, initialSupplies);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((s) => s.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getSupplyItemById(id: string, businessId?: string): MakeupSupplyItem | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const item = this.get<MakeupSupplyItem[]>(MAKEUP_STORAGE_KEYS.SUPPLIES, initialSupplies).find((s) => s.id === id);
    if (!item) return undefined;
    if (targetBizId && targetBizId !== 'all' && item.businessId !== targetBizId) {
      return undefined;
    }
    return item;
  }

  public saveSupplyItem(item: MakeupSupplyItem, actingUserId?: string): void {
    if (!item.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ المستحضر.');
    }
    const resolvedProviderId = item.providerId || storage.getBusinessById(item.businessId)?.providerId;
    if (!resolvedProviderId) {
      throw new Error('[ValidationError] معرف المزود (providerId) مطلوب لحفظ المستحضر.');
    }
    item.providerId = resolvedProviderId;

    this.enforcePermission('makeup.manage_supplies', actingUserId);
    // Update status based on threshold
    if (item.quantity <= 0) {
      item.status = 'out_of_stock';
    } else if (item.quantity <= item.minThreshold) {
      item.status = 'low_stock';
    } else {
      item.status = 'in_stock';
    }

    const list = this.get<MakeupSupplyItem[]>(MAKEUP_STORAGE_KEYS.SUPPLIES, initialSupplies);
    const idx = list.findIndex((s) => s.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.push(item);
    this.set(MAKEUP_STORAGE_KEYS.SUPPLIES, list);
  }

  public deleteSupplyItem(id: string, actingUserId?: string): void {
    this.enforcePermission('makeup.manage_supplies', actingUserId);
    const list = this.get<MakeupSupplyItem[]>(MAKEUP_STORAGE_KEYS.SUPPLIES, initialSupplies);
    this.set(MAKEUP_STORAGE_KEYS.SUPPLIES, list.filter((s) => s.id !== id));
  }

  // --- Travel Zones Management ---
  public getTravelZones(businessId?: string): MakeupTravelZone[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const list = this.get<MakeupTravelZone[]>(MAKEUP_STORAGE_KEYS.TRAVEL_ZONES, initialTravelZones);
    return targetBizId && targetBizId !== 'all' ? list.filter((z) => z.businessId === targetBizId) : list;
  }

  public getTravelZoneById(id: string, businessId?: string): MakeupTravelZone | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const zone = this.get<MakeupTravelZone[]>(MAKEUP_STORAGE_KEYS.TRAVEL_ZONES, initialTravelZones).find((z) => z.id === id);
    if (!zone) return undefined;
    if (targetBizId && targetBizId !== 'all' && zone.businessId !== targetBizId) {
      return undefined;
    }
    return zone;
  }

  public saveTravelZone(zone: MakeupTravelZone, actingUserId?: string): void {
    if (!zone.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ منطقة الانتقال.');
    }
    const resolvedProviderId = zone.providerId || storage.getBusinessById(zone.businessId)?.providerId;
    if (!resolvedProviderId) {
      throw new Error('[ValidationError] معرف المزود (providerId) مطلوب لحفظ منطقة الانتقال.');
    }
    zone.providerId = resolvedProviderId;

    this.enforcePermission('makeup.manage_pricing', actingUserId);
    const list = this.get<MakeupTravelZone[]>(MAKEUP_STORAGE_KEYS.TRAVEL_ZONES, initialTravelZones);
    const idx = list.findIndex((z) => z.id === zone.id);
    if (idx >= 0) list[idx] = zone;
    else list.push(zone);
    this.set(MAKEUP_STORAGE_KEYS.TRAVEL_ZONES, list);
  }

  public deleteTravelZone(id: string, actingUserId?: string): void {
    this.enforcePermission('makeup.manage_pricing', actingUserId);
    const list = this.get<MakeupTravelZone[]>(MAKEUP_STORAGE_KEYS.TRAVEL_ZONES, initialTravelZones);
    this.set(MAKEUP_STORAGE_KEYS.TRAVEL_ZONES, list.filter((z) => z.id !== id));
  }

  // --- Availability Engine ---
  public checkArtistAvailability(
    artistId: string,
    eventDate: string,
    startTime: string,
    endTime: string,
    bufferBeforeMinutes = 30,
    bufferAfterMinutes = 30,
    excludeBookingId?: string,
    businessId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const val = validateMakeupTimes(eventDate, startTime, endTime, bufferBeforeMinutes, bufferAfterMinutes);
    if (!val.valid) {
      return { isAvailable: false, conflictReason: val.reason };
    }

    const artist = this.getArtistById(artistId, businessId);
    if (!artist) {
      return { isAvailable: false, conflictReason: 'خبيرة التجميل المحددة غير موجودة بالنظام' };
    }

    if (!artist.active) {
      return { isAvailable: false, conflictReason: `خبيرة التجميل (${artist.name}) غير نشطة حالياً بالنظام` };
    }

    if (artist.status === 'leave') {
      return { isAvailable: false, conflictReason: `خبيرة التجميل (${artist.name}) في إجازة رسمية ولا يمكن حجزها` };
    }

    if (artist.status === 'off_duty') {
      return { isAvailable: false, conflictReason: `خبيرة التجميل (${artist.name}) خارج أوقات العمل الرسمية` };
    }

    const reqInterval = getEventAbsoluteInterval(
      eventDate,
      startTime,
      endTime,
      bufferBeforeMinutes,
      bufferAfterMinutes
    );

    // Query active Core Bookings
    const targetBizId = businessId || artist.businessId;
    const allBookings = storage.getBookings(targetBizId);

    const conflictingBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (!b.makeupDetails || b.makeupDetails.artistId !== artistId) return false;

      const bEventDate = b.eventDate;
      const bStartTime = b.startTime || '10:00';
      const bEndTime = b.endTime || '14:00';

      const bBefore = b.makeupDetails.bufferMinutesBefore !== undefined
        ? b.makeupDetails.bufferMinutesBefore
        : bufferBeforeMinutes;
      const bAfter = b.makeupDetails.bufferMinutesAfter !== undefined
        ? b.makeupDetails.bufferMinutesAfter
        : bufferAfterMinutes;

      const bInterval = getEventAbsoluteInterval(
        bEventDate,
        bStartTime,
        bEndTime,
        bBefore,
        bAfter
      );

      // Interval overlap test: [startA, endA) and [startB, endB) overlap iff startA < endB and startB < endA
      return reqInterval.effectiveStartMs < bInterval.effectiveEndMs &&
             bInterval.effectiveStartMs < reqInterval.effectiveEndMs;
    });

    if (conflictingBooking) {
      const cStart = conflictingBooking.startTime;
      const cEnd = conflictingBooking.endTime;
      return {
        isAvailable: false,
        conflictReason: `خبيرة التجميل (${artist.name}) مرتبطة بجلسة تجميل زفاف أخرى بتاريخ (${conflictingBooking.eventDate}) من الساعة (${cStart}) إلى (${cEnd}) بموجب العقد رقم [${conflictingBooking.bookingNumber}]. بما في ذلك فترات التعقيم والتجهيز (${bufferBeforeMinutes} ق قبل / ${bufferAfterMinutes} ق بعد).`,
      };
    }

    return { isAvailable: true };
  }

  public checkAssistantAvailability(
    assistantId: string,
    eventDate: string,
    startTime: string,
    endTime: string,
    bufferBeforeMinutes = 30,
    bufferAfterMinutes = 30,
    excludeBookingId?: string,
    businessId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const assistant = this.getArtistById(assistantId, businessId);
    if (!assistant || assistant.roleTitle !== 'assistant') {
      return { isAvailable: false, conflictReason: 'المساعدة المحددة غير موجودة' };
    }
    if (assistant.status === 'leave' || !assistant.active) {
      return { isAvailable: false, conflictReason: `المساعدة (${assistant.name}) غير متاحة حالياً` };
    }

    const reqInterval = getEventAbsoluteInterval(
      eventDate,
      startTime,
      endTime,
      bufferBeforeMinutes,
      bufferAfterMinutes
    );

    const targetBizId = businessId || assistant.businessId;
    const allBookings = storage.getBookings(targetBizId);

    const conflictingBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (!b.makeupDetails?.assistantIds?.includes(assistantId)) return false;

      const bInterval = getEventAbsoluteInterval(
        b.eventDate,
        b.startTime || '10:00',
        b.endTime || '14:00',
        b.makeupDetails.bufferMinutesBefore || 30,
        b.makeupDetails.bufferMinutesAfter || 30
      );

      return reqInterval.effectiveStartMs < bInterval.effectiveEndMs &&
             bInterval.effectiveStartMs < reqInterval.effectiveEndMs;
    });

    if (conflictingBooking) {
      return {
        isAvailable: false,
        conflictReason: `المساعدة (${assistant.name}) مرتبطة بحجز آخر بتاريخ (${conflictingBooking.eventDate}) رقم [${conflictingBooking.bookingNumber}].`,
      };
    }

    return { isAvailable: true };
  }

  // --- Pricing Calculation Engine ---
  public calcMakeupPricing(params: MakeupPricingParams): MakeupPricingResult {
    const basePrice = Math.max(0, params.basePrice || 0);
    const companionTotal = Math.max(0, params.companionTotal || 0);
    const travelFee = Math.max(0, params.travelFee || 0);
    const addonsPrice = Math.max(0, params.addonsPrice || 0);

    const subtotalBeforeDiscount = basePrice + companionTotal + travelFee + addonsPrice;
    const discount = Math.min(subtotalBeforeDiscount, Math.max(0, params.discountAmount || 0));
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount);

    // Independence: Tax rate strictly from Core Provider configuration, NEVER hardcoded!
    const effectiveTaxRate = params.isTaxEnabled ? (params.taxRate || 0) : 0;
    const taxAmount = effectiveTaxRate > 0 ? Math.round((subtotal * (effectiveTaxRate / 100)) * 100) / 100 : 0;
    const totalAmount = subtotal + taxAmount;

    // Dynamic deposit percentage configured via parameter (e.g. 10%, 25%, 30%, 50%), defaulting to 0 if not specified
    const depositPct = params.depositPercentage !== undefined ? Math.max(0, params.depositPercentage) : 0;
    const depositAmount = depositPct > 0 ? Math.round(totalAmount * (depositPct / 100)) : 0;
    const remainingAmount = Math.max(0, totalAmount - depositAmount);

    return {
      basePrice,
      companionTotal,
      travelFee,
      addonsPrice,
      subtotalBeforeDiscount,
      discount,
      subtotal,
      taxAmount,
      totalAmount,
      depositAmount,
      remainingAmount,
    };
  }

  // --- Core Booking Integration Lifecycle ---
  public createMakeupBooking(
    data: {
      customerId: string;
      businessId: string;
      branchId: string;
      artistId: string;
      assistantIds?: string[];
      serviceId?: string;
      eventDate: string;
      startTime: string;
      endTime: string;
      locationType: 'studio' | 'home' | 'venue';
      locationAddress?: string;
      travelZoneId?: string;
      companionCount?: number;
      companionServices?: { name: string; count: number; pricePerPerson: number; total: number }[];
      trialSessionDate?: string;
      readyByTime?: string;
      skinTypeNotes?: string;
      selectedAddonIds?: string[];
      discountAmount?: number;
      depositPercentage?: number;
      notes?: string;
      weddingId?: string;
      createInvoice?: boolean;
      recordPayment?: boolean;
      paymentMethod?: string;
    },
    actingUserId?: string
  ): { booking: Booking; invoice?: any; payment?: Payment } {
    this.enforcePermission('makeup.manage_bookings', actingUserId);

    if (!data.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لإنشاء حجز التجميل.');
    }
    if (!data.branchId) {
      throw new Error('[ValidationError] معرف الفرع (branchId) مطلوب لإنشاء حجز التجميل.');
    }

    const artist = this.getArtistById(data.artistId, data.businessId);
    if (!artist) {
      throw new Error(`خبيرة التجميل ذات المعرف [${data.artistId}] غير موجودة.`);
    }

    const service = data.serviceId ? this.getServiceById(data.serviceId, data.businessId) : undefined;
    const bufferBefore = service?.bufferMinutesBefore || 30;
    const bufferAfter = service?.bufferMinutesAfter || 30;

    // 1. Strict Conflict Verification
    const artistAvail = this.checkArtistAvailability(
      data.artistId,
      data.eventDate,
      data.startTime,
      data.endTime,
      bufferBefore,
      bufferAfter,
      undefined,
      data.businessId
    );
    if (!artistAvail.isAvailable) {
      throw new Error(`تعارض في الجدولة: ${artistAvail.conflictReason}`);
    }

    if (data.assistantIds && data.assistantIds.length > 0) {
      for (const asstId of data.assistantIds) {
        const asstAvail = this.checkAssistantAvailability(
          asstId,
          data.eventDate,
          data.startTime,
          data.endTime,
          bufferBefore,
          bufferAfter,
          undefined,
          data.businessId
        );
        if (!asstAvail.isAvailable) {
          throw new Error(`تعارض في المساعدات: ${asstAvail.conflictReason}`);
        }
      }
    }

    // 2. Resolve Financials
    const provider = storage.getProviderById(artist.providerId) || storage.getProviders()[0];
    const isTaxEnabled = provider ? provider.isTaxEnabled : false;
    const taxRate = provider ? provider.taxRate : 0;

    let basePrice = service ? service.price : 10000;
    let travelFee = 0;
    if (data.travelZoneId) {
      const zone = this.getTravelZones(data.businessId).find((z) => z.id === data.travelZoneId);
      if (zone) travelFee = zone.fee;
    }

    let companionTotal = 0;
    if (data.companionServices && data.companionServices.length > 0) {
      companionTotal = data.companionServices.reduce((sum, item) => sum + (item.total || 0), 0);
    }

    let addonsPrice = 0;
    if (data.selectedAddonIds && data.selectedAddonIds.length > 0) {
      const allAddons = this.getAddons(data.businessId);
      addonsPrice = allAddons
        .filter((a) => data.selectedAddonIds?.includes(a.id))
        .reduce((sum, a) => sum + a.price, 0);
    }

    let resolvedDepositPct: number | undefined = data.depositPercentage;
    if (resolvedDepositPct === undefined && service && service.price > 0 && service.depositRequired) {
      resolvedDepositPct = Math.round((service.depositRequired / service.price) * 100);
    }

    const pricing = this.calcMakeupPricing({
      basePrice,
      companionTotal,
      travelFee,
      addonsPrice,
      discountAmount: data.discountAmount || 0,
      taxRate,
      isTaxEnabled,
      depositPercentage: resolvedDepositPct,
    });

    // 3. Build MakeupBookingDetails
    const interval = getEventAbsoluteInterval(
      data.eventDate,
      data.startTime,
      data.endTime,
      bufferBefore,
      bufferAfter
    );

    const assistantNames = data.assistantIds
      ? data.assistantIds.map((id) => this.getArtistById(id, data.businessId)?.name || id)
      : [];

    const makeupDetails: MakeupBookingDetails = {
      artistId: artist.id,
      artistName: artist.name,
      assistantIds: data.assistantIds,
      assistantNames,
      packageId: service?.id,
      packageName: service?.name,
      serviceCategory: service?.category || 'bridal',
      locationType: data.locationType,
      locationAddress: data.locationAddress,
      travelZoneId: data.travelZoneId,
      travelFee,
      companionCount: data.companionCount || 0,
      companionServices: data.companionServices,
      companionTotal,
      trialSessionDate: data.trialSessionDate,
      trialSessionStatus: data.trialSessionDate ? 'scheduled' : 'none',
      readyByTime: data.readyByTime,
      skinTypeNotes: data.skinTypeNotes,
      selectedAddonIds: data.selectedAddonIds,
      addonsPrice,
      basePrice,
      discountAmount: pricing.discount,
      bufferMinutesBefore: bufferBefore,
      bufferMinutesAfter: bufferAfter,
      preparationStartTime: new Date(interval.effectiveStartMs).toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      postSessionEndTime: new Date(interval.effectiveEndMs).toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      specialRequests: data.notes,
    };

    // 4. Save Core Booking
    const bookingId = 'bk_' + Date.now();
    const bookingNumber = `BK-MU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const booking: Booking = {
      id: bookingId,
      bookingNumber,
      providerId: artist.providerId,
      businessId: data.businessId,
      branchId: data.branchId,
      customerId: data.customerId,
      weddingId: data.weddingId,
      serviceIds: service ? [service.id] : [],
      productIds: [],
      bookingDate: new Date().toISOString().split('T')[0],
      eventDate: data.eventDate,
      startTime: data.startTime,
      endTime: data.endTime,
      totalAmount: pricing.totalAmount,
      depositAmount: pricing.depositAmount,
      paidAmount: 0,
      status: 'confirmed',
      paymentStatus: 'unpaid',
      notes: data.notes,
      makeupDetails,
      createdAt: new Date().toISOString(),
    };

    storage.saveBooking(booking);

    // 5. Optional Core Invoice
    let invoice: any;
    if (data.createInvoice) {
      const invPrefix = provider?.invoiceSettings?.prefix || 'INV-EG';
      const invId = 'inv_' + Date.now();
      const invoiceNumber = `${invPrefix}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      invoice = {
        id: invId,
        invoiceNumber,
        providerId: artist.providerId,
        businessId: data.businessId,
        branchId: data.branchId,
        customerId: data.customerId,
        bookingId: booking.id,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: data.eventDate,
        items: [
          {
            id: 'item_mu_base',
            description: `جلسة ميكب: ${service?.name || 'ميكب زفاف'} - الخبيرة ${artist.name}`,
            type: 'service' as const,
            itemId: service?.id,
            quantity: 1,
            unitPrice: pricing.basePrice,
            total: pricing.basePrice,
          },
          ...(pricing.companionTotal > 0
            ? [
                {
                  id: 'item_mu_comp',
                  description: `ميكب مرافقات وسواريه (${data.companionCount || 1} أفراد)`,
                  type: 'service' as const,
                  quantity: 1,
                  unitPrice: pricing.companionTotal,
                  total: pricing.companionTotal,
                },
              ]
            : []),
          ...(pricing.travelFee > 0
            ? [
                {
                  id: 'item_mu_travel',
                  description: 'رسوم الانتقال للخدمة الخارجية (Home/Venue Service)',
                  type: 'service' as const,
                  quantity: 1,
                  unitPrice: pricing.travelFee,
                  total: pricing.travelFee,
                },
              ]
            : []),
          ...(pricing.addonsPrice > 0
            ? [
                {
                  id: 'item_mu_addons',
                  description: 'إضافات ورموش وعناية بشرة العروس',
                  type: 'service' as const,
                  quantity: 1,
                  unitPrice: pricing.addonsPrice,
                  total: pricing.addonsPrice,
                },
              ]
            : []),
        ],
        subtotal: pricing.subtotal,
        taxRate: isTaxEnabled ? taxRate : 0,
        taxAmount: pricing.taxAmount,
        totalAmount: pricing.totalAmount,
        paidAmount: 0,
        remainingAmount: pricing.totalAmount,
        status: 'issued' as const,
        notes: `عقد جلسة تجميل زفاف برقم [${bookingNumber}]`,
        createdAt: new Date().toISOString(),
      };
      storage.saveInvoice(invoice);
    }

    // 6. Optional Core Payment for Deposit
    let payment: Payment | undefined;
    if (data.recordPayment && pricing.depositAmount > 0) {
      const payId = 'pay_' + Date.now();
      payment = {
        id: payId,
        paymentNumber: `REC-EG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        providerId: artist.providerId,
        businessId: data.businessId,
        branchId: data.branchId,
        customerId: data.customerId,
        invoiceId: invoice?.id,
        bookingId: booking.id,
        amount: pricing.depositAmount,
        currency: provider?.currency || 'EGP',
        paymentMethod: (data.paymentMethod as Payment['paymentMethod']) || 'electronic_wallet',
        paymentProviderName: 'إنستاباي InstaPay',
        transactionRef: `INSTA-MU-${Math.floor(100000 + Math.random() * 900000)}`,
        paymentDate: new Date().toISOString().split('T')[0],
        recordedByEmployeeId: actingUserId || 'usr_owner_1',
        notes: `سداد عربون تأكيد حجز ميكب العروس للعقد [${bookingNumber}]`,
        status: 'successful',
      };
      storage.savePayment(payment);

      // Update booking and invoice paid amount
      booking.paidAmount = pricing.depositAmount;
      booking.paymentStatus = pricing.depositAmount >= pricing.totalAmount ? 'paid' : 'partial';
      storage.saveBooking(booking);

      if (invoice) {
        invoice.paidAmount = pricing.depositAmount;
        invoice.remainingAmount = Math.max(0, invoice.totalAmount - pricing.depositAmount);
        invoice.status = invoice.remainingAmount <= 0 ? 'paid' : 'partially_paid';
        storage.saveInvoice(invoice);
      }
    }

    return { booking, invoice, payment };
  }

  public cancelMakeupBooking(bookingId: string, actingUserId?: string): void {
    this.enforcePermission('makeup.manage_bookings', actingUserId);
    const booking = storage.getBookingById(bookingId);
    if (booking) {
      booking.status = 'cancelled';
      storage.saveBooking(booking);
    }
  }
}

export const makeupStorage = new MakeupStorageService();
