import {
  Barber,
  BarberService,
  BarberAddon,
  BarberSupplyItem,
  BarberTravelZone,
  BarberBookingDetails,
  BarberPricingParams,
  BarberPricingResult,
  BarberStatus,
} from '../types';
import {
  initialBarbers,
  initialBarberServices,
  initialBarberAddons,
  initialBarberSupplies,
  initialBarberTravelZones,
} from '../data/demoData';
import {
  validateBarberTimes,
  getBarberAbsoluteInterval,
} from './barberTimeUtils';
import { storage } from '../../../services/storage';
import { Booking, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';

export const BARBER_STORAGE_KEYS = {
  BARBERS: 'ydp_barber_barbers',
  SERVICES: 'ydp_barber_services',
  ADDONS: 'ydp_barber_addons',
  SUPPLIES: 'ydp_barber_supplies',
  TRAVEL_ZONES: 'ydp_barber_travel_zones',
};

class BarberStorageService {
  private memoryStore: Record<string, string> = {};

  private get<T>(key: string, defaultVal: T): T {
    try {
      if (typeof localStorage !== 'undefined') {
        const item = localStorage.getItem(key);
        if (item) return JSON.parse(item);
      }
      if (this.memoryStore[key]) {
        return JSON.parse(this.memoryStore[key]);
      }
      return defaultVal;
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

  // --- Barbers Staff Management ---
  public getBarbers(businessId?: string, branchId?: string): Barber[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_barber_1');
    let list = this.get<Barber[]>(BARBER_STORAGE_KEYS.BARBERS, initialBarbers);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((b) => b.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((b) => !b.branchId || b.branchId === branchId);
    }
    return list;
  }

  public getBarberById(id: string, businessId?: string): Barber | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const barber = this.get<Barber[]>(BARBER_STORAGE_KEYS.BARBERS, initialBarbers).find((b) => b.id === id);
    if (!barber) return undefined;
    if (targetBizId && targetBizId !== 'all' && barber.businessId !== targetBizId) {
      return undefined;
    }
    return barber;
  }

  public saveBarber(barber: Barber, actingUserId?: string): void {
    const cleanName = (barber.name || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم الحلاق مطلوب ولا يمكن أن يكون فارغاً.');
    }
    barber.name = cleanName;

    const list = this.get<Barber[]>(BARBER_STORAGE_KEYS.BARBERS, initialBarbers);
    const existingIndex = list.findIndex((b) => b.id === barber.id);

    if (existingIndex >= 0) {
      this.enforcePermission('barber.edit', actingUserId);
      list[existingIndex] = {
        ...barber,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.enforcePermission('barber.create', actingUserId);
      list.push(barber);
    }
    this.set(BARBER_STORAGE_KEYS.BARBERS, list);
  }

  public deleteBarber(id: string, actingUserId?: string): void {
    this.enforcePermission('barber.delete', actingUserId);
    const list = this.get<Barber[]>(BARBER_STORAGE_KEYS.BARBERS, initialBarbers);
    const filtered = list.filter((b) => b.id !== id);
    this.set(BARBER_STORAGE_KEYS.BARBERS, filtered);
  }

  public setBarberStatus(barberId: string, status: BarberStatus, actingUserId?: string): void {
    this.enforcePermission('barber.edit', actingUserId);
    const barber = this.getBarberById(barberId);
    if (barber) {
      barber.status = status;
      this.saveBarber(barber, actingUserId);
    }
  }

  // --- Services & Packages Management ---
  public getServices(businessId?: string, branchId?: string): BarberService[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_barber_1');
    let list = this.get<BarberService[]>(BARBER_STORAGE_KEYS.SERVICES, initialBarberServices);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((s) => s.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getServiceById(id: string, businessId?: string): BarberService | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const service = this.get<BarberService[]>(BARBER_STORAGE_KEYS.SERVICES, initialBarberServices).find((s) => s.id === id);
    if (!service) return undefined;
    if (targetBizId && targetBizId !== 'all' && service.businessId !== targetBizId) {
      return undefined;
    }
    return service;
  }

  public saveService(service: BarberService, actingUserId?: string): void {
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

    const list = this.get<BarberService[]>(BARBER_STORAGE_KEYS.SERVICES, initialBarberServices);
    const existingIndex = list.findIndex((s) => s.id === service.id);

    if (existingIndex >= 0) {
      this.enforcePermission('barber.manage_services', actingUserId);
      list[existingIndex] = service;
    } else {
      this.enforcePermission('barber.manage_services', actingUserId);
      list.push(service);
    }
    this.set(BARBER_STORAGE_KEYS.SERVICES, list);
  }

  public deleteService(id: string, actingUserId?: string): void {
    this.enforcePermission('barber.manage_services', actingUserId);
    const list = this.get<BarberService[]>(BARBER_STORAGE_KEYS.SERVICES, initialBarberServices);
    this.set(BARBER_STORAGE_KEYS.SERVICES, list.filter((s) => s.id !== id));
  }

  // --- Addons Management ---
  public getAddons(businessId?: string): BarberAddon[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_barber_1');
    const list = this.get<BarberAddon[]>(BARBER_STORAGE_KEYS.ADDONS, initialBarberAddons);
    return targetBizId && targetBizId !== 'all' ? list.filter((a) => a.businessId === targetBizId) : list;
  }

  public getAddonById(id: string, businessId?: string): BarberAddon | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const addon = this.get<BarberAddon[]>(BARBER_STORAGE_KEYS.ADDONS, initialBarberAddons).find((a) => a.id === id);
    if (!addon) return undefined;
    if (targetBizId && targetBizId !== 'all' && addon.businessId !== targetBizId) {
      return undefined;
    }
    return addon;
  }

  public saveAddon(addon: BarberAddon, actingUserId?: string): void {
    this.enforcePermission('barber.manage_services', actingUserId);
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

    const list = this.get<BarberAddon[]>(BARBER_STORAGE_KEYS.ADDONS, initialBarberAddons);
    const idx = list.findIndex((a) => a.id === addon.id);
    if (idx >= 0) list[idx] = addon;
    else list.push(addon);
    this.set(BARBER_STORAGE_KEYS.ADDONS, list);
  }

  public deleteAddon(id: string, actingUserId?: string): void {
    this.enforcePermission('barber.manage_services', actingUserId);
    const list = this.get<BarberAddon[]>(BARBER_STORAGE_KEYS.ADDONS, initialBarberAddons);
    this.set(BARBER_STORAGE_KEYS.ADDONS, list.filter((a) => a.id !== id));
  }

  // --- Supplies & Tool Kit Management ---
  public getSupplies(businessId?: string, branchId?: string): BarberSupplyItem[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_barber_1');
    let list = this.get<BarberSupplyItem[]>(BARBER_STORAGE_KEYS.SUPPLIES, initialBarberSupplies);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((s) => s.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getSupplyItemById(id: string, businessId?: string): BarberSupplyItem | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const item = this.get<BarberSupplyItem[]>(BARBER_STORAGE_KEYS.SUPPLIES, initialBarberSupplies).find((s) => s.id === id);
    if (!item) return undefined;
    if (targetBizId && targetBizId !== 'all' && item.businessId !== targetBizId) {
      return undefined;
    }
    return item;
  }

  public saveSupplyItem(item: BarberSupplyItem, actingUserId?: string): void {
    this.enforcePermission('barber.manage_supplies', actingUserId);
    if (item.quantity <= 0) {
      item.status = 'out_of_stock';
    } else if (item.quantity <= item.minThreshold) {
      item.status = 'low_stock';
    } else {
      item.status = 'in_stock';
    }

    const list = this.get<BarberSupplyItem[]>(BARBER_STORAGE_KEYS.SUPPLIES, initialBarberSupplies);
    const idx = list.findIndex((s) => s.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.push(item);
    this.set(BARBER_STORAGE_KEYS.SUPPLIES, list);
  }

  public deleteSupplyItem(id: string, actingUserId?: string): void {
    this.enforcePermission('barber.manage_supplies', actingUserId);
    const list = this.get<BarberSupplyItem[]>(BARBER_STORAGE_KEYS.SUPPLIES, initialBarberSupplies);
    this.set(BARBER_STORAGE_KEYS.SUPPLIES, list.filter((s) => s.id !== id));
  }

  public getSupplyById(id: string, businessId?: string): BarberSupplyItem | undefined {
    return this.getSupplyItemById(id, businessId);
  }

  public saveSupply(item: BarberSupplyItem, actingUserId?: string): void {
    this.saveSupplyItem(item, actingUserId);
  }

  public deleteSupply(id: string, actingUserId?: string): void {
    this.deleteSupplyItem(id, actingUserId);
  }

  // --- Travel Zones Management ---
  public getTravelZones(businessId?: string): BarberTravelZone[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_barber_1');
    const list = this.get<BarberTravelZone[]>(BARBER_STORAGE_KEYS.TRAVEL_ZONES, initialBarberTravelZones);
    return targetBizId && targetBizId !== 'all' ? list.filter((z) => z.businessId === targetBizId) : list;
  }

  public getTravelZoneById(id: string, businessId?: string): BarberTravelZone | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const zone = this.get<BarberTravelZone[]>(BARBER_STORAGE_KEYS.TRAVEL_ZONES, initialBarberTravelZones).find((z) => z.id === id);
    if (!zone) return undefined;
    if (targetBizId && targetBizId !== 'all' && zone.businessId !== targetBizId) {
      return undefined;
    }
    return zone;
  }

  public saveTravelZone(zone: BarberTravelZone, actingUserId?: string): void {
    this.enforcePermission('barber.manage_pricing', actingUserId);
    const list = this.get<BarberTravelZone[]>(BARBER_STORAGE_KEYS.TRAVEL_ZONES, initialBarberTravelZones);
    const idx = list.findIndex((z) => z.id === zone.id);
    if (idx >= 0) list[idx] = zone;
    else list.push(zone);
    this.set(BARBER_STORAGE_KEYS.TRAVEL_ZONES, list);
  }

  public deleteTravelZone(id: string, actingUserId?: string): void {
    this.enforcePermission('barber.manage_pricing', actingUserId);
    const list = this.get<BarberTravelZone[]>(BARBER_STORAGE_KEYS.TRAVEL_ZONES, initialBarberTravelZones);
    this.set(BARBER_STORAGE_KEYS.TRAVEL_ZONES, list.filter((z) => z.id !== id));
  }

  // --- Availability & Scheduling Engine ---
  public checkBarberAvailability(
    barberId: string,
    eventDate: string,
    startTime: string,
    endTime: string,
    bufferBeforeMinutes = 15,
    bufferAfterMinutes = 15,
    excludeBookingId?: string,
    businessId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const val = validateBarberTimes(eventDate, startTime, endTime, bufferBeforeMinutes, bufferAfterMinutes);
    if (!val.valid) {
      return { isAvailable: false, conflictReason: val.reason };
    }

    const barber = this.getBarberById(barberId, businessId);
    if (!barber) {
      return { isAvailable: false, conflictReason: 'الحلاق المحدد غير موجود بالنظام' };
    }

    if (!barber.active) {
      return { isAvailable: false, conflictReason: `الحلاق (${barber.name}) غير نشط حالياً بالنظام` };
    }

    if (barber.status === 'leave') {
      return { isAvailable: false, conflictReason: `الحلاق (${barber.name}) في إجازة رسمية ولا يمكن حجزه` };
    }

    if (barber.status === 'off_duty') {
      return { isAvailable: false, conflictReason: `الحلاق (${barber.name}) خارج أوقات العمل الرسمية` };
    }

    const reqInterval = getBarberAbsoluteInterval(
      eventDate,
      startTime,
      endTime,
      bufferBeforeMinutes,
      bufferAfterMinutes
    );

    // Query active Core Bookings
    const targetBizId = businessId || barber.businessId;
    const allBookings = storage.getBookings(targetBizId);

    const conflictingBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (!b.barberDetails || b.barberDetails.barberId !== barberId) return false;

      const bEventDate = b.eventDate;
      const bStartTime = b.startTime || '10:00';
      const bEndTime = b.endTime || '11:00';

      const bBefore = b.barberDetails.bufferMinutesBefore !== undefined
        ? b.barberDetails.bufferMinutesBefore
        : bufferBeforeMinutes;
      const bAfter = b.barberDetails.bufferMinutesAfter !== undefined
        ? b.barberDetails.bufferMinutesAfter
        : bufferAfterMinutes;

      const bInterval = getBarberAbsoluteInterval(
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
      return {
        isAvailable: false,
        conflictReason: `الحلاق (${barber.name}) مرتبط بموعد آخر بتاريخ (${conflictingBooking.eventDate} من ${conflictingBooking.startTime} إلى ${conflictingBooking.endTime}) رقم [${conflictingBooking.bookingNumber}].`,
      };
    }

    return { isAvailable: true };
  }

  // --- Pricing Calculation Engine ---
  public calcBarberPricing(params: BarberPricingParams): BarberPricingResult {
    const basePrice = Math.max(0, params.basePrice || 0);
    const companionTotal = Math.max(0, params.companionTotal || 0);
    const travelFee = Math.max(0, params.travelFee || 0);
    const addonsPrice = Math.max(0, params.addonsPrice || 0);

    const subtotalBeforeDiscount = basePrice + companionTotal + travelFee + addonsPrice;
    const discount = Math.min(subtotalBeforeDiscount, Math.max(0, params.discountAmount || 0));
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount);

    // Dynamic Tax rate from Core Provider configuration (NEVER hardcoded)
    const effectiveTaxRate = params.isTaxEnabled ? (params.taxRate || 0) : 0;
    const taxAmount = effectiveTaxRate > 0 ? Math.round((subtotal * (effectiveTaxRate / 100)) * 100) / 100 : 0;
    const totalAmount = subtotal + taxAmount;

    // Dynamic deposit percentage (NEVER hardcoded)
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
  public createBarberBooking(
    data: {
      customerId: string;
      businessId: string;
      branchId: string;
      barberId: string;
      assistantBarberIds?: string[];
      serviceId?: string;
      eventDate: string;
      startTime: string;
      endTime: string;
      locationType: 'shop' | 'home_visit' | 'venue';
      locationAddress?: string;
      travelZoneId?: string;
      companionCount?: number;
      companionServices?: { name: string; count: number; pricePerPerson: number; total: number }[];
      isWalkIn?: boolean;
      chairNumber?: number;
      groomPreparationDate?: string;
      readyByTime?: string;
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
    this.enforcePermission('barber.manage_bookings', actingUserId);

    const barber = this.getBarberById(data.barberId, data.businessId);
    if (!barber) {
      throw new Error(`الحلاق ذو المعرف [${data.barberId}] غير موجود.`);
    }

    const service = data.serviceId ? this.getServiceById(data.serviceId, data.businessId) : undefined;
    const bufferBefore = service?.bufferMinutesBefore || 15;
    const bufferAfter = service?.bufferMinutesAfter || 15;

    // 1. Strict Conflict Verification
    const barberAvail = this.checkBarberAvailability(
      data.barberId,
      data.eventDate,
      data.startTime,
      data.endTime,
      bufferBefore,
      bufferAfter,
      undefined,
      data.businessId
    );
    if (!barberAvail.isAvailable) {
      throw new Error(`تعارض في الجدولة: ${barberAvail.conflictReason}`);
    }

    // 2. Resolve Financials
    const provider = storage.getProviderById(barber.providerId) || storage.getProviders()[0];
    const isTaxEnabled = provider ? provider.isTaxEnabled : false;
    const taxRate = provider ? provider.taxRate : 0;

    let basePrice = service ? service.price : 500;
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

    const pricing = this.calcBarberPricing({
      basePrice,
      companionTotal,
      travelFee,
      addonsPrice,
      discountAmount: data.discountAmount || 0,
      taxRate,
      isTaxEnabled,
      depositPercentage: resolvedDepositPct,
    });

    // 3. Build BarberBookingDetails Snapshot
    const interval = getBarberAbsoluteInterval(
      data.eventDate,
      data.startTime,
      data.endTime,
      bufferBefore,
      bufferAfter
    );

    const assistantNames = data.assistantBarberIds
      ? data.assistantBarberIds.map((id) => this.getBarberById(id, data.businessId)?.name || id)
      : [];

    const barberDetails: BarberBookingDetails = {
      barberId: barber.id,
      barberName: barber.name,
      assistantBarberIds: data.assistantBarberIds,
      assistantBarberNames: assistantNames,
      serviceId: service?.id,
      packageName: service?.name,
      serviceCategory: service?.category || 'groom_package',
      locationType: data.locationType,
      locationAddress: data.locationAddress,
      travelZoneId: data.travelZoneId,
      travelFee,
      companionCount: data.companionCount || 0,
      companionServices: data.companionServices,
      companionTotal,
      isWalkIn: !!data.isWalkIn,
      chairNumber: data.chairNumber || barber.chairNumber || 1,
      groomPreparationDate: data.groomPreparationDate || data.eventDate,
      readyByTime: data.readyByTime,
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

    // 4. Create Core Booking Record
    const nowStr = new Date().toISOString();
    const bookingId = `bk_barb_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const bookingNumber = `BK-BARB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const coreBooking: Booking = {
      id: bookingId,
      bookingNumber,
      providerId: barber.providerId,
      businessId: data.businessId,
      branchId: data.branchId,
      customerId: data.customerId,
      weddingId: data.weddingId,
      serviceIds: data.serviceId ? [data.serviceId] : [],
      productIds: [],
      bookingDate: nowStr.split('T')[0],
      eventDate: data.eventDate,
      startTime: data.startTime,
      endTime: data.endTime,
      totalAmount: pricing.totalAmount,
      depositAmount: pricing.depositAmount,
      paidAmount: data.recordPayment && pricing.depositAmount > 0 ? pricing.depositAmount : 0,
      status: 'confirmed',
      paymentStatus: (data.recordPayment && pricing.depositAmount > 0)
        ? (pricing.depositAmount >= pricing.totalAmount ? 'paid' : 'partial')
        : 'unpaid',
      notes: data.notes,
      barberDetails,
      createdAt: nowStr,
    };

    storage.saveBooking(coreBooking);

    // 5. Create Core Invoice (Optional)
    let invoice: any = undefined;
    if (data.createInvoice) {
      const invoiceId = `inv_barb_${Date.now()}`;
      const invoiceNumber = `INV-BARB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      invoice = {
        id: invoiceId,
        invoiceNumber,
        providerId: barber.providerId,
        businessId: data.businessId,
        branchId: data.branchId,
        customerId: data.customerId,
        bookingId: coreBooking.id,
        issueDate: nowStr.split('T')[0],
        dueDate: data.eventDate,
        subtotal: pricing.subtotal,
        taxRateApplied: isTaxEnabled ? taxRate : 0,
        taxAmount: pricing.taxAmount,
        discountAmount: pricing.discount,
        totalAmount: pricing.totalAmount,
        paidAmount: coreBooking.paidAmount,
        status: coreBooking.paidAmount >= pricing.totalAmount
          ? 'paid'
          : coreBooking.paidAmount > 0
          ? 'partially_paid'
          : 'issued',
        currency: 'EGP',
        notes: `فاتورة حجز خدمات الحلاقة والعناية للعميل - ${service?.name || 'خدمات العريس'}`,
        items: [
          {
            id: `item_base_${Date.now()}`,
            description: service?.name || 'جلسة حلاقة وتجهيز العريس',
            type: 'service',
            quantity: 1,
            unitPrice: pricing.basePrice,
            total: pricing.basePrice,
          },
          ...(travelFee > 0
            ? [
                {
                  id: `item_travel_${Date.now()}`,
                  description: 'رسوم الانتقال والزيارة الخارجية / الفندق',
                  type: 'service',
                  quantity: 1,
                  unitPrice: travelFee,
                  total: travelFee,
                },
              ]
            : []),
          ...(companionTotal > 0
            ? [
                {
                  id: `item_comp_${Date.now()}`,
                  description: `خدمات رفقاء العريس (${data.companionCount || 1} أفراد)`,
                  type: 'service',
                  quantity: data.companionCount || 1,
                  unitPrice: companionTotal / (data.companionCount || 1),
                  total: companionTotal,
                },
              ]
            : []),
          ...(addonsPrice > 0
            ? [
                {
                  id: `item_addons_${Date.now()}`,
                  description: 'إضافات وماسكات العناية المختارة',
                  type: 'product',
                  quantity: 1,
                  unitPrice: addonsPrice,
                  total: addonsPrice,
                },
              ]
            : []),
        ],
      };

      storage.saveInvoice(invoice);
    }

    // 6. Record Core Deposit Payment (Optional)
    let payment: Payment | undefined = undefined;
    if (data.recordPayment && pricing.depositAmount > 0) {
      const paymentId = `pay_barb_${Date.now()}`;
      const paymentNumber = `REC-BARB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      payment = {
        id: paymentId,
        paymentNumber,
        providerId: barber.providerId,
        businessId: data.businessId,
        branchId: data.branchId,
        invoiceId: invoice?.id,
        bookingId: coreBooking.id,
        customerId: data.customerId,
        amount: pricing.depositAmount,
        currency: 'EGP',
        paymentMethod: (data.paymentMethod as any) || 'electronic_wallet',
        paymentProviderName: 'إنستاباي / كاش',
        transactionRef: `BARB-${Date.now()}`,
        paymentDate: nowStr.split('T')[0],
        recordedByEmployeeId: actingUserId || 'usr_owner_1',
        notes: 'عربون تأكيد حجز موعد الحلاقة وتجهيز العريس',
        status: 'successful',
      };

      storage.savePayment(payment);
    }

    return { booking: coreBooking, invoice, payment };
  }
}

export const barberStorage = new BarberStorageService();
