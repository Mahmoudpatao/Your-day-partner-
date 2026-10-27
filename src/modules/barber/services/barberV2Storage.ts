/**
 * Barbers & Groom Care Specialized ERP Module V2 Storage & Business Logic Service
 * Strictly integrated with Your Day Partner Core Architecture
 * Multi-tenant, branch isolated, role-governed, deterministic
 */

import {
  GroomClientProfileV2,
  BarberChairV2,
  GroomSquadV2,
  BarberServiceRecipeV2,
  ConsumableMovementV2,
  BarberDayWorkflowV2,
  BarberWorkflowStepV2,
  BarberWaybillV2,
  BarberStylePresetV2,
  BarberUnitEconomicsV2,
  BarberAIStyleRecommendation,
  BarberRadarItemV2,
  FaceShape,
  HairType,
  SquadMemberRole,
} from '../types/v2';

import {
  initialBarberChairsV2,
  initialGroomProfilesV2,
  initialGroomSquadsV2,
  initialServiceRecipesV2,
  initialDayWorkflowsV2,
  initialWaybillsV2,
  initialStylePresetsV2,
  initialRadarItemsV2,
} from '../data/demoDataV2';

import { barberStorage } from './barberStorage';
import { storage } from '../../../services/storage';
import { PermissionAction, ROLE_PERMISSIONS } from '../../../types';

export const BARBER_V2_STORAGE_KEYS = {
  CHAIRS: 'ydp_barber_v2_chairs',
  GROOM_PROFILES: 'ydp_barber_v2_groom_profiles',
  SQUADS: 'ydp_barber_v2_squads',
  STYLE_PRESETS: 'ydp_barber_v2_style_presets',
  RECIPES: 'ydp_barber_v2_recipes',
  MOVEMENTS: 'ydp_barber_v2_movements',
  WORKFLOWS: 'ydp_barber_v2_workflows',
  WAYBILLS: 'ydp_barber_v2_waybills',
  RADAR: 'ydp_barber_v2_radar',
};

class BarberV2StorageService {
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
   * Multi-tenant validation:
   * Throws ValidationError if businessId is missing or empty.
   * Does NOT silently fallback to any default business.
   */
  public assertTenantContext(businessId: string): void {
    if (!businessId || typeof businessId !== 'string' || businessId.trim() === '') {
      throw new Error('[ValidationError] معرف المنشأة (businessId) إلزامي ولا يمكن تجاوزه أو إغفاله.');
    }
  }

  /**
   * Execution-level RBAC check:
   * Throws an error if the currently active user does not possess the required permission.
   */
  public enforcePermission(requiredAction: PermissionAction, customUserId?: string): void {
    const userId = customUserId || (typeof storage !== 'undefined' ? storage.getCurrentUserId() : '');
    if (!userId) return; // Seeding or anonymous CLI execution if no user context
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

  /**
   * Helper to convert "HH:mm" to minutes since midnight for strict interval comparisons
   */
  private timeToMinutes(timeStr: string): number {
    const parts = timeStr.trim().split(':');
    if (parts.length !== 2) {
      throw new Error(`[ValidationError] تنسيق الوقت غير صالح: "${timeStr}". المتوقع صيغة "HH:mm".`);
    }
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
      throw new Error(`[ValidationError] قيم الوقت غير صالحة: "${timeStr}".`);
    }
    return h * 60 + m;
  }

  private minutesToTime(totalMinutes: number): string {
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  // =========================================================================
  // 1. Groom Client Profiles (CRM)
  // =========================================================================

  public getGroomProfiles(businessId: string): GroomClientProfileV2[] {
    this.assertTenantContext(businessId);
    const list = this.get<GroomClientProfileV2[]>(BARBER_V2_STORAGE_KEYS.GROOM_PROFILES, initialGroomProfilesV2);
    return list.filter((p) => p.businessId === businessId);
  }

  public getGroomProfileByCustomerId(customerId: string, businessId: string): GroomClientProfileV2 | undefined {
    this.assertTenantContext(businessId);
    return this.getGroomProfiles(businessId).find((p) => p.customerId === customerId);
  }

  public getGroomProfileById(id: string, businessId: string): GroomClientProfileV2 | undefined {
    this.assertTenantContext(businessId);
    return this.getGroomProfiles(businessId).find((p) => p.id === id);
  }

  public saveGroomProfile(profile: GroomClientProfileV2, actingUserId?: string): void {
    this.assertTenantContext(profile.businessId);
    if (!profile.customerId || profile.customerId.trim() === '') {
      throw new Error('[ValidationError] معرف العميل (customerId) مطلوب لربط ملف العناية بالعميل الأساسي.');
    }

    const all = this.get<GroomClientProfileV2[]>(BARBER_V2_STORAGE_KEYS.GROOM_PROFILES, initialGroomProfilesV2);
    const existingIndex = all.findIndex((p) => p.id === profile.id);

    if (existingIndex >= 0) {
      this.enforcePermission('barber.edit', actingUserId);
      all[existingIndex] = {
        ...profile,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.enforcePermission('barber.create', actingUserId);
      all.push({
        ...profile,
        createdAt: profile.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    this.set(BARBER_V2_STORAGE_KEYS.GROOM_PROFILES, all);
  }

  public deleteGroomProfile(id: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.delete', actingUserId);
    const all = this.get<GroomClientProfileV2[]>(BARBER_V2_STORAGE_KEYS.GROOM_PROFILES, initialGroomProfilesV2);
    this.set(
      BARBER_V2_STORAGE_KEYS.GROOM_PROFILES,
      all.filter((p) => !(p.id === id && p.businessId === businessId))
    );
  }

  // =========================================================================
  // 2. Smart Appointment, Chair & Station Capacity
  // =========================================================================

  public getChairs(businessId: string, branchId?: string): BarberChairV2[] {
    this.assertTenantContext(businessId);
    let list = this.get<BarberChairV2[]>(BARBER_V2_STORAGE_KEYS.CHAIRS, initialBarberChairsV2);
    list = list.filter((c) => c.businessId === businessId);
    if (branchId && branchId !== 'all') {
      list = list.filter((c) => !c.branchId || c.branchId === branchId);
    }
    return list;
  }

  public getChairById(id: string, businessId: string): BarberChairV2 | undefined {
    this.assertTenantContext(businessId);
    return this.getChairs(businessId).find((c) => c.id === id);
  }

  public saveChair(chair: BarberChairV2, actingUserId?: string): void {
    this.assertTenantContext(chair.businessId);
    if (!chair.name || chair.name.trim() === '') {
      throw new Error('[ValidationError] اسم محطة/كرسي الحلاقة إلزامي.');
    }
    if (typeof chair.chairNumber !== 'number' || chair.chairNumber <= 0) {
      throw new Error('[ValidationError] رقم الكرسي يجب أن يكون رقماً موجباً.');
    }

    const all = this.get<BarberChairV2[]>(BARBER_V2_STORAGE_KEYS.CHAIRS, initialBarberChairsV2);
    const existingIndex = all.findIndex((c) => c.id === chair.id);

    if (existingIndex >= 0) {
      this.enforcePermission('barber.manage_chairs', actingUserId);
      all[existingIndex] = chair;
    } else {
      this.enforcePermission('barber.manage_chairs', actingUserId);
      all.push(chair);
    }
    this.set(BARBER_V2_STORAGE_KEYS.CHAIRS, all);
  }

  public deleteChair(id: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.manage_chairs', actingUserId);
    const all = this.get<BarberChairV2[]>(BARBER_V2_STORAGE_KEYS.CHAIRS, initialBarberChairsV2);
    this.set(
      BARBER_V2_STORAGE_KEYS.CHAIRS,
      all.filter((c) => !(c.id === id && c.businessId === businessId))
    );
  }

  /**
   * Half-open interval conflict detection [start, end) on specific chair
   * Overlap condition: max(start1, start2) < min(end1, end2)
   */
  public checkChairConflict(
    chairId: string,
    businessId: string,
    date: string,
    startTime: string,
    endTime: string,
    excludeBookingId?: string
  ): { hasConflict: boolean; conflictingBooking?: any } {
    this.assertTenantContext(businessId);
    const startMin = this.timeToMinutes(startTime);
    const endMin = this.timeToMinutes(endTime);

    if (endMin <= startMin) {
      throw new Error(`[ValidationError] وقت الانتهاء (${endTime}) يجب أن يكون لاحقاً لوقت البدء (${startTime}).`);
    }

    // Inspect canonical bookings
    const bookings = storage.getBookings(businessId);
    for (const bk of bookings) {
      if (bk.id === excludeBookingId) continue;
      if (bk.status === 'cancelled') continue;
      if (bk.eventDate !== date) continue;

      const barb = bk.barberDetails as any;
      if (!barb) continue;

      const bChairId = barb.chairId;
      if (bChairId !== chairId) continue;

      if (!bk.startTime || !bk.endTime) continue;
      const bStartMin = this.timeToMinutes(bk.startTime);
      const bEndMin = this.timeToMinutes(bk.endTime);

      // Half-open interval overlap check
      if (Math.max(startMin, bStartMin) < Math.min(endMin, bEndMin)) {
        return { hasConflict: true, conflictingBooking: bk };
      }
    }

    return { hasConflict: false };
  }

  // =========================================================================
  // 3. Groom Squad & Wedding Party Management
  // =========================================================================

  public getGroomSquads(businessId: string, branchId?: string): GroomSquadV2[] {
    this.assertTenantContext(businessId);
    let list = this.get<GroomSquadV2[]>(BARBER_V2_STORAGE_KEYS.SQUADS, initialGroomSquadsV2);
    list = list.filter((s) => s.businessId === businessId);
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => !s.branchId || s.branchId === branchId);
    }
    return list;
  }

  public getGroomSquadById(id: string, businessId: string): GroomSquadV2 | undefined {
    this.assertTenantContext(businessId);
    return this.getGroomSquads(businessId).find((s) => s.id === id);
  }

  public saveGroomSquad(squad: GroomSquadV2, actingUserId?: string): void {
    this.assertTenantContext(squad.businessId);
    if (!squad.groomCustomerId || squad.groomCustomerId.trim() === '') {
      throw new Error('[ValidationError] معرف عميل العريس (groomCustomerId) مطلوب لإنشاء فريق العريس.');
    }
    if (!squad.weddingDate) {
      throw new Error('[ValidationError] تاريخ الزفاف مطلوب لفريق العريس.');
    }
    if (!squad.members || squad.members.length === 0) {
      throw new Error('[ValidationError] يجب أن يحتوي فريق العريس على عضو واحد على الأقل.');
    }

    // Recompute total amount deterministically from member services
    let calculatedTotal = 0;
    for (const mem of squad.members) {
      for (const srv of mem.services || []) {
        calculatedTotal += srv.price || 0;
      }
    }
    squad.totalAmount = calculatedTotal;

    const all = this.get<GroomSquadV2[]>(BARBER_V2_STORAGE_KEYS.SQUADS, initialGroomSquadsV2);
    const existingIndex = all.findIndex((s) => s.id === squad.id);

    if (existingIndex >= 0) {
      this.enforcePermission('barber.manage_squad', actingUserId);
      all[existingIndex] = {
        ...squad,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.enforcePermission('barber.manage_squad', actingUserId);
      all.push({
        ...squad,
        createdAt: squad.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    this.set(BARBER_V2_STORAGE_KEYS.SQUADS, all);
  }

  public deleteGroomSquad(id: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.manage_squad', actingUserId);
    const all = this.get<GroomSquadV2[]>(BARBER_V2_STORAGE_KEYS.SQUADS, initialGroomSquadsV2);
    this.set(
      BARBER_V2_STORAGE_KEYS.SQUADS,
      all.filter((s) => !(s.id === id && s.businessId === businessId))
    );
  }

  /**
   * Syncs Groom Squad with canonical Core Booking
   */
  public syncSquadWithCoreBooking(squadId: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.manage_squad', actingUserId);
    const squad = this.getGroomSquadById(squadId, businessId);
    if (!squad) {
      throw new Error(`[ValidationError] لم يتم العثور على فريق العريس برقم: ${squadId}`);
    }

    if (!squad.bookingId) return;

    const booking = storage.getBookingById(squad.bookingId);
    if (booking) {
      const updatedBarberDetails = {
        ...(booking.barberDetails as any),
        squadId: squad.id,
        companionCount: Math.max(0, squad.members.length - 1),
        readyByTime: squad.readyByTime,
      };

      storage.saveBooking({
        ...booking,
        barberDetails: updatedBarberDetails,
        totalAmount: squad.totalAmount > 0 ? squad.totalAmount : booking.totalAmount,
      });
    }
  }

  // =========================================================================
  // 4. Service Recipes, BOM & Consumables Ledger
  // =========================================================================

  public getRecipes(businessId: string): BarberServiceRecipeV2[] {
    this.assertTenantContext(businessId);
    const list = this.get<BarberServiceRecipeV2[]>(BARBER_V2_STORAGE_KEYS.RECIPES, initialServiceRecipesV2);
    return list.filter((r) => r.businessId === businessId);
  }

  public getRecipeById(id: string, businessId: string): BarberServiceRecipeV2 | undefined {
    this.assertTenantContext(businessId);
    return this.getRecipes(businessId).find((r) => r.id === id);
  }

  public getRecipeByServiceId(serviceId: string, businessId: string): BarberServiceRecipeV2 | undefined {
    this.assertTenantContext(businessId);
    return this.getRecipes(businessId).find((r) => r.serviceId === serviceId);
  }

  public saveRecipe(recipe: BarberServiceRecipeV2, actingUserId?: string): void {
    this.assertTenantContext(recipe.businessId);
    if (!recipe.serviceName || recipe.serviceName.trim() === '') {
      throw new Error('[ValidationError] اسم الخدمة لوصفة BOM إلزامي.');
    }

    // Deterministic calculation of material cost
    let matCost = 0;
    for (const it of recipe.items || []) {
      if (it.quantityRequired < 0 || it.costPerUnit < 0) {
        throw new Error('[ValidationError] لا يمكن قبول كميات أو تكاليف سالبة في بنود BOM.');
      }
      matCost += it.quantityRequired * it.costPerUnit;
    }
    recipe.totalMaterialCost = matCost;

    const all = this.get<BarberServiceRecipeV2[]>(BARBER_V2_STORAGE_KEYS.RECIPES, initialServiceRecipesV2);
    const existingIndex = all.findIndex((r) => r.id === recipe.id);

    if (existingIndex >= 0) {
      this.enforcePermission('barber.manage_recipes', actingUserId);
      all[existingIndex] = {
        ...recipe,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.enforcePermission('barber.manage_recipes', actingUserId);
      all.push({
        ...recipe,
        createdAt: recipe.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    this.set(BARBER_V2_STORAGE_KEYS.RECIPES, all);
  }

  public deleteRecipe(id: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.manage_recipes', actingUserId);
    const all = this.get<BarberServiceRecipeV2[]>(BARBER_V2_STORAGE_KEYS.RECIPES, initialServiceRecipesV2);
    this.set(
      BARBER_V2_STORAGE_KEYS.RECIPES,
      all.filter((r) => !(r.id === id && r.businessId === businessId))
    );
  }

  public getMovements(businessId: string, supplyItemId?: string): ConsumableMovementV2[] {
    this.assertTenantContext(businessId);
    let list = this.get<ConsumableMovementV2[]>(BARBER_V2_STORAGE_KEYS.MOVEMENTS, []);
    list = list.filter((m) => m.businessId === businessId);
    if (supplyItemId) {
      list = list.filter((m) => m.supplyItemId === supplyItemId);
    }
    return list;
  }

  /**
   * Records a consumable movement with strict ledger validation and idempotency check.
   */
  public recordStockMovement(movement: ConsumableMovementV2, actingUserId?: string): void {
    this.assertTenantContext(movement.businessId);
    this.enforcePermission('barber.manage_supplies', actingUserId);

    if (!movement.referenceId || movement.referenceId.trim() === '') {
      throw new Error('[ValidationError] مرجع الحركة (referenceId) إلزامي ولا يمكن إنشاؤه عشوائياً بدون سياق.');
    }

    if (movement.movementType === 'purchase_received' && movement.quantity <= 0) {
      throw new Error('[ValidationError] كمية التوريد الوارد يجب أن تكون قيمة موجبة أكبر من صفر.');
    }

    // Check for duplicate reference
    const movements = this.get<ConsumableMovementV2[]>(BARBER_V2_STORAGE_KEYS.MOVEMENTS, []);
    const alreadyRecorded = movements.find(
      (m) => m.businessId === movement.businessId && m.referenceId === movement.referenceId && m.supplyItemId === movement.supplyItemId
    );

    if (alreadyRecorded) {
      // Idempotency: skip duplicate execution safely
      return;
    }

    // Update supply in V1 storage
    const supply = barberStorage.getSupplyById(movement.supplyItemId, movement.businessId);
    if (supply) {
      const newQty = Math.max(0, supply.quantity + movement.quantity);
      let status: 'in_stock' | 'low_stock' | 'out_of_stock' = 'in_stock';
      if (newQty <= 0) status = 'out_of_stock';
      else if (newQty <= supply.minThreshold) status = 'low_stock';

      barberStorage.saveSupply({
        ...supply,
        quantity: newQty,
        status,
      }, actingUserId);
    }

    movements.push({
      ...movement,
      timestamp: movement.timestamp || new Date().toISOString(),
    });

    this.set(BARBER_V2_STORAGE_KEYS.MOVEMENTS, movements);
  }

  /**
   * Deducts consumables based on service recipes for a confirmed Core Booking.
   * Completely idempotent: uses deterministic reference 'consume_bk_${bookingId}'.
   */
  public deductRecipeConsumablesForBooking(
    bookingId: string,
    serviceIds: string[],
    businessId: string,
    branchId?: string,
    actingUserId?: string
  ): void {
    this.assertTenantContext(businessId);
    const referenceId = `consume_bk_${bookingId}`;

    const existingMovements = this.getMovements(businessId);
    const alreadyDeducted = existingMovements.some((m) => m.referenceId === referenceId);
    if (alreadyDeducted) {
      // Idempotent protection: already deducted
      return;
    }

    for (const sId of serviceIds) {
      const recipe = this.getRecipeByServiceId(sId, businessId);
      if (!recipe) continue;

      for (const item of recipe.items) {
        this.recordStockMovement({
          id: `mov_${referenceId}_${item.supplyItemId}`,
          businessId,
          branchId,
          supplyItemId: item.supplyItemId,
          movementType: 'service_consumption',
          quantity: -item.quantityRequired,
          unitCost: item.costPerUnit,
          totalCost: item.quantityRequired * item.costPerUnit,
          referenceId,
          performedBy: actingUserId || 'system_booking_engine',
          notes: `استهلاك مستلزمات الخدمة (${recipe.serviceName}) للحجز ${bookingId}`,
          timestamp: new Date().toISOString(),
        }, actingUserId);
      }
    }
  }

  /**
   * Reverses previously deducted consumables if a booking is cancelled.
   * Completely idempotent: uses deterministic reference 'reverse_bk_${bookingId}'.
   */
  public reverseRecipeConsumablesForBooking(
    bookingId: string,
    serviceIds: string[],
    businessId: string,
    branchId?: string,
    actingUserId?: string
  ): void {
    this.assertTenantContext(businessId);
    const deductionReferenceId = `consume_bk_${bookingId}`;
    const reversalReferenceId = `reverse_bk_${bookingId}`;

    const existingMovements = this.getMovements(businessId);
    const wasDeducted = existingMovements.some((m) => m.referenceId === deductionReferenceId);
    if (!wasDeducted) {
      return;
    }

    const alreadyReversed = existingMovements.some((m) => m.referenceId === reversalReferenceId);
    if (alreadyReversed) {
      return;
    }

    for (const sId of serviceIds) {
      const recipe = this.getRecipeByServiceId(sId, businessId);
      if (!recipe) continue;

      for (const item of recipe.items) {
        this.recordStockMovement({
          id: `mov_${reversalReferenceId}_${item.supplyItemId}`,
          businessId,
          branchId,
          supplyItemId: item.supplyItemId,
          movementType: 'audit_adjustment',
          quantity: item.quantityRequired,
          unitCost: item.costPerUnit,
          totalCost: item.quantityRequired * item.costPerUnit,
          referenceId: reversalReferenceId,
          performedBy: actingUserId || 'system_cancellation_engine',
          notes: `إرجاع مستلزمات الخدمة (${recipe.serviceName}) لإلغاء الحجز ${bookingId}`,
          timestamp: new Date().toISOString(),
        }, actingUserId);
      }
    }
  }

  // =========================================================================
  // 5. Day-of Reverse Timeline & Dynamic Workflow
  // =========================================================================

  public getWorkflows(businessId: string, branchId?: string): BarberDayWorkflowV2[] {
    this.assertTenantContext(businessId);
    let list = this.get<BarberDayWorkflowV2[]>(BARBER_V2_STORAGE_KEYS.WORKFLOWS, initialDayWorkflowsV2);
    list = list.filter((w) => w.businessId === businessId);
    if (branchId && branchId !== 'all') {
      list = list.filter((w) => !w.branchId || w.branchId === branchId);
    }
    return list;
  }

  public getWorkflowById(id: string, businessId: string): BarberDayWorkflowV2 | undefined {
    this.assertTenantContext(businessId);
    return this.getWorkflows(businessId).find((w) => w.id === id);
  }

  public saveWorkflow(wf: BarberDayWorkflowV2, actingUserId?: string): void {
    this.assertTenantContext(wf.businessId);
    if (!wf.groomName || wf.groomName.trim() === '') {
      throw new Error('[ValidationError] اسم العريس إلزامي لمسار يوم الزفاف.');
    }
    if (!wf.readyByTime) {
      throw new Error('[ValidationError] ميعاد اكتمال تجهيز العريس (readyByTime) إلزامي.');
    }

    const all = this.get<BarberDayWorkflowV2[]>(BARBER_V2_STORAGE_KEYS.WORKFLOWS, initialDayWorkflowsV2);
    const existingIndex = all.findIndex((w) => w.id === wf.id);

    if (existingIndex >= 0) {
      this.enforcePermission('barber.manage_workflows', actingUserId);
      all[existingIndex] = {
        ...wf,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.enforcePermission('barber.manage_workflows', actingUserId);
      all.push({
        ...wf,
        createdAt: wf.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    this.set(BARBER_V2_STORAGE_KEYS.WORKFLOWS, all);
  }

  public deleteWorkflow(id: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.manage_workflows', actingUserId);
    const all = this.get<BarberDayWorkflowV2[]>(BARBER_V2_STORAGE_KEYS.WORKFLOWS, initialDayWorkflowsV2);
    this.set(
      BARBER_V2_STORAGE_KEYS.WORKFLOWS,
      all.filter((w) => !(w.id === id && w.businessId === businessId))
    );
  }

  /**
   * Reverse Timeline Math Engine:
   * Starting from target "readyByTime", computes exact backwards schedule
   */
  public computeReverseTimeline(
    readyByTime: string,
    venueDistanceMinutes: number,
    photoBufferMinutes: number,
    dressingBufferMinutes: number,
    memberSteps: {
      title: string;
      recipientName: string;
      recipientRole: SquadMemberRole;
      assigneeName: string;
      durationMinutes: number;
    }[]
  ): {
    calculatedStartTime: string;
    steps: BarberWorkflowStepV2[];
  } {
    const readyByMin = this.timeToMinutes(readyByTime);
    if (venueDistanceMinutes < 0 || photoBufferMinutes < 0 || dressingBufferMinutes < 0) {
      throw new Error('[ValidationError] فترات التخزين المؤقت لا يمكن أن تكون سالبة.');
    }

    // Step 1: Buffer time before final departure
    const departureMin = readyByMin - venueDistanceMinutes;
    const photoStartMin = departureMin - photoBufferMinutes;
    const dressingStartMin = photoStartMin - dressingBufferMinutes;

    // Step 2: Sum up all grooming steps
    let currentEndMin = dressingStartMin;
    const steps: BarberWorkflowStepV2[] = [];

    // Reverse iterate member steps so the last step finishes at dressingStartMin
    for (let i = memberSteps.length - 1; i >= 0; i--) {
      const mStep = memberSteps[i];
      if (mStep.durationMinutes <= 0) {
        throw new Error(`[ValidationError] مدة الخطوة (${mStep.title}) يجب أن تكون أكبر من صفر.`);
      }
      const stepStartMin = currentEndMin - mStep.durationMinutes;

      steps.unshift({
        id: `step_${i + 1}`,
        title: mStep.title,
        assigneeName: mStep.assigneeName,
        recipientName: mStep.recipientName,
        recipientRole: mStep.recipientRole,
        estimatedDurationMinutes: mStep.durationMinutes,
        plannedStartTime: this.minutesToTime(stepStartMin),
        plannedEndTime: this.minutesToTime(currentEndMin),
        status: 'pending',
      });

      currentEndMin = stepStartMin;
    }

    // Add dressing step
    steps.push({
      id: `step_dressing`,
      title: 'ارتداء بدلة الزفاف واللمسات الأخيرة',
      assigneeName: 'فريق التجهيز',
      recipientName: 'العريس',
      recipientRole: 'groom',
      estimatedDurationMinutes: dressingBufferMinutes,
      plannedStartTime: this.minutesToTime(dressingStartMin),
      plannedEndTime: this.minutesToTime(photoStartMin),
      status: 'pending',
    });

    // Add photo session step
    steps.push({
      id: `step_photo`,
      title: 'جلسة التصوير التوثيقية مع رفقاء الزفاف',
      assigneeName: 'المصور وفريق الاستقبال',
      recipientName: 'العريس ورفقاء الزفاف',
      recipientRole: 'groom',
      estimatedDurationMinutes: photoBufferMinutes,
      plannedStartTime: this.minutesToTime(photoStartMin),
      plannedEndTime: this.minutesToTime(departureMin),
      status: 'pending',
    });

    return {
      calculatedStartTime: this.minutesToTime(currentEndMin),
      steps,
    };
  }

  // =========================================================================
  // 6. Mobile Grooming Dispatch & Toolkits (Waybills)
  // =========================================================================

  public getWaybills(businessId: string, branchId?: string): BarberWaybillV2[] {
    this.assertTenantContext(businessId);
    let list = this.get<BarberWaybillV2[]>(BARBER_V2_STORAGE_KEYS.WAYBILLS, initialWaybillsV2);
    list = list.filter((w) => w.businessId === businessId);
    if (branchId && branchId !== 'all') {
      list = list.filter((w) => !w.branchId || w.branchId === branchId);
    }
    return list;
  }

  public getWaybillById(id: string, businessId: string): BarberWaybillV2 | undefined {
    this.assertTenantContext(businessId);
    return this.getWaybills(businessId).find((w) => w.id === id);
  }

  public saveWaybill(waybill: BarberWaybillV2, actingUserId?: string): void {
    this.assertTenantContext(waybill.businessId);
    if (!waybill.leadBarberId || waybill.leadBarberId.trim() === '') {
      throw new Error('[ValidationError] معرف الحلاق المسؤول (leadBarberId) إلزامي لبوليصة الإيفاد.');
    }
    if (!waybill.destinationAddress || waybill.destinationAddress.trim() === '') {
      throw new Error('[ValidationError] عنوان وجهة الزيارة الخارجية إلزامي.');
    }

    const all = this.get<BarberWaybillV2[]>(BARBER_V2_STORAGE_KEYS.WAYBILLS, initialWaybillsV2);
    const existingIndex = all.findIndex((w) => w.id === waybill.id);

    if (existingIndex >= 0) {
      this.enforcePermission('barber.manage_waybills', actingUserId);
      all[existingIndex] = waybill;
    } else {
      this.enforcePermission('barber.manage_waybills', actingUserId);
      all.push({
        ...waybill,
        createdAt: waybill.createdAt || new Date().toISOString(),
      });
    }

    this.set(BARBER_V2_STORAGE_KEYS.WAYBILLS, all);
  }

  public deleteWaybill(id: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.manage_waybills', actingUserId);
    const all = this.get<BarberWaybillV2[]>(BARBER_V2_STORAGE_KEYS.WAYBILLS, initialWaybillsV2);
    this.set(
      BARBER_V2_STORAGE_KEYS.WAYBILLS,
      all.filter((w) => !(w.id === id && w.businessId === businessId))
    );
  }

  /**
   * Verifies arrival at destination:
   * If method is 'manual', strictly ensures gpsCoordinates are undefined.
   */
  public verifyArrival(
    waybillId: string,
    businessId: string,
    method: 'manual' | 'gps',
    gpsCoordinates?: { lat: number; lng: number },
    actingUserId?: string
  ): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.manage_waybills', actingUserId);
    const waybill = this.getWaybillById(waybillId, businessId);
    if (!waybill) {
      throw new Error(`[ValidationError] لم يتم العثور على بوليصة الإيفاد برقم: ${waybillId}`);
    }

    waybill.arrivalVerificationMethod = method;
    if (method === 'manual') {
      waybill.gpsCoordinates = undefined;
    } else {
      waybill.gpsCoordinates = gpsCoordinates;
    }
    waybill.actualArrivalTime = this.minutesToTime(new Date().getHours() * 60 + new Date().getMinutes());
    waybill.status = 'arrived';

    this.saveWaybill(waybill, actingUserId);
  }

  // =========================================================================
  // 7. Hair & Beard Style Presets
  // =========================================================================

  public getStylePresets(businessId: string): BarberStylePresetV2[] {
    this.assertTenantContext(businessId);
    const list = this.get<BarberStylePresetV2[]>(BARBER_V2_STORAGE_KEYS.STYLE_PRESETS, initialStylePresetsV2);
    return list.filter((p) => p.businessId === businessId);
  }

  public getStylePresetById(id: string, businessId: string): BarberStylePresetV2 | undefined {
    this.assertTenantContext(businessId);
    return this.getStylePresets(businessId).find((p) => p.id === id);
  }

  public saveStylePreset(preset: BarberStylePresetV2, actingUserId?: string): void {
    this.assertTenantContext(preset.businessId);
    if (!preset.name || preset.name.trim() === '') {
      throw new Error('[ValidationError] اسم نمط الحلاقة إلزامي.');
    }

    const all = this.get<BarberStylePresetV2[]>(BARBER_V2_STORAGE_KEYS.STYLE_PRESETS, initialStylePresetsV2);
    const existingIndex = all.findIndex((p) => p.id === preset.id);

    if (existingIndex >= 0) {
      this.enforcePermission('barber.manage_services', actingUserId);
      all[existingIndex] = preset;
    } else {
      this.enforcePermission('barber.manage_services', actingUserId);
      all.push(preset);
    }

    this.set(BARBER_V2_STORAGE_KEYS.STYLE_PRESETS, all);
  }

  public deleteStylePreset(id: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.manage_services', actingUserId);
    const all = this.get<BarberStylePresetV2[]>(BARBER_V2_STORAGE_KEYS.STYLE_PRESETS, initialStylePresetsV2);
    this.set(
      BARBER_V2_STORAGE_KEYS.STYLE_PRESETS,
      all.filter((p) => !(p.id === id && p.businessId === businessId))
    );
  }

  // =========================================================================
  // 8. Unit Economics & Margin Engine
  // =========================================================================

  public calculateBookingUnitEconomics(bookingId: string, businessId: string): BarberUnitEconomicsV2 {
    this.assertTenantContext(businessId);
    const booking = storage.getBookingById(bookingId);
    if (!booking) {
      throw new Error(`[ValidationError] لم يتم العثور على حجز برقم: ${bookingId}`);
    }

    const barb = (booking.barberDetails || {}) as any;
    const basePrice = barb.basePrice || 0;
    const addonsRevenue = barb.addonsPrice || 0;
    const travelFeeRevenue = barb.travelFee || 0;
    const companionTotal = barb.companionTotal || 0;
    const totalRevenue = booking.totalAmount || (basePrice + addonsRevenue + travelFeeRevenue + companionTotal);

    // Compute direct consumables cost from recipes
    let consumablesCost = 0;
    const serviceIds = booking.serviceIds || [];
    for (const sId of serviceIds) {
      const rec = this.getRecipeByServiceId(sId, businessId);
      if (rec) {
        consumablesCost += rec.totalMaterialCost || 0;
      }
    }

    // Barber commission cost (e.g. 20% standard or barber's rate)
    let barberCommissionRate = 20;
    if (barb.barberId) {
      const barber = barberStorage.getBarberById(barb.barberId, businessId);
      if (barber && typeof barber.commissionRate === 'number') {
        barberCommissionRate = barber.commissionRate;
      }
    }
    const barberCommissionCost = Math.round((basePrice + companionTotal) * (barberCommissionRate / 100));

    // Travel expenses cost (distinct from travel fee revenue; strictly based on recorded travel expense, no hardcoded assumption)
    let travelExpenseCost = 0;
    if (typeof barb.travelExpense === 'number') {
      travelExpenseCost = barb.travelExpense;
    } else if (typeof barb.actualTravelExpense === 'number') {
      travelExpenseCost = barb.actualTravelExpense;
    }

    const totalDirectCosts = consumablesCost + barberCommissionCost + travelExpenseCost;
    const grossMarginAmount = Math.max(0, totalRevenue - totalDirectCosts);
    const grossMarginPercentage = totalRevenue > 0 ? Math.round((grossMarginAmount / totalRevenue) * 100) : 0;

    // Labor minutes
    const startM = this.timeToMinutes(booking.startTime || '10:00');
    const endM = this.timeToMinutes(booking.endTime || '11:00');
    const laborMinutes = Math.max(30, endM - startM);
    const chairHours = laborMinutes / 60;
    const revenuePerChairHour = chairHours > 0 ? Math.round(totalRevenue / chairHours) : totalRevenue;

    return {
      bookingId,
      serviceRevenue: basePrice + companionTotal,
      addonsRevenue,
      travelFeeRevenue,
      totalRevenue,
      consumablesCost,
      barberCommissionCost,
      travelExpenseCost,
      totalDirectCosts,
      grossMarginAmount,
      grossMarginPercentage,
      laborMinutes,
      revenuePerChairHour,
    };
  }

  // =========================================================================
  // 9. Grounded Local AI Advisor (Deterministic, Explainable)
  // =========================================================================

  public getAIStyleRecommendation(params: {
    faceShape: FaceShape;
    hairTexture: HairType;
    beardDensity: 'heavy' | 'medium' | 'patchy' | 'clean_shaven';
    suitType: string;
    weddingTheme: string;
  }): BarberAIStyleRecommendation {
    const rationale: string[] = [];
    const cautionaryNotes: string[] = [];

    let recommendedHairstyle = 'تدرج كلاسيكي ملكي متوازن (Classic Balanced Taper)';
    let recommendedBeardStyle = 'تهذيب وتحديد دقيق مع تدرج خفيف عند السوالف';
    let prepDays = 3;

    // Deterministic rules by face shape
    switch (params.faceShape) {
      case 'round':
        recommendedHairstyle = 'قصة بومبادور مع فوليوم علوي مرتفع وتدريج جانبي منخفض لإعطاء استطالة طبيعية للوجه';
        recommendedBeardStyle = 'تطويل اللحية عند الذقن (Goatee/Boxed) مع تخفيف الجوانب لتنحيف الخدود';
        rationale.push('الوجه الدائري يتطلب كثافة علوية وتدريجاً جانبياً لإبراز زوايا الوجه.');
        break;
      case 'square':
        recommendedHairstyle = 'تدرج كلاسيكي ناعم (Soft Taper Fade) بدون زوايا حادة مبالغ بها';
        recommendedBeardStyle = 'شعر ذقن خفيف متناسق يبرز الفك العريض دون تضخيمه';
        rationale.push('الفك المربع بارز وجذاب بالفطرة؛ القصة الناعمة تحقق التوازن المثالي.');
        break;
      case 'oval':
        recommendedHairstyle = 'تصفيف جانبي كلاسيكي فاخر (Royal Side Part) أو تدرج متوسط';
        recommendedBeardStyle = 'لحية كلاسيكية متوسطة محددة بدقة على خط الفك الطبيعي';
        rationale.push('الوجه البيضاوي متناسق بنسب ذهبية ويتقبل معظم الأنماط الكلاسيكية.');
        break;
      case 'heart':
        recommendedHairstyle = 'شعر جانبي متوسط الطول مع تصفيف خلفي ناعم لموازنة الجبين العريض';
        recommendedBeardStyle = 'لحية ممتلئة عند خط الفك لإعطاء امتلاء طبيعي للذقن الحاد';
        rationale.push('الوجه المثلث/القلبي يحتاج إلى امتلاء سفلي لتعويض حدة الذقن.');
        break;
      case 'oblong':
        recommendedHairstyle = 'قصة قصيرة كلاسيكية متناسقة مع تجنب الفوليوم المفرط أعلى الرأس';
        recommendedBeardStyle = 'لحية جانبية عريضة قليلاً لكسر استطالة الوجه';
        rationale.push('الوجه الطويل يفضل تجنب الارتفاع الرأسي الزائد لعدم مضاعفة الطول.');
        break;
    }

    // Hair texture adjustments
    if (params.hairTexture === 'curly' || params.hairTexture === 'coily') {
      rationale.push('الشعر الكيرلي/المموج يحتاج لمرطب مائي وسيروم طبيعي قبل التثبيت لتجنب التقصف والجفاف.');
      cautionaryNotes.push('تجنب استخدام مجفف الشعر بدرجات حرارة قصوى قرب موعد الزفة.');
    } else if (params.hairTexture === 'thinning') {
      recommendedHairstyle += ' مع تطبيق بودرة التكثيف المطفية (Matte Texture Powder)';
      cautionaryNotes.push('تجنب دهانات الجل اللامعة الثقيلة لأنها تكشف فروة الرأس.');
    }

    // Suit considerations
    if (params.suitType.includes('توكسيدو') || params.suitType.includes('ساتان')) {
      rationale.push('بدلة التوكسيدو الملكية تتكامل تقليدياً مع التصفيف الكلاسيكي المصقول اللامع قليلاً.');
    }

    // Preparation timeline advice
    if (params.beardDensity === 'heavy') {
      prepDays = 2;
      rationale.push('اللحية الكثيفة يفضل تحديدها وتنظيفها قبل الزفاف بـ 24-48 ساعة لتخفيف احمرار البشرة.');
    }

    return {
      faceShape: params.faceShape,
      hairTexture: params.hairTexture,
      beardDensity: params.beardDensity,
      suitType: params.suitType,
      weddingTheme: params.weddingTheme,
      recommendedHairstyle,
      recommendedBeardStyle,
      prepScheduleDaysBefore: prepDays,
      dayOfTimelineRecommendation: `الحضور للصالون قبل ميعاد الزفة بـ 3.5 ساعات لإنجاز الباقة الملكية والماسكات دون أي تسرع`,
      rationale,
      cautionaryNotes,
    };
  }

  // =========================================================================
  // 10. Operations Radar & Real-Time Alerts
  // =========================================================================

  public getRadarAlerts(businessId: string, branchId?: string): BarberRadarItemV2[] {
    this.assertTenantContext(businessId);
    const persisted = this.get<BarberRadarItemV2[]>(BARBER_V2_STORAGE_KEYS.RADAR, initialRadarItemsV2).filter(
      (r) => r.businessId === businessId && !r.resolved
    );

    // Dynamic checks:
    // 1. Low stock alert from Supplies
    const supplies = barberStorage.getSupplies(businessId, branchId);
    for (const sup of supplies) {
      if (sup.quantity <= sup.minThreshold && !persisted.some((p) => p.category === 'low_stock' && p.title.includes(sup.name))) {
        persisted.push({
          id: `dyn_low_stock_${sup.id}`,
          businessId,
          branchId: sup.branchId,
          severity: sup.quantity === 0 ? 'critical' : 'warning',
          category: 'low_stock',
          title: `نقص مخزون: المستحضر (${sup.name})`,
          message: `الرصيد المتاح حالياً ${sup.quantity} ${sup.unit} وهو أقل من أو يساوي حد الأمان (${sup.minThreshold}).`,
          actionLabel: 'طلب مستلزمات حلاقة',
          resolved: false,
          timestamp: new Date().toISOString(),
        });
      }
    }

    // 2. High capacity alert
    const chairs = this.getChairs(businessId, branchId);
    const occupiedChairs = chairs.filter((c) => c.status === 'occupied').length;
    if (chairs.length > 0 && occupiedChairs / chairs.length >= 0.75) {
      if (!persisted.some((p) => p.category === 'capacity_overload')) {
        persisted.push({
          id: `dyn_cap_${businessId}`,
          businessId,
          severity: 'warning',
          category: 'capacity_overload',
          title: 'ضغط تشغيلي مرتفع في صالة الحلاقة',
          message: `نسبة إشغال الكراسي بلغت ${Math.round((occupiedChairs / chairs.length) * 100)}% (${occupiedChairs} من ${chairs.length} كراسي مشغولة).`,
          actionLabel: 'معاينة شواغر الكراسي',
          resolved: false,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return persisted;
  }

  public dismissRadarAlert(id: string, businessId: string, actingUserId?: string): void {
    this.assertTenantContext(businessId);
    this.enforcePermission('barber.manage_radar', actingUserId);
    const all = this.get<BarberRadarItemV2[]>(BARBER_V2_STORAGE_KEYS.RADAR, initialRadarItemsV2);
    const item = all.find((r) => r.id === id && r.businessId === businessId);
    if (item) {
      item.resolved = true;
      this.set(BARBER_V2_STORAGE_KEYS.RADAR, all);
    }
  }
}

export const barberV2Storage = new BarberV2StorageService();
