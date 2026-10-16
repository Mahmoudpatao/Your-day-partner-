import {
  AccessoryProduct,
  AccessoryVariant,
  SerializedAccessoryItem,
  AccessorySet,
  AccessoryService,
  AccessoryCustomOrder,
  AccessoryFittingAppointment,
  AccessoryBookingDetails,
  AccessoryBookingItem,
  AccessoryPricingParams,
  AccessoryPricingResult,
  InventoryMovement,
  InventoryMovementType,
} from '../types';
import {
  initialAccessoryProducts,
  initialAccessorySets,
  initialAccessoryServices,
  initialAccessoryCustomOrders,
  initialAccessoryFittings,
} from '../data/demoData';
import {
  validateAccessoryTimes,
  getAccessoryAbsoluteInterval,
  isAccessoryIntervalOverlapping,
} from './accessoryTimeUtils';
import { storage } from '../../../services/storage';
import { Booking, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';

export const ACCESSORY_STORAGE_KEYS = {
  PRODUCTS: 'ydp_accessory_products',
  SETS: 'ydp_accessory_sets',
  SERVICES: 'ydp_accessory_services',
  FITTINGS: 'ydp_accessory_fittings',
  CUSTOM_ORDERS: 'ydp_accessory_custom_orders',
  MOVEMENTS: 'ydp_accessory_movements',
};

class AccessoryStorageService {
  private memoryStore: Record<string, string> = {};
  private processedOperationKeys: Set<string> = new Set();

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

  // =========================================================================
  // 1. PRODUCTS & RAW ITEMS MANAGEMENT
  // =========================================================================
  public getProducts(businessId?: string, branchId?: string): AccessoryProduct[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_accessories_1');
    let list = this.get<AccessoryProduct[]>(ACCESSORY_STORAGE_KEYS.PRODUCTS, initialAccessoryProducts);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((p) => p.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((p) => !p.branchId || p.branchId === branchId);
    }
    return list;
  }

  public getProductById(id: string, businessId?: string): AccessoryProduct | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const product = this.get<AccessoryProduct[]>(ACCESSORY_STORAGE_KEYS.PRODUCTS, initialAccessoryProducts).find((p) => p.id === id);
    if (!product) return undefined;
    if (targetBizId && targetBizId !== 'all' && product.businessId !== targetBizId) {
      return undefined;
    }
    return product;
  }

  public getVariantById(variantId: string, businessId?: string): AccessoryVariant | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const products = this.get<AccessoryProduct[]>(ACCESSORY_STORAGE_KEYS.PRODUCTS, initialAccessoryProducts);
    for (const p of products) {
      if (targetBizId && targetBizId !== 'all' && p.businessId !== targetBizId) continue;
      const v = p.variants?.find((varItem) => varItem.id === variantId);
      if (v) {
        if (targetBizId && targetBizId !== 'all' && v.businessId !== targetBizId) return undefined;
        return v;
      }
    }
    return undefined;
  }

  public getSerializedItemById(serializedId: string, businessId?: string): SerializedAccessoryItem | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const products = this.get<AccessoryProduct[]>(ACCESSORY_STORAGE_KEYS.PRODUCTS, initialAccessoryProducts);
    for (const p of products) {
      if (targetBizId && targetBizId !== 'all' && p.businessId !== targetBizId) continue;
      const s = p.serializedItems?.find((serItem) => serItem.id === serializedId);
      if (s) {
        if (targetBizId && targetBizId !== 'all' && s.businessId !== targetBizId) return undefined;
        return s;
      }
    }
    return undefined;
  }

  public saveProduct(product: AccessoryProduct, actingUserId?: string): void {
    const cleanName = (product.name || '').trim();
    const cleanNameAr = (product.nameAr || '').trim();
    if (!cleanName && !cleanNameAr) {
      throw new Error('[ValidationError] اسم صنف الإكسسوارات مطلوب ولا يمكن أن يكون فارغاً.');
    }
    product.name = cleanName || cleanNameAr;
    product.nameAr = cleanNameAr || cleanName;

    if (product.salePrice < 0) {
      throw new Error(`[ValidationError] سعر البيع لا يمكن أن يكون سالباً (${product.salePrice} ج.م).`);
    }
    if (product.rentalPrice < 0) {
      throw new Error(`[ValidationError] سعر الإيجار لا يمكن أن يكون سالباً (${product.rentalPrice} ج.م).`);
    }
    if (product.replacementCost < 0) {
      throw new Error(`[ValidationError] تكلفة الاستبدال لا يمكن أن تكون سالبة (${product.replacementCost} ج.م).`);
    }
    if (product.depositAmount < 0) {
      throw new Error(`[ValidationError] مبلغ الوديعة لا يمكن أن يكون سالباً (${product.depositAmount} ج.م).`);
    }
    if (product.stockQuantity < 0) {
      throw new Error(`[ValidationError] إجمالي كمية المخزون لا يمكن أن تكون سالبة (${product.stockQuantity}).`);
    }
    if (product.availableQuantity < 0) {
      throw new Error(`[ValidationError] الكمية المتاحة لا يمكن أن تكون سالبة (${product.availableQuantity}).`);
    }
    if (product.reservedQuantity < 0) {
      throw new Error(`[ValidationError] الكمية المحجوزة لا يمكن أن تكون سالبة (${product.reservedQuantity}).`);
    }

    const list = this.get<AccessoryProduct[]>(ACCESSORY_STORAGE_KEYS.PRODUCTS, initialAccessoryProducts);
    const existingIndex = list.findIndex((p) => p.id === product.id);

    if (existingIndex >= 0) {
      this.enforcePermission('accessory.edit', actingUserId);
      list[existingIndex] = {
        ...product,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.enforcePermission('accessory.create', actingUserId);
      list.push(product);
    }
    this.set(ACCESSORY_STORAGE_KEYS.PRODUCTS, list);
  }

  public deleteProduct(id: string, actingUserId?: string): void {
    this.enforcePermission('accessory.delete', actingUserId);
    const list = this.get<AccessoryProduct[]>(ACCESSORY_STORAGE_KEYS.PRODUCTS, initialAccessoryProducts);
    this.set(ACCESSORY_STORAGE_KEYS.PRODUCTS, list.filter((p) => p.id !== id));
  }

  // =========================================================================
  // 2. INVENTORY MUTATION & CONTROLLED PATHWAY (WITH IDEMPOTENCY)
  // =========================================================================
  public recordInventoryMovement(
    params: {
      productId: string;
      businessId: string;
      branchId?: string;
      variantId?: string;
      serializedItemId?: string;
      type: InventoryMovementType;
      quantity: number;
      reason?: string;
      bookingId?: string;
      operationKey?: string; // Idempotency protection key
    },
    actingUserId?: string
  ): InventoryMovement {
    this.enforcePermission('accessory.manage_inventory', actingUserId);

    // Idempotency check: if operation key was already processed, do not repeat mutation
    if (params.operationKey && this.processedOperationKeys.has(params.operationKey)) {
      const existingMovements = this.get<InventoryMovement[]>(ACCESSORY_STORAGE_KEYS.MOVEMENTS, []);
      const matched = existingMovements.find((m) => m.reason?.includes(params.operationKey!));
      if (matched) return matched;
    }

    const product = this.getProductById(params.productId, params.businessId);
    if (!product) {
      throw new Error(`[ValidationError] منتج الإكسسوارات ذو المعرف [${params.productId}] غير موجود في هذا النشاط.`);
    }

    const prevStock = product.stockQuantity;
    const prevAvail = product.availableQuantity;
    const prevReserved = product.reservedQuantity;

    let newStock = prevStock;
    let newAvail = prevAvail;
    let newReserved = prevReserved;

    const qty = Math.abs(params.quantity);

    switch (params.type) {
      case 'purchase':
      case 'restock':
        newStock = prevStock + qty;
        newAvail = prevAvail + qty;
        break;

      case 'sale':
        if (prevAvail < qty) {
          throw new Error(`[ValidationError] رصيد المخزون المتاح (${prevAvail}) غير كافٍ لإتمام عملية البيع (${qty}).`);
        }
        newStock = prevStock - qty;
        newAvail = prevAvail - qty;
        break;

      case 'rental_reservation':
        if (prevAvail < qty) {
          throw new Error(`[ValidationError] رصيد الإكسسوارات المتاح للإيجار (${prevAvail}) غير كافٍ للحجز (${qty}).`);
        }
        newAvail = prevAvail - qty;
        newReserved = prevReserved + qty;
        break;

      case 'rental_cancellation':
        newReserved = Math.max(0, prevReserved - qty);
        newAvail = prevAvail + qty;
        break;

      case 'rental_return':
        newReserved = Math.max(0, prevReserved - qty);
        newAvail = prevAvail + qty;
        break;

      case 'damaged':
      case 'lost':
        if (prevReserved >= qty) {
          newReserved = prevReserved - qty;
          newStock = Math.max(0, prevStock - qty);
        } else if (prevAvail >= qty) {
          newAvail = prevAvail - qty;
          newStock = Math.max(0, prevStock - qty);
        } else {
          newStock = Math.max(0, prevStock - qty);
        }
        break;

      case 'adjustment':
        newStock = prevStock + params.quantity;
        newAvail = prevAvail + params.quantity;
        if (newStock < 0 || newAvail < 0) {
          throw new Error(`[ValidationError] التعديل يؤدي إلى رصيد سالب (${newStock}). تم رفض العملية.`);
        }
        break;

      default:
        break;
    }

    if (newStock < 0 || newAvail < 0 || newReserved < 0) {
      throw new Error(`[ValidationError] العملية تؤدي إلى كميات سالبة في المخزون (إجمالي: ${newStock}, متاح: ${newAvail}, محجوز: ${newReserved}).`);
    }

    product.stockQuantity = newStock;
    product.availableQuantity = newAvail;
    product.reservedQuantity = newReserved;

    // If serialized item exists, update serialized item status
    if (params.serializedItemId && product.serializedItems) {
      const serItem = product.serializedItems.find((s) => s.id === params.serializedItemId);
      if (serItem) {
        if (params.type === 'rental_reservation') serItem.status = 'reserved';
        else if (params.type === 'rental_cancellation') serItem.status = 'available';
        else if (params.type === 'rental_return') serItem.status = 'available';
        else if (params.type === 'damaged') serItem.status = 'damaged';
        else if (params.type === 'lost') serItem.status = 'lost';
      }
    }

    this.saveProduct(product, actingUserId);

    const movement: InventoryMovement = {
      id: `mov_acc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      businessId: params.businessId,
      branchId: params.branchId,
      productId: params.productId,
      variantId: params.variantId,
      serializedItemId: params.serializedItemId,
      type: params.type,
      quantity: params.quantity,
      previousAvailable: prevAvail,
      newAvailable: newAvail,
      previousReserved: prevReserved,
      newReserved: newReserved,
      previousStock: prevStock,
      newStock: newStock,
      reason: params.reason || (params.operationKey ? `op:${params.operationKey}` : undefined),
      bookingId: params.bookingId,
      recordedByUserId: actingUserId || 'usr_owner_1',
      timestamp: new Date().toISOString(),
    };

    const movements = this.get<InventoryMovement[]>(ACCESSORY_STORAGE_KEYS.MOVEMENTS, []);
    movements.unshift(movement);
    this.set(ACCESSORY_STORAGE_KEYS.MOVEMENTS, movements);

    if (params.operationKey) {
      this.processedOperationKeys.add(params.operationKey);
    }

    return movement;
  }

  public adjustStock(
    productId: string,
    deltaQuantity: number,
    reason?: string,
    variantId?: string,
    actingUserId?: string
  ): InventoryMovement {
    const product = this.getProductById(productId);
    if (!product) {
      throw new Error(`[ValidationError] صنف الإكسسوارات ذو المعرف [${productId}] غير موجود.`);
    }
    return this.recordInventoryMovement(
      {
        productId,
        businessId: product.businessId,
        branchId: product.branchId,
        variantId,
        type: 'adjustment',
        quantity: deltaQuantity,
        reason,
      },
      actingUserId
    );
  }

  public getInventoryMovements(businessId?: string): InventoryMovement[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_accessories_1');
    const movements = this.get<InventoryMovement[]>(ACCESSORY_STORAGE_KEYS.MOVEMENTS, []);
    return targetBizId && targetBizId !== 'all' ? movements.filter((m) => m.businessId === targetBizId) : movements;
  }

  // =========================================================================
  // 3. SETS / BUNDLES MANAGEMENT (CROSS-BUSINESS PROTECTION)
  // =========================================================================
  public getSets(businessId?: string, branchId?: string): AccessorySet[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_accessories_1');
    let list = this.get<AccessorySet[]>(ACCESSORY_STORAGE_KEYS.SETS, initialAccessorySets);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((s) => s.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getSetById(id: string, businessId?: string): AccessorySet | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const setItem = this.get<AccessorySet[]>(ACCESSORY_STORAGE_KEYS.SETS, initialAccessorySets).find((s) => s.id === id);
    if (!setItem) return undefined;
    if (targetBizId && targetBizId !== 'all' && setItem.businessId !== targetBizId) {
      return undefined;
    }
    return setItem;
  }

  public saveSet(setItem: AccessorySet, actingUserId?: string): void {
    this.enforcePermission('accessory.create', actingUserId);
    const cleanName = (setItem.name || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم طقم الإكسسوارات مطلوب ولا يمكن أن يكون فارغاً.');
    }
    setItem.name = cleanName;

    if (setItem.salePrice < 0 || setItem.rentalPrice < 0 || setItem.depositAmount < 0) {
      throw new Error('[ValidationError] أسعار ومبالغ الوديعة لأطقم الإكسسوارات لا يمكن أن تكون سالبة.');
    }

    // Verify all set components belong strictly to setItem.businessId (Cross-business protection)
    for (const comp of setItem.items) {
      const compProd = this.getProductById(comp.productId, setItem.businessId);
      if (!compProd) {
        throw new Error(
          `[ValidationError] لا يمكن إضافة صنف إكسسوارات [${comp.productId}] إلى الطقم لأنه غير موجود في هذا النشاط.`
        );
      }
    }

    const list = this.get<AccessorySet[]>(ACCESSORY_STORAGE_KEYS.SETS, initialAccessorySets);
    const idx = list.findIndex((s) => s.id === setItem.id);
    if (idx >= 0) list[idx] = setItem;
    else list.push(setItem);
    this.set(ACCESSORY_STORAGE_KEYS.SETS, list);
  }

  public deleteSet(id: string, actingUserId?: string): void {
    this.enforcePermission('accessory.delete', actingUserId);
    const list = this.get<AccessorySet[]>(ACCESSORY_STORAGE_KEYS.SETS, initialAccessorySets);
    this.set(ACCESSORY_STORAGE_KEYS.SETS, list.filter((s) => s.id !== id));
  }

  // =========================================================================
  // 4. SERVICES MANAGEMENT
  // =========================================================================
  public getServices(businessId?: string, branchId?: string): AccessoryService[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_accessories_1');
    let list = this.get<AccessoryService[]>(ACCESSORY_STORAGE_KEYS.SERVICES, initialAccessoryServices);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((s) => s.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getServiceById(id: string, businessId?: string): AccessoryService | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const srv = this.get<AccessoryService[]>(ACCESSORY_STORAGE_KEYS.SERVICES, initialAccessoryServices).find((s) => s.id === id);
    if (!srv) return undefined;
    if (targetBizId && targetBizId !== 'all' && srv.businessId !== targetBizId) {
      return undefined;
    }
    return srv;
  }

  public saveService(service: AccessoryService, actingUserId?: string): void {
    this.enforcePermission('accessory.manage_services', actingUserId);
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

    const list = this.get<AccessoryService[]>(ACCESSORY_STORAGE_KEYS.SERVICES, initialAccessoryServices);
    const idx = list.findIndex((s) => s.id === service.id);
    if (idx >= 0) list[idx] = service;
    else list.push(service);
    this.set(ACCESSORY_STORAGE_KEYS.SERVICES, list);
  }

  public deleteService(id: string, actingUserId?: string): void {
    this.enforcePermission('accessory.manage_services', actingUserId);
    const list = this.get<AccessoryService[]>(ACCESSORY_STORAGE_KEYS.SERVICES, initialAccessoryServices);
    this.set(ACCESSORY_STORAGE_KEYS.SERVICES, list.filter((s) => s.id !== id));
  }

  // =========================================================================
  // 5. CUSTOM ORDERS MANAGEMENT
  // =========================================================================
  public getCustomOrders(businessId?: string, branchId?: string): AccessoryCustomOrder[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_accessories_1');
    let list = this.get<AccessoryCustomOrder[]>(ACCESSORY_STORAGE_KEYS.CUSTOM_ORDERS, initialAccessoryCustomOrders);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((o) => o.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((o) => !o.branchId || o.branchId === branchId);
    }
    return list;
  }

  public getCustomOrderById(id: string, businessId?: string): AccessoryCustomOrder | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const order = this.get<AccessoryCustomOrder[]>(ACCESSORY_STORAGE_KEYS.CUSTOM_ORDERS, initialAccessoryCustomOrders).find((o) => o.id === id);
    if (!order) return undefined;
    if (targetBizId && targetBizId !== 'all' && order.businessId !== targetBizId) {
      return undefined;
    }
    return order;
  }

  public saveCustomOrder(order: AccessoryCustomOrder, actingUserId?: string): void {
    this.enforcePermission('accessory.manage_custom_orders', actingUserId);
    const cleanTitle = (order.title || '').trim();
    if (!cleanTitle) {
      throw new Error('[ValidationError] عنوان الطلب المخصص مطلوب ولا يمكن أن يكون فارغاً.');
    }
    order.title = cleanTitle;

    if (order.price < 0 || order.depositPaid < 0) {
      throw new Error('[ValidationError] المبالغ المالية للطلب المخصص لا يمكن أن تكون سالبة.');
    }

    const list = this.get<AccessoryCustomOrder[]>(ACCESSORY_STORAGE_KEYS.CUSTOM_ORDERS, initialAccessoryCustomOrders);
    const idx = list.findIndex((o) => o.id === order.id);
    if (idx >= 0) list[idx] = order;
    else list.push(order);
    this.set(ACCESSORY_STORAGE_KEYS.CUSTOM_ORDERS, list);
  }

  // =========================================================================
  // 6. FITTINGS / TRY-ON APPOINTMENTS MANAGEMENT
  // =========================================================================
  public getFittings(businessId?: string, branchId?: string): AccessoryFittingAppointment[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_accessories_1');
    let list = this.get<AccessoryFittingAppointment[]>(ACCESSORY_STORAGE_KEYS.FITTINGS, initialAccessoryFittings);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((f) => f.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((f) => !f.branchId || f.branchId === branchId);
    }
    return list;
  }

  public getFittingById(id: string, businessId?: string): AccessoryFittingAppointment | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const fitting = this.get<AccessoryFittingAppointment[]>(ACCESSORY_STORAGE_KEYS.FITTINGS, initialAccessoryFittings).find((f) => f.id === id);
    if (!fitting) return undefined;
    if (targetBizId && targetBizId !== 'all' && fitting.businessId !== targetBizId) {
      return undefined;
    }
    return fitting;
  }

  public saveFitting(fitting: AccessoryFittingAppointment, actingUserId?: string): void {
    this.enforcePermission('accessory.manage_bookings', actingUserId);
    const list = this.get<AccessoryFittingAppointment[]>(ACCESSORY_STORAGE_KEYS.FITTINGS, initialAccessoryFittings);
    const idx = list.findIndex((f) => f.id === fitting.id);
    if (idx >= 0) list[idx] = fitting;
    else list.push(fitting);
    this.set(ACCESSORY_STORAGE_KEYS.FITTINGS, list);
  }

  // =========================================================================
  // 7. SCHEDULING ENGINE — CANONICAL [start, end) SEMANTICS
  // =========================================================================
  public checkAccessoryScheduleAvailability(
    eventDate: string,
    startTime: string,
    endTime: string,
    bufferBeforeMinutes = 30,
    bufferAfterMinutes = 30,
    excludeBookingId?: string,
    businessId?: string,
    serializedItemId?: string,
    assignedStaffId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const val = validateAccessoryTimes(eventDate, startTime, endTime, bufferBeforeMinutes, bufferAfterMinutes);
    if (!val.valid) {
      return { isAvailable: false, conflictReason: val.reason };
    }

    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_accessories_1');
    const reqInterval = getAccessoryAbsoluteInterval(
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
      if (!b.accessoryDetails) return false;

      // If specific serialized item is queried, check if this booking reserves that same serialized item
      if (serializedItemId) {
        const usesSerialized = b.accessoryDetails.items.some(
          (it) => it.serializedItemId === serializedItemId && it.status !== 'returned'
        );
        if (!usesSerialized) return false;
      }

      // If checking specific assigned stylist/staff
      if (assignedStaffId && b.accessoryDetails.assignedStaffId !== assignedStaffId) {
        return false;
      }

      const bEventDate = b.eventDate;
      const bStartTime = b.startTime || '10:00';
      const bEndTime = b.endTime || '12:00';

      const bBefore = b.accessoryDetails.bufferMinutesBefore !== undefined
        ? b.accessoryDetails.bufferMinutesBefore
        : bufferBeforeMinutes;
      const bAfter = b.accessoryDetails.bufferMinutesAfter !== undefined
        ? b.accessoryDetails.bufferMinutesAfter
        : bufferAfterMinutes;

      const bInterval = getAccessoryAbsoluteInterval(
        bEventDate,
        bStartTime,
        bEndTime,
        bBefore,
        bAfter
      );

      // Exact [start, end) interval overlap test
      return isAccessoryIntervalOverlapping(reqInterval, bInterval);
    });

    if (conflictingBooking) {
      return {
        isAvailable: false,
        conflictReason: `يوجد موعد حجز أو تسليم إكسسوارات متعارض بتاريخ (${conflictingBooking.eventDate} من ${conflictingBooking.startTime} إلى ${conflictingBooking.endTime}) رقم الحجز [${conflictingBooking.bookingNumber}].`,
      };
    }

    return { isAvailable: true };
  }

  // =========================================================================
  // 8. PRICING CALCULATION ENGINE (DYNAMIC TAX & DYNAMIC DEPOSIT)
  // =========================================================================
  public calcAccessoryPricing(params: AccessoryPricingParams): AccessoryPricingResult {
    const saleTotal = Math.max(0, params.saleTotal || 0);
    const rentalTotal = Math.max(0, params.rentalTotal || 0);
    const servicesTotal = Math.max(0, params.servicesTotal || 0);
    const deliveryFee = Math.max(0, params.deliveryFee || 0);
    const customizationFee = Math.max(0, params.customizationFee || 0);

    const subtotalBeforeDiscount = saleTotal + rentalTotal + servicesTotal + deliveryFee + customizationFee;
    const discount = Math.min(subtotalBeforeDiscount, Math.max(0, params.discountAmount || 0));
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount);

    // Dynamic Tax rate from Core Provider configuration (NEVER hardcoded)
    const rawTaxRate = params.isTaxEnabled ? (params.taxRate || 0) : 0;
    const normalizedTaxRate = rawTaxRate > 1 ? rawTaxRate / 100 : rawTaxRate;
    const taxAmount = normalizedTaxRate > 0 ? Math.round(subtotal * normalizedTaxRate * 100) / 100 : 0;
    const totalAmount = subtotal + taxAmount;

    // Dynamic deposit percentage or explicit deposit (NEVER hardcoded 25% or 30%)
    let depositAmount = 0;
    if (params.explicitDepositAmount !== undefined && params.explicitDepositAmount >= 0) {
      depositAmount = params.explicitDepositAmount;
    } else {
      const depositPct = params.depositPercentage !== undefined ? Math.max(0, params.depositPercentage) : 0;
      depositAmount = depositPct > 0 ? Math.round(totalAmount * (depositPct / 100)) : 0;
    }

    const remainingAmount = Math.max(0, totalAmount - depositAmount);

    return {
      saleTotal,
      rentalTotal,
      servicesTotal,
      deliveryFee,
      customizationFee,
      subtotalBeforeDiscount,
      discount,
      subtotal,
      taxAmount,
      totalAmount,
      depositAmount,
      remainingAmount,
    };
  }

  // =========================================================================
  // 9. CORE BOOKING INTEGRATION LIFECYCLE
  // =========================================================================
  public createAccessoryBooking(
    data: {
      customerId: string;
      businessId: string;
      branchId?: string;
      orderType?: 'sale' | 'rental' | 'hybrid' | 'custom_order';
      selectedItems?: {
        productId: string;
        variantId?: string;
        serializedItemId?: string;
        quantity: number;
        mode: 'sale' | 'rental';
        customPrice?: number;
      }[];
      selectedSetIds?: string[];
      selectedServiceIds?: string[];
      eventDate: string;
      startTime: string;
      endTime: string;
      rentalStartDate?: string;
      rentalEndDate?: string;
      pickupTime?: string;
      returnTime?: string;
      deliveryRequired?: boolean;
      deliveryAddress?: string;
      deliveryFee?: number;
      customizationFee?: number;
      discountAmount?: number;
      depositPercentage?: number;
      explicitDepositAmount?: number;
      customDesignNotes?: string;
      notes?: string;
      weddingId?: string;
      assignedStaffId?: string;
      createInvoice?: boolean;
      recordPayment?: boolean;
      paymentMethod?: string;
    },
    actingUserId?: string
  ): { booking: Booking; invoice?: any; payment?: Payment } {
    this.enforcePermission('accessory.manage_bookings', actingUserId);

    const bufferBefore = 30;
    const bufferAfter = 30;

    // 1. Availability check
    const avail = this.checkAccessoryScheduleAvailability(
      data.eventDate,
      data.startTime,
      data.endTime,
      bufferBefore,
      bufferAfter,
      undefined,
      data.businessId,
      data.selectedItems?.find((it) => it.serializedItemId)?.serializedItemId,
      data.assignedStaffId
    );
    if (!avail.isAvailable) {
      throw new Error(`تعارض في المواعيد: ${avail.conflictReason}`);
    }

    // 2. Resolve financial components
    const biz = storage.getBusinessById(data.businessId);
    const provider = biz ? storage.getProviderById(biz.providerId) : storage.getProviders()[0];
    const isTaxEnabled = provider ? provider.isTaxEnabled : false;
    const taxRate = provider ? provider.taxRate : 0;

    let saleTotal = 0;
    let rentalTotal = 0;
    let accumulatedDeposit = 0;

    const bookingItems: AccessoryBookingItem[] = [];

    // Resolve individual items
    if (data.selectedItems && data.selectedItems.length > 0) {
      for (const reqItem of data.selectedItems) {
        const prod = this.getProductById(reqItem.productId, data.businessId);
        if (!prod) {
          throw new Error(`[ValidationError] صنف الإكسسوارات [${reqItem.productId}] غير موجود في هذا النشاط.`);
        }

        const isRental = reqItem.mode === 'rental';
        const unitPrice = reqItem.customPrice !== undefined
          ? reqItem.customPrice
          : (isRental ? prod.rentalPrice : prod.salePrice);
        const itemDeposit = isRental ? (prod.depositAmount || 0) * reqItem.quantity : 0;
        const totalPrice = unitPrice * reqItem.quantity;

        if (isRental) rentalTotal += totalPrice;
        else saleTotal += totalPrice;

        accumulatedDeposit += itemDeposit;

        bookingItems.push({
          productId: prod.id,
          variantId: reqItem.variantId,
          serializedItemId: reqItem.serializedItemId,
          name: prod.nameAr || prod.name,
          quantity: reqItem.quantity,
          mode: reqItem.mode,
          unitPrice,
          depositPerUnit: isRental ? prod.depositAmount : 0,
          totalPrice,
          totalDeposit: itemDeposit,
          status: isRental ? 'reserved' : 'sold',
        });
      }
    }

    // Resolve Sets
    const setsSummary: {
      setId: string;
      name: string;
      quantity: number;
      mode: 'sale' | 'rental';
      price: number;
      deposit: number;
    }[] = [];

    if (data.selectedSetIds && data.selectedSetIds.length > 0) {
      for (const sId of data.selectedSetIds) {
        const setItem = this.getSetById(sId, data.businessId);
        if (setItem) {
          const isRental = setItem.mode === 'rental' || setItem.mode === 'both';
          const setPrice = isRental ? setItem.rentalPrice : setItem.salePrice;
          if (isRental) rentalTotal += setPrice;
          else saleTotal += setPrice;
          accumulatedDeposit += setItem.depositAmount;

          setsSummary.push({
            setId: setItem.id,
            name: setItem.nameAr || setItem.name,
            quantity: 1,
            mode: isRental ? 'rental' : 'sale',
            price: setPrice,
            deposit: setItem.depositAmount,
          });
        }
      }
    }

    // Resolve Services
    let servicesTotal = 0;
    const servicesSummary: { serviceId: string; name: string; price: number }[] = [];
    if (data.selectedServiceIds && data.selectedServiceIds.length > 0) {
      for (const srvId of data.selectedServiceIds) {
        const srv = this.getServiceById(srvId, data.businessId);
        if (srv) {
          servicesTotal += srv.price;
          servicesSummary.push({
            serviceId: srv.id,
            name: srv.name,
            price: srv.price,
          });
        }
      }
    }

    const deliveryFee = data.deliveryRequired ? (data.deliveryFee || 500) : 0;
    const customizationFee = data.customizationFee || 0;

    const pricing = this.calcAccessoryPricing({
      saleTotal,
      rentalTotal,
      servicesTotal,
      deliveryFee,
      customizationFee,
      discountAmount: data.discountAmount || 0,
      taxRate,
      isTaxEnabled,
      depositPercentage: data.depositPercentage,
      explicitDepositAmount: data.explicitDepositAmount !== undefined ? data.explicitDepositAmount : (accumulatedDeposit > 0 ? accumulatedDeposit : undefined),
    });

    // 3. Build AccessoryBookingDetails Snapshot (Immutability guarantee)
    const accessoryDetails: AccessoryBookingDetails = {
      orderType: data.orderType || (rentalTotal > 0 && saleTotal > 0 ? 'hybrid' : rentalTotal > 0 ? 'rental' : 'sale'),
      rentalStartDate: data.rentalStartDate || data.eventDate,
      rentalEndDate: data.rentalEndDate || data.eventDate,
      expectedReturnDate: data.rentalEndDate || data.eventDate,
      pickupTime: data.startTime,
      returnTime: data.endTime,
      items: bookingItems,
      setsSummary,
      servicesSummary,
      deliveryRequired: !!data.deliveryRequired,
      deliveryAddress: data.deliveryAddress,
      deliveryFee,
      customizationFee,
      depositAmount: pricing.depositAmount,
      depositRefundStatus: 'pending',
      returnStatus: rentalTotal > 0 ? 'pending_pickup' : 'returned_intact',
      bufferMinutesBefore: bufferBefore,
      bufferMinutesAfter: bufferAfter,
      snapshotSaleTotal: saleTotal,
      snapshotRentalTotal: rentalTotal,
      snapshotServicesTotal: servicesTotal,
      snapshotDeliveryFee: deliveryFee,
      snapshotCustomizationFee: customizationFee,
      snapshotDiscount: pricing.discount,
      snapshotDeposit: pricing.depositAmount,
      customDesignNotes: data.customDesignNotes,
      assignedStaffId: data.assignedStaffId,
      assignedStaffName: data.assignedStaffId ? storage.getUserById(data.assignedStaffId)?.name : undefined,
      notes: data.notes,
    };

    // 4. Create Core Booking Record
    const nowStr = new Date().toISOString();
    const bookingId = `bk_acc_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const bookingNumber = `BK-ACC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const coreBooking: Booking = {
      id: bookingId,
      bookingNumber,
      providerId: biz?.providerId || 'prov_egypt_1',
      businessId: data.businessId,
      branchId: data.branchId || storage.getBranches(data.businessId)[0]?.id || 'br_accessories_tagamoa',
      customerId: data.customerId,
      weddingId: data.weddingId,
      serviceIds: data.selectedServiceIds || [],
      productIds: bookingItems.map((b) => b.productId),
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
      accessoryDetails,
      createdAt: nowStr,
    };

    // 5. Reserve inventory in controlled pathway
    for (const item of bookingItems) {
      if (item.mode === 'rental') {
        this.recordInventoryMovement(
          {
            productId: item.productId,
            businessId: data.businessId,
            branchId: coreBooking.branchId,
            variantId: item.variantId,
            serializedItemId: item.serializedItemId,
            type: 'rental_reservation',
            quantity: item.quantity,
            bookingId: coreBooking.id,
            reason: `حجز إيجار رقم ${coreBooking.bookingNumber}`,
          },
          actingUserId
        );
      } else {
        this.recordInventoryMovement(
          {
            productId: item.productId,
            businessId: data.businessId,
            branchId: coreBooking.branchId,
            variantId: item.variantId,
            type: 'sale',
            quantity: item.quantity,
            bookingId: coreBooking.id,
            reason: `بيع إكسسوارات حجز رقم ${coreBooking.bookingNumber}`,
          },
          actingUserId
        );
      }
    }

    storage.saveBooking(coreBooking);

    // 6. Optional Core Invoice Generation
    let invoice: any = undefined;
    if (data.createInvoice) {
      const invoiceId = `inv_acc_${Date.now()}`;
      const invoiceNumber = `INV-ACC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      invoice = {
        id: invoiceId,
        invoiceNumber,
        providerId: coreBooking.providerId,
        businessId: data.businessId,
        branchId: data.branchId || coreBooking.branchId,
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
        notes: `فاتورة إكسسوارات ومجوهرات زفاف - حجز رقم ${coreBooking.bookingNumber}`,
        items: [
          ...bookingItems.map((item, idx) => ({
            id: `item_acc_${Date.now()}_${idx}`,
            description: `${item.name} (${item.mode === 'rental' ? 'إيجار' : 'بيع'})`,
            type: item.mode === 'rental' ? 'service' : 'product',
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.totalPrice,
          })),
          ...servicesSummary.map((srv, idx) => ({
            id: `item_srv_${Date.now()}_${idx}`,
            description: srv.name,
            type: 'service',
            quantity: 1,
            unitPrice: srv.price,
            total: srv.price,
          })),
          ...(deliveryFee > 0
            ? [
                {
                  id: `item_deliv_${Date.now()}`,
                  description: 'خدمة التوصيل المؤمن والاسترجاع',
                  type: 'service',
                  quantity: 1,
                  unitPrice: deliveryFee,
                  total: deliveryFee,
                },
              ]
            : []),
          ...(customizationFee > 0
            ? [
                {
                  id: `item_custom_${Date.now()}`,
                  description: 'رسوم حفر ليزر وتخصيص يدوي',
                  type: 'service',
                  quantity: 1,
                  unitPrice: customizationFee,
                  total: customizationFee,
                },
              ]
            : []),
        ],
      };

      storage.saveInvoice(invoice);
    }

    // 7. Optional Core Payment Receipt (Deposit)
    let payment: Payment | undefined = undefined;
    if (data.recordPayment && pricing.depositAmount > 0) {
      const paymentId = `pay_acc_${Date.now()}`;
      const paymentNumber = `REC-ACC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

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
        paymentProviderName: 'إنستاباي / فيزا كاش',
        transactionRef: `ACC-${Date.now()}`,
        paymentDate: nowStr.split('T')[0],
        recordedByEmployeeId: actingUserId || 'usr_owner_1',
        notes: 'عربون تأكيد حجز وتأمين إكسسوارات الزفاف',
        status: 'successful',
      };

      storage.savePayment(payment);
    }

    return { booking: coreBooking, invoice, payment };
  }

  // =========================================================================
  // 10. RENTAL RETURN & DAMAGE INSPECTION LIFECYCLE
  // =========================================================================
  public processRentalReturn(
    bookingId: string,
    params: {
      returnStatus: 'returned_intact' | 'returned_with_damage' | 'late' | 'lost';
      damagePenaltyFee?: number;
      actualReturnDate?: string;
      notes?: string;
      refundDepositAmount?: number;
    },
    actingUserId?: string
  ): Booking {
    this.enforcePermission('accessory.manage_returns', actingUserId);

    const booking = storage.getBookingById(bookingId);
    if (!booking || !booking.accessoryDetails) {
      throw new Error(`[ValidationError] حجز الإكسسوارات [${bookingId}] غير موجود.`);
    }

    const details = booking.accessoryDetails;
    details.actualReturnDate = params.actualReturnDate || new Date().toISOString().split('T')[0];
    details.returnStatus = params.returnStatus;

    if (params.refundDepositAmount !== undefined) {
      details.depositRefundedAmount = params.refundDepositAmount;
      details.depositRefundStatus =
        params.refundDepositAmount >= details.depositAmount
          ? 'fully_refunded'
          : params.refundDepositAmount > 0
          ? 'partially_refunded'
          : 'forfeited';
    }

    // Release inventory for each rented item
    for (const item of details.items) {
      if (item.mode === 'rental' && item.status !== 'returned') {
        if (params.returnStatus === 'returned_intact') {
          item.status = 'returned';
          this.recordInventoryMovement(
            {
              productId: item.productId,
              businessId: booking.businessId,
              branchId: booking.branchId,
              variantId: item.variantId,
              serializedItemId: item.serializedItemId,
              type: 'rental_return',
              quantity: item.quantity,
              bookingId: booking.id,
              reason: `استرجاع سليم بحالة ممتازة لحجز ${booking.bookingNumber}`,
            },
            actingUserId
          );
        } else if (params.returnStatus === 'returned_with_damage') {
          item.status = 'damaged';
          item.damagePenaltyFee = params.damagePenaltyFee;
          this.recordInventoryMovement(
            {
              productId: item.productId,
              businessId: booking.businessId,
              branchId: booking.branchId,
              variantId: item.variantId,
              serializedItemId: item.serializedItemId,
              type: 'damaged',
              quantity: item.quantity,
              bookingId: booking.id,
              reason: `استرجاع مع تلف لحجز ${booking.bookingNumber}: ${params.notes || ''}`,
            },
            actingUserId
          );
        } else if (params.returnStatus === 'lost') {
          item.status = 'lost';
          this.recordInventoryMovement(
            {
              productId: item.productId,
              businessId: booking.businessId,
              branchId: booking.branchId,
              variantId: item.variantId,
              serializedItemId: item.serializedItemId,
              type: 'lost',
              quantity: item.quantity,
              bookingId: booking.id,
              reason: `فقدان القطعة لحجز ${booking.bookingNumber}`,
            },
            actingUserId
          );
        }
      }
    }

    storage.saveBooking(booking);
    return booking;
  }
}

export const accessoryStorage = new AccessoryStorageService();
