import { storage } from '../../../services/storage';
import { Booking, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import { DJProfile, DJPackage, DJEquipmentItem, DJSongRequests } from '../types';
import { initialDJs, initialDJPackages, initialDJEquipment } from '../data/demoData';

const DJ_STORAGE_KEYS = {
  DJS: 'ydp_dj_profiles',
  PACKAGES: 'ydp_dj_packages',
  EQUIPMENT: 'ydp_dj_equipment',
};

export {
  isValidTimeFormat,
  isValidDateFormat,
  validateEventTimes,
  getEventAbsoluteInterval,
} from './djTimeUtils';
import {
  isValidTimeFormat,
  isValidDateFormat,
  validateEventTimes,
  getEventAbsoluteInterval,
} from './djTimeUtils';

class DJStorageService {
  private get<T>(key: string, defaultVal: T): T {
    try {
      const item = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
      return item ? JSON.parse(item) : defaultVal;
    } catch {
      return defaultVal;
    }
  }

  private set<T>(key: string, val: T): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(val));
      }
    } catch (e) {
      console.error(`Failed to write to localStorage for key: ${key}`, e);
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

  // --- DJs & DJ Teams ---
  public getDJs(businessId?: string, branchId?: string): DJProfile[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_dj_1');
    let list = this.get<DJProfile[]>(DJ_STORAGE_KEYS.DJS, initialDJs);
    if (targetBizId) {
      list = list.filter((d) => d.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((d) => !d.branchId || d.branchId === branchId);
    }
    return list;
  }

  public getDJById(id: string): DJProfile | undefined {
    return this.get<DJProfile[]>(DJ_STORAGE_KEYS.DJS, initialDJs).find((d) => d.id === id);
  }

  public saveDJ(dj: DJProfile, actingUserId?: string): void {
    const list = this.get<DJProfile[]>(DJ_STORAGE_KEYS.DJS, initialDJs);
    const idx = list.findIndex((d) => d.id === dj.id);

    // Enforce execution-level RBAC
    if (idx >= 0) {
      this.enforcePermission('dj.edit', actingUserId);
    } else {
      this.enforcePermission('dj.create', actingUserId);
    }

    if (!dj.name || !dj.name.trim()) {
      throw new Error('اسم فنان أو فريق الدي جي مطلوب.');
    }
    if (!dj.phone || !dj.phone.trim()) {
      throw new Error('رقم هاتف الدي جي مطلوب.');
    }

    const businessId = dj.businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_dj_1');
    const now = new Date().toISOString();
    const updated: DJProfile = {
      ...dj,
      businessId,
      updatedAt: now,
      createdAt: dj.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.unshift(updated);
    }
    this.set(DJ_STORAGE_KEYS.DJS, list);
  }

  public deleteDJ(id: string, actingUserId?: string): void {
    this.enforcePermission('dj.delete', actingUserId);
    const list = this.get<DJProfile[]>(DJ_STORAGE_KEYS.DJS, initialDJs);
    this.set(
      DJ_STORAGE_KEYS.DJS,
      list.filter((d) => d.id !== id)
    );
  }

  // --- DJ Packages ---
  public getPackages(businessId?: string, branchId?: string): DJPackage[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_dj_1');
    let list = this.get<DJPackage[]>(DJ_STORAGE_KEYS.PACKAGES, initialDJPackages);
    if (targetBizId) {
      list = list.filter((p) => p.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((p) => !p.branchId || p.branchId === branchId);
    }
    return list;
  }

  public getPackageById(id: string): DJPackage | undefined {
    return this.get<DJPackage[]>(DJ_STORAGE_KEYS.PACKAGES, initialDJPackages).find((p) => p.id === id);
  }

  public savePackage(pkg: DJPackage, actingUserId?: string): void {
    // Enforce execution-level RBAC
    this.enforcePermission('dj.manage_packages', actingUserId);

    if (!pkg.name || !pkg.name.trim()) {
      throw new Error('اسم باقة الدي جي مطلوب.');
    }
    if (pkg.basePrice < 0) {
      throw new Error('سعر الباقة الأساسي لا يمكن أن يكون سالباً.');
    }
    if (pkg.durationHours <= 0) {
      throw new Error('مدة الباقة يجب أن تكون أكبر من صفر.');
    }
    if (pkg.setupMinutes < 0 || pkg.teardownMinutes < 0) {
      throw new Error('هوامش وقت التجهيز والفك لا يمكن أن تكون سالبة.');
    }

    const businessId = pkg.businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_dj_1');
    const cleanPkg: DJPackage = { ...pkg, businessId };

    const list = this.get<DJPackage[]>(DJ_STORAGE_KEYS.PACKAGES, initialDJPackages);
    const idx = list.findIndex((p) => p.id === cleanPkg.id);

    if (idx >= 0) {
      list[idx] = cleanPkg;
    } else {
      list.unshift(cleanPkg);
    }
    this.set(DJ_STORAGE_KEYS.PACKAGES, list);
  }

  public deletePackage(id: string, actingUserId?: string): void {
    this.enforcePermission('dj.delete', actingUserId);
    const list = this.get<DJPackage[]>(DJ_STORAGE_KEYS.PACKAGES, initialDJPackages);
    this.set(
      DJ_STORAGE_KEYS.PACKAGES,
      list.filter((p) => p.id !== id)
    );
  }

  // --- Sound & Lighting Equipment ---
  public getEquipment(businessId?: string, branchId?: string): DJEquipmentItem[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_dj_1');
    let list = this.get<DJEquipmentItem[]>(DJ_STORAGE_KEYS.EQUIPMENT, initialDJEquipment);
    if (targetBizId) {
      list = list.filter((e) => e.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((e) => !e.branchId || e.branchId === branchId);
    }
    return list;
  }

  public getEquipmentById(id: string): DJEquipmentItem | undefined {
    return this.get<DJEquipmentItem[]>(DJ_STORAGE_KEYS.EQUIPMENT, initialDJEquipment).find((e) => e.id === id);
  }

  public saveEquipment(item: DJEquipmentItem, actingUserId?: string): void {
    this.enforcePermission('dj.manage_equipment', actingUserId);

    if (!item.name || !item.name.trim()) {
      throw new Error('اسم معدة الصوت أو الإضاءة مطلوب.');
    }
    if (item.rentalPrice < 0) {
      throw new Error('سعر تأجير المعدة لا يمكن أن يكون سالباً.');
    }
    if (item.quantity < 0 || item.availableQuantity < 0) {
      throw new Error('كميات المخزون لا يمكن أن تكون سالبة.');
    }

    const businessId = item.businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_dj_1');
    const cleanItem: DJEquipmentItem = { ...item, businessId };

    const list = this.get<DJEquipmentItem[]>(DJ_STORAGE_KEYS.EQUIPMENT, initialDJEquipment);
    const idx = list.findIndex((e) => e.id === cleanItem.id);
    if (idx >= 0) {
      list[idx] = cleanItem;
    } else {
      list.unshift(cleanItem);
    }
    this.set(DJ_STORAGE_KEYS.EQUIPMENT, list);
  }

  public deleteEquipment(id: string, actingUserId?: string): void {
    this.enforcePermission('dj.manage_equipment', actingUserId);
    const list = this.get<DJEquipmentItem[]>(DJ_STORAGE_KEYS.EQUIPMENT, initialDJEquipment);
    this.set(
      DJ_STORAGE_KEYS.EQUIPMENT,
      list.filter((e) => e.id !== id)
    );
  }

  // --- Song Requests and Playlists on Booking ---
  public updateBookingSongRequests(
    bookingId: string,
    songRequests: DJSongRequests,
    actingUserId?: string
  ): void {
    this.enforcePermission('dj.manage_song_requests', actingUserId);
    const b = storage.getBookingById(bookingId);
    if (!b) throw new Error('العقد / الحجز غير موجود');
    if (!b.djDetails) throw new Error('هذا الحجز لا يحتوي على بيانات دي جي متخصصة');

    // Filter duplicate or empty song titles
    const cleanRequested = (songRequests.requestedSongs || [])
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i);

    const cleanDoNotPlay = (songRequests.doNotPlaySongs || [])
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i);

    b.djDetails.songRequests = {
      ...songRequests,
      requestedSongs: cleanRequested,
      doNotPlaySongs: cleanDoNotPlay,
    };
    storage.saveBooking(b);
  }

  // --- Availability & Conflicting DJ Event Prevention ---
  public checkDJAvailability(
    djId: string,
    eventDate: string,
    startTime: string,
    endTime: string,
    setupMinutes = 60,
    teardownMinutes = 45,
    excludeBookingId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const val = validateEventTimes(eventDate, startTime, endTime, setupMinutes, teardownMinutes);
    if (!val.valid) {
      return { isAvailable: false, conflictReason: val.error };
    }

    const dj = this.getDJById(djId);
    if (!dj) {
      return { isAvailable: false, conflictReason: 'الفنان أو فريق الدي جي غير مسجل في النظام' };
    }

    if (!dj.active) {
      return {
        isAvailable: false,
        conflictReason: `الدي جي (${dj.displayName || dj.name}) غير متاح حالياً وهو في وضع غير نشط.`,
      };
    }

    const reqInterval = getEventAbsoluteInterval(
      eventDate,
      startTime,
      endTime,
      setupMinutes,
      teardownMinutes
    );

    // Check ALL active Core Bookings for this business to catch cross-midnight events
    const allBookings = storage.getBookings(dj.businessId);

    const conflictingBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (!b.djDetails || b.djDetails.djId !== djId) return false;

      const bEventDate = b.djDetails.eventDate || b.eventDate;
      const bStartTime = b.djDetails.startTime || b.startTime || '18:00';
      const bEndTime = b.djDetails.endTime || b.endTime || '23:00';

      const bSetup = b.djDetails.setupStartTime
        ? this.calcDiffMinutes(bStartTime, b.djDetails.setupStartTime)
        : setupMinutes;
      const bTeardown = b.djDetails.teardownEndTime
        ? this.calcDiffMinutes(b.djDetails.teardownEndTime, bEndTime)
        : teardownMinutes;

      const bInterval = getEventAbsoluteInterval(
        bEventDate,
        bStartTime,
        bEndTime,
        bSetup,
        bTeardown
      );

      // Overlap condition: intervals [startA, endA) and [startB, endB) overlap if startA < endB && startB < endA
      return reqInterval.effectiveStartMs < bInterval.effectiveEndMs &&
             bInterval.effectiveStartMs < reqInterval.effectiveEndMs;
    });

    if (conflictingBooking) {
      const bDate = conflictingBooking.djDetails?.eventDate || conflictingBooking.eventDate;
      const bStart = conflictingBooking.djDetails?.startTime || conflictingBooking.startTime;
      const bEnd = conflictingBooking.djDetails?.endTime || conflictingBooking.endTime;
      return {
        isAvailable: false,
        conflictReason: `الدي جي (${dj.displayName || dj.name}) مرتبط بالفعل بحفل زفاف آخر بتاريخ (${bDate}) من الساعة (${bStart}) إلى (${bEnd}) بموجب العقد رقم [${conflictingBooking.bookingNumber}]. تم منع التعارض المزدوج.`,
      };
    }

    return { isAvailable: true };
  }

  private calcDiffMinutes(laterTime: string, earlierTime: string): number {
    const [lH, lM] = (laterTime || '00:00').split(':').map(Number);
    const [eH, eM] = (earlierTime || '00:00').split(':').map(Number);
    const diff = ((lH || 0) * 60 + (lM || 0)) - ((eH || 0) * 60 + (eM || 0));
    return Math.max(0, diff < 0 ? diff + 1440 : diff);
  }

  // --- Pricing Calculation Engine (Deterministic) ---
  public calculatePricing(params: {
    packageId?: string;
    djId?: string;
    customBasePrice?: number;
    mcIncluded?: boolean;
    mcFee?: number;
    equipmentIds?: string[];
    discountAmount?: number;
    taxRate: number;
    isTaxEnabled: boolean;
  }) {
    let basePrice = 0;
    if (params.packageId) {
      const pkg = this.getPackageById(params.packageId);
      if (pkg) basePrice = Math.max(0, pkg.basePrice);
    } else if (params.customBasePrice && params.customBasePrice > 0) {
      basePrice = params.customBasePrice;
    } else if (params.djId) {
      const dj = this.getDJById(params.djId);
      if (dj && dj.hourlyRate) {
        basePrice = Math.max(0, dj.hourlyRate * 4); // default 4 hours
      }
    }

    const mcFee = params.mcIncluded ? Math.max(0, params.mcFee !== undefined ? params.mcFee : 0) : 0;

    let equipmentAddonsPrice = 0;
    if (params.equipmentIds && params.equipmentIds.length > 0) {
      params.equipmentIds.forEach((id) => {
        const item = this.getEquipmentById(id);
        if (item) {
          equipmentAddonsPrice += Math.max(0, item.rentalPrice);
        }
      });
    }

    const subtotalBeforeDiscount = Math.max(0, basePrice + mcFee + equipmentAddonsPrice);
    const requestedDiscount = Math.max(0, params.discountAmount || 0);
    // Discount cannot exceed subtotalBeforeDiscount
    const discount = Math.min(requestedDiscount, subtotalBeforeDiscount);

    // Net taxable subtotal
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount);

    const safeTaxRate = Math.max(0, params.taxRate || 0);
    const taxAmount =
      params.isTaxEnabled && safeTaxRate > 0
        ? Math.round(subtotal * (safeTaxRate / 100) * 100) / 100
        : 0;

    const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
    const depositAmount = Math.round(totalAmount * 0.25); // 25% booking confirmation deposit

    return {
      basePrice,
      mcFee,
      equipmentAddonsPrice,
      extraHoursCount: 0,
      extraHoursPrice: 0,
      subtotalBeforeDiscount,
      discount,
      subtotal,
      taxAmount,
      totalAmount,
      depositAmount,
    };
  }

  // --- Extended Execution-Level RBAC Helper Methods ---
  public saveDJBooking(booking: Booking, actingUserId?: string): void {
    this.enforcePermission('dj.manage_bookings', actingUserId);
    storage.saveBooking(booking);
  }

  public cancelDJBooking(bookingId: string, actingUserId?: string): void {
    this.enforcePermission('dj.manage_bookings', actingUserId);
    const b = storage.getBookingById(bookingId);
    if (!b) throw new Error('العقد / الحجز غير موجود.');
    b.status = 'cancelled';
    storage.saveBooking(b);
  }

  public recordDJPayment(payment: Payment, actingUserId?: string): void {
    this.enforcePermission('record_payments', actingUserId);
    storage.savePayment(payment);
  }

  public getDJReports(businessId?: string, branchId?: string, actingUserId?: string) {
    this.enforcePermission('dj.view_reports', actingUserId);
    const bId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_dj_1');
    const bookings = storage.getBookings(bId, branchId).filter((b) => !!b.djDetails);
    const invoices = storage.getInvoices(bId, branchId);
    const payments = storage.getPayments(bId, branchId);
    return { bookings, invoices, payments };
  }
}

export const djStorage = new DJStorageService();
