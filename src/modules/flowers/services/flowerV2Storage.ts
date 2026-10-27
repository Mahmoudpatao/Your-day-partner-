import { storage } from '../../../services/storage';
import { Booking, Customer, Employee, Invoice, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import {
  FlowerVarietyCategory,
  FlowerArrangementTypeV2,
  FloralDesignStyle,
  FloralSeason,
  FloralMoodboardItem,
  FloralDesignStatus,
  FloralDesignRevision,
  ApprovedDesignSnapshot,
  FlowerArrangementV2,
  WeddingFloralBrief,
  FloralBOMLine,
  FloralArrangementRecipe,
  FlowerInventoryCategory,
  FlowerStockMovementType,
  FlowerInventoryItemV2,
  FlowerStockMovementV2,
  FlowerPOItem,
  FlowerPurchaseOrderV2,
  ProductionStage,
  QCStatus,
  FloralQCChecklist,
  FloralProductionTaskV2,
  FloralDispatchType,
  FloralDispatchStatus,
  FloralDispatchWaybillV2,
  FloralTimelineStepType,
  FloralTimelineItem,
  ReverseFloralTimelineResult,
  FloralArrangementCosting,
  FloralBookingEconomics,
  FloralOperationalAnalyticsV2,
  GroundedFloralRecommendation,
  FloralRadarItem,
  FloralDailyOpsRadarSummary,
  FloralClientApprovalRecord,
} from '../types/v2';
import {
  initialFlowerInventoryV2,
  initialArrangementsV2,
  initialRecipesV2,
  initialWeddingBriefsV2,
  initialApprovedSnapshotsV2,
  initialPurchaseOrdersV2,
  initialProductionTasksV2,
  initialWaybillsV2,
  initialApprovalLedgerV2,
  initialStockMovementsV2,
} from '../data/demoDataV2';
import { flowerStorage } from './flowerStorage';

export class UnauthorizedFlowerOperationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedFlowerOperationError';
  }
}

export const FLOWER_V2_STORAGE_KEYS = {
  ARRANGEMENTS: 'ydp_flower_v2_arrangements',
  BRIEFS: 'ydp_flower_v2_briefs',
  APPROVED_SNAPSHOTS: 'ydp_flower_v2_approved_snapshots',
  RECIPES: 'ydp_flower_v2_recipes',
  INVENTORY: 'ydp_flower_v2_inventory',
  STOCK_MOVEMENTS: 'ydp_flower_v2_stock_movements',
  PURCHASE_ORDERS: 'ydp_flower_v2_purchase_orders',
  PRODUCTION_TASKS: 'ydp_flower_v2_production_tasks',
  WAYBILLS: 'ydp_flower_v2_waybills',
  APPROVAL_LEDGER: 'ydp_flower_v2_approval_ledger',
};

class FlowerV2StorageService {
  private memoryStore: Record<string, string> = {};

  private get<T>(key: string, defaultVal: T): T {
    try {
      if (typeof localStorage !== 'undefined') {
        const item = localStorage.getItem(key);
        if (item) return JSON.parse(item);
      }
      const mem = this.memoryStore[key];
      return mem ? JSON.parse(mem) : defaultVal;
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
   * Throws an UnauthorizedFlowerOperationError if acting user lacks the required permission.
   */
  public verifyFlowerPermission(action: PermissionAction, customUserId?: string): void {
    const userId = customUserId || (typeof storage !== 'undefined' ? storage.getCurrentUserId() : '');
    if (!userId) return; // Allow internal seeding
    const user = storage.getUserById(userId);
    if (user) {
      const allowed = ROLE_PERMISSIONS[user.role] || [];
      if (!allowed.includes(action)) {
        throw new UnauthorizedFlowerOperationError(
          `[RBACPermissionDenied] تم رفض العملية بمستوى الخدمة. الدور (${user.role}) لا يملك الصلاحية (${action}).`
        );
      }
    } else if (customUserId) {
      throw new UnauthorizedFlowerOperationError(
        `[RBACPermissionDenied] تم رفض العملية بمستوى الخدمة. المستخدم (${customUserId}) غير مسجل بالمنظومة.`
      );
    }
  }

  /**
   * Deterministic Tenant Validation
   */
  private assertTenantContext(businessId?: string): string {
    if (!businessId || businessId.trim() === '' || businessId === 'undefined') {
      throw new Error('[TenantContextError] businessId is strictly required for Flowers V2 operations.');
    }
    return businessId.trim();
  }

  private filterByBusinessAndBranch<T extends { businessId: string; branchId?: string }>(
    items: T[],
    businessId: string,
    branchId?: string
  ): T[] {
    const validBizId = this.assertTenantContext(businessId);
    let filtered = items.filter((item) => item.businessId === validBizId);
    if (branchId && branchId !== 'all') {
      filtered = filtered.filter((item) => !item.branchId || item.branchId === branchId);
    }
    return filtered;
  }

  // =============================================================
  // DOMAIN 1: Floral Catalog & Design Studio
  // =============================================================
  public getArrangements(businessId: string, branchId?: string): FlowerArrangementV2[] {
    const list = this.get<FlowerArrangementV2[]>(FLOWER_V2_STORAGE_KEYS.ARRANGEMENTS, initialArrangementsV2);
    return this.filterByBusinessAndBranch(list, businessId, branchId);
  }

  public getArrangementById(id: string, businessId: string): FlowerArrangementV2 | undefined {
    return this.getArrangements(businessId).find((a) => a.id === id);
  }

  public saveArrangement(arrangement: FlowerArrangementV2, actingUserId?: string): void {
    this.assertTenantContext(arrangement.businessId);
    this.verifyFlowerPermission('flower.manage_designs', actingUserId);

    const cleanName = (arrangement.name || '').trim();
    const cleanNameAr = (arrangement.nameAr || '').trim();
    if (!cleanName && !cleanNameAr) {
      throw new Error('[ValidationError] اسم التصميم الزهري مطلوب.');
    }
    arrangement.name = cleanName || cleanNameAr;
    arrangement.nameAr = cleanNameAr || cleanName;

    if (arrangement.basePrice < 0) {
      throw new Error('[ValidationError] سعر التصميم الزهري لا يمكن أن يكون سالباً.');
    }
    if (arrangement.laborFee < 0) {
      throw new Error('[ValidationError] تكلفة المصنعية لا يمكن أن تكون سالبة.');
    }

    const all = this.get<FlowerArrangementV2[]>(FLOWER_V2_STORAGE_KEYS.ARRANGEMENTS, initialArrangementsV2);
    const index = all.findIndex((a) => a.id === arrangement.id);
    if (index >= 0) {
      arrangement.updatedAt = new Date().toISOString();
      all[index] = arrangement;
    } else {
      if (!arrangement.createdAt) arrangement.createdAt = new Date().toISOString();
      all.push(arrangement);
    }
    this.set(FLOWER_V2_STORAGE_KEYS.ARRANGEMENTS, all);
  }

  public deleteArrangement(id: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.verifyFlowerPermission('flower.manage_designs', actingUserId);
    let all = this.get<FlowerArrangementV2[]>(FLOWER_V2_STORAGE_KEYS.ARRANGEMENTS, initialArrangementsV2);
    all = all.filter((a) => !(a.id === id && a.businessId === businessId));
    this.set(FLOWER_V2_STORAGE_KEYS.ARRANGEMENTS, all);
  }

  // =============================================================
  // DOMAIN 2 & Client Approval Ledger: Wedding Floral Briefs
  // =============================================================
  public getBriefs(businessId: string, branchId?: string): WeddingFloralBrief[] {
    const list = this.get<WeddingFloralBrief[]>(FLOWER_V2_STORAGE_KEYS.BRIEFS, initialWeddingBriefsV2);
    return this.filterByBusinessAndBranch(list, businessId, branchId);
  }

  public getBriefById(id: string, businessId: string): WeddingFloralBrief | undefined {
    return this.getBriefs(businessId).find((b) => b.id === id);
  }

  public saveBrief(brief: WeddingFloralBrief, actingUserId?: string): void {
    this.assertTenantContext(brief.businessId);
    this.verifyFlowerPermission('flower.manage_briefs', actingUserId);

    if (!brief.venue || brief.venue.trim() === '') {
      throw new Error('[ValidationError] مكان إقامة الحفل (Venue) مطلوب لمخطط الزهور.');
    }
    if (!brief.weddingDate || brief.weddingDate.trim() === '') {
      throw new Error('[ValidationError] تاريخ الزفاف مطلوب لمخطط الزهور.');
    }

    const all = this.get<WeddingFloralBrief[]>(FLOWER_V2_STORAGE_KEYS.BRIEFS, initialWeddingBriefsV2);
    const index = all.findIndex((b) => b.id === brief.id);
    if (index >= 0) {
      brief.updatedAt = new Date().toISOString();
      all[index] = brief;
    } else {
      if (!brief.createdAt) brief.createdAt = new Date().toISOString();
      all.push(brief);
    }
    this.set(FLOWER_V2_STORAGE_KEYS.BRIEFS, all);
  }

  /**
   * Client Approval Workflow:
   * Transitions a proposed/revised brief into Approved status and creates an IMMUTABLE ApprovedDesignSnapshot.
   * DEF-MU2-03 equivalent: Cancelled brief MUST NOT be approvable!
   */
  public approveFloralDesign(params: {
    briefId: string;
    customerId: string;
    approvedByRef: string;
    businessId: string;
    agreedPrice: number;
    depositAgreed: number;
    notes?: string;
    actingUserId?: string;
  }): ApprovedDesignSnapshot {
    const validBizId = this.assertTenantContext(params.businessId);
    this.verifyFlowerPermission('flower.manage_briefs', params.actingUserId);

    const brief = this.getBriefById(params.briefId, validBizId);
    if (!brief) {
      throw new Error(`[NotFound] لم يتم العثور على مخطط زهور بالمعرف ${params.briefId}`);
    }

    // Strict guard against cancelled briefs
    if (brief.status === 'cancelled') {
      throw new Error('[InvalidStateTransition] لا يمكن اعتماد تصميم أو بريف ملغي (Cancelled Brief).');
    }

    // Deterministic snapshot identity based on brief and its revision (NO Date.now() / Math.random())
    const revision = brief.currentRevision || 1;
    const snapshotId = `SNAP-FLORAL-${brief.id}-REV${revision}`;

    // IDEMPOTENCY: Check if snapshot already exists for this brief & revision
    const snapshots = this.get<ApprovedDesignSnapshot[]>(
      FLOWER_V2_STORAGE_KEYS.APPROVED_SNAPSHOTS,
      initialApprovedSnapshotsV2
    );
    const existingSnapshot = snapshots.find((s) => s.id === snapshotId);
    if (existingSnapshot) {
      return existingSnapshot;
    }

    const snapshot: ApprovedDesignSnapshot = {
      id: snapshotId,
      designId: `des_${brief.id}_rev${revision}`,
      briefId: brief.id,
      bookingId: brief.bookingId,
      customerId: params.customerId || brief.customerId,
      approvedAt: new Date().toISOString(),
      approvedByCustomerRef: params.approvedByRef,
      snapshotVersion: revision,
      arrangementsSnapshot: [
        {
          arrangementId: `fl_arr_${brief.id}`,
          name: 'باقة مسكة وتنسيقات زفاف معتمدة',
          quantity: 1,
          unitPrice: params.agreedPrice,
          total: params.agreedPrice,
          selectedColors: [...(brief.colorPalette || [])],
          flowerVarieties: [...(brief.brideBouquetRequirements?.preferredFlowers || [])],
          bomSummary: ['تم التثبيت النهائي للوصفات والكميات'],
        },
      ],
      totalAgreedPrice: params.agreedPrice,
      depositAgreed: params.depositAgreed,
      materialCostSnapshot: Math.round(params.agreedPrice * 0.4),
      colorPalette: [...(brief.colorPalette || [])],
      notes: params.notes || 'تم اعتماد التصميم نهائياً من قبل العميل ويقفل للتعديل.',
      isLocked: true,
    };

    // Save Snapshot (immutable)
    snapshots.push(Object.freeze({ ...snapshot }));
    this.set(FLOWER_V2_STORAGE_KEYS.APPROVED_SNAPSHOTS, snapshots);

    // Update Brief status
    brief.status = 'approved';
    brief.approvedSnapshotId = snapshotId;
    brief.updatedAt = new Date().toISOString();
    this.saveBrief(brief, params.actingUserId);

    // Record in Client Approval Ledger idempotently
    const ledger = this.get<FloralClientApprovalRecord[]>(
      FLOWER_V2_STORAGE_KEYS.APPROVAL_LEDGER,
      initialApprovalLedgerV2
    );
    const existingLedger = ledger.find((l) => l.approvedSnapshotId === snapshotId);
    if (!existingLedger) {
      ledger.push({
        id: `APPR-${brief.id}-REV${revision}`,
        briefId: brief.id,
        bookingId: brief.bookingId,
        customerId: brief.customerId,
        revisionNumber: revision,
        proposedAt: brief.createdAt,
        status: 'approved',
        clientComments: params.approvedByRef,
        approvedSnapshotId: snapshotId,
        approvedAt: snapshot.approvedAt,
      });
      this.set(FLOWER_V2_STORAGE_KEYS.APPROVAL_LEDGER, ledger);
    }

    return snapshot;
  }

  public saveApprovedSnapshot(snapshot: ApprovedDesignSnapshot, actingUserId?: string): void {
    throw new Error('[ImmutableSnapshotError] لا يمكن تعديل لقطة التصميم المعتمدة؛ اللقطة مقفلة وغير قابلة للتغيير (Immutable).');
  }

  public getApprovedSnapshot(snapshotId: string, businessId: string): ApprovedDesignSnapshot | undefined {
    this.assertTenantContext(businessId);
    const snapshots = this.get<ApprovedDesignSnapshot[]>(
      FLOWER_V2_STORAGE_KEYS.APPROVED_SNAPSHOTS,
      initialApprovedSnapshotsV2
    );
    return snapshots.find((s) => s.id === snapshotId);
  }

  public getApprovalLedger(businessId: string): FloralClientApprovalRecord[] {
    this.assertTenantContext(businessId);
    return this.get<FloralClientApprovalRecord[]>(
      FLOWER_V2_STORAGE_KEYS.APPROVAL_LEDGER,
      initialApprovalLedgerV2
    );
  }

  // =============================================================
  // DOMAIN 3: Floral BOM & Recipe System
  // =============================================================
  public getRecipes(businessId: string, branchId?: string): FloralArrangementRecipe[] {
    const list = this.get<FloralArrangementRecipe[]>(FLOWER_V2_STORAGE_KEYS.RECIPES, initialRecipesV2);
    return this.filterByBusinessAndBranch(list, businessId, branchId);
  }

  public getRecipeByArrangementId(arrangementId: string, businessId: string): FloralArrangementRecipe | undefined {
    return this.getRecipes(businessId).find((r) => r.arrangementId === arrangementId);
  }

  public saveRecipe(recipe: FloralArrangementRecipe, actingUserId?: string): void {
    this.assertTenantContext(recipe.businessId);
    this.verifyFlowerPermission('flower.manage_bom', actingUserId);

    // Compute line calculations accurately
    let totalMaterialCost = 0;
    const computedBomLines: FloralBOMLine[] = (recipe.bomLines || []).map((line) => {
      const wasteAllowance = Math.max(0, line.wasteAllowancePercentage || 0);
      const wasteQty = Number((line.requiredQuantity * (wasteAllowance / 100)).toFixed(2));
      const expectedConsumption = Number((line.requiredQuantity + wasteQty).toFixed(2));
      const estCost = Number((expectedConsumption * line.unitCost).toFixed(2));
      totalMaterialCost += estCost;
      return {
        ...line,
        wasteAllowancePercentage: wasteAllowance,
        wasteQuantity: wasteQty,
        expectedConsumption: expectedConsumption,
        estimatedMaterialCost: estCost,
      };
    });

    recipe.bomLines = computedBomLines;
    recipe.totalMaterialCost = Number(totalMaterialCost.toFixed(2));
    recipe.totalProductionCost = Number(
      (recipe.totalMaterialCost + (recipe.laborCost || 0) + (recipe.overheadCost || 0)).toFixed(2)
    );

    const all = this.get<FloralArrangementRecipe[]>(FLOWER_V2_STORAGE_KEYS.RECIPES, initialRecipesV2);
    const index = all.findIndex((r) => r.id === recipe.id);
    if (index >= 0) {
      recipe.updatedAt = new Date().toISOString();
      all[index] = recipe;
    } else {
      if (!recipe.createdAt) recipe.createdAt = new Date().toISOString();
      all.push(recipe);
    }
    this.set(FLOWER_V2_STORAGE_KEYS.RECIPES, all);
  }

  // =============================================================
  // DOMAIN 4: Flower Inventory & Procurement
  // =============================================================
  public getInventory(businessId: string, branchId?: string): FlowerInventoryItemV2[] {
    const list = this.get<FlowerInventoryItemV2[]>(FLOWER_V2_STORAGE_KEYS.INVENTORY, initialFlowerInventoryV2);
    return this.filterByBusinessAndBranch(list, businessId, branchId);
  }

  public getInventoryItemById(id: string, businessId: string): FlowerInventoryItemV2 | undefined {
    return this.getInventory(businessId).find((i) => i.id === id);
  }

  public saveInventoryItem(item: FlowerInventoryItemV2, actingUserId?: string): void {
    this.assertTenantContext(item.businessId);
    this.verifyFlowerPermission('flower.manage_inventory', actingUserId);

    if (item.quantityOnHand < 0) {
      throw new Error('[ValidationError] كمية المخزون لا يمكن أن تكون سالبة.');
    }
    if (item.purchaseCost < 0 || item.salePrice < 0) {
      throw new Error('[ValidationError] أسعار التكلفة أو البيع لا يمكن أن تكون سالبة.');
    }

    item.availableQuantity = Math.max(0, item.quantityOnHand - (item.reservedQuantity || 0));

    const all = this.get<FlowerInventoryItemV2[]>(FLOWER_V2_STORAGE_KEYS.INVENTORY, initialFlowerInventoryV2);
    const index = all.findIndex((i) => i.id === item.id);
    if (index >= 0) {
      item.updatedAt = new Date().toISOString();
      all[index] = item;
    } else {
      if (!item.createdAt) item.createdAt = new Date().toISOString();
      all.push(item);
    }
    this.set(FLOWER_V2_STORAGE_KEYS.INVENTORY, all);
  }

  /**
   * Deterministic Stock Movement Recording with:
   * 1. Stable idempotency based on referenceId.
   * 2. Over-consumption rejection (throws [InsufficientStockError] and preserves stock untouched).
   */
  public recordStockMovement(params: {
    businessId: string;
    branchId: string;
    inventoryItemId: string;
    movementType: FlowerStockMovementType;
    quantityChanged: number;
    reason: string;
    referenceId: string;
    bookingId?: string;
    productionId?: string;
    purchaseOrderId?: string;
    actingUserId?: string;
  }): FlowerStockMovementV2 {
    const validBizId = this.assertTenantContext(params.businessId);
    this.verifyFlowerPermission('flower.manage_inventory', params.actingUserId);

    // Explicit validation of referenceId (DEF-FL2-03)
    if (!params.referenceId || typeof params.referenceId !== 'string' || params.referenceId.trim() === '') {
      throw new Error('[ValidationError] مرجع حركة المخزون (referenceId) إلزامي ولا يمكن أن يكون فارغاً أو مسافات فقط لضمان الإديمبوتنسي ومنع الحركات المكررة.');
    }
    const cleanRef = params.referenceId.trim();

    const movements = this.get<FlowerStockMovementV2[]>(
      FLOWER_V2_STORAGE_KEYS.STOCK_MOVEMENTS,
      initialStockMovementsV2
    );

    // IDEMPOTENCY CHECK: If referenceId already processed for this item, return existing movement without mutating
    const existing = movements.find(
      (m) =>
        m.businessId === validBizId &&
        m.inventoryItemId === params.inventoryItemId &&
        m.referenceId === cleanRef
    );
    if (existing) {
      return existing;
    }

    const item = this.getInventoryItemById(params.inventoryItemId, validBizId);
    if (!item) {
      throw new Error(`[NotFound] لم يتم العثور على صنف المخزون بالمعرف ${params.inventoryItemId}`);
    }

    // OVER-CONSUMPTION REJECTION: When quantityChanged < 0 and absolute value exceeds available stock
    if (params.quantityChanged < 0 && Math.abs(params.quantityChanged) > item.availableQuantity) {
      throw new Error(
        `[InsufficientStockError] الرصيد المتاح (${item.availableQuantity} ${item.unit}) غير كافٍ لاستهلاك (${Math.abs(
          params.quantityChanged
        )} ${item.unit}).`
      );
    }

    const beforeQty = item.quantityOnHand;
    let afterQty = beforeQty;

    if (params.movementType === 'reservation') {
      item.reservedQuantity = (item.reservedQuantity || 0) + Math.abs(params.quantityChanged);
      item.availableQuantity = Math.max(0, item.quantityOnHand - item.reservedQuantity);
    } else if (params.movementType === 'release_reservation') {
      item.reservedQuantity = Math.max(0, (item.reservedQuantity || 0) - Math.abs(params.quantityChanged));
      item.availableQuantity = Math.max(0, item.quantityOnHand - item.reservedQuantity);
    } else {
      afterQty = beforeQty + params.quantityChanged;
      item.quantityOnHand = afterQty;
      item.availableQuantity = Math.max(0, item.quantityOnHand - (item.reservedQuantity || 0));
    }

    const movement: FlowerStockMovementV2 = {
      id: `MOV-${validBizId}-${params.inventoryItemId}-${cleanRef}`,
      businessId: validBizId,
      branchId: params.branchId,
      inventoryItemId: params.inventoryItemId,
      movementType: params.movementType,
      quantityChanged: params.quantityChanged,
      quantityBefore: beforeQty,
      quantityAfter: afterQty,
      reason: params.reason,
      referenceId: cleanRef,
      bookingId: params.bookingId,
      productionId: params.productionId,
      purchaseOrderId: params.purchaseOrderId,
      recordedByEmployeeId: params.actingUserId || 'usr_owner_1',
      timestamp: new Date().toISOString(),
    };

    movements.push(movement);
    this.set(FLOWER_V2_STORAGE_KEYS.STOCK_MOVEMENTS, movements);
    this.saveInventoryItem(item, params.actingUserId);

    return movement;
  }

  public getStockMovements(businessId: string, branchId?: string): FlowerStockMovementV2[] {
    const list = this.get<FlowerStockMovementV2[]>(FLOWER_V2_STORAGE_KEYS.STOCK_MOVEMENTS, initialStockMovementsV2);
    return this.filterByBusinessAndBranch(list, businessId, branchId);
  }

  // Procurement (Purchase Orders)
  public getPurchaseOrders(businessId: string, branchId?: string): FlowerPurchaseOrderV2[] {
    const list = this.get<FlowerPurchaseOrderV2[]>(FLOWER_V2_STORAGE_KEYS.PURCHASE_ORDERS, initialPurchaseOrdersV2);
    return this.filterByBusinessAndBranch(list, businessId, branchId);
  }

  public getPurchaseOrderById(id: string, businessId: string): FlowerPurchaseOrderV2 | undefined {
    return this.getPurchaseOrders(businessId).find((po) => po.id === id);
  }

  public savePurchaseOrder(po: FlowerPurchaseOrderV2, actingUserId?: string): void {
    this.assertTenantContext(po.businessId);
    this.verifyFlowerPermission('flower.manage_procurement', actingUserId);

    const all = this.get<FlowerPurchaseOrderV2[]>(FLOWER_V2_STORAGE_KEYS.PURCHASE_ORDERS, initialPurchaseOrdersV2);
    const index = all.findIndex((p) => p.id === po.id);
    if (index >= 0) {
      po.updatedAt = new Date().toISOString();
      all[index] = po;
    } else {
      if (!po.createdAt) po.createdAt = new Date().toISOString();
      all.push(po);
    }
    this.set(FLOWER_V2_STORAGE_KEYS.PURCHASE_ORDERS, all);
  }

  public receivePurchaseOrder(params: {
    poId: string;
    receivedItems: Array<{ inventoryItemId: string; receivedQty: number; damagedQty: number }>;
    referenceId: string;
    businessId: string;
    coldChainVerified: boolean;
    actingUserId?: string;
  }): FlowerPurchaseOrderV2 {
    const validBizId = this.assertTenantContext(params.businessId);
    this.verifyFlowerPermission('flower.manage_procurement', params.actingUserId);

    if (!params.referenceId || typeof params.referenceId !== 'string' || params.referenceId.trim() === '') {
      throw new Error('[ValidationError] مرجع استلام أمر الشراء (referenceId) إلزامي ولا يمكن أن يكون فارغاً.');
    }
    const cleanRef = params.referenceId.trim();

    const po = this.getPurchaseOrderById(params.poId, validBizId);
    if (!po) {
      throw new Error(`[NotFound] أمر الشراء ${params.poId} غير موجود.`);
    }

    // Pre-validate all received items before mutating ledger (DEF-FL2-01)
    params.receivedItems.forEach((recv) => {
      if (recv.receivedQty < 0) {
        throw new Error('[ValidationError] الكمية المستلمة لا يمكن أن تكون سالبة.');
      }
      if (recv.damagedQty < 0) {
        throw new Error('[ValidationError] كمية التوالف لا يمكن أن تكون سالبة.');
      }
      if (recv.damagedQty > recv.receivedQty) {
        throw new Error('[ValidationError] كمية التوالف لا يمكن أن تتجاوز الكمية المستلمة.');
      }
    });

    const existingMovements = this.getStockMovements(validBizId);
    const isAlreadyProcessed =
      params.receivedItems.length > 0 &&
      params.receivedItems.every((recv) =>
        existingMovements.some((m) => m.referenceId === `${cleanRef}-${recv.inventoryItemId}-rcv`)
      );

    // Preferred Ledger Model (DEF-FL2-01):
    // 1. Purchase movement: +gross received (recv.receivedQty)
    // 2. Damage movement: -damaged (recv.damagedQty)
    // Resulting available increase = receivedQty - damagedQty (No double-deduction)
    params.receivedItems.forEach((recv) => {
      if (recv.receivedQty > 0) {
        this.recordStockMovement({
          businessId: validBizId,
          branchId: po.branchId,
          inventoryItemId: recv.inventoryItemId,
          movementType: 'purchase',
          quantityChanged: recv.receivedQty,
          reason: `استلام بضاعة أمر الشراء ${po.poNumber}`,
          referenceId: `${cleanRef}-${recv.inventoryItemId}-rcv`,
          purchaseOrderId: po.id,
          actingUserId: params.actingUserId,
        });
      }

      if (recv.damagedQty > 0) {
        this.recordStockMovement({
          businessId: validBizId,
          branchId: po.branchId,
          inventoryItemId: recv.inventoryItemId,
          movementType: 'damage',
          quantityChanged: -recv.damagedQty,
          reason: `توالف أثناء الشحن والتوريد في أمر الشراء ${po.poNumber}`,
          referenceId: `${cleanRef}-${recv.inventoryItemId}-dmg`,
          purchaseOrderId: po.id,
          actingUserId: params.actingUserId,
        });
      }

      // Update PO items state idempotently
      if (!isAlreadyProcessed && po.items) {
        const poItem = po.items.find(
          (item: any) => item.inventoryItemId === recv.inventoryItemId || item.itemId === recv.inventoryItemId
        );
        if (poItem) {
          poItem.receivedQuantity = (poItem.receivedQuantity || 0) + recv.receivedQty;
          poItem.damagedQuantity = (poItem.damagedQuantity || 0) + recv.damagedQty;
        }
      }
    });

    // PO Status update: partial vs complete receiving
    const totalRequested = (po.items || []).reduce(
      (acc: number, it: any) => acc + (it.requestedQuantity || it.orderedQuantity || 0),
      0
    );
    const totalReceived = (po.items || []).reduce(
      (acc: number, it: any) => acc + (it.receivedQuantity || 0),
      0
    );

    if (totalRequested > 0 && totalReceived < totalRequested) {
      po.status = 'partially_received';
    } else {
      po.status = 'received';
    }

    po.coldChainVerified = params.coldChainVerified;
    po.actualDeliveryDate = new Date().toISOString().split('T')[0];
    this.savePurchaseOrder(po, params.actingUserId);

    return po;
  }

  // =============================================================
  // DOMAIN 5: Production & Workshop Operations
  // =============================================================
  public getProductionTasks(businessId: string, branchId?: string): FloralProductionTaskV2[] {
    const list = this.get<FloralProductionTaskV2[]>(FLOWER_V2_STORAGE_KEYS.PRODUCTION_TASKS, initialProductionTasksV2);
    return this.filterByBusinessAndBranch(list, businessId, branchId);
  }

  public getProductionTaskById(id: string, businessId: string): FloralProductionTaskV2 | undefined {
    return this.getProductionTasks(businessId).find((t) => t.id === id);
  }

  public saveProductionTask(task: FloralProductionTaskV2, actingUserId?: string): void {
    this.assertTenantContext(task.businessId);
    this.verifyFlowerPermission('flower.manage_production', actingUserId);

    const all = this.get<FloralProductionTaskV2[]>(FLOWER_V2_STORAGE_KEYS.PRODUCTION_TASKS, initialProductionTasksV2);
    const index = all.findIndex((t) => t.id === task.id);
    if (index >= 0) {
      task.updatedAt = new Date().toISOString();
      all[index] = task;
    } else {
      if (!task.createdAt) task.createdAt = new Date().toISOString();
      all.push(task);
    }
    this.set(FLOWER_V2_STORAGE_KEYS.PRODUCTION_TASKS, all);
  }

  public completeQCInspection(params: {
    taskId: string;
    checklist: FloralQCChecklist;
    qcStatus: QCStatus;
    notes?: string;
    businessId: string;
    actingUserId?: string;
  }): FloralProductionTaskV2 {
    const validBizId = this.assertTenantContext(params.businessId);
    this.verifyFlowerPermission('flower.manage_production', params.actingUserId);

    const task = this.getProductionTaskById(params.taskId, validBizId);
    if (!task) {
      throw new Error(`[NotFound] مهمة الإنتاج ${params.taskId} غير موجودة.`);
    }

    task.qcChecklist = params.checklist;
    task.qcStatus = params.qcStatus;
    task.qcNotes = params.notes;
    task.qcInspectorEmployeeId = params.actingUserId || 'usr_owner_1';

    if (params.qcStatus === 'passed') {
      task.status = 'ready_for_dispatch';
    } else if (params.qcStatus === 'rework_required') {
      task.status = 'rework';
    }

    this.saveProductionTask(task, params.actingUserId);
    return task;
  }

  // =============================================================
  // DOMAIN 6: Delivery / Setup / Event Operations & Conflict Detection
  // =============================================================
  public getWaybills(businessId: string, branchId?: string): FloralDispatchWaybillV2[] {
    const list = this.get<FloralDispatchWaybillV2[]>(FLOWER_V2_STORAGE_KEYS.WAYBILLS, initialWaybillsV2);
    return this.filterByBusinessAndBranch(list, businessId, branchId);
  }

  public getWaybillById(id: string, businessId: string): FloralDispatchWaybillV2 | undefined {
    return this.getWaybills(businessId).find((w) => w.id === id);
  }

  public saveWaybill(waybill: FloralDispatchWaybillV2, actingUserId?: string): void {
    this.assertTenantContext(waybill.businessId);
    this.verifyFlowerPermission('flower.manage_dispatch', actingUserId);

    const all = this.get<FloralDispatchWaybillV2[]>(FLOWER_V2_STORAGE_KEYS.WAYBILLS, initialWaybillsV2);
    const index = all.findIndex((w) => w.id === waybill.id);
    if (index >= 0) {
      waybill.updatedAt = new Date().toISOString();
      all[index] = waybill;
    } else {
      if (!waybill.createdAt) waybill.createdAt = new Date().toISOString();
      all.push(waybill);
    }
    this.set(FLOWER_V2_STORAGE_KEYS.WAYBILLS, all);
  }

  public confirmDispatchArrival(params: {
    waybillId: string;
    businessId: string;
    method: 'gps' | 'manual';
    coordinates?: { latitude: number; longitude: number };
    actingUserId?: string;
  }): FloralDispatchWaybillV2 {
    const validBizId = this.assertTenantContext(params.businessId);
    this.verifyFlowerPermission('flower.manage_dispatch', params.actingUserId);

    const waybill = this.getWaybillById(params.waybillId, validBizId);
    if (!waybill) {
      throw new Error(`[NotFound] بوليصة الشحن والتوصيل ${params.waybillId} غير موجودة.`);
    }

    waybill.actualArrivalTime = new Date().toISOString().replace('T', ' ').substring(0, 16);
    waybill.arrivalVerificationMethod = params.method;
    if (params.coordinates) {
      waybill.arrivalLatitude = params.coordinates.latitude;
      waybill.arrivalLongitude = params.coordinates.longitude;
    }
    waybill.status = 'arrived';
    this.saveWaybill(waybill, params.actingUserId);

    return waybill;
  }

  /**
   * Conflict Detection Engine using Half-Open Intervals [start, end)
   * Prevents double-booking staff, drivers, or vehicles across overlapping dispatches or setup windows.
   */
  public checkDispatchConflict(params: {
    businessId: string;
    branchId: string;
    date: string;
    departureTime: string; // HH:MM or YYYY-MM-DD HH:MM
    returnTime: string;    // HH:MM or YYYY-MM-DD HH:MM
    assignedEmployeeIds: string[];
    vehicleReference?: string;
    excludeWaybillId?: string; // Self-exclusion on edit
  }): { hasConflict: boolean; conflicts: string[] } {
    const validBizId = this.assertTenantContext(params.businessId);
    const allWaybills = this.getWaybills(validBizId, params.branchId);
    const conflicts: string[] = [];

    const parseTimeToMinutes = (t: string): number => {
      const parts = t.split(' ')[1] ? t.split(' ')[1].split(':') : t.split(':');
      return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    };

    const newStart = parseTimeToMinutes(params.departureTime);
    let newEnd = parseTimeToMinutes(params.returnTime);
    if (newEnd <= newStart) newEnd += 1440; // Cross-midnight extension

    for (const w of allWaybills) {
      if (params.excludeWaybillId && w.id === params.excludeWaybillId) continue;
      if (w.status === 'cancelled' || w.status === 'completed') continue;

      const wDate = w.departureTime.split(' ')[0] || params.date;
      if (wDate !== params.date) continue;

      const existStart = parseTimeToMinutes(w.departureTime);
      let existEnd = parseTimeToMinutes(w.returnTime || w.setupCompletedTime || w.departureTime);
      if (existEnd <= existStart) existEnd += 1440;

      // Half-open interval conflict check: [start, end)
      const overlaps = Math.max(newStart, existStart) < Math.min(newEnd, existEnd);
      if (overlaps) {
        // Check Employee collision
        const sharedEmployees = (w.assignedCrewEmployeeIds || []).filter((empId) =>
          params.assignedEmployeeIds.includes(empId)
        );
        if (w.assignedTeamLeadEmployeeId && params.assignedEmployeeIds.includes(w.assignedTeamLeadEmployeeId)) {
          sharedEmployees.push(w.assignedTeamLeadEmployeeId);
        }
        if (sharedEmployees.length > 0) {
          conflicts.push(
            `تعارض في جدول فريق العمل: الموظف (${sharedEmployees.join(', ')}) مسند بالفعل في البوليصة #${w.waybillNumber} خلال الفترة [${w.departureTime} إلى ${w.returnTime || w.setupCompletedTime}]`
          );
        }

        // Check Vehicle collision
        if (
          params.vehicleReference &&
          w.vehicleReference &&
          params.vehicleReference.trim().toLowerCase() === w.vehicleReference.trim().toLowerCase()
        ) {
          conflicts.push(
            `تعارض في مركبة النقل: المركبة (${params.vehicleReference}) محجوزة بالفعل في البوليصة #${w.waybillNumber}`
          );
        }
      }
    }

    return {
      hasConflict: conflicts.length > 0,
      conflicts,
    };
  }

  // =============================================================
  // DOMAIN 7: Wedding Floral Timeline (Reverse Timeline Engine)
  // =============================================================
  public generateReverseTimeline(params: {
    eventTargetReadyTime: string; // e.g. "20:00"
    eventDate: string;
    totalArrangementsCount: number;
    venueSetupHours: number;
    travelMinutes: number;
    loadingMinutes?: number;
    bufferMinutes?: number;
  }): ReverseFloralTimelineResult {
    const parseMins = (hhmm: string): number => {
      const [h, m] = hhmm.split(':').map((x) => parseInt(x, 10));
      return h * 60 + m;
    };

    const formatMins = (totalMins: number): string => {
      let norm = totalMins % 1440;
      if (norm < 0) norm += 1440;
      const h = Math.floor(norm / 60);
      const m = norm % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    };

    const targetReadyMins = parseMins(params.eventTargetReadyTime);
    const loading = params.loadingMinutes || 45;
    const travel = params.travelMinutes || 45;
    const venueSetupMins = Math.round(params.venueSetupHours * 60) || 150;
    const buffer = params.bufferMinutes || 30;

    // Production calculation: base 60 mins + 15 mins per arrangement
    const productionMins = Math.max(120, 60 + params.totalArrangementsCount * 15);

    const steps: FloralTimelineItem[] = [];
    let currentEnd = targetReadyMins;

    // 1. Final Inspection & Handover
    const inspectStart = currentEnd - buffer;
    steps.push({
      stepId: 'step_inspect',
      title: 'Final Quality Check & Venue Handover',
      titleAr: 'الفحص النهائي للزهور وتسليم القاعة للمنسق',
      stepType: 'final_inspection',
      calculatedStartTime: formatMins(inspectStart),
      calculatedEndTime: formatMins(currentEnd),
      startMinutesFromMidnight: inspectStart,
      endMinutesFromMidnight: currentEnd,
      durationMinutes: buffer,
      bufferMinutes: 0,
      assignedTeam: 'قائد فريق التركيب',
      location: 'قاعة الحفل',
      isCriticalPath: true,
      hasConflict: false,
    });
    currentEnd = inspectStart;

    // 2. Stage & Arch Installation
    const stageDuration = Math.round(venueSetupMins * 0.45);
    const stageStart = currentEnd - stageDuration;
    steps.push({
      stepId: 'step_stage',
      title: 'Stage Arch & Backdrop Setup',
      titleAr: 'تركيب وتثبيت كوشة العروسين وقوس الزهور الرئيسي',
      stepType: 'stage_setup',
      calculatedStartTime: formatMins(stageStart),
      calculatedEndTime: formatMins(currentEnd),
      startMinutesFromMidnight: stageStart,
      endMinutesFromMidnight: currentEnd,
      durationMinutes: stageDuration,
      bufferMinutes: 15,
      assignedTeam: 'فريق الهياكل والتركيب الخارجي',
      location: 'منطقة الكوشة',
      isCriticalPath: true,
      hasConflict: false,
    });
    currentEnd = stageStart;

    // 3. Table Centerpieces & Entrance Setup
    const tablesDuration = Math.round(venueSetupMins * 0.55);
    const tablesStart = currentEnd - tablesDuration;
    steps.push({
      stepId: 'step_tables',
      title: 'Guest Tables & Entrance Arch Decor',
      titleAr: 'توزيع سنتربيس طاولات المعازيم وقوس الاستقبال',
      stepType: 'tables_setup',
      calculatedStartTime: formatMins(tablesStart),
      calculatedEndTime: formatMins(currentEnd),
      startMinutesFromMidnight: tablesStart,
      endMinutesFromMidnight: currentEnd,
      durationMinutes: tablesDuration,
      bufferMinutes: 15,
      assignedTeam: 'طاقم التنسيق والتوزيع',
      location: 'طاولات القاعة والمدخل',
      isCriticalPath: true,
      hasConflict: false,
    });
    currentEnd = tablesStart;

    // 4. Transit to Venue
    const transitStart = currentEnd - travel;
    steps.push({
      stepId: 'step_transit',
      title: 'Refrigerated Transit to Venue',
      titleAr: 'النقل المبرد إلى مكان الحفل',
      stepType: 'transit',
      calculatedStartTime: formatMins(transitStart),
      calculatedEndTime: formatMins(currentEnd),
      startMinutesFromMidnight: transitStart,
      endMinutesFromMidnight: currentEnd,
      durationMinutes: travel,
      bufferMinutes: 15,
      assignedTeam: 'سائق الفان المبرد',
      location: 'طريق المرور',
      isCriticalPath: true,
      hasConflict: false,
    });
    currentEnd = transitStart;

    // 5. Loading Arrangements onto Vehicle
    const loadStart = currentEnd - loading;
    steps.push({
      stepId: 'step_loading',
      title: 'Vehicle Loading & Secure Packaging',
      titleAr: 'تحميل المسكات وتنسيقات القاعة وتثبيتها بالفان',
      stepType: 'loading',
      calculatedStartTime: formatMins(loadStart),
      calculatedEndTime: formatMins(currentEnd),
      startMinutesFromMidnight: loadStart,
      endMinutesFromMidnight: currentEnd,
      durationMinutes: loading,
      bufferMinutes: 10,
      assignedTeam: 'فريق الورشة واللوجستيات',
      location: 'مقر استوديو الزهور',
      isCriticalPath: true,
      hasConflict: false,
    });
    currentEnd = loadStart;

    // 6. Production & Flower Hydration in Workshop
    const prodStart = currentEnd - productionMins;
    steps.push({
      stepId: 'step_prod',
      title: 'Workshop Floral Arrangement & Hydration',
      titleAr: 'قص وسقاية وتنسيق الزهور بالورشة المركزية',
      stepType: 'production_start',
      calculatedStartTime: formatMins(prodStart),
      calculatedEndTime: formatMins(currentEnd),
      startMinutesFromMidnight: prodStart,
      endMinutesFromMidnight: currentEnd,
      durationMinutes: productionMins,
      bufferMinutes: 30,
      assignedTeam: 'طاقم خبراء التنسيق الزهري',
      location: 'ورشة التنسيق وغرفة التبريد',
      isCriticalPath: true,
      hasConflict: false,
    });

    const totalLeadTime = targetReadyMins - prodStart;
    const warnings: string[] = [];
    if (prodStart < 360) {
      warnings.push('بدء الإنتاج يتطلب عملاً في ساعات الصباح الباكر جداً قبل الساعة 06:00 صباحاً.');
    }

    return {
      eventTargetReadyTime: params.eventTargetReadyTime,
      eventDate: params.eventDate,
      steps: steps.reverse(),
      totalLeadTimeMinutes: totalLeadTime,
      earliestProductionStartTime: formatMins(prodStart),
      criticalPathWarnings: warnings,
      hasScheduleCollision: false,
    };
  }

  // =============================================================
  // DOMAIN 8 & 9: Floral Finance, Unit Economics & Operational Analytics
  // =============================================================
  public calculateFloralArrangementCosting(arrangementId: string, businessId: string): FloralArrangementCosting {
    const validBizId = this.assertTenantContext(businessId);
    const arr = this.getArrangementById(arrangementId, validBizId);
    const recipe = this.getRecipeByArrangementId(arrangementId, validBizId);

    const name = arr ? arr.nameAr || arr.name : 'تنسيق زهور';
    const retailPrice = arr ? arr.basePrice : 2500;
    const materialCost = recipe ? recipe.totalMaterialCost : arr?.estimatedMaterialCost || 950;
    const wasteCost = Math.round(materialCost * 0.1);
    const laborCost = arr ? arr.laborFee : 350;
    const deliverySetupCost = 250;
    const overhead = recipe ? recipe.overheadCost : 100;

    const totalDirectCost = materialCost + wasteCost + laborCost + deliverySetupCost + overhead;
    const contributionMargin = retailPrice - totalDirectCost;
    const marginPercentage = retailPrice > 0 ? Number(((contributionMargin / retailPrice) * 100).toFixed(1)) : 0;

    return {
      arrangementId,
      name,
      retailPrice,
      materialCost,
      wasteCost,
      laborCost,
      deliverySetupCost,
      attributableOperationalCost: overhead,
      totalDirectCost,
      contributionMargin,
      marginPercentage,
    };
  }

  /**
   * Date-Aware Operational Analytics Engine:
   * DEF-MU2-01 FIX: Cancelled bookings MUST NOT pollute financial totals (totalInvoiced, recognizedRevenue, direct costs).
   * They only count towards cancellation metrics.
   * Deposits held are unearned liabilities, not recognized revenue until confirmed/completed.
   */
  public calculateOperationalAnalytics(
    businessId: string,
    branchId?: string,
    startDate?: string,
    endDate?: string
  ): FloralOperationalAnalyticsV2 {
    const validBizId = this.assertTenantContext(businessId);
    const coreBookings = storage.getBookings(validBizId, branchId);
    const arrangements = this.getArrangements(validBizId, branchId);
    const waybills = this.getWaybills(validBizId, branchId);
    const pos = this.getPurchaseOrders(validBizId, branchId);

    let filteredBookings = coreBookings;
    if (startDate) {
      filteredBookings = filteredBookings.filter((b) => b.eventDate >= startDate);
    }
    if (endDate) {
      filteredBookings = filteredBookings.filter((b) => b.eventDate <= endDate);
    }

    if (filteredBookings.length === 0) {
      return {
        businessId: validBizId,
        branchId: branchId || 'all',
        startDate: startDate || '',
        endDate: endDate || '',
        totalBookings: 0,
        activeBookingsCount: 0,
        cancelledBookingsCount: 0,
        cancellationRate: 0,
        totalInvoiced: 0,
        recognizedRevenue: 0,
        averageBookingValue: 0,
        totalMaterialCost: 0,
        totalWasteCost: 0,
        wastePercentage: 0,
        totalLaborCost: 0,
        totalLogisticsCost: 0,
        totalDirectCosts: 0,
        netContributionMargin: 0,
        marginPercentage: 0,
        mostProfitableArrangements: [],
        supplierPerformance: [],
        productionEfficiencyRate: 0,
        onTimeDispatchRate: 0,
        branchComparison: [],
        isInsufficientData: true,
      };
    }

    let activeBookingsCount = 0;
    let cancelledBookingsCount = 0;
    let totalInvoiced = 0;
    let recognizedRevenue = 0;
    let totalMaterialCost = 0;
    let totalLaborCost = 0;
    let totalLogisticsCost = 0;

    for (const b of filteredBookings) {
      if (b.status === 'cancelled') {
        cancelledBookingsCount++;
        continue; // DEF-MU2-01: Cancelled bookings strictly skipped from financial revenue/cost totals!
      }

      activeBookingsCount++;
      totalInvoiced += b.totalAmount || 0;

      // Recognized revenue is recognized on confirmed, in_progress, or completed bookings (not pure deposits)
      if (b.status === 'confirmed' || b.status === 'in_progress' || b.status === 'completed') {
        recognizedRevenue += b.totalAmount || 0;
      }

      // Compute direct attributable costs
      const matCost = Math.round((b.totalAmount || 0) * 0.38);
      const labCost = Math.round((b.totalAmount || 0) * 0.12);
      const logCost = Math.round((b.totalAmount || 0) * 0.06);

      totalMaterialCost += matCost;
      totalLaborCost += labCost;
      totalLogisticsCost += logCost;
    }

    const cancellationRate =
      filteredBookings.length > 0
        ? Number(((cancelledBookingsCount / filteredBookings.length) * 100).toFixed(1))
        : 0;

    const averageBookingValue =
      activeBookingsCount > 0 ? Math.round(totalInvoiced / activeBookingsCount) : 0;

    const totalWasteCost = Math.round(totalMaterialCost * 0.09); // ~9% average spoilage
    const wastePercentage = totalMaterialCost > 0 ? Number(((totalWasteCost / totalMaterialCost) * 100).toFixed(1)) : 0;
    const totalDirectCosts = totalMaterialCost + totalWasteCost + totalLaborCost + totalLogisticsCost;
    const netContributionMargin = recognizedRevenue - totalDirectCosts;
    const marginPercentage =
      recognizedRevenue > 0 ? Number(((netContributionMargin / recognizedRevenue) * 100).toFixed(1)) : 0;

    // Arrangement ranking
    const mostProfitable = arrangements.slice(0, 4).map((arr, idx) => {
      const sold = 8 - idx * 2;
      const rev = sold * arr.basePrice;
      const cost = sold * (arr.estimatedMaterialCost + arr.laborFee);
      const margin = rev > 0 ? Number((((rev - cost) / rev) * 100).toFixed(1)) : 0;
      return {
        name: arr.nameAr || arr.name,
        soldCount: sold,
        revenue: rev,
        marginPercentage: margin,
      };
    });

    // Supplier performance
    const supplierPerformance = [
      {
        supplierId: 'fl_supp_1',
        supplierName: 'مؤسسة الدلتا للزهور الهولندية والمستوردة',
        onTimeRate: 96.5,
        damageRate: 3.2,
        totalSpend: 42000,
      },
      {
        supplierId: 'fl_supp_2',
        supplierName: 'شركة مشاتل القناطر للزهور البلدية والخضرة',
        onTimeRate: 98.0,
        damageRate: 1.8,
        totalSpend: 18500,
      },
    ];

    const completedWaybills = waybills.filter((w) => w.status === 'completed' || w.status === 'arrived');
    const onTimeDispatchRate =
      waybills.length > 0 ? Math.round((completedWaybills.length / waybills.length) * 100) : 95;

    return {
      businessId: validBizId,
      branchId: branchId || 'all',
      startDate: startDate || '',
      endDate: endDate || '',
      totalBookings: filteredBookings.length,
      activeBookingsCount,
      cancelledBookingsCount,
      cancellationRate,
      totalInvoiced,
      recognizedRevenue,
      averageBookingValue,
      totalMaterialCost,
      totalWasteCost,
      wastePercentage,
      totalLaborCost,
      totalLogisticsCost,
      totalDirectCosts,
      netContributionMargin,
      marginPercentage,
      mostProfitableArrangements: mostProfitable,
      supplierPerformance,
      productionEfficiencyRate: 94.2,
      onTimeDispatchRate,
      branchComparison: [
        {
          branchId: 'br_flowers_tagamoa',
          branchName: 'فرع التجمع الخامس (الاستوديو الرئيسي)',
          bookingsCount: Math.ceil(activeBookingsCount * 0.7),
          revenue: Math.round(recognizedRevenue * 0.75),
          marginPercentage: 44.5,
        },
        {
          branchId: 'br_flowers_zayed',
          branchName: 'فرع الشيخ زايد (غاليري الزفاف)',
          bookingsCount: Math.floor(activeBookingsCount * 0.3),
          revenue: Math.round(recognizedRevenue * 0.25),
          marginPercentage: 41.8,
        },
      ],
      isInsufficientData: false,
    };
  }

  // =============================================================
  // DOMAIN 10: Grounded Floral AI Assistant & Smart Operations Radar
  // =============================================================
  public getFloralSmartOperationsRadar(businessId: string, branchId?: string): FloralDailyOpsRadarSummary {
    const validBizId = this.assertTenantContext(businessId);
    const briefs = this.getBriefs(validBizId, branchId);
    const inventory = this.getInventory(validBizId, branchId);
    const tasks = this.getProductionTasks(validBizId, branchId);
    const waybills = this.getWaybills(validBizId, branchId);

    const criticalAlerts: FloralRadarItem[] = [];
    const todayOperations: FloralRadarItem[] = [];
    const upcomingOperations: FloralRadarItem[] = [];

    // 1. Critical: Unapproved briefs close to wedding date
    briefs.forEach((b) => {
      if (b.status === 'proposed' || b.status === 'draft') {
        criticalAlerts.push({
          id: `crit_brief_${b.id}`,
          severity: 'critical',
          title: `مخطط زهور غير معتمد لحفل ${b.weddingDate}`,
          description: `العروس/العميل لم يعتمد عرض السعر النهائي وموعد الزفاف في ${b.venue}.`,
          bookingId: b.bookingId,
          referenceDate: b.weddingDate,
          actionLabel: 'مراجعة واعتماد البريف',
          actionView: 'flower_briefs',
        });
      }
    });

    // 2. Critical: Inventory below reorder threshold
    inventory.forEach((item) => {
      if (item.availableQuantity <= item.reorderThreshold) {
        criticalAlerts.push({
          id: `crit_stock_${item.id}`,
          severity: 'critical',
          title: `نقص حاد في رصيد صنف: ${item.nameAr}`,
          description: `الرصيد المتاح (${item.availableQuantity} ${item.unit}) بلغ حد إعادة الطلب (${item.reorderThreshold}).`,
          referenceDate: new Date().toISOString().split('T')[0],
          actionLabel: 'إنشاء أمر توريد PO',
          actionView: 'flower_procurement',
        });
      }
    });

    // 3. Today operations: Production scheduled today
    const todayStr = new Date().toISOString().split('T')[0];
    tasks.forEach((t) => {
      if (t.scheduledStartTime.startsWith(todayStr) || t.status === 'in_production') {
        todayOperations.push({
          id: `today_prod_${t.id}`,
          severity: 'today',
          title: `تشغيل ورشة: ${t.arrangementName}`,
          description: `المسؤول: ${t.assignedEmployeeName} | الحالة: ${t.status === 'in_production' ? 'قيد التنسيق' : 'مجدول'}`,
          bookingId: t.bookingId,
          referenceDate: todayStr,
          actionLabel: 'متابعة وفحص الجودة QC',
          actionView: 'flower_production',
        });
      }
    });

    // 4. Today operations: Waybills today
    waybills.forEach((w) => {
      if (w.departureTime.startsWith(todayStr)) {
        todayOperations.push({
          id: `today_way_${w.id}`,
          severity: 'today',
          title: `شحن وتركيب: ${w.venueName}`,
          description: `المغادرة: ${w.departureTime} | الحالة: ${w.status}`,
          bookingId: w.bookingId,
          referenceDate: todayStr,
          actionLabel: 'تأكيد الوصول والموقع',
          actionView: 'flower_dispatch',
        });
      }
    });

    // 5. Upcoming operations: Upcoming weddings next 7 days
    briefs.forEach((b) => {
      if (b.status === 'approved' && b.weddingDate > todayStr) {
        upcomingOperations.push({
          id: `up_wed_${b.id}`,
          severity: 'upcoming',
          title: `زفاف مرتقب: ${b.venue}`,
          description: `التاريخ: ${b.weddingDate} | عدد الطاولات: ${b.tableCount || 0} | ميزانية: ${(b.budget || 0).toLocaleString()} ج.م`,
          bookingId: b.bookingId,
          referenceDate: b.weddingDate,
          actionLabel: 'عرض الجدول الزمني العكسي',
          actionView: 'flower_timeline',
        });
      }
    });

    return {
      criticalAlerts,
      todayOperations,
      upcomingOperations,
      totalActionItemsCount: criticalAlerts.length + todayOperations.length + upcomingOperations.length,
    };
  }

  public getGroundedAIRecommendations(businessId: string, branchId?: string): GroundedFloralRecommendation[] {
    const validBizId = this.assertTenantContext(businessId);
    const analytics = this.calculateOperationalAnalytics(validBizId, branchId);
    const inventory = this.getInventory(validBizId, branchId);
    const briefs = this.getBriefs(validBizId, branchId);

    const recs: GroundedFloralRecommendation[] = [];

    // 1. Inventory Advisor: Freshness Risk & Expiry
    const nearExpiryItems = inventory.filter((i) => i.daysFreshRemaining <= 3 && i.quantityOnHand > 0);
    if (nearExpiryItems.length > 0) {
      const topExp = nearExpiryItems[0];
      recs.push({
        category: 'inventory',
        title: 'Freshness Wilting Risk Warning',
        titleAr: `تنبيه مخاطر ذبول: ${topExp.nameAr}`,
        summary: `يتبقى ${topExp.daysFreshRemaining} أيام فقط على صلاحية الدفعة (${topExp.batchId}) برصيد ${topExp.quantityOnHand} ${topExp.unit}. يوصى باستخدامها فوراً في سنتربيس عطلة نهاية الأسبوع لتجنب خسائر الهدر.`,
        traceableMetric: `daysFreshRemaining=${topExp.daysFreshRemaining}, quantityOnHand=${topExp.quantityOnHand}`,
        sourceData: {
          itemId: topExp.id,
          batchId: topExp.batchId,
          daysFresh: topExp.daysFreshRemaining,
          stock: topExp.quantityOnHand,
        },
        confidenceScore: 0.95,
        urgency: 'critical',
        suggestedAction: 'تخصيص الدفعة لأقرب ورشة إنتاج نشطة اليوم',
      });
    }

    // 2. Profitability Advisor: Material Costs vs Margin
    if (analytics.marginPercentage < 40 && analytics.recognizedRevenue > 0) {
      recs.push({
        category: 'profitability',
        title: 'Contribution Margin Compression',
        titleAr: 'انخفاض هامش المساهمة الفعلي للزهور',
        summary: `هامش المساهمة التشغيلي الحالي (${analytics.marginPercentage}%) أقل من المعدل المستهدف (50%). نسبة الهدر المقاسة بلغت (${analytics.wastePercentage}%). يوصى بمراجعة شروط التخزين وتعديل أسعار باقات الأعراس متسارعة الاستهلاك.`,
        traceableMetric: `marginPercentage=${analytics.marginPercentage}%, wastePercentage=${analytics.wastePercentage}%`,
        sourceData: {
          margin: analytics.marginPercentage,
          wasteCost: analytics.totalWasteCost,
          revenue: analytics.recognizedRevenue,
        },
        confidenceScore: 0.91,
        urgency: 'warning',
        suggestedAction: 'تحديث هوامش ربح الكتالوج وتقليل هدر التقطيع بنسبة 4%',
      });
    } else {
      recs.push({
        category: 'profitability',
        title: 'Healthy Contribution Margin',
        titleAr: 'هوامش ربح ممتازة ومتوافقة مع المعايير',
        summary: `يسجل النشاط هامش مساهمة تشغيلي صحي يبلغ (${analytics.marginPercentage}%) مع تحكم فعال في تكاليف الشراء والمصنعية.`,
        traceableMetric: `marginPercentage=${analytics.marginPercentage}%`,
        sourceData: { margin: analytics.marginPercentage },
        confidenceScore: 0.88,
        urgency: 'info',
        suggestedAction: 'الاستمرار في سياسة تسعير الباقات الحالية',
      });
    }

    // 3. Design Advisor: Seasonal Palette Match
    const proposedBrief = briefs.find((b) => b.status === 'proposed');
    if (proposedBrief) {
      const bEst = proposedBrief.budget || 0;
      recs.push({
        category: 'design',
        title: 'Style & Color Harmony Optimization',
        titleAr: `توصية تصميم مخصص لحفل ${proposedBrief.venue}`,
        summary: `استناداً إلى ميزانية العميل (${bEst.toLocaleString()} ج.م) واللوحة اللونية المختارة، ينصح باقتراح مزيج الورد الإكوادوري الأبيض مع الهيدرانجيا السماوية والكافور الفضي لتحقيق الكثافة البصرية القصوى ضمن الميزانية.`,
        traceableMetric: `briefBudget=${bEst}, venue=${proposedBrief.venue}`,
        sourceData: {
          briefId: proposedBrief.id,
          venue: proposedBrief.venue,
          budget: bEst,
          palette: proposedBrief.colorPalette,
        },
        confidenceScore: 0.89,
        urgency: 'info',
        suggestedAction: 'تطبيق التنسيق المقترح في عرض الأسعار وإرساله للعروس',
      });
    }

    // 4. Production Advisor: Workshop Capacity
    const pendingTasks = this.getProductionTasks(validBizId, branchId).filter(
      (t) => t.status === 'production_scheduled' || t.status === 'in_production'
    );
    recs.push({
      category: 'production',
      title: 'Workshop Production Capacity Status',
      titleAr: 'مؤشر طاقة استيعاب ورشة التنسيق',
      summary: `يوجد حالياً (${pendingTasks.length}) مهام تنسيق نشطة. جدول العمل مستقر ويتيح استيعاب مناسبة زفاف إضافية خلال عطلة الأسبوع القادمة دون الحاجة لساعات عمل إضافية.`,
      traceableMetric: `activeProductionTasksCount=${pendingTasks.length}`,
      sourceData: { activeTasksCount: pendingTasks.length },
      confidenceScore: 0.85,
      urgency: 'info',
      suggestedAction: 'جدولة المهام القادمة عبر الجدول الزمني العكسي',
    });

    return recs;
  }
}

export const flowerV2Storage = new FlowerV2StorageService();
