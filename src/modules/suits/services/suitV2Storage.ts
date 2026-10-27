import { storage } from '../../../services/storage';
import { Booking, Customer, Employee, Invoice, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import {
  SuitCategory,
  SuitStatus,
  SuitAccessoryCategory,
  SuitAlterationType,
  GroomMeasurements,
} from '../types';
import {
  SuitPhysicalGarment,
  SuitComponentItem,
  GarmentConditionGrade,
  GarmentLifecycleStatus,
  GroomDropRatio,
  GroomFitPreference,
  GroomMeasurementProfile,
  GroomMeasurementSnapshot,
  SuitTailoringStatus,
  SuitTailoringWorkOrder,
  SuitHandoverWaybill,
  SuitItemizedReturnInspection,
  SuitAccessoryInventoryItem,
  SuitBundleDefinition,
  SuitCleaningBatch,
  GarmentLifecycleLog,
  SuitUnitEconomics,
  SuitUtilizationMetric,
  SuitAIInsight,
  SuitDailyOpsSummary,
} from '../types/v2';
import {
  initialSuitPhysicalGarments,
  initialGroomMeasurementProfiles,
  initialSuitTailoringWorkOrders,
  initialSuitHandovers,
  initialSuitReturnInspections,
  initialSuitAccessoryInventory,
  initialSuitBundles,
  initialSuitCleaningBatches,
  initialGarmentLifecycleLogs,
} from '../data/demoDataV2';
import { suitStorage } from './suitStorage';

export class UnauthorizedSuitOperationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedSuitOperationError';
  }
}

export const SUIT_V2_STORAGE_KEYS = {
  GARMENTS: 'ydp_suits_v2_garments',
  PROFILES: 'ydp_suits_v2_profiles',
  WORK_ORDERS: 'ydp_suits_v2_work_orders',
  HANDOVERS: 'ydp_suits_v2_handovers',
  INSPECTIONS: 'ydp_suits_v2_inspections',
  ACCESSORIES_INV: 'ydp_suits_v2_accessories_inv',
  BUNDLES: 'ydp_suits_v2_bundles',
  CLEANING_BATCHES: 'ydp_suits_v2_cleaning_batches',
  LIFECYCLE_LOGS: 'ydp_suits_v2_lifecycle_logs',
};

class SuitV2StorageService {
  private get<T>(key: string, defaultVal: T): T {
    try {
      if (typeof localStorage !== 'undefined') {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultVal;
      }
      return defaultVal;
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

  public enforcePermission(requiredAction: PermissionAction, customUserId?: string): void {
    const userId = customUserId || (typeof storage !== 'undefined' ? storage.getCurrentUserId() : '');
    if (!userId) return;
    const user = storage.getUserById(userId);
    if (user) {
      const allowedActions = ROLE_PERMISSIONS[user.role] || [];
      if (!allowedActions.includes(requiredAction)) {
        throw new UnauthorizedSuitOperationError(
          `[RBACPermissionDenied] تم رفض العملية بمستوى الخدمة. الدور الحالي (${user.role}) لا يملك صلاحية التنفيذ (${requiredAction}).`
        );
      }
    } else if (customUserId) {
      throw new UnauthorizedSuitOperationError(
        `[RBACPermissionDenied] تم رفض العملية بمستوى الخدمة. المستخدم (${customUserId}) غير مسجل بالمنظومة.`
      );
    }
  }

  // -------------------------------------------------------------
  // DOMAIN A: Physical Garment Inventory & Components
  // -------------------------------------------------------------
  public getPhysicalGarments(
    businessId?: string,
    branchId?: string,
    suitId?: string,
    size?: string
  ): SuitPhysicalGarment[] {
    if (businessId === '') {
      throw new Error('سياق المنشأة (businessId) مطلوب للوصول إلى مخزون البدلات الفيزيائي.');
    }
    let list = this.get<SuitPhysicalGarment[]>(SUIT_V2_STORAGE_KEYS.GARMENTS, initialSuitPhysicalGarments);
    if (businessId) list = list.filter((g) => g.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((g) => !g.branchId || g.branchId === branchId);
    if (suitId) list = list.filter((g) => g.suitId === suitId);
    if (size && size !== 'all') list = list.filter((g) => g.size === size);
    return list;
  }

  public getPhysicalGarmentById(id: string): SuitPhysicalGarment | undefined {
    return this.get<SuitPhysicalGarment[]>(SUIT_V2_STORAGE_KEYS.GARMENTS, initialSuitPhysicalGarments).find(
      (g) => g.id === id
    );
  }

  public getPhysicalGarmentByBarcode(barcodeOrQr: string): SuitPhysicalGarment | undefined {
    const clean = barcodeOrQr.trim().toUpperCase();
    return this.get<SuitPhysicalGarment[]>(SUIT_V2_STORAGE_KEYS.GARMENTS, initialSuitPhysicalGarments).find(
      (g) => g.barcode.toUpperCase() === clean || g.qrCodeValue.toUpperCase() === clean
    );
  }

  public savePhysicalGarment(garment: SuitPhysicalGarment, actingUserId?: string): void {
    this.enforcePermission('suit.manage_garments', actingUserId);

    if (!garment.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لحفظ القطعة الفيزيائية.');
    }
    if (!garment.suitId) {
      throw new Error('معرف موديل البدلة مطلوب لربط القطعة.');
    }
    if (!garment.barcode || !garment.barcode.trim()) {
      throw new Error('الباركود أو المعرف الرقمي للقطعة مطلوب.');
    }
    if (!garment.size || !garment.size.trim()) {
      throw new Error('مقاس القطعة الفيزيائية مطلوب.');
    }

    const list = this.get<SuitPhysicalGarment[]>(SUIT_V2_STORAGE_KEYS.GARMENTS, initialSuitPhysicalGarments);
    const idx = list.findIndex((g) => g.id === garment.id);
    const now = new Date().toISOString();
    const cleanGarment: SuitPhysicalGarment = {
      ...garment,
      updatedAt: now,
      createdAt: garment.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanGarment;
    } else {
      list.unshift(cleanGarment);
    }
    this.set(SUIT_V2_STORAGE_KEYS.GARMENTS, list);
  }

  public updateGarmentStatus(
    garmentId: string,
    status: GarmentLifecycleStatus,
    conditionGrade?: GarmentConditionGrade,
    actingUserId?: string
  ): void {
    this.enforcePermission('suit.manage_garments', actingUserId);
    const list = this.get<SuitPhysicalGarment[]>(SUIT_V2_STORAGE_KEYS.GARMENTS, initialSuitPhysicalGarments);
    const g = list.find((item) => item.id === garmentId);
    if (g) {
      g.status = status;
      if (conditionGrade) g.conditionGrade = conditionGrade;
      g.updatedAt = new Date().toISOString();
      this.set(SUIT_V2_STORAGE_KEYS.GARMENTS, list);
    }
  }

  // -------------------------------------------------------------
  // SIZE-AWARE AVAILABILITY & SCHEDULING ENGINE
  // -------------------------------------------------------------
  public checkGarmentAvailability(params: {
    suitId: string;
    size: string;
    garmentId?: string;
    startDate: string;
    endDate: string;
    excludeBookingId?: string;
    businessId: string;
    branchId?: string;
  }): {
    isAvailable: boolean;
    availableGarment?: SuitPhysicalGarment;
    availableUnitsCount: number;
    conflictReason?: string;
  } {
    if (!params.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لفحص التوفر.');
    }
    if (!params.startDate || !params.endDate) {
      return { isAvailable: false, availableUnitsCount: 0, conflictReason: 'يرجى تحديد تاريخ بداية ونهاية الإيجار.' };
    }

    // 1. Get Candidate Physical Garments matching Model + Size
    const allGarments = this.getPhysicalGarments(params.businessId, params.branchId, params.suitId, params.size);
    if (allGarments.length === 0) {
      return {
        isAvailable: false,
        availableUnitsCount: 0,
        conflictReason: `لا توجد قطع فيزيائية مسجلة بالمخزون لموديل البدلة بالمقاس المطلوب (${params.size}).`,
      };
    }

    const allBookings = storage.getBookings(params.businessId);
    const allCleaningBatches = this.getCleaningBatches(params.businessId, params.branchId);
    const allTailoringOrders = this.getTailoringWorkOrders(params.businessId, params.branchId);

    const availableGarments = allGarments.filter((g) => {
      if (params.garmentId && g.id !== params.garmentId) return false;
      if (g.status === 'retired' || g.status === 'lost' || g.status === 'sold') return false;
      if (g.conditionGrade === 'damaged') return false;

      // Turnaround buffer hours converted to days (e.g. 24h = 1 day, 48h = 2 days)
      const bufferDays = Math.ceil((g.turnaroundBufferHours || 24) / 24);

      // Check Active Bookings collision for this exact garment or matching size
      const conflictingBooking = allBookings.find((b: Booking) => {
        if (b.id === params.excludeBookingId) return false;
        if (b.status === 'cancelled') return false;
        if (b.suitDetails?.suitId !== params.suitId) return false;
        if (b.suitDetails?.selectedSize !== params.size) return false;

        const isReturnedClean =
          b.status === 'completed' &&
          (b.suitDetails.returnStatus === 'returned' || b.suitDetails.returnStatus === 'ready_again');

        const bStart = b.suitDetails.rentalStartDate || b.eventDate;
        let bEnd = isReturnedClean
          ? (b.suitDetails.actualReturnDate || b.suitDetails.rentalEndDate || b.eventDate)
          : (b.suitDetails.rentalEndDate || b.eventDate);

        // Apply turnaround buffer days to end of booking
        const endDt = new Date(bEnd);
        endDt.setDate(endDt.getDate() + bufferDays);
        const bEndWithBuffer = endDt.toISOString().split('T')[0];

        const reqStart = params.startDate;
        const reqEnd = params.endDate;

        // Interval overlap check: reqStart <= bEndWithBuffer && bStart <= reqEnd
        return reqStart <= bEndWithBuffer && bStart <= reqEnd;
      });

      if (conflictingBooking) return false;

      // Check Active Cleaning Batches involving this physical garment
      const conflictingCleaning = allCleaningBatches.find((batch) => {
        if (batch.status === 'delivered' || batch.status === 'cancelled') return false;
        if (!batch.garmentIds.includes(g.id)) return false;
        return batch.expectedReturnDate >= params.startDate && batch.sentDate <= params.endDate;
      });

      if (conflictingCleaning) return false;

      // Check Active Tailoring Orders
      const conflictingTailoring = allTailoringOrders.find((ord) => {
        if (ord.status === 'ready' || ord.status === 'cancelled') return false;
        if (ord.garmentId === g.id && ord.dueDate >= params.startDate) return true;
        return false;
      });

      if (conflictingTailoring) return false;

      return true;
    });

    if (availableGarments.length > 0) {
      return {
        isAvailable: true,
        availableGarment: availableGarments[0],
        availableUnitsCount: availableGarments.length,
      };
    }

    return {
      isAvailable: false,
      availableUnitsCount: 0,
      conflictReason: `كافة قطع مقاس (${params.size}) لهذا الموديل محجوزة أو قيد التنظيف/التعديل خلال الفترة من (${params.startDate}) إلى (${params.endDate}). المقاسات الأخرى متوفرة للاختيار.`,
    };
  }

  // -------------------------------------------------------------
  // DOMAIN B: Customer Measurement Profiles & Tailoring
  // -------------------------------------------------------------
  public calculateDropRatio(chest?: number, waist?: number): GroomDropRatio | undefined {
    if (!chest || !waist || chest <= waist) return undefined;
    // European Drop = (Chest cm - Waist cm) in cm standard: Drop 6 ≈ 12-14cm, Drop 7 ≈ 15-18cm, Drop 8 ≥ 19cm
    const diff = chest - waist;
    if (diff >= 18) return 'drop_8';
    if (diff >= 14) return 'drop_7';
    if (diff >= 10) return 'drop_6';
    return undefined;
  }

  public getMeasurementProfiles(businessId?: string): GroomMeasurementProfile[] {
    let list = this.get<GroomMeasurementProfile[]>(SUIT_V2_STORAGE_KEYS.PROFILES, initialGroomMeasurementProfiles);
    if (businessId) list = list.filter((p) => p.businessId === businessId);
    return list;
  }

  public getMeasurementProfileByCustomerId(customerId: string): GroomMeasurementProfile | undefined {
    return this.get<GroomMeasurementProfile[]>(SUIT_V2_STORAGE_KEYS.PROFILES, initialGroomMeasurementProfiles).find(
      (p) => p.customerId === customerId
    );
  }

  public saveMeasurementProfile(profile: GroomMeasurementProfile, actingUserId?: string): void {
    this.enforcePermission('suit.manage_measurements', actingUserId);

    if (!profile.customerId) {
      throw new Error('معرف العميل (customerId) مطلوب لربط ملف القياسات.');
    }
    if (!profile.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لحفظ القياسات.');
    }

    const calculatedDrop = this.calculateDropRatio(
      profile.currentMeasurements.chest,
      profile.currentMeasurements.waist
    );

    const list = this.get<GroomMeasurementProfile[]>(SUIT_V2_STORAGE_KEYS.PROFILES, initialGroomMeasurementProfiles);
    const idx = list.findIndex((p) => p.customerId === profile.customerId);
    const now = new Date().toISOString();

    const snapshot: GroomMeasurementSnapshot = {
      id: `snp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      measuredAt: now,
      measuredByEmployeeId: actingUserId,
      measurements: { ...profile.currentMeasurements },
      dropClassification: calculatedDrop || profile.dropClassification,
      fitPreference: profile.fitPreference,
      notes: profile.currentMeasurements.notes,
    };

    const cleanProfile: GroomMeasurementProfile = {
      ...profile,
      dropClassification: calculatedDrop || profile.dropClassification,
      snapshots: [snapshot, ...(profile.snapshots || []).filter((s) => s.id !== snapshot.id)],
      updatedAt: now,
      createdAt: profile.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanProfile;
    } else {
      list.unshift(cleanProfile);
    }
    this.set(SUIT_V2_STORAGE_KEYS.PROFILES, list);
  }

  public getTailoringWorkOrders(
    businessId?: string,
    branchId?: string,
    bookingId?: string
  ): SuitTailoringWorkOrder[] {
    let list = this.get<SuitTailoringWorkOrder[]>(SUIT_V2_STORAGE_KEYS.WORK_ORDERS, initialSuitTailoringWorkOrders);
    if (businessId) list = list.filter((o) => o.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((o) => !o.branchId || o.branchId === branchId);
    if (bookingId) list = list.filter((o) => o.bookingId === bookingId);
    return list;
  }

  public saveTailoringWorkOrder(order: SuitTailoringWorkOrder, actingUserId?: string): void {
    this.enforcePermission('suit.manage_alterations', actingUserId);

    if (!order.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لحفظ أمر تشغيل الخياطة.');
    }
    if (!order.assignedEmployeeId) {
      throw new Error('يرجى تحديد الترزي المسؤول عن أمر التعديل.');
    }

    // Validate assigned Core Employee is Active and NOT on leave
    const employee = storage.getEmployeeById(order.assignedEmployeeId);
    if (employee) {
      if (employee.status === 'on_leave') {
        throw new Error(`الموظف (${employee.name}) في وضع إجازة رسمية (on_leave)، لا يمكن إسناد أمر خياطة له.`);
      }
      if (employee.status === 'inactive') {
        throw new Error(`الموظف (${employee.name}) غير نشط حالياً (inactive)، يرجى إسناد الأمر لموظف نشط.`);
      }
    }

    const list = this.get<SuitTailoringWorkOrder[]>(SUIT_V2_STORAGE_KEYS.WORK_ORDERS, initialSuitTailoringWorkOrders);
    const idx = list.findIndex((o) => o.id === order.id);
    const now = new Date().toISOString();
    const cleanOrder: SuitTailoringWorkOrder = {
      ...order,
      updatedAt: now,
      createdAt: order.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanOrder;
    } else {
      list.unshift(cleanOrder);
    }
    this.set(SUIT_V2_STORAGE_KEYS.WORK_ORDERS, list);

    // Update physical garment status if garmentId is present
    if (order.garmentId) {
      const gStatus = order.status === 'ready' || order.status === 'cancelled' ? 'available' : 'alteration';
      this.updateGarmentStatus(order.garmentId, gStatus, undefined, actingUserId);
    }
  }

  // -------------------------------------------------------------
  // DOMAIN C: Handover Waybill & Itemized Return Inspection
  // -------------------------------------------------------------
  public getHandovers(businessId?: string, branchId?: string, bookingId?: string): SuitHandoverWaybill[] {
    let list = this.get<SuitHandoverWaybill[]>(SUIT_V2_STORAGE_KEYS.HANDOVERS, initialSuitHandovers);
    if (businessId) list = list.filter((h) => h.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((h) => !h.branchId || h.branchId === branchId);
    if (bookingId) list = list.filter((h) => h.bookingId === bookingId);
    return list;
  }

  public getHandoverById(id: string): SuitHandoverWaybill | undefined {
    return this.get<SuitHandoverWaybill[]>(SUIT_V2_STORAGE_KEYS.HANDOVERS, initialSuitHandovers).find(
      (h) => h.id === id
    );
  }

  public saveHandover(waybill: SuitHandoverWaybill, actingUserId?: string): void {
    this.enforcePermission('suit.manage_handover', actingUserId);

    if (!waybill.businessId || !waybill.bookingId) {
      throw new Error('بيانات الحجز والمنشأة مطلوبة لإصدار بوليصة تسليم البدلة.');
    }
    if (!waybill.garmentId) {
      throw new Error('يرجى تحديد القطعة الفيزيائية المسلّمة للعريس.');
    }

    const list = this.get<SuitHandoverWaybill[]>(SUIT_V2_STORAGE_KEYS.HANDOVERS, initialSuitHandovers);
    const idx = list.findIndex((h) => h.id === waybill.id);
    const now = new Date().toISOString();
    const cleanWaybill: SuitHandoverWaybill = {
      ...waybill,
      createdAt: waybill.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanWaybill;
    } else {
      list.unshift(cleanWaybill);
    }
    this.set(SUIT_V2_STORAGE_KEYS.HANDOVERS, list);

    // Transition Garment to 'rented' and record current booking
    const garment = this.getPhysicalGarmentById(waybill.garmentId);
    if (garment) {
      garment.status = 'rented';
      garment.currentBookingId = waybill.bookingId;
      garment.lastRentalDate = waybill.releaseDateTime.split('T')[0];
      garment.rentalCount = (garment.rentalCount || 0) + 1;
      this.savePhysicalGarment(garment, actingUserId);
    }
  }

  public getReturnInspections(
    businessId?: string,
    branchId?: string,
    bookingId?: string
  ): SuitItemizedReturnInspection[] {
    let list = this.get<SuitItemizedReturnInspection[]>(SUIT_V2_STORAGE_KEYS.INSPECTIONS, initialSuitReturnInspections);
    if (businessId) list = list.filter((i) => i.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((i) => !i.branchId || i.branchId === branchId);
    if (bookingId) list = list.filter((i) => i.bookingId === bookingId);
    return list;
  }

  public getReturnInspectionById(id: string): SuitItemizedReturnInspection | undefined {
    return this.get<SuitItemizedReturnInspection[]>(SUIT_V2_STORAGE_KEYS.INSPECTIONS, initialSuitReturnInspections).find(
      (i) => i.id === id
    );
  }

  public saveReturnInspection(inspection: SuitItemizedReturnInspection, actingUserId?: string): void {
    this.enforcePermission('suit.manage_returns', actingUserId);

    if (!inspection.businessId || !inspection.bookingId) {
      throw new Error('بيانات الحجز والمنشأة مطلوبة لتسجيل محضر فحص استرجاع البدلة.');
    }

    const list = this.get<SuitItemizedReturnInspection[]>(SUIT_V2_STORAGE_KEYS.INSPECTIONS, initialSuitReturnInspections);
    const idx = list.findIndex((i) => i.id === inspection.id);
    const now = new Date().toISOString();
    const cleanInspection: SuitItemizedReturnInspection = {
      ...inspection,
      createdAt: inspection.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanInspection;
    } else {
      list.unshift(cleanInspection);
    }
    this.set(SUIT_V2_STORAGE_KEYS.INSPECTIONS, list);

    // Update physical garment state
    if (inspection.garmentId) {
      const g = this.getPhysicalGarmentById(inspection.garmentId);
      if (g) {
        g.conditionGrade = inspection.finalConditionGrade;
        g.currentBookingId = undefined;
        if (inspection.nextAction === 'ready_for_cleaning') {
          g.status = 'cleaning';
        } else if (inspection.nextAction === 'ready_for_repair') {
          g.status = 'maintenance';
        } else if (inspection.nextAction === 'retired') {
          g.status = 'retired';
        } else {
          g.status = 'available';
        }
        this.savePhysicalGarment(g, actingUserId);
      }
    }

    // Sync with Core Booking suitDetails for backward compatibility
    const booking = storage.getBookingById(inspection.bookingId);
    if (booking && booking.suitDetails) {
      booking.suitDetails.actualReturnDate = inspection.inspectionDate;
      booking.suitDetails.returnStatus =
        inspection.nextAction === 'ready_for_cleaning'
          ? 'cleaning'
          : inspection.nextAction === 'ready_for_repair'
          ? 'repair'
          : 'returned';
      booking.suitDetails.depositRefundedAmount = inspection.depositRefunded;
      booking.suitDetails.damageCharge = inspection.totalDamageCharge;
      booking.suitDetails.lateCharge = inspection.totalLateCharge;
      booking.suitDetails.cleaningCharge = inspection.totalCleaningCharge;
      booking.suitDetails.additionalChargesTotal =
        inspection.totalDamageCharge + inspection.totalLateCharge + inspection.totalCleaningCharge;
      booking.suitDetails.depositRefundStatus =
        inspection.depositRefunded > 0
          ? inspection.depositRetained > 0
            ? 'partially_refunded'
            : 'fully_refunded'
          : 'forfeited';
      storage.saveBooking(booking);
    }
  }

  // -------------------------------------------------------------
  // DOMAIN D: Accessories Inventory & Tuxedo Bundles
  // -------------------------------------------------------------
  public getAccessoryInventory(businessId?: string, branchId?: string): SuitAccessoryInventoryItem[] {
    let list = this.get<SuitAccessoryInventoryItem[]>(
      SUIT_V2_STORAGE_KEYS.ACCESSORIES_INV,
      initialSuitAccessoryInventory
    );
    if (businessId) list = list.filter((i) => i.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((i) => !i.branchId || i.branchId === branchId);
    return list;
  }

  public saveAccessoryInventory(item: SuitAccessoryInventoryItem, actingUserId?: string): void {
    this.enforcePermission('suit.manage_inventory', actingUserId);

    if (!item.businessId) throw new Error('سياق المنشأة (businessId) مطلوب لحفظ مخزون الإكسسوار.');
    if (item.totalQuantity < 0 || item.availableQuantity < 0) {
      throw new Error('كميات المخزون لا يمكن أن تكون سالبة.');
    }

    const list = this.get<SuitAccessoryInventoryItem[]>(
      SUIT_V2_STORAGE_KEYS.ACCESSORIES_INV,
      initialSuitAccessoryInventory
    );
    const idx = list.findIndex((i) => i.id === item.id);
    if (idx >= 0) {
      list[idx] = item;
    } else {
      list.unshift(item);
    }
    this.set(SUIT_V2_STORAGE_KEYS.ACCESSORIES_INV, list);
  }

  public getBundles(businessId?: string): SuitBundleDefinition[] {
    let list = this.get<SuitBundleDefinition[]>(SUIT_V2_STORAGE_KEYS.BUNDLES, initialSuitBundles);
    if (businessId) list = list.filter((b) => b.businessId === businessId);
    return list;
  }

  public saveBundle(bundle: SuitBundleDefinition, actingUserId?: string): void {
    this.enforcePermission('suit.manage_pricing', actingUserId);
    if (!bundle.businessId) throw new Error('سياق المنشأة (businessId) مطلوب لحفظ باقة التاكسيدو.');
    if (bundle.packagePrice <= 0) throw new Error('سعر الباقة يجب أن يكون أكبر من صفر.');

    const list = this.get<SuitBundleDefinition[]>(SUIT_V2_STORAGE_KEYS.BUNDLES, initialSuitBundles);
    const idx = list.findIndex((b) => b.id === bundle.id);
    if (idx >= 0) {
      list[idx] = bundle;
    } else {
      list.unshift(bundle);
    }
    this.set(SUIT_V2_STORAGE_KEYS.BUNDLES, list);
  }

  // -------------------------------------------------------------
  // DOMAIN E: Cleaning Batches & Garment Lifecycle
  // -------------------------------------------------------------
  public getCleaningBatches(businessId?: string, branchId?: string): SuitCleaningBatch[] {
    let list = this.get<SuitCleaningBatch[]>(SUIT_V2_STORAGE_KEYS.CLEANING_BATCHES, initialSuitCleaningBatches);
    if (businessId) list = list.filter((b) => b.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((b) => !b.branchId || b.branchId === branchId);
    return list;
  }

  public saveCleaningBatch(batch: SuitCleaningBatch, actingUserId?: string): void {
    this.enforcePermission('suit.manage_cleaning', actingUserId);

    if (!batch.businessId) throw new Error('سياق المنشأة (businessId) مطلوب لإنشاء دفعة التنظيف الجاف.');
    if (batch.garmentIds.length === 0) throw new Error('يرجى تحديد بدلة واحدة على الأقل بالدفعة.');

    const list = this.get<SuitCleaningBatch[]>(SUIT_V2_STORAGE_KEYS.CLEANING_BATCHES, initialSuitCleaningBatches);
    const idx = list.findIndex((b) => b.id === batch.id);
    const now = new Date().toISOString();
    const cleanBatch: SuitCleaningBatch = {
      ...batch,
      updatedAt: now,
      createdAt: batch.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanBatch;
    } else {
      list.unshift(cleanBatch);
    }
    this.set(SUIT_V2_STORAGE_KEYS.CLEANING_BATCHES, list);

    // Update garments status according to batch status
    batch.garmentIds.forEach((gid) => {
      if (batch.status === 'delivered') {
        this.updateGarmentStatus(gid, 'available', 'good', actingUserId);
      } else if (batch.status === 'dispatched' || batch.status === 'in_process') {
        this.updateGarmentStatus(gid, 'cleaning', undefined, actingUserId);
      }
    });
  }

  public getLifecycleLogs(garmentId?: string, businessId?: string): GarmentLifecycleLog[] {
    let list = this.get<GarmentLifecycleLog[]>(SUIT_V2_STORAGE_KEYS.LIFECYCLE_LOGS, initialGarmentLifecycleLogs);
    if (businessId) list = list.filter((l) => l.businessId === businessId);
    if (garmentId) list = list.filter((l) => l.garmentId === garmentId);
    return list;
  }

  public logLifecycleEvent(log: GarmentLifecycleLog): void {
    const list = this.get<GarmentLifecycleLog[]>(SUIT_V2_STORAGE_KEYS.LIFECYCLE_LOGS, initialGarmentLifecycleLogs);
    list.unshift(log);
    this.set(SUIT_V2_STORAGE_KEYS.LIFECYCLE_LOGS, list);
  }

  // -------------------------------------------------------------
  // DOMAIN G: Direct Sale vs Rental Workflow
  // -------------------------------------------------------------
  public recordGarmentSale(
    garmentId: string,
    salePrice: number,
    customerId: string,
    bookingId?: string,
    actingUserId?: string
  ): void {
    this.enforcePermission('suit.manage_garments', actingUserId);

    const garment = this.getPhysicalGarmentById(garmentId);
    if (!garment) throw new Error('القطعة الفيزيائية غير موجودة لتسجيل البيع.');

    if (garment.status === 'sold') {
      throw new Error('تم بيع هذه القطعة مسبقاً بالفعل.');
    }
    if (garment.status === 'rented') {
      throw new Error('القطعة مؤجرة حالياً لدى عميل ولا يمكن بيعها حتى استرجاعها.');
    }

    // Update status to 'sold' (removes from rental circulation permanently without deleting record)
    garment.status = 'sold';
    garment.notes = (garment.notes ? garment.notes + ' | ' : '') + `تم البيع المباشر بمبلغ (${salePrice} ج.م)`;
    this.savePhysicalGarment(garment, actingUserId);

    // Log lifecycle event
    this.logLifecycleEvent({
      id: `log_sale_${Date.now()}`,
      garmentId,
      businessId: garment.businessId,
      eventType: 'sale',
      cost: 0,
      revenue: salePrice,
      date: new Date().toISOString().split('T')[0],
      referenceId: bookingId,
      notes: `بيع مباشر نهائي للعميل [${customerId}] بمبلغ ${salePrice} ج.م`,
    });
  }

  // -------------------------------------------------------------
  // DOMAIN H: Financial & Operational Analytics (Time-Aware)
  // -------------------------------------------------------------
  public calculateUnitEconomics(
    businessId: string,
    branchId?: string,
    startDate?: string,
    endDate?: string
  ): SuitUnitEconomics[] {
    const garments = this.getPhysicalGarments(businessId, branchId);
    const allBookings = storage.getBookings(businessId, branchId);
    const allCleaning = this.getCleaningBatches(businessId, branchId);
    const allTailoring = this.getTailoringWorkOrders(businessId, branchId);
    const allLogs = this.getLifecycleLogs(undefined, businessId);

    return garments.map((g) => {
      // 1. Rental Commercial Revenue from Core Bookings
      const matchingBookings = allBookings.filter((b) => {
        if (b.status === 'cancelled') return false;
        if (b.suitDetails?.suitId !== g.suitId) return false;
        if (b.suitDetails?.selectedSize !== g.size) return false;
        if (startDate && (b.suitDetails.rentalStartDate || b.eventDate) < startDate) return false;
        if (endDate && (b.suitDetails.rentalStartDate || b.eventDate) > endDate) return false;
        return true;
      });

      const totalRentalRevenue = matchingBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

      // 2. Direct Sale Revenue
      const saleLogs = allLogs.filter(
        (l) => l.garmentId === g.id && l.eventType === 'sale' && (!startDate || l.date >= startDate) && (!endDate || l.date <= endDate)
      );
      const totalSaleRevenue = saleLogs.reduce((sum, l) => sum + l.revenue, 0);
      const totalCommercialRevenue = totalRentalRevenue + totalSaleRevenue;

      // 3. Direct Cleaning Costs allocated to this garment
      const garmentCleaning = allCleaning.filter(
        (b) => b.garmentIds.includes(g.id) && (!startDate || b.sentDate >= startDate) && (!endDate || b.sentDate <= endDate)
      );
      const directCleaningCosts = garmentCleaning.reduce(
        (sum, b) => sum + (b.totalCost / Math.max(1, b.garmentsCount)),
        0
      );

      // 4. Direct Tailoring Costs
      const garmentTailoring = allTailoring.filter(
        (t) => (t.garmentId === g.id || t.suitId === g.suitId) && (!startDate || t.dueDate >= startDate) && (!endDate || t.dueDate <= endDate)
      );
      const directTailoringCosts = garmentTailoring.reduce((sum, t) => sum + t.cost, 0);

      // 5. Total Direct Operational Costs
      const directMaintenanceCosts = Math.round(g.acquisitionCost * 0.05 * (g.rentalCount / Math.max(1, g.maxRentalLifecycle)));
      const directOperationalCosts = directCleaningCosts + directTailoringCosts + directMaintenanceCosts;

      const unitOperationalContribution = totalCommercialRevenue - directOperationalCosts;
      const contributionMarginPercent =
        totalCommercialRevenue > 0
          ? Math.round((unitOperationalContribution / totalCommercialRevenue) * 1000) / 10
          : 0;

      return {
        garmentId: g.id,
        garmentBarcode: g.barcode,
        modelName: g.suitName,
        size: g.size,
        totalRentalRevenue,
        totalSaleRevenue,
        totalCommercialRevenue,
        directCleaningCosts: Math.round(directCleaningCosts),
        directTailoringCosts: Math.round(directTailoringCosts),
        directMaintenanceCosts,
        directOperationalCosts: Math.round(directOperationalCosts),
        unitOperationalContribution: Math.round(unitOperationalContribution),
        contributionMarginPercent,
        rentalCyclesCount: g.rentalCount,
      };
    });
  }

  public calculateGarmentUtilization(
    businessId: string,
    branchId?: string,
    startDateStr?: string,
    endDateStr?: string
  ): SuitUtilizationMetric[] {
    const todayStr = new Date().toISOString().split('T')[0];
    const sDate = startDateStr || todayStr.slice(0, 8) + '01';
    const eDate = endDateStr || todayStr;

    const garments = this.getPhysicalGarments(businessId, branchId);
    const allBookings = storage.getBookings(businessId, branchId).filter(
      (b) => b.status !== 'cancelled' && (b.suitDetails?.rentalStartDate || b.eventDate) <= eDate
    );
    const allCleaning = this.getCleaningBatches(businessId, branchId);

    const [sy, sm, sd] = sDate.split('-').map(Number);
    const [ey, em, ed] = eDate.split('-').map(Number);
    const startMs = Date.UTC(sy, sm - 1, sd, 0, 0, 0);
    const endMs = Date.UTC(ey, em - 1, ed, 23, 59, 59);
    const totalDays = Math.max(1, Math.round((endMs - startMs) / (24 * 60 * 60 * 1000)));

    return garments.map((g) => {
      let rentalDays = 0;
      allBookings.forEach((b) => {
        if (b.suitDetails?.suitId === g.suitId && b.suitDetails?.selectedSize === g.size) {
          const bStart = b.suitDetails.rentalStartDate || b.eventDate;
          const bEnd = b.suitDetails.actualReturnDate || b.suitDetails.rentalEndDate || b.eventDate;
          const effectiveStart = bStart > sDate ? bStart : sDate;
          const effectiveEnd = bEnd < eDate ? bEnd : eDate;
          if (effectiveStart <= effectiveEnd) {
            const [bSy, bSm, bSd] = effectiveStart.split('-').map(Number);
            const [bEy, bEm, bEd] = effectiveEnd.split('-').map(Number);
            const dCount = Math.max(1, Math.round((Date.UTC(bEy, bEm - 1, bEd) - Date.UTC(bSy, bSm - 1, bSd)) / (24 * 60 * 60 * 1000)) + 1);
            rentalDays += dCount;
          }
        }
      });

      let blockedDays = 0;
      allCleaning.forEach((batch) => {
        if (batch.garmentIds.includes(g.id)) {
          const bStart = batch.sentDate;
          const bEnd = batch.actualReturnDate || batch.expectedReturnDate;
          if (bStart <= eDate && bEnd >= sDate) {
            blockedDays += 2;
          }
        }
      });

      const availableDays = Math.max(1, totalDays - blockedDays);
      const utilizationPercent = Math.min(100, Math.round((rentalDays / availableDays) * 1000) / 10);

      return {
        garmentId: g.id,
        garmentBarcode: g.barcode,
        modelName: g.suitName,
        size: g.size,
        rentalDays,
        availableDays,
        blockedDays,
        utilizationPercent,
      };
    });
  }

  public getDailyOpsSummary(businessId: string, branchId?: string): SuitDailyOpsSummary {
    const todayStr = new Date().toISOString().split('T')[0];
    const bookings = storage.getBookings(businessId, branchId);
    const fittings = suitStorage.getFittings(businessId, branchId);
    const workOrders = this.getTailoringWorkOrders(businessId, branchId);
    const cleaningBatches = this.getCleaningBatches(businessId, branchId);
    const garments = this.getPhysicalGarments(businessId, branchId);

    // Critical counts
    const overdueReturns = bookings.filter(
      (b) =>
        b.suitDetails &&
        b.status !== 'cancelled' &&
        (!b.suitDetails.actualReturnDate || b.suitDetails.returnStatus !== 'returned') &&
        (b.suitDetails.rentalEndDate || b.eventDate) < todayStr
    ).length;

    const missingGarments = garments.filter((g) => g.status === 'lost').length;
    const delayedTailoring = workOrders.filter(
      (o) => o.status !== 'ready' && o.status !== 'cancelled' && o.dueDate < todayStr
    ).length;
    const delayedCleaning = cleaningBatches.filter(
      (c) => c.status !== 'delivered' && c.status !== 'cancelled' && c.expectedReturnDate < todayStr
    ).length;

    // Today counts
    const fittingsToday = fittings.filter((f) => f.fittingDate === todayStr).length;
    const pickupsToday = bookings.filter(
      (b) => b.status !== 'cancelled' && (b.suitDetails?.rentalStartDate || b.eventDate) === todayStr
    ).length;
    const returnsToday = bookings.filter(
      (b) => b.status !== 'cancelled' && (b.suitDetails?.rentalEndDate || b.eventDate) === todayStr
    ).length;
    const tailoringDueToday = workOrders.filter(
      (o) => o.status !== 'ready' && o.dueDate === todayStr
    ).length;

    // Upcoming counts
    const addDays = (days: number) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return d.toISOString().split('T')[0];
    };
    const next24hStr = addDays(1);
    const next48hStr = addDays(2);
    const next7dStr = addDays(7);

    const weddingsNext24h = bookings.filter((b) => b.status !== 'cancelled' && b.eventDate === next24hStr).length;
    const weddingsNext48h = bookings.filter((b) => b.status !== 'cancelled' && b.eventDate <= next48hStr && b.eventDate >= todayStr).length;
    const weddingsNext7d = bookings.filter((b) => b.status !== 'cancelled' && b.eventDate <= next7dStr && b.eventDate >= todayStr).length;

    return {
      critical: { overdueReturns, missingGarments, delayedTailoring, delayedCleaning },
      today: { fittingsToday, pickupsToday, returnsToday, tailoringDueToday },
      upcoming: { weddingsNext24h, weddingsNext48h, weddingsNext7d },
    };
  }

  // -------------------------------------------------------------
  // SMART INVENTORY ADVISOR & GROUNDED AI GROOM STYLIST
  // -------------------------------------------------------------
  public getSmartInventoryRecommendations(businessId: string, branchId?: string): SuitAIInsight[] {
    const insights: SuitAIInsight[] = [];
    const garments = this.getPhysicalGarments(businessId, branchId);
    const bookings = storage.getBookings(businessId, branchId);

    if (garments.length === 0 || bookings.length === 0) {
      insights.push({
        id: 'ins_no_data',
        type: 'summary',
        title: 'بيانات غير كافية للتحليل الذكي',
        description: 'لا تتوفر بيانات كافية لحساب مؤشرات الطلب وتوصيات المخزون في هذه المنشأة.',
        confidence: 'advisory',
        traceableMetric: {
          category: 'insufficient_data',
          keyMetricValue: 0,
          thresholdApplied: 1,
        },
      });
      return insights;
    }

    // 1. High Demand by Size Anomaly
    const size52Demand = bookings.filter(
      (b) => b.suitDetails?.selectedSize === '52' && b.status !== 'cancelled'
    ).length;
    const size52Units = garments.filter((g) => g.size === '52' && g.status !== 'retired').length;

    if (size52Demand >= 2 && size52Units <= 2) {
      insights.push({
        id: 'ins_demand_size_52',
        type: 'inventory_demand',
        title: 'طلب تشغيلي مرتفع على مقاس (52)',
        description: `تم تسجيل ${size52Demand} تعاقدات لمقاس 52 مع وجود ${size52Units} قطع فيزيائية فقط بالمخزون. ينصح بإضافة قطعة إضافية لتفادي تفويت فرص الإيجار.`,
        actionLabel: 'طلب توريد مقاس 52',
        confidence: 'high',
        metricBadge: `${size52Demand} تعاقدات`,
        traceableMetric: {
          category: 'size_demand_ratio',
          keyMetricValue: size52Demand,
          thresholdApplied: 2,
          periodDays: 90,
        },
      });
    }

    // 2. Wear / Lifecycle Threshold Warning
    const wornGarment = garments.find(
      (g) => g.rentalCount >= g.maxRentalLifecycle - 3 && g.status !== 'retired'
    );
    if (wornGarment) {
      insights.push({
        id: `ins_wear_${wornGarment.id}`,
        type: 'wear_alert',
        title: `اقتراب البدلة [${wornGarment.barcode}] من حد الإهلاك`,
        description: `أتمت البدلة ${wornGarment.rentalCount} دورات إيجار من أصل ${wornGarment.maxRentalLifecycle} دورة كحد أقصى مسموح به قبل فحص تلف الأقمشة وإعادة البيع.`,
        actionLabel: 'فحص جودة القماش',
        confidence: 'high',
        metricBadge: `${wornGarment.rentalCount}/${wornGarment.maxRentalLifecycle} دورة`,
        traceableMetric: {
          category: 'garment_wear_lifecycle',
          keyMetricValue: wornGarment.rentalCount,
          thresholdApplied: wornGarment.maxRentalLifecycle - 3,
        },
      });
    }

    // 3. Underutilized Luxury Model Alert
    const underutilized = garments.find((g) => g.rentalCount <= 1 && g.acquisitionCost >= 16000);
    if (underutilized) {
      insights.push({
        id: `ins_underutil_${underutilized.id}`,
        type: 'underutilization',
        title: `معدل تشغيل منخفض لبدلة فاخرة: ${underutilized.suitName}`,
        description: `حققت البدلة دورة إيجار واحدة فقط رغم ارتفاع تكلفة اقتنائها (${underutilized.acquisitionCost} ج.م). ينصح بدمجها ضمن باقة عروض ترويجية لرفع العائد.`,
        actionLabel: 'إدراج ضمن باقة ترويجية',
        confidence: 'medium',
        metricBadge: `إيجار وحيد`,
        traceableMetric: {
          category: 'underutilized_asset',
          keyMetricValue: underutilized.rentalCount,
          thresholdApplied: 1,
        },
      });
    }

    return insights;
  }

  public getAIGroomStylistInsights(
    businessId: string,
    customerId?: string,
    branchId?: string
  ): SuitAIInsight[] {
    const insights: SuitAIInsight[] = [];

    if (!customerId) {
      return this.getSmartInventoryRecommendations(businessId, branchId);
    }

    const profile = this.getMeasurementProfileByCustomerId(customerId);
    if (!profile) {
      insights.push({
        id: 'ins_no_profile',
        type: 'summary',
        title: 'لا يوجد ملف قياسات مسجل للعميل',
        description: 'يرجى تسجيل بروفة قياسات العريس لحساب نسبة الهبوط وتوصية القصة والمقاس الملائم.',
        confidence: 'advisory',
        traceableMetric: {
          category: 'insufficient_data',
          keyMetricValue: 0,
          thresholdApplied: 1,
        },
      });
      return insights;
    }

    const m = profile.currentMeasurements;
    const drop = profile.dropClassification || this.calculateDropRatio(m.chest, m.waist);

    if (drop === 'drop_8') {
      insights.push({
        id: 'ins_drop_8',
        type: 'fit_recommendation',
        title: 'توصية قصة العريس: Drop 8 (V-Shape Athletic)',
        description: `فارق محيط الصدر (${m.chest} سم) عن الخصر (${m.waist} سم) يعكس قواماً رياضياً متناسقاً. ينصح باختيار قصة تاكسيدو سليم فيت إيطالية مع تضييق خصر الجاكيت لإبراز الأكتاف.`,
        actionLabel: 'اختيار تاكسيدو إيطالي سليم',
        confidence: 'high',
        metricBadge: 'Drop 8 رياضي',
        traceableMetric: {
          category: 'drop_ratio_classification',
          keyMetricValue: (m.chest || 0) - (m.waist || 0),
          thresholdApplied: 18,
        },
      });
    } else if (drop === 'drop_6') {
      insights.push({
        id: 'ins_drop_6',
        type: 'fit_recommendation',
        title: 'توصية قصة العريس: Drop 6 (Classic Modern Fit)',
        description: `القياسات تعكس قواماً كلاسيكياً متوازناً. ينصح باختيار بدلة ثلاث قطع بصدرية (Three-Piece) لتوفير راحة مثالية وحرية حركة أثناء الرقص بالحفل.`,
        actionLabel: 'اختيار بدلة 3 قطع',
        confidence: 'high',
        metricBadge: 'Drop 6 كلاسيك',
        traceableMetric: {
          category: 'drop_ratio_classification',
          keyMetricValue: (m.chest || 0) - (m.waist || 0),
          thresholdApplied: 10,
        },
      });
    }

    return insights;
  }
}

export const suitV2Storage = new SuitV2StorageService();
