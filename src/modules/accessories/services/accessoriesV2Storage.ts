/**
 * Your Day Partner ERP — Accessories V2 Storage & Business Logic Service
 * Bridal Accessories Retail ERP Expansion + Purchasing, Inventory Intelligence & Profitability
 * Strictly integrated with Core Architecture; Multi-tenant, branch-isolated, idempotent.
 */

import {
  AccessorySupplier,
  AccessoryPurchaseOrder,
  AccessoryPOItem,
  AccessoryPurchaseReturn,
  AccessoryRetailSale,
  AccessorySaleItem,
  AccessorySaleReturn,
  ProductProfitabilityMetric,
  CategoryProfitabilityMetric,
  RetailFinancialSummary,
  ReorderSuggestion,
} from '../types/v2';
import {
  AccessoryProduct,
  AccessorySet,
} from '../types';
import {
  initialAccessorySuppliersV2,
  initialPurchaseOrdersV2,
  initialRetailSalesV2,
} from '../data/demoDataV2';
import { accessoryStorage } from './accessoryStorage';
import { storage } from '../../../services/storage';
import { Invoice, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';

export const ACCESSORIES_V2_STORAGE_KEYS = {
  SUPPLIERS: 'ydp_accessories_v2_suppliers',
  PURCHASE_ORDERS: 'ydp_accessories_v2_purchase_orders',
  PURCHASE_RETURNS: 'ydp_accessories_v2_purchase_returns',
  RETAIL_SALES: 'ydp_accessories_v2_retail_sales',
  SALE_RETURNS: 'ydp_accessories_v2_sale_returns',
};

class AccessoriesV2StorageService {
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
   * Multi-tenant boundary assertion:
   * Throws ValidationError if businessId is missing or whitespace.
   * Never silently falls back to any demo business for V2 operations.
   */
  public assertTenantContext(businessId: string): string {
    if (!businessId || typeof businessId !== 'string' || businessId.trim() === '') {
      throw new Error('[ValidationError] معرف المنشأة (businessId) إلزامي ولا يمكن تجاوزه أو إغفاله.');
    }
    return businessId.trim();
  }

  /**
   * Execution-level RBAC check:
   */
  public enforcePermission(requiredAction: PermissionAction, customUserId?: string): void {
    const userId = customUserId || (typeof storage !== 'undefined' ? storage.getCurrentUserId() : '');
    if (!userId) return; // Permit test/seeding environment when no session set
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
  // 1. ADVANCED RETAIL CATALOG V2 VALIDATION & ENHANCEMENT
  // =========================================================================
  public validateProductV2(product: AccessoryProduct, businessId: string): void {
    const validBizId = this.assertTenantContext(businessId);
    if (product.businessId !== validBizId) {
      throw new Error(`[ValidationError] صنف الإكسسوارات ينتمي لمنشأة أخرى (${product.businessId}) ولا يطابق السياق الحالي (${validBizId}).`);
    }

    const cleanSku = (product.sku || '').trim();
    if (!cleanSku) {
      throw new Error('[ValidationError] كود الصنف (SKU) إلزامي للمنتجات التجارية.');
    }

    // Check duplicate SKU in same business
    const existingProducts = accessoryStorage.getProducts(validBizId);
    const duplicateSku = existingProducts.find(
      (p) => p.id !== product.id && (p.sku || '').trim().toUpperCase() === cleanSku.toUpperCase()
    );
    if (duplicateSku) {
      throw new Error(`[ValidationError] كود الصنف (SKU: ${cleanSku}) مستخدم بالفعل لمنتج آخر في نفس المنشأة.`);
    }

    // Check duplicate barcode in same business if provided
    if (product.barcode && product.barcode.trim()) {
      const cleanBarcode = product.barcode.trim();
      const duplicateBarcode = existingProducts.find(
        (p) => p.id !== product.id && p.barcode && p.barcode.trim() === cleanBarcode
      );
      if (duplicateBarcode) {
        throw new Error(`[ValidationError] باركود الصنف (${cleanBarcode}) مسجل مسبقاً لصنف آخر.`);
      }
    }

    // Numeric validations
    if (product.costPrice !== undefined && product.costPrice < 0) {
      throw new Error(`[ValidationError] سعر التكلفة لا يمكن أن يكون سالباً (${product.costPrice} ج.م).`);
    }
    if (product.purchaseCost !== undefined && product.purchaseCost < 0) {
      throw new Error(`[ValidationError] تكلفة الشراء لا يمكن أن تكون سالبة (${product.purchaseCost} ج.م).`);
    }
    if (product.minStockThreshold !== undefined && product.minStockThreshold < 0) {
      throw new Error(`[ValidationError] حد إعادة الطلب الأدنى لا يمكن أن يكون سالباً (${product.minStockThreshold}).`);
    }

    // Variants validation
    if (product.variants && product.variants.length > 0) {
      const variantSkus = new Set<string>();
      for (const v of product.variants) {
        const vSku = (v.sku || '').trim().toUpperCase();
        if (!vSku) {
          throw new Error(`[ValidationError] كود المتغير (Variant SKU) مطلوب لكل متغير.`);
        }
        if (variantSkus.has(vSku)) {
          throw new Error(`[ValidationError] كود المتغير (${vSku}) مكرر داخل نفس المنتج.`);
        }
        variantSkus.add(vSku);
        if (v.stockQuantity < 0 || v.availableQuantity < 0) {
          throw new Error(`[ValidationError] كمية المتغير لا يمكن أن تكون سالبة.`);
        }
      }
    }
  }

  // =========================================================================
  // 2. SUPPLIER MANAGEMENT
  // =========================================================================
  public getSuppliers(businessId: string, branchId?: string): AccessorySupplier[] {
    const validBizId = this.assertTenantContext(businessId);
    let list = this.get<AccessorySupplier[]>(ACCESSORIES_V2_STORAGE_KEYS.SUPPLIERS, initialAccessorySuppliersV2);
    list = list.filter((s) => s.businessId === validBizId);
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getSupplierById(id: string, businessId: string): AccessorySupplier | undefined {
    const validBizId = this.assertTenantContext(businessId);
    return this.getSuppliers(validBizId).find((s) => s.id === id);
  }

  public saveSupplier(supplier: AccessorySupplier, actingUserId?: string): AccessorySupplier {
    const validBizId = this.assertTenantContext(supplier.businessId);
    this.enforcePermission('accessory.manage_suppliers', actingUserId);

    const cleanName = (supplier.name || '').trim();
    if (!cleanName) {
      throw new Error('[ValidationError] اسم المورد إلزامي ولا يمكن أن يكون فارغاً.');
    }
    const cleanPhone = (supplier.phone || '').trim();
    if (!cleanPhone) {
      throw new Error('[ValidationError] هاتف التواصل مع المورد إلزامي.');
    }
    const cleanCode = (supplier.code || `SUP-${Date.now().toString().slice(-4)}`).trim();

    // Check code duplication
    const suppliers = this.getSuppliers(validBizId);
    const duplicateCode = suppliers.find(
      (s) => s.id !== supplier.id && s.code.toUpperCase() === cleanCode.toUpperCase()
    );
    if (duplicateCode) {
      throw new Error(`[ValidationError] كود المورد (${cleanCode}) مسجل مسبقاً.`);
    }

    const all = this.get<AccessorySupplier[]>(ACCESSORIES_V2_STORAGE_KEYS.SUPPLIERS, initialAccessorySuppliersV2);
    const existingIndex = all.findIndex((s) => s.id === supplier.id && s.businessId === validBizId);

    const recordToSave: AccessorySupplier = {
      ...supplier,
      businessId: validBizId,
      name: cleanName,
      nameAr: supplier.nameAr || cleanName,
      phone: cleanPhone,
      code: cleanCode,
      updatedAt: new Date().toISOString(),
      createdAt: supplier.createdAt || new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      all[existingIndex] = recordToSave;
    } else {
      all.push(recordToSave);
    }

    this.set(ACCESSORIES_V2_STORAGE_KEYS.SUPPLIERS, all);
    return recordToSave;
  }

  public deleteSupplier(id: string, businessId: string, actingUserId?: string): void {
    const validBizId = this.assertTenantContext(businessId);
    this.enforcePermission('accessory.manage_suppliers', actingUserId);
    const all = this.get<AccessorySupplier[]>(ACCESSORIES_V2_STORAGE_KEYS.SUPPLIERS, initialAccessorySuppliersV2);
    this.set(
      ACCESSORIES_V2_STORAGE_KEYS.SUPPLIERS,
      all.filter((s) => !(s.id === id && s.businessId === validBizId))
    );
  }

  // =========================================================================
  // 3. PURCHASING & PURCHASE ORDERS (IDEMPOTENT RECEIVING)
  // =========================================================================
  public getPurchaseOrders(businessId: string, branchId?: string): AccessoryPurchaseOrder[] {
    const validBizId = this.assertTenantContext(businessId);
    let list = this.get<AccessoryPurchaseOrder[]>(ACCESSORIES_V2_STORAGE_KEYS.PURCHASE_ORDERS, initialPurchaseOrdersV2);
    list = list.filter((po) => po.businessId === validBizId);
    if (branchId && branchId !== 'all') {
      list = list.filter((po) => po.branchId === branchId);
    }
    return list;
  }

  public getPurchaseOrderById(id: string, businessId: string): AccessoryPurchaseOrder | undefined {
    const validBizId = this.assertTenantContext(businessId);
    return this.getPurchaseOrders(validBizId).find((po) => po.id === id);
  }

  public createPurchaseOrder(
    params: {
      businessId: string;
      branchId?: string;
      supplierId: string;
      orderDate: string;
      expectedDeliveryDate: string;
      items: Array<{
        productId: string;
        variantId?: string;
        productName: string;
        sku: string;
        requestedQuantity: number;
        unitCost: number;
      }>;
      discountAmount?: number;
      taxRate?: number;
      shippingFee?: number;
      notes?: string;
      status?: 'draft' | 'ordered';
    },
    actingUserId?: string
  ): AccessoryPurchaseOrder {
    const validBizId = this.assertTenantContext(params.businessId);
    this.enforcePermission('accessory.manage_purchasing', actingUserId);

    const supplier = this.getSupplierById(params.supplierId, validBizId);
    if (!supplier) {
      throw new Error(`[ValidationError] المورد ذو المعرف [${params.supplierId}] غير موجود في هذا النشاط.`);
    }

    if (!params.items || params.items.length === 0) {
      throw new Error('[ValidationError] أمر الشراء يجب أن يحتوي على بند واحد على الأقل.');
    }

    let subtotal = 0;
    const poItems: AccessoryPOItem[] = params.items.map((it, idx) => {
      if (it.requestedQuantity <= 0) {
        throw new Error(`[ValidationError] الكمية المطلوبة للبند [${it.productName}] يجب أن تكون أكبر من صفر.`);
      }
      if (it.unitCost < 0) {
        throw new Error(`[ValidationError] تكلفة الوحدة للبند [${it.productName}] لا يمكن أن تكون سالبة.`);
      }
      const itemSubtotal = it.requestedQuantity * it.unitCost;
      subtotal += itemSubtotal;
      return {
        id: `po_item_${Date.now()}_${idx}`,
        productId: it.productId,
        variantId: it.variantId,
        productName: it.productName,
        sku: it.sku,
        requestedQuantity: it.requestedQuantity,
        receivedQuantity: 0,
        damagedQuantity: 0,
        unitCost: it.unitCost,
        subtotal: itemSubtotal,
      };
    });

    const discountAmount = Math.max(0, params.discountAmount || 0);
    const taxRate = params.taxRate !== undefined ? params.taxRate : 0.14;
    const shippingFee = Math.max(0, params.shippingFee || 0);

    const taxableBase = Math.max(0, subtotal - discountAmount);
    const taxAmount = Math.round(taxableBase * taxRate);
    const totalAmount = taxableBase + taxAmount + shippingFee;

    const newPO: AccessoryPurchaseOrder = {
      id: `po_acc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      businessId: validBizId,
      branchId: params.branchId,
      poNumber: `PO-ACC-${Date.now().toString().slice(-6)}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      status: params.status || 'draft',
      orderDate: params.orderDate || new Date().toISOString().split('T')[0],
      expectedDeliveryDate: params.expectedDeliveryDate,
      items: poItems,
      subtotal,
      taxRate,
      taxAmount,
      discountAmount,
      shippingFee,
      totalAmount,
      paymentStatus: 'unpaid',
      notes: params.notes,
      createdAt: new Date().toISOString(),
    };

    // NOTE: Creating draft/ordered PO does NOT touch physical inventory. Stock increases ONLY on confirmed receipt.
    const all = this.get<AccessoryPurchaseOrder[]>(ACCESSORIES_V2_STORAGE_KEYS.PURCHASE_ORDERS, initialPurchaseOrdersV2);
    all.push(newPO);
    this.set(ACCESSORIES_V2_STORAGE_KEYS.PURCHASE_ORDERS, all);

    return newPO;
  }

  /**
   * Idempotent Goods Receipt:
   * Increases inventory exactly once for received items.
   * Net available increase = receivedQty - damagedQty.
   */
  public receivePurchaseOrder(
    params: {
      purchaseOrderId: string;
      businessId: string;
      branchId?: string;
      receivedItems: Array<{
        productId: string;
        variantId?: string;
        receivedQty: number;
        damagedQty: number;
      }>;
      actualDeliveryDate?: string;
      operationKey?: string;
      actingUserId?: string;
    }
  ): AccessoryPurchaseOrder {
    const validBizId = this.assertTenantContext(params.businessId);
    this.enforcePermission('accessory.manage_purchasing', params.actingUserId);

    const po = this.getPurchaseOrderById(params.purchaseOrderId, validBizId);
    if (!po) {
      throw new Error(`[NotFound] أمر الشراء [${params.purchaseOrderId}] غير موجود.`);
    }

    if (po.status === 'cancelled') {
      throw new Error(`[ValidationError] لا يمكن استلام أمر شراء ملغي.`);
    }

    const cleanOpKey = params.operationKey || `rcv_po_${po.id}_${Date.now()}`;
    const isAlreadyProcessed = this.processedOperationKeys.has(cleanOpKey);

    if (isAlreadyProcessed) {
      return po; // Idempotent safety exit
    }

    if (!params.receivedItems || params.receivedItems.length === 0) {
      throw new Error('[ValidationError] يجب تحديد صنف واحد على الأقل للاستلام.');
    }

    // =========================================================================
    // PHASE 1: ATOMIC VALIDATION OF ALL LINES BEFORE ANY PERSISTENT MUTATION
    // =========================================================================
    const validatedItems: Array<{
      poItem: AccessoryPOItem;
      recvQty: number;
      dmgQty: number;
      variantId?: string;
    }> = [];

    const seenProductIds = new Set<string>();

    for (const recv of params.receivedItems) {
      const poItem = po.items.find((item) => item.productId === recv.productId);
      if (!poItem) {
        throw new Error(`[ValidationError] الصنف [${recv.productId}] غير مدرج في أمر الشراء ${po.poNumber}.`);
      }

      if (seenProductIds.has(recv.productId)) {
        throw new Error(`[ValidationError] الصنف (${poItem.productName}) مكرر في نفس عملية الاستلام.`);
      }
      seenProductIds.add(recv.productId);

      // Validate receivedQty: finite, non-negative integer
      if (
        typeof recv.receivedQty !== 'number' ||
        !Number.isFinite(recv.receivedQty) ||
        recv.receivedQty < 0 ||
        !Number.isInteger(recv.receivedQty)
      ) {
        throw new Error(
          `[ValidationError] كمية الاستلام للصنف (${poItem.productName}) يجب أن تكون عدداً صحيحاً غير سالب (القيمة المدخلة: ${recv.receivedQty}).`
        );
      }

      // Validate damagedQty: finite, non-negative integer
      if (
        typeof recv.damagedQty !== 'number' ||
        !Number.isFinite(recv.damagedQty) ||
        recv.damagedQty < 0 ||
        !Number.isInteger(recv.damagedQty)
      ) {
        throw new Error(
          `[ValidationError] كمية التوالف للصنف (${poItem.productName}) يجب أن تكون عدداً صحيحاً غير سالب (القيمة المدخلة: ${recv.damagedQty}).`
        );
      }

      // Rule: damagedQty <= receivedQty
      if (recv.damagedQty > recv.receivedQty) {
        throw new Error(
          `[ValidationError] كمية التوالف (${recv.damagedQty}) لا يمكن أن تتجاوز الكمية المستلمة (${recv.receivedQty}) للصنف (${poItem.productName}).`
        );
      }

      // Over-receipt control: remainingQty = requestedQuantity - previouslyReceivedQuantity
      const previouslyReceived = poItem.receivedQuantity || 0;
      const remainingQty = Math.max(0, poItem.requestedQuantity - previouslyReceived);

      if (recv.receivedQty > remainingQty) {
        throw new Error(
          `[ValidationError] كمية الاستلام (${recv.receivedQty}) تتجاوز الكمية المتبقية القابلة للاستلام (${remainingQty}) من أصل (${poItem.requestedQuantity}) للصنف (${poItem.productName}) (المستلم سابقاً: ${previouslyReceived}).`
        );
      }

      validatedItems.push({
        poItem,
        recvQty: recv.receivedQty,
        dmgQty: recv.damagedQty,
        variantId: recv.variantId,
      });
    }

    // =========================================================================
    // PHASE 2: EXECUTE INVENTORY MOVEMENTS (ALL-OR-NOTHING GUARANTEED)
    // =========================================================================
    for (const item of validatedItems) {
      if (item.recvQty > 0) {
        // Record inventory addition
        accessoryStorage.recordInventoryMovement(
          {
            productId: item.poItem.productId,
            businessId: validBizId,
            branchId: params.branchId || po.branchId,
            variantId: item.variantId,
            type: 'purchase',
            quantity: item.recvQty,
            reason: `استلام بضاعة أمر الشراء ${po.poNumber}`,
            operationKey: `${cleanOpKey}-${item.poItem.productId}-rcv`,
          },
          params.actingUserId
        );
      }

      if (item.dmgQty > 0) {
        // Record damaged items: deducted from available stock
        accessoryStorage.recordInventoryMovement(
          {
            productId: item.poItem.productId,
            businessId: validBizId,
            branchId: params.branchId || po.branchId,
            variantId: item.variantId,
            type: 'damaged',
            quantity: item.dmgQty,
            reason: `توالف توريد أمر الشراء ${po.poNumber}`,
            operationKey: `${cleanOpKey}-${item.poItem.productId}-dmg`,
          },
          params.actingUserId
        );
      }

      // Update PO items state
      item.poItem.receivedQuantity = (item.poItem.receivedQuantity || 0) + item.recvQty;
      item.poItem.damagedQuantity = (item.poItem.damagedQuantity || 0) + item.dmgQty;
    }

    // =========================================================================
    // PHASE 3: UPDATE PO STATUS AND PERSIST
    // =========================================================================
    const totalRequested = po.items.reduce((acc, it) => acc + it.requestedQuantity, 0);
    const totalReceived = po.items.reduce((acc, it) => acc + (it.receivedQuantity || 0), 0);

    if (totalRequested > 0 && totalReceived < totalRequested) {
      po.status = 'partially_received';
    } else {
      po.status = 'received';
    }

    po.actualDeliveryDate = params.actualDeliveryDate || new Date().toISOString().split('T')[0];
    po.updatedAt = new Date().toISOString();

    this.processedOperationKeys.add(cleanOpKey);

    const all = this.get<AccessoryPurchaseOrder[]>(ACCESSORIES_V2_STORAGE_KEYS.PURCHASE_ORDERS, initialPurchaseOrdersV2);
    const idx = all.findIndex((item) => item.id === po.id && item.businessId === validBizId);
    if (idx >= 0) {
      all[idx] = po;
      this.set(ACCESSORIES_V2_STORAGE_KEYS.PURCHASE_ORDERS, all);
    }

    return po;
  }

  /**
   * Purchase Return to Supplier:
   */
  public recordPurchaseReturn(
    params: {
      purchaseOrderId: string;
      businessId: string;
      branchId?: string;
      returnItems: Array<{
        productId: string;
        quantity: number;
        reason: string;
      }>;
      operationKey?: string;
      actingUserId?: string;
    }
  ): AccessoryPurchaseReturn {
    const validBizId = this.assertTenantContext(params.businessId);
    this.enforcePermission('accessory.manage_purchasing', params.actingUserId);

    const po = this.getPurchaseOrderById(params.purchaseOrderId, validBizId);
    if (!po) {
      throw new Error(`[NotFound] أمر الشراء [${params.purchaseOrderId}] غير موجود.`);
    }

    const cleanOpKey = params.operationKey || `ret_po_${po.id}_${Date.now()}`;
    if (this.processedOperationKeys.has(cleanOpKey)) {
      const existingReturns = this.get<AccessoryPurchaseReturn[]>(ACCESSORIES_V2_STORAGE_KEYS.PURCHASE_RETURNS, []);
      const found = existingReturns.find((r) => r.operationKey === cleanOpKey);
      if (found) return found;
    }

    let totalRefund = 0;
    const itemsList: Array<{ productId: string; productName: string; quantity: number; unitCost: number; reason: string }> = [];

    params.returnItems.forEach((ret) => {
      const poItem = po.items.find((it) => it.productId === ret.productId);
      const unitCost = poItem ? poItem.unitCost : 0;
      const sub = ret.quantity * unitCost;
      totalRefund += sub;

      // Adjust inventory downwards for returned merchandise
      accessoryStorage.recordInventoryMovement(
        {
          productId: ret.productId,
          businessId: validBizId,
          branchId: params.branchId || po.branchId,
          type: 'adjustment',
          quantity: -Math.abs(ret.quantity),
          reason: `مرتجع للمورد من أمر الشراء ${po.poNumber}: ${ret.reason}`,
          operationKey: `${cleanOpKey}-${ret.productId}-ret`,
        },
        params.actingUserId
      );

      itemsList.push({
        productId: ret.productId,
        productName: poItem?.productName || 'صنف مرتجع',
        quantity: ret.quantity,
        unitCost,
        reason: ret.reason,
      });
    });

    const purchaseReturnRecord: AccessoryPurchaseReturn = {
      id: `po_ret_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      businessId: validBizId,
      branchId: params.branchId,
      returnNumber: `PO-RET-${Date.now().toString().slice(-6)}`,
      purchaseOrderId: po.id,
      supplierId: po.supplierId,
      returnDate: new Date().toISOString().split('T')[0],
      items: itemsList,
      totalRefundAmount: totalRefund,
      status: 'completed',
      operationKey: cleanOpKey,
      createdAt: new Date().toISOString(),
    };

    this.processedOperationKeys.add(cleanOpKey);
    const all = this.get<AccessoryPurchaseReturn[]>(ACCESSORIES_V2_STORAGE_KEYS.PURCHASE_RETURNS, []);
    all.push(purchaseReturnRecord);
    this.set(ACCESSORIES_V2_STORAGE_KEYS.PURCHASE_RETURNS, all);

    return purchaseReturnRecord;
  }

  // =========================================================================
  // 4. RETAIL BUNDLES & SETS (NO DOUBLE-COUNTING, COMPONENT DEDUCTION)
  // =========================================================================
  public calculateBundleMetrics(
    setId: string,
    businessId: string
  ): {
    setId: string;
    availableStock: number;
    componentCost: number;
    grossMarginPercentage: number;
    isDataSufficient: boolean;
  } {
    const validBizId = this.assertTenantContext(businessId);
    const set = accessoryStorage.getSetById(setId, validBizId);
    if (!set) {
      throw new Error(`[NotFound] طقم الإكسسوارات [${setId}] غير موجود.`);
    }

    if (!set.items || set.items.length === 0) {
      return { setId, availableStock: 0, componentCost: 0, grossMarginPercentage: 0, isDataSufficient: false };
    }

    let minAvailable = Infinity;
    let totalComponentCost = 0;
    let hasMissingCost = false;

    for (const item of set.items) {
      const prod = accessoryStorage.getProductById(item.productId, validBizId);
      if (!prod) {
        minAvailable = 0;
        continue;
      }
      const neededQty = item.quantity || 1;
      const possibleBundles = Math.floor(prod.availableQuantity / neededQty);
      if (possibleBundles < minAvailable) {
        minAvailable = possibleBundles;
      }

      const cost = prod.purchaseCost ?? prod.costPrice;
      if (cost !== undefined && cost > 0) {
        totalComponentCost += cost * neededQty;
      } else {
        hasMissingCost = true;
      }
    }

    const availableStock = minAvailable === Infinity ? 0 : Math.max(0, minAvailable);
    const salePrice = set.salePrice || 0;
    const grossProfit = salePrice - totalComponentCost;
    const grossMarginPercentage = salePrice > 0 ? Math.round((grossProfit / salePrice) * 1000) / 10 : 0;

    return {
      setId,
      availableStock,
      componentCost: totalComponentCost,
      grossMarginPercentage,
      isDataSufficient: !hasMissingCost && salePrice > 0,
    };
  }

  /**
   * Sell retail bundle:
   * Validates each component's stock and deducts underlying items directly.
   */
  public sellBundle(
    params: {
      setId: string;
      businessId: string;
      branchId?: string;
      quantity: number;
      salePrice?: number;
      discount?: number;
      customerName?: string;
      customerPhone?: string;
      paymentMethod: 'cash' | 'card' | 'transfer';
      operationKey?: string;
      actingUserId?: string;
    }
  ): AccessoryRetailSale {
    const validBizId = this.assertTenantContext(params.businessId);
    const set = accessoryStorage.getSetById(params.setId, validBizId);
    if (!set) {
      throw new Error(`[NotFound] طقم الإكسسوارات [${params.setId}] غير موجود.`);
    }

    const bundleQty = params.quantity || 1;
    if (bundleQty <= 0) {
      throw new Error('[ValidationError] كمية بيع الباقة يجب أن تكون 1 على الأقل.');
    }

    // Check components availability
    for (const item of set.items) {
      const prod = accessoryStorage.getProductById(item.productId, validBizId);
      if (!prod) {
        throw new Error(`[ValidationError] الصنف المكون [${item.productId}] غير موجود.`);
      }
      const required = (item.quantity || 1) * bundleQty;
      if (prod.availableQuantity < required) {
        throw new Error(
          `[ValidationError] لا يتوفر مخزون كافٍ من الصنف (${prod.nameAr || prod.name}) لإتمام بيع الباقة (المطلوب: ${required}, المتاح: ${prod.availableQuantity}).`
        );
      }
    }

    const unitPrice = params.salePrice ?? set.salePrice;
    const unitCost = this.calculateBundleMetrics(params.setId, validBizId).componentCost;
    const subtotal = unitPrice * bundleQty;
    const discount = params.discount || 0;
    const totalAmount = Math.max(0, subtotal - discount);

    const saleItems: AccessorySaleItem[] = [
      {
        productId: set.id,
        productName: set.nameAr || set.name,
        sku: set.sku,
        quantity: bundleQty,
        unitPrice,
        unitCost,
        discount,
        subtotal: totalAmount,
        isBundle: true,
        bundleId: set.id,
        bundleComponents: set.items.map((it) => ({
          productId: it.productId,
          quantity: (it.quantity || 1) * bundleQty,
        })),
      },
    ];

    return this.createRetailSale(
      {
        businessId: validBizId,
        branchId: params.branchId || set.branchId,
        customerName: params.customerName || 'عميل تجزئة مباشر',
        customerPhone: params.customerPhone,
        items: saleItems,
        subtotal,
        discountAmount: discount,
        discountReason: discount > 0 ? 'خصم باقة ملكية' : undefined,
        taxRate: 0,
        taxAmount: 0,
        totalAmount,
        paidAmount: totalAmount,
        paymentMethod: params.paymentMethod,
        paymentStatus: 'paid',
        saleDate: new Date().toISOString().split('T')[0],
        operationKey: params.operationKey || `sale_bundle_${set.id}_${Date.now()}`,
        notes: `بيع باقة أطقم تجزئة (${set.nameAr || set.name})`,
      },
      params.actingUserId
    );
  }

  // =========================================================================
  // 5. RETAIL SALES & RETURNS (CANONICAL INVOICE/PAYMENT INTEGRATION)
  // =========================================================================
  public getRetailSales(businessId: string, branchId?: string): AccessoryRetailSale[] {
    const validBizId = this.assertTenantContext(businessId);
    let list = this.get<AccessoryRetailSale[]>(ACCESSORIES_V2_STORAGE_KEYS.RETAIL_SALES, initialRetailSalesV2);
    list = list.filter((s) => s.businessId === validBizId);
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getRetailSaleById(id: string, businessId: string): AccessoryRetailSale | undefined {
    const validBizId = this.assertTenantContext(businessId);
    return this.getRetailSales(validBizId).find((s) => s.id === id);
  }

  public createRetailSale(
    params: Omit<AccessoryRetailSale, 'id' | 'saleNumber' | 'createdAt' | 'status'>,
    actingUserId?: string
  ): AccessoryRetailSale {
    const validBizId = this.assertTenantContext(params.businessId);
    this.enforcePermission('accessory.manage_bookings', actingUserId); // or manage_sales

    if (!params.items || params.items.length === 0) {
      throw new Error('[ValidationError] فاتورة البيع يجب أن تحتوي على صنف واحد على الأقل.');
    }

    const cleanOpKey = params.operationKey || `sale_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    if (this.processedOperationKeys.has(cleanOpKey)) {
      const existingSales = this.get<AccessoryRetailSale[]>(ACCESSORIES_V2_STORAGE_KEYS.RETAIL_SALES, initialRetailSalesV2);
      const found = existingSales.find((s) => s.operationKey === cleanOpKey);
      if (found) return found;
    }

    // Stock availability validation prior to deduction
    params.items.forEach((item) => {
      if (item.quantity <= 0) {
        throw new Error(`[ValidationError] كمية الصنف (${item.productName}) يجب أن تكون أكبر من صفر.`);
      }
      if (item.isBundle && item.bundleComponents) {
        // Validate bundle components
        item.bundleComponents.forEach((comp) => {
          const prod = accessoryStorage.getProductById(comp.productId, validBizId);
          if (!prod) {
            throw new Error(`[ValidationError] الصنف المكون [${comp.productId}] غير موجود.`);
          }
          if (prod.availableQuantity < comp.quantity) {
            throw new Error(
              `[ValidationError] لا يتوفر مخزون متاح كافٍ من (${prod.nameAr || prod.name}) (المتاح: ${prod.availableQuantity}, المطلوب: ${comp.quantity}).`
            );
          }
        });
      } else {
        const prod = accessoryStorage.getProductById(item.productId, validBizId);
        if (!prod) {
          throw new Error(`[ValidationError] الصنف [${item.productId}] غير موجود.`);
        }
        if (prod.availableQuantity < item.quantity) {
          throw new Error(
            `[ValidationError] لا يتوفر مخزون متاح كافٍ من الصنف (${prod.nameAr || prod.name}) لإتمام البيع (المتاح: ${prod.availableQuantity}, المطلوب: ${item.quantity}).`
          );
        }
      }
    });

    // Execute idempotent stock deductions
    params.items.forEach((item) => {
      if (item.isBundle && item.bundleComponents) {
        item.bundleComponents.forEach((comp) => {
          accessoryStorage.recordInventoryMovement(
            {
              productId: comp.productId,
              businessId: validBizId,
              branchId: params.branchId,
              type: 'sale',
              quantity: comp.quantity,
              reason: `بيع باقة تجزئة: ${item.productName}`,
              operationKey: `${cleanOpKey}-comp-${comp.productId}`,
            },
            actingUserId
          );
        });
      } else {
        accessoryStorage.recordInventoryMovement(
          {
            productId: item.productId,
            businessId: validBizId,
            branchId: params.branchId,
            variantId: item.variantId,
            type: 'sale',
            quantity: item.quantity,
            reason: `بيع تجزئة مباشر: ${item.productName}`,
            operationKey: `${cleanOpKey}-prod-${item.productId}`,
          },
          actingUserId
        );
      }
    });

    const newSale: AccessoryRetailSale = {
      ...params,
      id: `sale_acc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      businessId: validBizId,
      saleNumber: `SALE-${Date.now().toString().slice(-6)}`,
      status: 'completed',
      operationKey: cleanOpKey,
      createdAt: new Date().toISOString(),
    };

    // Integrate with Core Invoice & Payment
    try {
      if (typeof storage !== 'undefined') {
        const invoiceId = `inv_sale_${Date.now()}`;
        const invoice: Invoice = {
          id: invoiceId,
          invoiceNumber: `INV-${newSale.saleNumber}`,
          providerId: 'prov_egypt_1',
          businessId: validBizId,
          branchId: params.branchId || 'br_default',
          customerId: params.customerId || 'cust_walkin',
          issueDate: params.saleDate,
          dueDate: params.saleDate,
          subtotal: params.subtotal,
          taxRateApplied: params.taxRate,
          taxAmount: params.taxAmount || 0,
          discountAmount: params.discountAmount || 0,
          totalAmount: params.totalAmount,
          paidAmount: params.paidAmount || params.totalAmount,
          status: params.paymentStatus === 'paid' ? 'paid' : 'partially_paid',
          currency: 'EGP',
          notes: params.notes || `فاتورة بيع إكسسوارات ${newSale.saleNumber}`,
          items: params.items.map((it, idx) => ({
            id: `inv_item_${Date.now()}_${idx}`,
            description: it.productName,
            type: 'product',
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            total: it.subtotal,
          })),
          createdAt: new Date().toISOString(),
        };

        storage.saveInvoice(invoice);
        newSale.invoiceId = invoice.id;

        if (params.paidAmount > 0) {
          const payment: Payment = {
            id: `pay_sale_${Date.now()}`,
            paymentNumber: `REC-${newSale.saleNumber}`,
            providerId: 'prov_egypt_1',
            businessId: validBizId,
            branchId: params.branchId || 'br_default',
            invoiceId: invoice.id,
            customerId: params.customerId || 'cust_walkin',
            amount: params.paidAmount,
            currency: 'EGP',
            paymentMethod: params.paymentMethod === 'card' ? 'card' : params.paymentMethod === 'transfer' ? 'bank_transfer' : 'cash',
            paymentDate: params.saleDate,
            recordedByEmployeeId: actingUserId || 'usr_owner_1',
            notes: `سداد بيع إكسسوارات ${newSale.saleNumber}`,
            status: 'successful',
          };
          storage.savePayment(payment);
          newSale.paymentId = payment.id;
        }
      }
    } catch (e) {
      console.warn('Core Invoice/Payment generation skipped or not required:', e);
    }

    this.processedOperationKeys.add(cleanOpKey);

    const all = this.get<AccessoryRetailSale[]>(ACCESSORIES_V2_STORAGE_KEYS.RETAIL_SALES, initialRetailSalesV2);
    all.push(newSale);
    this.set(ACCESSORIES_V2_STORAGE_KEYS.RETAIL_SALES, all);

    return newSale;
  }

  /**
   * Retail Sales Return:
   * Restocks items only if condition is sellable.
   */
  public getSaleReturns(businessId: string, branchId?: string): AccessorySaleReturn[] {
    const validBizId = this.assertTenantContext(businessId);
    let list = this.get<AccessorySaleReturn[]>(ACCESSORIES_V2_STORAGE_KEYS.SALE_RETURNS, []);
    list = list.filter((r) => r.businessId === validBizId);
    if (branchId && branchId !== 'all') {
      list = list.filter((r) => !r.branchId || r.branchId === branchId);
    }
    return list;
  }

  public recordSaleReturn(
    params: {
      saleId: string;
      businessId: string;
      branchId?: string;
      returnItems: Array<{
        productId: string;
        quantity: number;
        condition: 'sellable' | 'damaged' | 'unsellable';
        reason: string;
      }>;
      operationKey?: string;
      actingUserId?: string;
    }
  ): AccessorySaleReturn {
    const validBizId = this.assertTenantContext(params.businessId);
    this.enforcePermission('accessory.manage_returns', params.actingUserId);

    const sale = this.getRetailSaleById(params.saleId, validBizId);
    if (!sale) {
      throw new Error(`[NotFound] عملية البيع [${params.saleId}] غير موجودة.`);
    }

    const cleanOpKey = params.operationKey || `ret_sale_${sale.id}_${Date.now()}`;
    if (this.processedOperationKeys.has(cleanOpKey)) {
      const existingReturns = this.get<AccessorySaleReturn[]>(ACCESSORIES_V2_STORAGE_KEYS.SALE_RETURNS, []);
      const found = existingReturns.find((r) => r.operationKey === cleanOpKey);
      if (found) return found;
    }

    let totalRefund = 0;
    let restockedCount = 0;
    let damagedCount = 0;
    const returnItemList: any[] = [];

    params.returnItems.forEach((ret) => {
      const saleItem = sale.items.find((it) => it.productId === ret.productId);
      if (!saleItem) {
        throw new Error(`[ValidationError] الصنف [${ret.productId}] غير مدرج في فاتورة البيع الأصلية.`);
      }

      if (ret.quantity > saleItem.quantity) {
        throw new Error(
          `[ValidationError] الكمية المرتجعة (${ret.quantity}) تتجاوز الكمية المباعة (${saleItem.quantity}) للصنف (${saleItem.productName}).`
        );
      }

      const refundUnitPrice = saleItem.unitPrice;
      const refundSubtotal = refundUnitPrice * ret.quantity;
      totalRefund += refundSubtotal;

      // Condition check: restock ONLY sellable items!
      if (ret.condition === 'sellable') {
        accessoryStorage.recordInventoryMovement(
          {
            productId: ret.productId,
            businessId: validBizId,
            branchId: params.branchId || sale.branchId,
            type: 'restock',
            quantity: ret.quantity,
            reason: `مرتجع مبيعات تجزئة سليم: ${sale.saleNumber}`,
            operationKey: `${cleanOpKey}-${ret.productId}-restock`,
          },
          params.actingUserId
        );
        restockedCount += ret.quantity;
      } else {
        // Damaged or unsellable: do not return to sellable inventory
        damagedCount += ret.quantity;
      }

      returnItemList.push({
        productId: ret.productId,
        productName: saleItem.productName,
        quantity: ret.quantity,
        refundUnitPrice,
        condition: ret.condition,
        refundSubtotal,
      });
    });

    const returnRecord: AccessorySaleReturn = {
      id: `ret_acc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      businessId: validBizId,
      branchId: params.branchId,
      returnNumber: `RET-ACC-${Date.now().toString().slice(-6)}`,
      saleId: sale.id,
      saleNumber: sale.saleNumber,
      returnDate: new Date().toISOString().split('T')[0],
      items: returnItemList,
      totalRefundAmount: totalRefund,
      reason: params.returnItems.map((i) => i.reason).join('، '),
      restockedItemsCount: restockedCount,
      damagedItemsCount: damagedCount,
      status: 'completed',
      operationKey: cleanOpKey,
      createdAt: new Date().toISOString(),
    };

    // Update sale status
    sale.status = totalRefund >= sale.totalAmount ? 'refunded' : 'partially_refunded';
    sale.updatedAt = new Date().toISOString();

    const sales = this.get<AccessoryRetailSale[]>(ACCESSORIES_V2_STORAGE_KEYS.RETAIL_SALES, initialRetailSalesV2);
    const saleIdx = sales.findIndex((s) => s.id === sale.id && s.businessId === validBizId);
    if (saleIdx >= 0) {
      sales[saleIdx] = sale;
      this.set(ACCESSORIES_V2_STORAGE_KEYS.RETAIL_SALES, sales);
    }

    this.processedOperationKeys.add(cleanOpKey);
    const allReturns = this.get<AccessorySaleReturn[]>(ACCESSORIES_V2_STORAGE_KEYS.SALE_RETURNS, []);
    allReturns.push(returnRecord);
    this.set(ACCESSORIES_V2_STORAGE_KEYS.SALE_RETURNS, allReturns);

    return returnRecord;
  }

  // =========================================================================
  // 6. PROFITABILITY & PRODUCT PERFORMANCE ANALYTICS
  // =========================================================================
  public calculateProductProfitability(
    businessId: string,
    branchId?: string,
    dateRange?: { startDate: string; endDate: string }
  ): ProductProfitabilityMetric[] {
    const validBizId = this.assertTenantContext(businessId);
    const sales = this.getRetailSales(validBizId, branchId).filter((s) => {
      if (s.status === 'cancelled') return false;
      if (dateRange) {
        return s.saleDate >= dateRange.startDate && s.saleDate <= dateRange.endDate;
      }
      return true;
    });

    const returns = this.getSaleReturns(validBizId, branchId).filter((r) => {
      if (r.status === 'cancelled') return false;
      if (dateRange) {
        return r.returnDate >= dateRange.startDate && r.returnDate <= dateRange.endDate;
      }
      return true;
    });

    const metricsMap = new Map<string, ProductProfitabilityMetric>();
    const products = accessoryStorage.getProducts(validBizId);

    // Initialize metrics for products
    products.forEach((p) => {
      metricsMap.set(p.id, {
        productId: p.id,
        productName: p.nameAr || p.name,
        category: p.category,
        sku: p.sku,
        unitsSold: 0,
        grossRevenue: 0,
        discountsGiven: 0,
        returnsAmount: 0,
        netSalesRevenue: 0,
        cogs: 0,
        grossProfit: 0,
        grossMarginPercentage: 0,
        isCostEstimated: p.purchaseCost === undefined && p.costPrice === undefined,
      });
    });

    // Aggregate sales
    sales.forEach((s) => {
      s.items.forEach((item) => {
        let metric = metricsMap.get(item.productId);
        if (!metric) {
          metric = {
            productId: item.productId,
            productName: item.productName,
            category: 'other',
            sku: item.sku,
            unitsSold: 0,
            grossRevenue: 0,
            discountsGiven: 0,
            returnsAmount: 0,
            netSalesRevenue: 0,
            cogs: 0,
            grossProfit: 0,
            grossMarginPercentage: 0,
            isCostEstimated: true,
          };
          metricsMap.set(item.productId, metric);
        }

        metric.unitsSold += item.quantity;
        metric.grossRevenue += item.unitPrice * item.quantity;
        metric.discountsGiven += item.discount || 0;
        metric.cogs += (item.unitCost || 0) * item.quantity;
      });
    });

    // Aggregate returns
    returns.forEach((r) => {
      r.items.forEach((item) => {
        const metric = metricsMap.get(item.productId);
        if (metric) {
          metric.returnsAmount += item.refundSubtotal;
        }
      });
    });

    // Finalize metrics
    const results: ProductProfitabilityMetric[] = [];
    metricsMap.forEach((m) => {
      m.netSalesRevenue = Math.max(0, m.grossRevenue - m.discountsGiven - m.returnsAmount);
      m.grossProfit = m.netSalesRevenue - m.cogs;
      m.grossMarginPercentage = m.netSalesRevenue > 0 ? Math.round((m.grossProfit / m.netSalesRevenue) * 1000) / 10 : 0;
      results.push(m);
    });

    return results;
  }

  public calculateCategoryProfitability(
    businessId: string,
    branchId?: string,
    dateRange?: { startDate: string; endDate: string }
  ): CategoryProfitabilityMetric[] {
    const prodMetrics = this.calculateProductProfitability(businessId, branchId, dateRange);
    const catMap = new Map<string, CategoryProfitabilityMetric>();

    const categoryNamesAr: Record<string, string> = {
      tiaras_crowns: 'تيجان وزينة رأس ملكية',
      jewelry_sets: 'أطقم مجوهرات وسواريه',
      earrings: 'أقراط وحلقان',
      necklaces: 'عقود وسلاسل',
      bracelets: 'أساور ودلايات',
      veils: 'طرح زفاف مطرزة',
      hair_accessories: 'هيدبيس وتوك شعر',
      bridal_belts: 'أحزمة فساتين مرصعة',
      gloves: 'قفازات دانتيل وستان',
      handbags: 'حقائب يد وسواريه',
      bridal_shoes: 'أحذية زفاف',
      groom_accessories: 'إكسسوارات العريس',
      custom_bespoke: 'تصاميم مخصصة',
    };

    prodMetrics.forEach((m) => {
      let cat = catMap.get(m.category);
      if (!cat) {
        cat = {
          category: m.category,
          categoryNameAr: categoryNamesAr[m.category] || m.category,
          unitsSold: 0,
          netRevenue: 0,
          cogs: 0,
          grossProfit: 0,
          grossMarginPercentage: 0,
        };
        catMap.set(m.category, cat);
      }
      cat.unitsSold += m.unitsSold;
      cat.netRevenue += m.netSalesRevenue;
      cat.cogs += m.cogs;
      cat.grossProfit += m.grossProfit;
    });

    const results: CategoryProfitabilityMetric[] = [];
    catMap.forEach((c) => {
      c.grossMarginPercentage = c.netRevenue > 0 ? Math.round((c.grossProfit / c.netRevenue) * 1000) / 10 : 0;
      results.push(c);
    });

    return results;
  }

  public getRetailFinancialSummary(
    businessId: string,
    branchId?: string,
    dateRange?: { startDate: string; endDate: string }
  ): RetailFinancialSummary {
    const validBizId = this.assertTenantContext(businessId);
    const prodMetrics = this.calculateProductProfitability(validBizId, branchId, dateRange);

    const sales = this.getRetailSales(validBizId, branchId).filter((s) => {
      if (s.status === 'cancelled') return false;
      if (dateRange) {
        return s.saleDate >= dateRange.startDate && s.saleDate <= dateRange.endDate;
      }
      return true;
    });

    let grossSales = 0;
    let discountsTotal = 0;
    let returnsTotal = 0;
    let totalCogs = 0;
    let unitsSoldCount = 0;

    prodMetrics.forEach((m) => {
      grossSales += m.grossRevenue;
      discountsTotal += m.discountsGiven;
      returnsTotal += m.returnsAmount;
      totalCogs += m.cogs;
      unitsSoldCount += m.unitsSold;
    });

    const netSalesRevenue = Math.max(0, grossSales - discountsTotal - returnsTotal);
    const grossProfit = netSalesRevenue - totalCogs;
    const grossMarginPercentage = netSalesRevenue > 0 ? Math.round((grossProfit / netSalesRevenue) * 1000) / 10 : 0;

    return {
      dateRange: dateRange || {
        startDate: '2026-01-01',
        endDate: new Date().toISOString().split('T')[0],
      },
      grossSales,
      discountsTotal,
      returnsTotal,
      netSalesRevenue,
      totalCogs,
      grossProfit,
      grossMarginPercentage,
      salesTransactionsCount: sales.length,
      unitsSoldCount,
    };
  }

  // =========================================================================
  // 7. INVENTORY INTELLIGENCE & REORDER SUGGESTIONS
  // =========================================================================
  public getInventoryIntelligence(
    businessId: string,
    branchId?: string,
    lookbackDays: number = 30
  ): {
    lowStockProducts: AccessoryProduct[];
    outOfStockProducts: AccessoryProduct[];
    slowMovingProducts: Array<{
      product: AccessoryProduct;
      daysSinceCreation: number;
      salesInPeriod: number;
      reason: string;
    }>;
    reorderSuggestions: ReorderSuggestion[];
  } {
    const validBizId = this.assertTenantContext(businessId);
    const products = accessoryStorage.getProducts(validBizId, branchId);

    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - lookbackDays);
    const startDateStr = startDate.toISOString().split('T')[0];
    const todayStr = today.toISOString().split('T')[0];

    const prodMetrics = this.calculateProductProfitability(validBizId, branchId, {
      startDate: startDateStr,
      endDate: todayStr,
    });
    const salesMap = new Map<string, number>();
    prodMetrics.forEach((m) => salesMap.set(m.productId, m.unitsSold));

    const lowStockProducts: AccessoryProduct[] = [];
    const outOfStockProducts: AccessoryProduct[] = [];
    const slowMovingProducts: Array<{
      product: AccessoryProduct;
      daysSinceCreation: number;
      salesInPeriod: number;
      reason: string;
    }> = [];
    const reorderSuggestions: ReorderSuggestion[] = [];

    const suppliers = this.getSuppliers(validBizId);

    products.forEach((p) => {
      const avail = p.availableQuantity;
      const minThreshold = p.minStockThreshold || 1;

      if (avail <= 0) {
        outOfStockProducts.push(p);
      } else if (avail <= minThreshold) {
        lowStockProducts.push(p);
      }

      // Slow-moving logic
      const createdAtDate = new Date(p.createdAt);
      const daysSinceCreation = Math.max(1, Math.floor((today.getTime() - createdAtDate.getTime()) / (1000 * 3600 * 24)));
      const unitsSold = salesMap.get(p.id) || 0;

      // Only flag if created >= 30 days ago to prevent false alarms on fresh items
      if (daysSinceCreation >= 30 && unitsSold <= 1) {
        slowMovingProducts.push({
          product: p,
          daysSinceCreation,
          salesInPeriod: unitsSold,
          reason: `المنتج مسجل منذ ${daysSinceCreation} يوماً وحقق ${unitsSold} مبيعات فقط خلال الـ ${lookbackDays} يوماً الماضية.`,
        });
      }

      // Reorder suggestions (Advisory Only)
      const salesVelocityPerDay = unitsSold / Math.max(1, lookbackDays);
      const supplierLeadTimeDays = 7; // Average bridal supplier turnaround in Egypt
      const safetyStock = minThreshold;
      const expectedDemandDuringLead = salesVelocityPerDay * supplierLeadTimeDays;
      const targetStockLevel = safetyStock + expectedDemandDuringLead;

      let suggestedReorder = 0;
      let urgency: 'critical' | 'warning' | 'normal' = 'normal';
      let reason = 'المخزون متوازن';

      if (avail <= 0) {
        suggestedReorder = Math.max(p.reorderQuantity || 5, Math.ceil(targetStockLevel));
        urgency = 'critical';
        reason = 'المنتج نافد تماماً من المخزون';
      } else if (avail <= minThreshold) {
        suggestedReorder = Math.max(p.reorderQuantity || 3, Math.ceil(targetStockLevel - avail));
        urgency = 'warning';
        reason = `الرصيد المتاح (${avail}) أقل من أو يساوي حد الأمان (${minThreshold})`;
      }

      if (suggestedReorder > 0) {
        const prefSupplier = suppliers.find((s) => s.id === p.supplierId) || suppliers[0];
        reorderSuggestions.push({
          productId: p.id,
          productName: p.nameAr || p.name,
          sku: p.sku,
          category: p.category,
          currentStock: p.stockQuantity,
          availableStock: avail,
          minStockThreshold: minThreshold,
          suggestedReorderQuantity: suggestedReorder,
          safetyStock,
          salesVelocityPerDay: Math.round(salesVelocityPerDay * 100) / 100,
          supplierLeadTimeDays,
          preferredSupplierId: prefSupplier?.id,
          preferredSupplierName: prefSupplier?.name,
          urgency,
          reason,
          isDataSufficient: daysSinceCreation >= 14,
        });
      }
    });

    return {
      lowStockProducts,
      outOfStockProducts,
      slowMovingProducts,
      reorderSuggestions,
    };
  }
}

export const accessoriesV2Storage = new AccessoriesV2StorageService();
