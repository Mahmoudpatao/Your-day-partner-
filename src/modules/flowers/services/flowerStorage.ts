import {
  FlowerProduct,
  FlowerArrangement,
  FlowerService,
  FlowerPackage,
  FlowerSupplier,
  FlowerDeliveryZone,
  FlowerBookingDetails,
  FlowerPricingParams,
  FlowerPricingResult,
} from '../types';
import {
  initialFlowerProducts,
  initialFlowerArrangements,
  initialFlowerServices,
  initialFlowerPackages,
  initialFlowerSuppliers,
  initialFlowerDeliveryZones,
} from '../data/demoData';
import {
  validateFlowerTimes,
  getFlowerAbsoluteInterval,
  isFlowerIntervalOverlapping,
} from './flowerTimeUtils';
import { storage } from '../../../services/storage';
import { Booking, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';

export const FLOWER_STORAGE_KEYS = {
  PRODUCTS: 'ydp_flower_products',
  ARRANGEMENTS: 'ydp_flower_arrangements',
  SERVICES: 'ydp_flower_services',
  PACKAGES: 'ydp_flower_packages',
  SUPPLIERS: 'ydp_flower_suppliers',
  DELIVERY_ZONES: 'ydp_flower_delivery_zones',
};

class FlowerStorageService {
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

  // --- Flower Products / Raw Stems Management ---
  public getProducts(businessId?: string, branchId?: string): FlowerProduct[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_flowers_1');
    let list = this.get<FlowerProduct[]>(FLOWER_STORAGE_KEYS.PRODUCTS, initialFlowerProducts);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((p) => p.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((p) => !p.branchId || p.branchId === branchId);
    }
    return list;
  }

  public getProductById(id: string, businessId?: string): FlowerProduct | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const product = this.get<FlowerProduct[]>(FLOWER_STORAGE_KEYS.PRODUCTS, initialFlowerProducts).find((p) => p.id === id);
    if (!product) return undefined;
    if (targetBizId && targetBizId !== 'all' && product.businessId !== targetBizId) {
      return undefined;
    }
    return product;
  }

  public saveProduct(product: FlowerProduct, actingUserId?: string): void {
    const cleanName = (product.name || '').trim();
    const cleanNameAr = (product.nameAr || '').trim();
    if (!cleanName && !cleanNameAr) {
      throw new Error('[ValidationError] اسم صنف الزهور مطلوب ولا يمكن أن يكون فارغاً.');
    }
    product.name = cleanName || cleanNameAr;
    product.nameAr = cleanNameAr || cleanName;

    if (product.salePrice < 0) {
      throw new Error(`[ValidationError] سعر بيع الزهور لا يمكن أن يكون سالباً (${product.salePrice} ج.م).`);
    }
    if (product.stemPrice < 0) {
      throw new Error(`[ValidationError] سعر تكلفة الساق لا يمكن أن يكون سالباً (${product.stemPrice} ج.م).`);
    }
    if (product.stockQuantity < 0) {
      throw new Error(`[ValidationError] كمية المخزون لا يمكن أن تكون سالبة (${product.stockQuantity}).`);
    }

    const list = this.get<FlowerProduct[]>(FLOWER_STORAGE_KEYS.PRODUCTS, initialFlowerProducts);
    const existingIndex = list.findIndex((p) => p.id === product.id);

    if (existingIndex >= 0) {
      this.enforcePermission('flower.edit', actingUserId);
      list[existingIndex] = {
        ...product,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.enforcePermission('flower.create', actingUserId);
      list.push(product);
    }
    this.set(FLOWER_STORAGE_KEYS.PRODUCTS, list);
  }

  public deleteProduct(id: string, actingUserId?: string): void {
    this.enforcePermission('flower.delete', actingUserId);
    const list = this.get<FlowerProduct[]>(FLOWER_STORAGE_KEYS.PRODUCTS, initialFlowerProducts);
    this.set(FLOWER_STORAGE_KEYS.PRODUCTS, list.filter((p) => p.id !== id));
  }

  public adjustProductStock(id: string, deltaQuantity: number, actingUserId?: string): void {
    this.enforcePermission('flower.manage_inventory', actingUserId);
    const product = this.getProductById(id);
    if (!product) {
      throw new Error(`الصنف الزهري ذو المعرف [${id}] غير موجود.`);
    }
    const newQuantity = product.stockQuantity + deltaQuantity;
    if (newQuantity < 0) {
      throw new Error(`[ValidationError] رصيد المخزون الحالي (${product.stockQuantity}) غير كافٍ لخصم (${Math.abs(deltaQuantity)}).`);
    }
    product.stockQuantity = newQuantity;
    this.saveProduct(product, actingUserId);
  }

  // --- Flower Arrangements Management ---
  public getArrangements(businessId?: string, branchId?: string): FlowerArrangement[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_flowers_1');
    let list = this.get<FlowerArrangement[]>(FLOWER_STORAGE_KEYS.ARRANGEMENTS, initialFlowerArrangements);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((a) => a.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((a) => !a.branchId || a.branchId === branchId);
    }
    return list;
  }

  public getArrangementById(id: string, businessId?: string): FlowerArrangement | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const arrangement = this.get<FlowerArrangement[]>(FLOWER_STORAGE_KEYS.ARRANGEMENTS, initialFlowerArrangements).find((a) => a.id === id);
    if (!arrangement) return undefined;
    if (targetBizId && targetBizId !== 'all' && arrangement.businessId !== targetBizId) {
      return undefined;
    }
    return arrangement;
  }

  public saveArrangement(arrangement: FlowerArrangement, actingUserId?: string): void {
    const cleanName = (arrangement.name || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم التنسيق أو الباقة مطلوب ولا يمكن أن يكون فارغاً.');
    }
    arrangement.name = cleanName;

    if (arrangement.price < 0) {
      throw new Error(`[ValidationError] سعر التنسيق لا يمكن أن يكون سالباً (${arrangement.price} ج.م).`);
    }
    if (arrangement.preparationMinutes < 0) {
      throw new Error(`[ValidationError] مدة التجهيز لا يمكن أن تكون سالبة (${arrangement.preparationMinutes} دقيقة).`);
    }

    const list = this.get<FlowerArrangement[]>(FLOWER_STORAGE_KEYS.ARRANGEMENTS, initialFlowerArrangements);
    const existingIndex = list.findIndex((a) => a.id === arrangement.id);

    if (existingIndex >= 0) {
      this.enforcePermission('flower.manage_arrangements', actingUserId);
      list[existingIndex] = {
        ...arrangement,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.enforcePermission('flower.manage_arrangements', actingUserId);
      list.push(arrangement);
    }
    this.set(FLOWER_STORAGE_KEYS.ARRANGEMENTS, list);
  }

  public deleteArrangement(id: string, actingUserId?: string): void {
    this.enforcePermission('flower.manage_arrangements', actingUserId);
    const list = this.get<FlowerArrangement[]>(FLOWER_STORAGE_KEYS.ARRANGEMENTS, initialFlowerArrangements);
    this.set(FLOWER_STORAGE_KEYS.ARRANGEMENTS, list.filter((a) => a.id !== id));
  }

  // --- Flower Services Management ---
  public getServices(businessId?: string, branchId?: string): FlowerService[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_flowers_1');
    let list = this.get<FlowerService[]>(FLOWER_STORAGE_KEYS.SERVICES, initialFlowerServices);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((s) => s.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getServiceById(id: string, businessId?: string): FlowerService | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const service = this.get<FlowerService[]>(FLOWER_STORAGE_KEYS.SERVICES, initialFlowerServices).find((s) => s.id === id);
    if (!service) return undefined;
    if (targetBizId && targetBizId !== 'all' && service.businessId !== targetBizId) {
      return undefined;
    }
    return service;
  }

  public saveService(service: FlowerService, actingUserId?: string): void {
    this.enforcePermission('flower.manage_services', actingUserId);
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

    const list = this.get<FlowerService[]>(FLOWER_STORAGE_KEYS.SERVICES, initialFlowerServices);
    const idx = list.findIndex((s) => s.id === service.id);
    if (idx >= 0) list[idx] = service;
    else list.push(service);
    this.set(FLOWER_STORAGE_KEYS.SERVICES, list);
  }

  public deleteService(id: string, actingUserId?: string): void {
    this.enforcePermission('flower.manage_services', actingUserId);
    const list = this.get<FlowerService[]>(FLOWER_STORAGE_KEYS.SERVICES, initialFlowerServices);
    this.set(FLOWER_STORAGE_KEYS.SERVICES, list.filter((s) => s.id !== id));
  }

  // --- Flower Packages Management ---
  public getPackages(businessId?: string, branchId?: string): FlowerPackage[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_flowers_1');
    let list = this.get<FlowerPackage[]>(FLOWER_STORAGE_KEYS.PACKAGES, initialFlowerPackages);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((p) => p.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((p) => !p.branchId || p.branchId === branchId);
    }
    return list;
  }

  public getPackageById(id: string, businessId?: string): FlowerPackage | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const pkg = this.get<FlowerPackage[]>(FLOWER_STORAGE_KEYS.PACKAGES, initialFlowerPackages).find((p) => p.id === id);
    if (!pkg) return undefined;
    if (targetBizId && targetBizId !== 'all' && pkg.businessId !== targetBizId) {
      return undefined;
    }
    return pkg;
  }

  public savePackage(pkg: FlowerPackage, actingUserId?: string): void {
    this.enforcePermission('flower.manage_packages', actingUserId);
    const cleanName = (pkg.name || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم الباقة مطلوب ولا يمكن أن يكون فارغاً.');
    }
    pkg.name = cleanName;

    if (pkg.price < 0) {
      throw new Error(`[ValidationError] سعر الباقة لا يمكن أن يكون سالباً (${pkg.price} ج.م).`);
    }

    const list = this.get<FlowerPackage[]>(FLOWER_STORAGE_KEYS.PACKAGES, initialFlowerPackages);
    const idx = list.findIndex((p) => p.id === pkg.id);
    if (idx >= 0) list[idx] = pkg;
    else list.push(pkg);
    this.set(FLOWER_STORAGE_KEYS.PACKAGES, list);
  }

  public deletePackage(id: string, actingUserId?: string): void {
    this.enforcePermission('flower.manage_packages', actingUserId);
    const list = this.get<FlowerPackage[]>(FLOWER_STORAGE_KEYS.PACKAGES, initialFlowerPackages);
    this.set(FLOWER_STORAGE_KEYS.PACKAGES, list.filter((p) => p.id !== id));
  }

  // --- Flower Suppliers Management ---
  public getSuppliers(businessId?: string): FlowerSupplier[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_flowers_1');
    const list = this.get<FlowerSupplier[]>(FLOWER_STORAGE_KEYS.SUPPLIERS, initialFlowerSuppliers);
    return targetBizId && targetBizId !== 'all' ? list.filter((s) => s.businessId === targetBizId) : list;
  }

  public getSupplierById(id: string, businessId?: string): FlowerSupplier | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const sup = this.get<FlowerSupplier[]>(FLOWER_STORAGE_KEYS.SUPPLIERS, initialFlowerSuppliers).find((s) => s.id === id);
    if (!sup) return undefined;
    if (targetBizId && targetBizId !== 'all' && sup.businessId !== targetBizId) {
      return undefined;
    }
    return sup;
  }

  public saveSupplier(supplier: FlowerSupplier, actingUserId?: string): void {
    this.enforcePermission('flower.manage_inventory', actingUserId);
    const cleanName = (supplier.name || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم المورد مطلوب ولا يمكن أن يكون فارغاً.');
    }
    supplier.name = cleanName;

    const list = this.get<FlowerSupplier[]>(FLOWER_STORAGE_KEYS.SUPPLIERS, initialFlowerSuppliers);
    const idx = list.findIndex((s) => s.id === supplier.id);
    if (idx >= 0) list[idx] = supplier;
    else list.push(supplier);
    this.set(FLOWER_STORAGE_KEYS.SUPPLIERS, list);
  }

  public deleteSupplier(id: string, actingUserId?: string): void {
    this.enforcePermission('flower.manage_inventory', actingUserId);
    const list = this.get<FlowerSupplier[]>(FLOWER_STORAGE_KEYS.SUPPLIERS, initialFlowerSuppliers);
    this.set(FLOWER_STORAGE_KEYS.SUPPLIERS, list.filter((s) => s.id !== id));
  }

  // --- Flower Delivery Zones Management ---
  public getDeliveryZones(businessId?: string): FlowerDeliveryZone[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_flowers_1');
    const list = this.get<FlowerDeliveryZone[]>(FLOWER_STORAGE_KEYS.DELIVERY_ZONES, initialFlowerDeliveryZones);
    return targetBizId && targetBizId !== 'all' ? list.filter((z) => z.businessId === targetBizId) : list;
  }

  public getDeliveryZoneById(id: string, businessId?: string): FlowerDeliveryZone | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const zone = this.get<FlowerDeliveryZone[]>(FLOWER_STORAGE_KEYS.DELIVERY_ZONES, initialFlowerDeliveryZones).find((z) => z.id === id);
    if (!zone) return undefined;
    if (targetBizId && targetBizId !== 'all' && zone.businessId !== targetBizId) {
      return undefined;
    }
    return zone;
  }

  public saveDeliveryZone(zone: FlowerDeliveryZone, actingUserId?: string): void {
    this.enforcePermission('flower.manage_pricing', actingUserId);
    const cleanName = (zone.zoneName || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم منطقة التوصيل مطلوب ولا يمكن أن يكون فارغاً.');
    }
    zone.zoneName = cleanName;

    if (zone.fee < 0) {
      throw new Error(`[ValidationError] رسوم التوصيل لا يمكن أن تكون سالبة (${zone.fee} ج.م).`);
    }

    const list = this.get<FlowerDeliveryZone[]>(FLOWER_STORAGE_KEYS.DELIVERY_ZONES, initialFlowerDeliveryZones);
    const idx = list.findIndex((z) => z.id === zone.id);
    if (idx >= 0) list[idx] = zone;
    else list.push(zone);
    this.set(FLOWER_STORAGE_KEYS.DELIVERY_ZONES, list);
  }

  public deleteDeliveryZone(id: string, actingUserId?: string): void {
    this.enforcePermission('flower.manage_pricing', actingUserId);
    const list = this.get<FlowerDeliveryZone[]>(FLOWER_STORAGE_KEYS.DELIVERY_ZONES, initialFlowerDeliveryZones);
    this.set(FLOWER_STORAGE_KEYS.DELIVERY_ZONES, list.filter((z) => z.id !== id));
  }

  // --- Scheduling & Availability Engine ---
  public checkFlowerScheduleAvailability(
    eventDate: string,
    startTime: string,
    endTime: string,
    bufferBeforeMinutes = 30,
    bufferAfterMinutes = 30,
    excludeBookingId?: string,
    businessId?: string,
    assignedEmployeeId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const val = validateFlowerTimes(eventDate, startTime, endTime, bufferBeforeMinutes, bufferAfterMinutes);
    if (!val.valid) {
      return { isAvailable: false, conflictReason: val.reason };
    }

    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_flowers_1');
    const reqInterval = getFlowerAbsoluteInterval(
      eventDate,
      startTime,
      endTime,
      bufferBeforeMinutes,
      bufferAfterMinutes
    );

    const allBookings = storage.getBookings(targetBizId);

    const conflictingBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (!b.flowerDetails) return false;

      // If checking specific assigned florist employee
      if (assignedEmployeeId && b.flowerDetails.assignedFloristEmployeeId !== assignedEmployeeId) {
        return false;
      }

      const bEventDate = b.eventDate;
      const bStartTime = b.startTime || '10:00';
      const bEndTime = b.endTime || '12:00';

      const bBefore = b.flowerDetails.bufferMinutesBefore !== undefined
        ? b.flowerDetails.bufferMinutesBefore
        : bufferBeforeMinutes;
      const bAfter = b.flowerDetails.bufferMinutesAfter !== undefined
        ? b.flowerDetails.bufferMinutesAfter
        : bufferAfterMinutes;

      const bInterval = getFlowerAbsoluteInterval(
        bEventDate,
        bStartTime,
        bEndTime,
        bBefore,
        bAfter
      );

      // Exact [start, end) interval overlap test
      return isFlowerIntervalOverlapping(reqInterval, bInterval);
    });

    if (conflictingBooking) {
      return {
        isAvailable: false,
        conflictReason: `يوجد موعد تجهيز أو تسليم آخر متعارض بتاريخ (${conflictingBooking.eventDate} من ${conflictingBooking.startTime} إلى ${conflictingBooking.endTime}) رقم الحجز [${conflictingBooking.bookingNumber}].`,
      };
    }

    return { isAvailable: true };
  }

  public checkFlowerAvailability(
    eventDate: string,
    startTime: string,
    endTime: string,
    bufferBeforeMinutes = 30,
    bufferAfterMinutes = 30,
    excludeBookingId?: string,
    businessId?: string,
    assignedFloristEmployeeId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    return this.checkFlowerScheduleAvailability(
      eventDate,
      startTime,
      endTime,
      bufferBeforeMinutes,
      bufferAfterMinutes,
      excludeBookingId,
      businessId,
      assignedFloristEmployeeId
    );
  }

  // --- Pricing Calculation Engine ---
  public calcFlowerPricing(params: FlowerPricingParams): FlowerPricingResult {
    const basePrice = Math.max(0, params.basePrice || 0);
    const arrangementsTotal = Math.max(0, params.arrangementsTotal || 0);
    const servicesTotal = Math.max(0, params.servicesTotal || 0);
    const deliveryFee = Math.max(0, params.deliveryFee || 0);
    const setupFee = Math.max(0, params.setupFee || 0);

    const subtotalBeforeDiscount = basePrice + arrangementsTotal + servicesTotal + deliveryFee + setupFee;
    const discount = Math.min(subtotalBeforeDiscount, Math.max(0, params.discountAmount || 0));
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount);

    // Dynamic Tax rate from Core Provider configuration (NEVER hardcoded)
    const rawTaxRate = params.isTaxEnabled ? (params.taxRate || 0) : 0;
    const normalizedTaxRate = rawTaxRate > 1 ? rawTaxRate / 100 : rawTaxRate;
    const taxAmount = normalizedTaxRate > 0 ? Math.round(subtotal * normalizedTaxRate * 100) / 100 : 0;
    const totalAmount = subtotal + taxAmount;

    // Dynamic deposit percentage (NEVER hardcoded)
    const depositPct = params.depositPercentage !== undefined ? Math.max(0, params.depositPercentage) : 0;
    const depositAmount = depositPct > 0 ? Math.round(totalAmount * (depositPct / 100)) : 0;
    const remainingAmount = Math.max(0, totalAmount - depositAmount);

    return {
      basePrice,
      arrangementsTotal,
      servicesTotal,
      deliveryFee,
      setupFee,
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
  public createFlowerBooking(
    data: {
      customerId: string;
      businessId: string;
      branchId?: string;
      orderType?: 'wedding_package' | 'bridal_bouquet' | 'venue_decor' | 'car_decor' | 'custom_order';
      flowerPackageId?: string;
      selectedArrangementItems?: { arrangementId: string; quantity: number }[];
      selectedServiceIds?: string[];
      eventDate: string;
      startTime: string;
      endTime: string;
      preparationDate?: string;
      deliveryDate?: string;
      deliveryRequired?: boolean;
      deliveryAddress?: string;
      deliveryZoneId?: string;
      setupRequired?: boolean;
      setupStartTime?: string;
      setupEndTime?: string;
      setupFee?: number;
      dismantlingRequired?: boolean;
      assignedFloristEmployeeId?: string;
      assignedDeliveryEmployeeId?: string;
      colorPalette?: string[];
      themeStyle?: string;
      preferredFlowers?: string[];
      excludedFlowers?: string[];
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
    this.enforcePermission('flower.manage_orders', actingUserId);

    const pkg = data.flowerPackageId ? this.getPackageById(data.flowerPackageId, data.businessId) : undefined;
    const bufferBefore = 30;
    const bufferAfter = 30;

    // 1. Availability check
    const avail = this.checkFlowerScheduleAvailability(
      data.eventDate,
      data.startTime,
      data.endTime,
      bufferBefore,
      bufferAfter,
      undefined,
      data.businessId,
      data.assignedFloristEmployeeId
    );
    if (!avail.isAvailable) {
      throw new Error(`تعارض في المواعيد: ${avail.conflictReason}`);
    }

    // 2. Resolve Financials
    const biz = storage.getBusinessById(data.businessId);
    const provider = biz ? storage.getProviderById(biz.providerId) : storage.getProviders()[0];
    const isTaxEnabled = provider ? provider.isTaxEnabled : false;
    const taxRate = provider ? provider.taxRate : 0;

    const basePrice = pkg ? pkg.price : 0;

    // Resolve Arrangements
    let arrangementsTotal = 0;
    const arrangementsSummary: {
      arrangementId: string;
      name: string;
      quantity: number;
      unitPrice: number;
      total: number;
    }[] = [];

    if (data.selectedArrangementItems && data.selectedArrangementItems.length > 0) {
      for (const item of data.selectedArrangementItems) {
        const arr = this.getArrangementById(item.arrangementId, data.businessId);
        if (arr) {
          const itemTotal = arr.price * item.quantity;
          arrangementsTotal += itemTotal;
          arrangementsSummary.push({
            arrangementId: arr.id,
            name: arr.name,
            quantity: item.quantity,
            unitPrice: arr.price,
            total: itemTotal,
          });
        }
      }
    }

    // Resolve Services
    let servicesTotal = 0;
    if (data.selectedServiceIds && data.selectedServiceIds.length > 0) {
      for (const sId of data.selectedServiceIds) {
        const srv = this.getServiceById(sId, data.businessId);
        if (srv) {
          servicesTotal += srv.price;
        }
      }
    }

    // Resolve Delivery & Setup Fees
    let deliveryFee = 0;
    if (data.deliveryRequired && data.deliveryZoneId) {
      const zone = this.getDeliveryZoneById(data.deliveryZoneId, data.businessId);
      if (zone) deliveryFee = zone.fee;
    }
    const setupFee = data.setupRequired ? (data.setupFee || 1500) : 0;

    let resolvedDepositPct: number | undefined = data.depositPercentage;
    if (resolvedDepositPct === undefined && pkg && pkg.price > 0 && pkg.depositRequired) {
      resolvedDepositPct = Math.round((pkg.depositRequired / pkg.price) * 100);
    }

    const pricing = this.calcFlowerPricing({
      basePrice,
      arrangementsTotal,
      servicesTotal,
      deliveryFee,
      setupFee,
      discountAmount: data.discountAmount || 0,
      taxRate,
      isTaxEnabled,
      depositPercentage: resolvedDepositPct,
    });

    // 3. Build FlowerBookingDetails Snapshot
    const flowerDetails: FlowerBookingDetails = {
      orderType: data.orderType || (pkg ? 'wedding_package' : 'bridal_bouquet'),
      flowerPackageId: pkg?.id,
      packageName: pkg?.name,
      selectedArrangementIds: arrangementsSummary.map((a) => a.arrangementId),
      arrangementsSummary,
      selectedServiceIds: data.selectedServiceIds || [],
      customPreferences: {
        colorPalette: data.colorPalette || ['أبيض', 'أخضر'],
        themeStyle: data.themeStyle || 'كلاسيك راقي',
        preferredFlowers: data.preferredFlowers,
        excludedFlowers: data.excludedFlowers,
      },
      deliveryRequired: !!data.deliveryRequired,
      deliveryAddress: data.deliveryAddress,
      deliveryZoneId: data.deliveryZoneId,
      deliveryFee,
      setupRequired: !!data.setupRequired,
      setupStartTime: data.setupStartTime,
      setupEndTime: data.setupEndTime,
      setupFee,
      dismantlingRequired: !!data.dismantlingRequired,
      preparationDate: data.preparationDate || data.eventDate,
      deliveryDate: data.deliveryDate || data.eventDate,
      pickupOrReadyTime: data.startTime,
      assignedFloristEmployeeId: data.assignedFloristEmployeeId,
      assignedFloristName: data.assignedFloristEmployeeId ? storage.getUserById(data.assignedFloristEmployeeId)?.name : undefined,
      assignedDeliveryEmployeeId: data.assignedDeliveryEmployeeId,
      assignedDeliveryName: data.assignedDeliveryEmployeeId ? storage.getUserById(data.assignedDeliveryEmployeeId)?.name : undefined,
      bufferMinutesBefore: bufferBefore,
      bufferMinutesAfter: bufferAfter,
      snapshotBasePrice: basePrice,
      snapshotArrangementsTotal: arrangementsTotal,
      snapshotServicesTotal: servicesTotal,
      snapshotDeliveryFee: deliveryFee,
      snapshotSetupFee: setupFee,
      snapshotDiscount: pricing.discount,
      specialRequests: data.notes,
    };

    // 4. Create Core Booking Record
    const nowStr = new Date().toISOString();
    const bookingId = `bk_flow_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const bookingNumber = `BK-FLOW-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const coreBooking: Booking = {
      id: bookingId,
      bookingNumber,
      providerId: biz?.providerId || 'prov_egypt_1',
      businessId: data.businessId,
      branchId: data.branchId || storage.getBranches(data.businessId)[0]?.id || 'br_flowers_tagamoa',
      customerId: data.customerId,
      weddingId: data.weddingId,
      serviceIds: data.selectedServiceIds || (pkg ? [pkg.id] : []),
      productIds: arrangementsSummary.map((a) => a.arrangementId),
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
      flowerDetails,
      createdAt: nowStr,
    };

    storage.saveBooking(coreBooking);

    // 5. Create Core Invoice (Optional)
    let invoice: any = undefined;
    if (data.createInvoice) {
      const invoiceId = `inv_flow_${Date.now()}`;
      const invoiceNumber = `INV-FLOW-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      invoice = {
        id: invoiceId,
        invoiceNumber,
        providerId: coreBooking.providerId,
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
        notes: `فاتورة زهور وتنسيق زفاف - ${pkg?.name || 'تصميم وباقات زهور مخصصة'}`,
        items: [
          ...(basePrice > 0
            ? [
                {
                  id: `item_pkg_${Date.now()}`,
                  description: pkg?.name || 'باقة الزهور الأساسية',
                  type: 'service',
                  quantity: 1,
                  unitPrice: basePrice,
                  total: basePrice,
                },
              ]
            : []),
          ...arrangementsSummary.map((arr, idx) => ({
            id: `item_arr_${Date.now()}_${idx}`,
            description: arr.name,
            type: 'product',
            quantity: arr.quantity,
            unitPrice: arr.unitPrice,
            total: arr.total,
          })),
          ...(deliveryFee > 0
            ? [
                {
                  id: `item_deliv_${Date.now()}`,
                  description: 'رسوم التوصيل المبرد ونقل الزهور',
                  type: 'service',
                  quantity: 1,
                  unitPrice: deliveryFee,
                  total: deliveryFee,
                },
              ]
            : []),
          ...(setupFee > 0
            ? [
                {
                  id: `item_setup_${Date.now()}`,
                  description: 'رسوم فريق التركيب والديكور الميداني في القاعة',
                  type: 'service',
                  quantity: 1,
                  unitPrice: setupFee,
                  total: setupFee,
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
      const paymentId = `pay_flow_${Date.now()}`;
      const paymentNumber = `REC-FLOW-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      payment = {
        id: paymentId,
        paymentNumber,
        providerId: coreBooking.providerId,
        businessId: data.businessId,
        branchId: data.branchId || coreBooking.branchId,
        invoiceId: invoice?.id,
        bookingId: coreBooking.id,
        customerId: data.customerId,
        amount: pricing.depositAmount,
        currency: 'EGP',
        paymentMethod: (data.paymentMethod as any) || 'electronic_wallet',
        paymentProviderName: 'إنستاباي / كاش',
        transactionRef: `FLOW-${Date.now()}`,
        paymentDate: nowStr.split('T')[0],
        recordedByEmployeeId: actingUserId || 'usr_owner_1',
        notes: 'عربون تأكيد حجز وتوريد زهور الزفاف',
        status: 'successful',
      };

      if (payment) {
        storage.savePayment(payment);
      }
    }

    return { booking: coreBooking, invoice, payment };
  }
}

export const flowerStorage = new FlowerStorageService();
export * from './flowerV2Storage';
