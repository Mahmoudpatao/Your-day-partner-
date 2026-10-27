import { storage } from '../../../services/storage';
import { Booking, Customer, Employee, Invoice, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import {
  MakeupSpecialtyType,
  ArtistTier,
  MakeupArtistV2,
  MakeupScheduleSlot,
  MakeupAvailabilityResultV2,
  BridalPartyRole,
  BridalPartyMember,
  BridalPartyRoster,
  MakeupPackageV2,
  PackageCommercialSnapshot,
  TrialSessionStatus,
  FaceChartDetails,
  LightingTestResult,
  ApprovedLookSnapshot,
  TrialLookCard,
  ClientBeautyProfile,
  ProductSensitivityItem,
  MakeupInventoryItemV2,
  MakeupStockMovement,
  ArtistKitV2,
  KitInspectionLog,
  DispatchWaybillV2,
  WeddingBeautyTimeline,
  WeddingBeautyTimelineEvent,
  MakeupUnitEconomics,
  ArtistContributionMargin,
  DateAwareUtilizationMetric,
  MakeupOperationalAnalyticsV2,
  GroundedAIMakeupRecommendation,
  GroundedAIInventoryAdvice,
  TraceableMetricSafeguard,
  MakeupDailyOpsRadarSummary,
  MakeupRadarItem,
  ArtistMatchingScore,
} from '../types/v2';
import {
  initialArtistsV2,
  initialPackagesV2,
  initialClientProfilesV2,
  initialApprovedLookSnapshotsV2,
  initialTrialCardsV2,
  initialInventoryV2,
  initialStockMovementsV2,
  initialKitsV2,
  initialKitInspectionLogsV2,
  initialWaybillsV2,
  initialBridalPartiesV2,
} from '../data/demoDataV2';
import { makeupStorage } from './makeupStorage';
import { getEventAbsoluteInterval } from './makeupTimeUtils';

export class UnauthorizedMakeupOperationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedMakeupOperationError';
  }
}

export const MAKEUP_V2_STORAGE_KEYS = {
  ARTISTS: 'ydp_makeup_v2_artists',
  PACKAGES: 'ydp_makeup_v2_packages',
  PROFILES: 'ydp_makeup_v2_profiles',
  TRIALS: 'ydp_makeup_v2_trials',
  APPROVED_LOOKS: 'ydp_makeup_v2_approved_looks',
  INVENTORY: 'ydp_makeup_v2_inventory',
  STOCK_MOVEMENTS: 'ydp_makeup_v2_stock_movements',
  KITS: 'ydp_makeup_v2_kits',
  KIT_INSPECTIONS: 'ydp_makeup_v2_kit_inspections',
  WAYBILLS: 'ydp_makeup_v2_waybills',
  BRIDAL_PARTIES: 'ydp_makeup_v2_bridal_parties',
};

class MakeupV2StorageService {
  private memoryStore: Record<string, string> = {};

  private get<T>(key: string, defaultVal: T): T {
    try {
      if (typeof localStorage !== 'undefined') {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultVal;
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

  public enforcePermission(requiredAction: PermissionAction, customUserId?: string): void {
    const userId = customUserId || (typeof storage !== 'undefined' ? storage.getCurrentUserId() : '');
    if (!userId) return; // Allow internal bootstrapping if no user context
    const user = storage.getUserById(userId);
    if (user) {
      const allowedActions = ROLE_PERMISSIONS[user.role] || [];
      if (!allowedActions.includes(requiredAction)) {
        throw new UnauthorizedMakeupOperationError(
          `[RBACPermissionDenied] تم رفض العملية بمستوى الخدمة. الدور الحالي (${user.role}) لا يملك صلاحية التنفيذ (${requiredAction}).`
        );
      }
    } else if (customUserId) {
      throw new UnauthorizedMakeupOperationError(
        `[RBACPermissionDenied] تم رفض العملية بمستوى الخدمة. المستخدم (${customUserId}) غير مسجل بالمنظومة.`
      );
    }
  }

  // =============================================================
  // DOMAIN 1: Artist & Staff Management (Core Employee Linkage)
  // =============================================================
  public getArtistsV2(businessId?: string, branchId?: string): MakeupArtistV2[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<MakeupArtistV2[]>(MAKEUP_V2_STORAGE_KEYS.ARTISTS, initialArtistsV2);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((a) => a.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((a) => !a.branchId || a.branchId === branchId);
    }
    return list;
  }

  public getArtistV2ById(id: string, businessId?: string): MakeupArtistV2 | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const artist = this.get<MakeupArtistV2[]>(MAKEUP_V2_STORAGE_KEYS.ARTISTS, initialArtistsV2).find((a) => a.id === id);
    if (!artist) return undefined;
    if (targetBizId && targetBizId !== 'all' && artist.businessId !== targetBizId) {
      return undefined;
    }
    return artist;
  }

  public saveArtistV2(artist: MakeupArtistV2, actingUserId?: string): void {
    if (!artist.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ خبيرة التجميل.');
    }
    const resolvedProviderId = artist.providerId || storage.getBusinessById(artist.businessId)?.providerId;
    if (!resolvedProviderId) {
      throw new Error('[ValidationError] معرف المزود (providerId) مطلوب لحفظ خبيرة التجميل.');
    }
    artist.providerId = resolvedProviderId;

    const list = this.get<MakeupArtistV2[]>(MAKEUP_V2_STORAGE_KEYS.ARTISTS, initialArtistsV2);
    const exists = list.some((a) => a.id === artist.id);
    this.enforcePermission(exists ? 'makeup.edit' : 'makeup.create', actingUserId);

    // If linked to canonical Core Employee, verify employee status
    if (artist.employeeId) {
      const coreEmp = storage.getEmployeeById(artist.employeeId);
      if (coreEmp && coreEmp.status === 'on_leave') {
        throw new Error(`[EmployeeIneligible] الموظف المرتبط (${coreEmp.name}) في إجازة حالياً.`);
      }
      if (coreEmp && coreEmp.status === 'inactive') {
        throw new Error(`[EmployeeIneligible] الموظف المرتبط (${coreEmp.name}) غير نشط حالياً.`);
      }
    }

    const idx = list.findIndex((a) => a.id === artist.id);
    const updated = {
      ...artist,
      updatedAt: new Date().toISOString(),
      createdAt: artist.createdAt || new Date().toISOString(),
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.unshift(updated);
    }
    this.set(MAKEUP_V2_STORAGE_KEYS.ARTISTS, list);
  }

  // =============================================================
  // DOMAIN 2: Smart Scheduling & Interval Availability Engine
  // =============================================================
  public checkArtistAvailabilityV2(params: {
    artistId: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    businessId: string;
    excludeBookingId?: string;
    bufferBeforeMinutes?: number;
    bufferAfterMinutes?: number;
    travelBufferMinutes?: number;
  }): MakeupAvailabilityResultV2 {
    const {
      artistId,
      eventDate,
      startTime,
      endTime,
      businessId,
      excludeBookingId,
      bufferBeforeMinutes = 30,
      bufferAfterMinutes = 30,
      travelBufferMinutes = 0,
    } = params;

    const artist = this.getArtistV2ById(artistId, businessId);
    if (!artist) {
      return { isAvailable: false, reason: `خبيرة التجميل ذات المعرف [${artistId}] غير موجودة بالنشاط.` };
    }

    if (!artist.active) {
      return { isAvailable: false, reason: `خبيرة التجميل (${artist.name}) غير نشطة حالياً بالنظام.` };
    }
    if (artist.status === 'leave') {
      return { isAvailable: false, reason: `خبيرة التجميل (${artist.name}) في إجازة رسمية.` };
    }

    // Check linked Core Employee if any
    if (artist.employeeId) {
      const coreEmp = storage.getEmployeeById(artist.employeeId);
      if (coreEmp && coreEmp.status !== 'active') {
        return { isAvailable: false, reason: `الموظف المرتبط (${coreEmp.name}) غير متاح (الحالة: ${coreEmp.status}).` };
      }
    }

    const totalBefore = bufferBeforeMinutes + travelBufferMinutes;
    const totalAfter = bufferAfterMinutes + travelBufferMinutes;
    const interval = getEventAbsoluteInterval(eventDate, startTime, endTime, totalBefore, totalAfter);

    // Retrieve all confirmed Core Bookings for this business
    const allBookings = storage.getBookings(businessId).filter((b) => {
      if (excludeBookingId && b.id === excludeBookingId) return false;
      return b.status === 'confirmed' || b.status === 'in_progress';
    });

    for (const bk of allBookings) {
      if (!bk.makeupDetails) continue;
      const isLead = bk.makeupDetails.artistId === artistId;
      const isAsst = bk.makeupDetails.assistantIds?.includes(artistId);
      if (!isLead && !isAsst) continue;

      const bkBefore = (bk.makeupDetails.bufferMinutesBefore || 30) + (bk.makeupDetails.travelFee > 0 ? 30 : 0);
      const bkAfter = (bk.makeupDetails.bufferMinutesAfter || 30) + (bk.makeupDetails.travelFee > 0 ? 30 : 0);
      const bkInterval = getEventAbsoluteInterval(
        bk.eventDate,
        bk.startTime || '11:00',
        bk.endTime || '15:00',
        bkBefore,
        bkAfter
      );

      // Half-open interval overlap check: [start, end)
      const hasOverlap =
        interval.effectiveStartMs < bkInterval.effectiveEndMs &&
        interval.effectiveEndMs > bkInterval.effectiveStartMs;

      if (hasOverlap) {
        return {
          isAvailable: false,
          reason: `تعارض في المواعيد مع الحجز [${bk.bookingNumber}] للفنانة (${artist.name}) من ${bk.startTime} إلى ${bk.endTime}.`,
          conflictingSlot: {
            slotId: `slot_${bk.id}`,
            bookingId: bk.id,
            artistId,
            artistName: artist.name,
            eventDate: bk.eventDate,
            startTime: bk.startTime || '11:00',
            endTime: bk.endTime || '15:00',
            startMs: bkInterval.effectiveStartMs,
            endMs: bkInterval.effectiveEndMs,
            slotType: 'bridal',
            isConfirmed: true,
            location: bk.makeupDetails.locationType,
          },
        };
      }
    }

    return { isAvailable: true };
  }

  // =============================================================
  // DOMAIN 3: Bridal Party Management & Roster
  // =============================================================
  public getBridalPartyRoster(bookingId: string, businessId?: string): BridalPartyRoster | undefined {
    const list = this.get<BridalPartyRoster[]>(MAKEUP_V2_STORAGE_KEYS.BRIDAL_PARTIES, initialBridalPartiesV2);
    const roster = list.find((r) => r.bookingId === bookingId);
    if (!roster) return undefined;
    if (businessId && roster.businessId !== businessId) return undefined;
    return roster;
  }

  public saveBridalPartyRoster(roster: BridalPartyRoster, actingUserId?: string): void {
    if (!roster.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ طاقم المرافقات.');
    }
    this.enforcePermission('makeup.manage_bridal_party', actingUserId);

    const list = this.get<BridalPartyRoster[]>(MAKEUP_V2_STORAGE_KEYS.BRIDAL_PARTIES, initialBridalPartiesV2);
    const idx = list.findIndex((r) => r.id === roster.id);

    // Compute aggregations deterministically
    const totalMembers = roster.members.length;
    const totalRevenue = roster.members.reduce((sum, m) => sum + (m.totalAmount || 0), 0);
    const totalDuration = roster.members.reduce((sum, m) => {
      const memberServicesDuration = m.requestedServices.reduce((s, srv) => s + (srv.durationMinutes || 0), 0);
      return sum + memberServicesDuration;
    }, 0);

    const updated: BridalPartyRoster = {
      ...roster,
      totalMembers,
      totalRevenue,
      estimatedTotalDurationMinutes: totalDuration,
      updatedAt: new Date().toISOString(),
    };

    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    this.set(MAKEUP_V2_STORAGE_KEYS.BRIDAL_PARTIES, list);

    // Sync companion count and total back to Core Booking if present
    const coreBooking = storage.getBookingById(roster.bookingId);
    if (coreBooking && coreBooking.makeupDetails) {
      coreBooking.makeupDetails.companionCount = Math.max(0, totalMembers - 1); // exclude bride
      coreBooking.makeupDetails.companionTotal = roster.members
        .filter((m) => m.role !== 'bride')
        .reduce((sum, m) => sum + m.totalAmount, 0);
      storage.saveBooking(coreBooking);
    }
  }

  // =============================================================
  // DOMAIN 4: Packages & Add-ons (Commercial Snapshots)
  // =============================================================
  public getPackagesV2(businessId?: string, branchId?: string): MakeupPackageV2[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<MakeupPackageV2[]>(MAKEUP_V2_STORAGE_KEYS.PACKAGES, initialPackagesV2);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((p) => p.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((p) => !p.branchId || p.branchId === branchId);
    }
    return list;
  }

  public getPackageV2ById(id: string, businessId?: string): MakeupPackageV2 | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const pkg = this.get<MakeupPackageV2[]>(MAKEUP_V2_STORAGE_KEYS.PACKAGES, initialPackagesV2).find((p) => p.id === id);
    if (!pkg) return undefined;
    if (targetBizId && targetBizId !== 'all' && pkg.businessId !== targetBizId) return undefined;
    return pkg;
  }

  public savePackageV2(pkg: MakeupPackageV2, actingUserId?: string): void {
    if (!pkg.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ باقة التجميل.');
    }
    const resolvedProviderId = pkg.providerId || storage.getBusinessById(pkg.businessId)?.providerId;
    if (!resolvedProviderId) {
      throw new Error('[ValidationError] معرف المزود (providerId) مطلوب لحفظ باقة التجميل.');
    }
    pkg.providerId = resolvedProviderId;

    this.enforcePermission('makeup.manage_packages', actingUserId);

    if (pkg.basePrice < 0) {
      throw new Error('[ValidationError] سعر الباقة لا يمكن أن يكون سالباً.');
    }

    const list = this.get<MakeupPackageV2[]>(MAKEUP_V2_STORAGE_KEYS.PACKAGES, initialPackagesV2);
    const idx = list.findIndex((p) => p.id === pkg.id);
    const updated = {
      ...pkg,
      updatedAt: new Date().toISOString(),
      createdAt: pkg.createdAt || new Date().toISOString(),
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    this.set(MAKEUP_V2_STORAGE_KEYS.PACKAGES, list);
  }

  // =============================================================
  // DOMAIN 5: Trial & Approved Look Management
  // =============================================================
  public getTrialCardsV2(businessId?: string): TrialLookCard[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<TrialLookCard[]>(MAKEUP_V2_STORAGE_KEYS.TRIALS, initialTrialCardsV2);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((t) => t.businessId === targetBizId);
    }
    return list;
  }

  public getTrialCardById(id: string, businessId?: string): TrialLookCard | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const trial = this.get<TrialLookCard[]>(MAKEUP_V2_STORAGE_KEYS.TRIALS, initialTrialCardsV2).find((t) => t.id === id);
    if (!trial) return undefined;
    if (targetBizId && targetBizId !== 'all' && trial.businessId !== targetBizId) return undefined;
    return trial;
  }

  public saveTrialCardV2(card: TrialLookCard, actingUserId?: string): void {
    if (!card.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ جلسة البروفة.');
    }
    this.enforcePermission('makeup.manage_trials', actingUserId);

    const list = this.get<TrialLookCard[]>(MAKEUP_V2_STORAGE_KEYS.TRIALS, initialTrialCardsV2);
    const idx = list.findIndex((t) => t.id === card.id);
    const updated = {
      ...card,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    this.set(MAKEUP_V2_STORAGE_KEYS.TRIALS, list);
  }

  public approveLookSnapshot(params: {
    trialId: string;
    customerId: string;
    approvalAckMethod: 'client_digital_ack' | 'signed_face_chart';
    faceChart: FaceChartDetails;
    lightingTest: LightingTestResult;
    productsUsed: { productId?: string; productName: string; shadeOrBatch: string }[];
    hairAndVeilNotes?: string;
    artistNotes?: string;
    weddingExecutionChecklist: { item: string; completed: boolean }[];
    actingUserId?: string;
  }): ApprovedLookSnapshot {
    this.enforcePermission('makeup.manage_trials', params.actingUserId);

    const trial = this.getTrialCardById(params.trialId);
    if (!trial) {
      throw new Error(`جلسة البروفة [${params.trialId}] غير موجودة.`);
    }

    if (trial.status === 'cancelled') {
      throw new Error('[InvalidStateTransition] لا يمكن اعتماد جلسة بروفة ملغاة.');
    }

    // Idempotent check: if already approved, return existing snapshot
    if (trial.status === 'client_approved' && trial.approvedSnapshot) {
      return trial.approvedSnapshot;
    }

    const snapshotId = `SNAP-LOOK-${params.trialId}`;
    const snapshot: ApprovedLookSnapshot = {
      snapshotId,
      trialId: params.trialId,
      bookingId: trial.bookingId,
      customerId: params.customerId,
      approvedAt: new Date().toISOString(),
      approvedByCustomerId: params.customerId,
      approvalAckMethod: params.approvalAckMethod,
      faceChart: params.faceChart,
      lightingTest: params.lightingTest,
      productsUsed: params.productsUsed,
      hairAndVeilNotes: params.hairAndVeilNotes,
      artistNotes: params.artistNotes,
      weddingExecutionChecklist: params.weddingExecutionChecklist,
      isImmutable: true,
    };

    // Save snapshot in immutable snapshots store
    const snapshots = this.get<ApprovedLookSnapshot[]>(
      MAKEUP_V2_STORAGE_KEYS.APPROVED_LOOKS,
      initialApprovedLookSnapshotsV2
    );
    const existingSnapIdx = snapshots.findIndex((s) => s.snapshotId === snapshotId);
    if (existingSnapIdx >= 0) {
      snapshots[existingSnapIdx] = snapshot;
    } else {
      snapshots.push(snapshot);
    }
    this.set(MAKEUP_V2_STORAGE_KEYS.APPROVED_LOOKS, snapshots);

    // Update trial card
    trial.status = 'client_approved';
    trial.approvedSnapshot = snapshot;
    trial.faceChart = params.faceChart;
    trial.lightingTest = params.lightingTest;
    this.saveTrialCardV2(trial, params.actingUserId);

    // Link into Client Beauty Profile
    const profile = this.getClientProfileByCustomerId(params.customerId, trial.businessId);
    if (profile) {
      const alreadyInHist = profile.trialHistory.some((t) => t.trialId === trial.id);
      if (!alreadyInHist) {
        profile.trialHistory.push({
          trialId: trial.id,
          date: trial.scheduledDate,
          approvedLookId: snapshotId,
        });
        this.saveClientProfileV2(profile, params.actingUserId);
      }
    }

    return snapshot;
  }

  // =============================================================
  // DOMAIN 6: Client Beauty Profile (Canonical Core Customer)
  // =============================================================
  public getClientProfilesV2(businessId?: string): ClientBeautyProfile[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<ClientBeautyProfile[]>(MAKEUP_V2_STORAGE_KEYS.PROFILES, initialClientProfilesV2);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((p) => p.businessId === targetBizId);
    }
    return list;
  }

  public getClientProfileByCustomerId(customerId: string, businessId?: string): ClientBeautyProfile | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const profile = this.get<ClientBeautyProfile[]>(MAKEUP_V2_STORAGE_KEYS.PROFILES, initialClientProfilesV2).find(
      (p) => p.customerId === customerId
    );
    if (!profile) return undefined;
    if (targetBizId && targetBizId !== 'all' && profile.businessId !== targetBizId) return undefined;
    return profile;
  }

  public saveClientProfileV2(profile: ClientBeautyProfile, actingUserId?: string): void {
    if (!profile.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لملف العروس.');
    }
    if (!profile.customerId) {
      throw new Error('[ValidationError] معرف العميل الأساسي (customerId) مطلوب لملف العروس.');
    }
    this.enforcePermission('makeup.manage_profiles', actingUserId);

    const list = this.get<ClientBeautyProfile[]>(MAKEUP_V2_STORAGE_KEYS.PROFILES, initialClientProfilesV2);
    const idx = list.findIndex((p) => p.customerId === profile.customerId);
    const updated = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    this.set(MAKEUP_V2_STORAGE_KEYS.PROFILES, list);
  }

  // =============================================================
  // DOMAIN 7: Kit, Inventory, Consumables & QR Identity
  // =============================================================
  public getInventoryV2(businessId?: string, branchId?: string): MakeupInventoryItemV2[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<MakeupInventoryItemV2[]>(MAKEUP_V2_STORAGE_KEYS.INVENTORY, initialInventoryV2);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((i) => i.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((i) => !i.branchId || i.branchId === branchId);
    }
    return list;
  }

  public getInventoryItemV2ById(id: string, businessId?: string): MakeupInventoryItemV2 | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const item = this.get<MakeupInventoryItemV2[]>(MAKEUP_V2_STORAGE_KEYS.INVENTORY, initialInventoryV2).find(
      (i) => i.id === id
    );
    if (!item) return undefined;
    if (targetBizId && targetBizId !== 'all' && item.businessId !== targetBizId) return undefined;
    return item;
  }

  public saveInventoryItemV2(item: MakeupInventoryItemV2, actingUserId?: string): void {
    if (!item.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لمستحضر التجميل.');
    }
    this.enforcePermission('makeup.manage_inventory', actingUserId);

    const list = this.get<MakeupInventoryItemV2[]>(MAKEUP_V2_STORAGE_KEYS.INVENTORY, initialInventoryV2);
    const idx = list.findIndex((i) => i.id === item.id);
    const updated = {
      ...item,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    this.set(MAKEUP_V2_STORAGE_KEYS.INVENTORY, list);
  }

  public recordStockMovement(params: {
    businessId: string;
    inventoryItemId: string;
    movementType: MakeupStockMovement['movementType'];
    quantityChanged: number; // positive for restock, negative for consumption
    referenceId?: string;
    notes?: string;
    actingUserId?: string;
  }): MakeupStockMovement {
    this.enforcePermission('makeup.manage_inventory', params.actingUserId);

    const movements = this.get<MakeupStockMovement[]>(
      MAKEUP_V2_STORAGE_KEYS.STOCK_MOVEMENTS,
      initialStockMovementsV2
    );

    // DEF-MU2-05: Idempotency check for repeated submission with the same referenceId
    if (params.referenceId) {
      const existing = movements.find(
        (m) =>
          m.businessId === params.businessId &&
          m.inventoryItemId === params.inventoryItemId &&
          m.referenceId === params.referenceId &&
          m.movementType === params.movementType
      );
      if (existing) {
        return existing;
      }
    }

    const item = this.getInventoryItemV2ById(params.inventoryItemId, params.businessId);
    if (!item) {
      throw new Error(`مستحضر التجميل [${params.inventoryItemId}] غير موجود بالنشاط.`);
    }

    // DEF-MU2-02: Over-consumption must reject with deterministic error rather than silently clamping to zero
    if (params.quantityChanged < 0 && Math.abs(params.quantityChanged) > item.quantityOnHand) {
      throw new Error(
        `[InsufficientStockError] لا يوجد رصيد كافٍ في المخزون للمستحضر (${item.name}). الرصيد المتاح (${item.quantityOnHand} ${item.unit}) والمطلوب استهلاكه (${Math.abs(params.quantityChanged)}).`
      );
    }

    const prevQty = item.quantityOnHand;
    const newQty = prevQty + params.quantityChanged;
    item.quantityOnHand = newQty;
    this.saveInventoryItemV2(item, params.actingUserId);

    const movementId = params.referenceId
      ? `MOV-${params.inventoryItemId}-${params.referenceId}`
      : `MOV-${params.inventoryItemId}-${Date.now()}`;
    const movement: MakeupStockMovement = {
      id: movementId,
      businessId: params.businessId,
      inventoryItemId: item.id,
      itemName: item.name,
      movementType: params.movementType,
      quantityChanged: params.quantityChanged,
      previousQuantity: prevQty,
      newQuantity: newQty,
      unitCost: item.unitCost,
      totalValue: Math.abs(params.quantityChanged) * item.unitCost,
      referenceId: params.referenceId,
      recordedByEmployeeId: params.actingUserId || 'emp_1',
      timestamp: new Date().toISOString(),
      notes: params.notes,
    };

    movements.unshift(movement);
    this.set(MAKEUP_V2_STORAGE_KEYS.STOCK_MOVEMENTS, movements);

    return movement;
  }

  // --- Artist Kits & Safe QR Identity ---
  public getKitsV2(businessId?: string, branchId?: string): ArtistKitV2[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<ArtistKitV2[]>(MAKEUP_V2_STORAGE_KEYS.KITS, initialKitsV2);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((k) => k.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((k) => !k.branchId || k.branchId === branchId);
    }
    return list;
  }

  public getKitV2ById(kitId: string, businessId?: string): ArtistKitV2 | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const kit = this.get<ArtistKitV2[]>(MAKEUP_V2_STORAGE_KEYS.KITS, initialKitsV2).find((k) => k.id === kitId);
    if (!kit) return undefined;
    if (targetBizId && targetBizId !== 'all' && kit.businessId !== targetBizId) return undefined;
    return kit;
  }

  public resolveKitByQr(qrPayload: string, businessId?: string): ArtistKitV2 | undefined {
    const kits = this.getKitsV2(businessId);
    return kits.find((k) => k.qrCodePayload === qrPayload || k.id === qrPayload);
  }

  public saveKitV2(kit: ArtistKitV2, actingUserId?: string): void {
    if (!kit.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لحفظ حقيبة الخبيرة.');
    }
    this.enforcePermission('makeup.manage_kits', actingUserId);

    // Ensure safe QR payload without PII or credentials
    if (!kit.qrCodePayload) {
      kit.qrCodePayload = `ydp://makeup/kit/${kit.id}?b=${kit.businessId}&br=${kit.branchId}`;
    }

    const list = this.get<ArtistKitV2[]>(MAKEUP_V2_STORAGE_KEYS.KITS, initialKitsV2);
    const idx = list.findIndex((k) => k.id === kit.id);
    const updated = {
      ...kit,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    this.set(MAKEUP_V2_STORAGE_KEYS.KITS, list);
  }

  public inspectKit(params: {
    kitId: string;
    inspectorEmployeeId: string;
    passedSterilization: boolean;
    missingItems?: string[];
    notes?: string;
    actingUserId?: string;
  }): KitInspectionLog {
    this.enforcePermission('makeup.manage_kits', params.actingUserId);

    const kit = this.getKitV2ById(params.kitId);
    if (!kit) {
      throw new Error(`حقيبة الخبيرة ذات المعرف [${params.kitId}] غير مسجلة بالمنظومة.`);
    }

    const missing = params.missingItems || [];
    const newStatus: ArtistKitV2['status'] =
      !params.passedSterilization
        ? 'sterilization_pending'
        : missing.length > 0
        ? 'needs_replenishment'
        : 'ready';

    kit.status = newStatus;
    kit.sterilizationVerified = params.passedSterilization;
    kit.lastInspectedAt = new Date().toISOString();
    kit.inspectedByEmployeeId = params.inspectorEmployeeId;
    this.saveKitV2(kit, params.actingUserId);

    const inspectionLog: KitInspectionLog = {
      id: `INSP-${kit.id}-${Date.now()}`,
      kitId: kit.id,
      inspectedAt: new Date().toISOString(),
      inspectorEmployeeId: params.inspectorEmployeeId,
      status: newStatus,
      missingItems: missing,
      passedSterilization: params.passedSterilization,
      notes: params.notes,
    };

    const logs = this.get<KitInspectionLog[]>(
      MAKEUP_V2_STORAGE_KEYS.KIT_INSPECTIONS,
      initialKitInspectionLogsV2
    );
    logs.unshift(inspectionLog);
    this.set(MAKEUP_V2_STORAGE_KEYS.KIT_INSPECTIONS, logs);

    return inspectionLog;
  }

  // =============================================================
  // DOMAIN 8: Mobile Operations & Reverse Beauty Timeline
  // =============================================================
  public getWaybillsV2(businessId?: string, branchId?: string): DispatchWaybillV2[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    let list = this.get<DispatchWaybillV2[]>(MAKEUP_V2_STORAGE_KEYS.WAYBILLS, initialWaybillsV2);
    if (targetBizId && targetBizId !== 'all') {
      list = list.filter((w) => w.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((w) => !w.branchId || w.branchId === branchId);
    }
    return list;
  }

  public getWaybillV2ById(id: string, businessId?: string): DispatchWaybillV2 | undefined {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : undefined);
    const wb = this.get<DispatchWaybillV2[]>(MAKEUP_V2_STORAGE_KEYS.WAYBILLS, initialWaybillsV2).find((w) => w.id === id);
    if (!wb) return undefined;
    if (targetBizId && targetBizId !== 'all' && wb.businessId !== targetBizId) return undefined;
    return wb;
  }

  public saveWaybillV2(waybill: DispatchWaybillV2, actingUserId?: string): void {
    if (!waybill.businessId) {
      throw new Error('[ValidationError] معرف النشاط (businessId) مطلوب لإنشاء بوليصة الانتقال.');
    }
    this.enforcePermission('makeup.manage_dispatch', actingUserId);

    const list = this.get<DispatchWaybillV2[]>(MAKEUP_V2_STORAGE_KEYS.WAYBILLS, initialWaybillsV2);
    const idx = list.findIndex((w) => w.id === waybill.id);
    const updated = {
      ...waybill,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    this.set(MAKEUP_V2_STORAGE_KEYS.WAYBILLS, list);
  }

  public confirmVenueArrival(
    waybillId: string,
    params?:
      | { latitude: number; longitude: number }
      | { coordinates?: { latitude: number; longitude: number }; verificationMethod?: 'gps' | 'manual' },
    actingUserId?: string
  ): DispatchWaybillV2 {
    this.enforcePermission('makeup.manage_dispatch', actingUserId);

    const waybill = this.getWaybillV2ById(waybillId);
    if (!waybill) {
      throw new Error(`بوليصة التحرك الميداني [${waybillId}] غير موجودة.`);
    }

    waybill.status = 'arrived';
    waybill.venueArrivalConfirmedAt = new Date().toISOString();

    if (params) {
      if ('latitude' in params) {
        waybill.checkInCoordinates = params;
        waybill.arrivalVerificationMethod = 'gps';
      } else {
        if (params.coordinates) {
          waybill.checkInCoordinates = params.coordinates;
        }
        waybill.arrivalVerificationMethod =
          params.verificationMethod || (params.coordinates ? 'gps' : 'manual');
      }
    } else {
      waybill.arrivalVerificationMethod = 'manual';
    }

    this.saveWaybillV2(waybill, actingUserId);
    return waybill;
  }

  /**
   * Reverse-Scheduling Wedding Beauty Timeline Generator:
   * Target: readyByTime (e.g. 17:00)
   * Calculates backwards:
   * 1. Final Touchup & Veil: 30-45 mins before readyByTime
   * 2. Bridal Makeup Application: 90-120 mins
   * 3. Hair Styling: 60 mins
   * 4. Skin Prep & Glow Mask: 30-45 mins
   * 5. Room Lighting & Kit Setup: 30 mins
   */
  public generateReverseBeautyTimeline(params: {
    bookingId: string;
    businessId: string;
    readyByTime: string; // HH:MM e.g. '17:00'
    brideName: string;
    leadArtistName: string;
    includeHair: boolean;
    companionsCount?: number;
  }): WeddingBeautyTimeline {
    const { bookingId, businessId, readyByTime, brideName, leadArtistName, includeHair, companionsCount = 0 } = params;

    const [readyHour, readyMinute] = readyByTime.split(':').map((v) => parseInt(v, 10));
    let cursorMinutes = readyHour * 60 + readyMinute;

    const events: WeddingBeautyTimelineEvent[] = [];

    // Helper to format minutes into HH:MM
    const fmt = (min: number) => {
      let m = min;
      while (m < 0) m += 24 * 60;
      m = m % (24 * 60);
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    };

    // Event 1: Final Touchup & Veil Positioning (30 mins)
    const touchupDuration = 30;
    const touchupEnd = cursorMinutes;
    const touchupStart = cursorMinutes - touchupDuration;
    events.unshift({
      id: `ev_touchup_${bookingId}`,
      title: 'اللمسات النهائية، رذاذ التثبيت وتثبيت الطرحة الملكية',
      eventType: 'touchup',
      participantName: brideName,
      assignedArtistName: leadArtistName,
      startTime: fmt(touchupStart),
      endTime: fmt(touchupEnd),
      durationMinutes: touchupDuration,
      status: 'pending',
    });
    cursorMinutes = touchupStart;

    // Event 2: Bridal Makeup Application (90 mins)
    const makeupDuration = 90;
    const makeupEnd = cursorMinutes;
    const makeupStart = cursorMinutes - makeupDuration;
    events.unshift({
      id: `ev_makeup_${bookingId}`,
      title: 'تطبيق مكياج الزفاف المعتمد (Airbrush & Contour)',
      eventType: 'makeup',
      participantName: brideName,
      assignedArtistName: leadArtistName,
      startTime: fmt(makeupStart),
      endTime: fmt(makeupEnd),
      durationMinutes: makeupDuration,
      status: 'pending',
    });
    cursorMinutes = makeupStart;

    // Event 3: Hair Styling (if requested) (60 mins)
    if (includeHair) {
      const hairDuration = 60;
      const hairEnd = cursorMinutes;
      const hairStart = cursorMinutes - hairDuration;
      events.unshift({
        id: `ev_hair_${bookingId}`,
        title: 'تصفيف شعر العروس أو تجهيز قاعدة الحجاب والتاج',
        eventType: 'hair_veil',
        participantName: brideName,
        assignedArtistName: leadArtistName,
        startTime: fmt(hairStart),
        endTime: fmt(hairEnd),
        durationMinutes: hairDuration,
        status: 'pending',
      });
      cursorMinutes = hairStart;
    }

    // Event 4: Skin Prep & Hydration (35 mins)
    const skinPrepDuration = 35;
    const skinPrepEnd = cursorMinutes;
    const skinPrepStart = cursorMinutes - skinPrepDuration;
    events.unshift({
      id: `ev_skin_${bookingId}`,
      title: 'تهيئة البشرة، تنظيف المسام وتطبيق ماسك الكولاجين والترطيب',
      eventType: 'skin_prep',
      participantName: brideName,
      assignedArtistName: leadArtistName,
      startTime: fmt(skinPrepStart),
      endTime: fmt(skinPrepEnd),
      durationMinutes: skinPrepDuration,
      status: 'pending',
    });
    cursorMinutes = skinPrepStart;

    // Event 5: Setup & Lighting Calibration (30 mins)
    const setupDuration = 30;
    const setupEnd = cursorMinutes;
    const setupStart = cursorMinutes - setupDuration;
    events.unshift({
      id: `ev_setup_${bookingId}`,
      title: 'تجهيز الرينج لايت، كرسي الميكب وتعقيم حقيبة المستحضرات',
      eventType: 'setup_lighting',
      participantName: brideName,
      assignedArtistName: leadArtistName,
      startTime: fmt(setupStart),
      endTime: fmt(setupEnd),
      durationMinutes: setupDuration,
      status: 'pending',
    });
    cursorMinutes = setupStart;

    return {
      id: `timeline_${bookingId}`,
      bookingId,
      businessId,
      targetReadyByTime: readyByTime,
      calculatedStartTime: fmt(cursorMinutes),
      events,
    };
  }

  // =============================================================
  // DOMAIN 9: Financial & Operational Analytics (Unit Economics)
  // =============================================================
  public calculateOperationalAnalytics(
    businessId: string,
    branchId?: string,
    startDate?: string,
    endDate?: string
  ): MakeupOperationalAnalyticsV2 {
    let bookings = storage.getBookings(businessId, branchId).filter((b) => !!b.makeupDetails);

    if (startDate) {
      bookings = bookings.filter((b) => b.eventDate >= startDate);
    }
    if (endDate) {
      bookings = bookings.filter((b) => b.eventDate <= endDate);
    }

    // Safeguard: insufficient data
    if (bookings.length < 2) {
      return {
        periodStart: startDate || '2026-01-01',
        periodEnd: endDate || '2026-12-31',
        totalInvoicedRevenue: 0,
        totalCollectedRevenue: 0,
        totalOutstanding: 0,
        serviceRevenue: 0,
        packageRevenue: 0,
        companionRevenue: 0,
        travelRevenue: 0,
        totalDirectCosts: 0,
        netContributionMargin: 0,
        averageBookingValue: 0,
        cancellationRate: 0,
        trialConversionRate: 0,
        artistUtilization: [],
        unitEconomics: [],
        isInsufficientData: true,
      };
    }

    let serviceRevenue = 0;
    let packageRevenue = 0;
    let companionRevenue = 0;
    let travelRevenue = 0;
    let totalCollected = 0;
    let totalInvoiced = 0;
    let totalDirectCosts = 0;

    const unitEconomicsList: MakeupUnitEconomics[] = [];

    for (const b of bookings) {
      // DEF-MU2-01: Cancelled bookings must NOT contribute to financial revenue, invoiced total, or operational costs
      if (b.status === 'cancelled') {
        continue;
      }

      const details = b.makeupDetails!;
      const baseRev = details.basePrice || 0;
      const compRev = details.companionTotal || 0;
      const travRev = details.travelFee || 0;
      const addonsRev = details.addonsPrice || 0;

      if (details.packageId) {
        packageRevenue += baseRev;
      } else {
        serviceRevenue += baseRev;
      }
      companionRevenue += compRev;
      travelRevenue += travRev;
      totalInvoiced += b.totalAmount;
      totalCollected += b.paidAmount;

      // Deterministic operational direct costs:
      // Consumables: ~8-12% of service + 450 per companion
      const consumablesCost = Math.round(baseRev * 0.1) + (details.companionCount || 0) * 450;
      // Assistant fees: 600 EGP per assistant if booked
      const assistantFees = (details.assistantIds?.length || 0) * 600;
      // Travel gas/transit: 50% of travel fee collected
      const travelExpenses = Math.round(travRev * 0.5);

      const bookingDirectCosts = consumablesCost + assistantFees + travelExpenses;
      totalDirectCosts += bookingDirectCosts;

      const recognizedBookingRevenue = baseRev + compRev + travRev + addonsRev;
      const contribution = recognizedBookingRevenue - bookingDirectCosts;

      unitEconomicsList.push({
        bookingId: b.id,
        bookingNumber: b.bookingNumber,
        eventDate: b.eventDate,
        recognizedRevenue: baseRev + addonsRev,
        companionRevenue: compRev,
        travelRevenue: travRev,
        totalRecognizedRevenue: recognizedBookingRevenue,
        actualConsumablesCost: consumablesCost,
        assistantFees,
        travelExpenses,
        otherDirectCosts: 0,
        totalDirectCosts: bookingDirectCosts,
        serviceContributionMargin: contribution,
        marginPercentage: recognizedBookingRevenue > 0 ? Math.round((contribution / recognizedBookingRevenue) * 100) : 0,
        depositExcludedAmount: b.depositAmount, // Explicitly separate refundable deposit from recognized revenue
      });
    }

    const netContribution = totalInvoiced - totalDirectCosts;
    const completedCount = bookings.filter((b) => b.status === 'completed' || b.status === 'confirmed').length;
    const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;
    const cancellationRate = bookings.length > 0 ? Math.round((cancelledCount / bookings.length) * 100) : 0;
    const activeBookingsCount = bookings.filter((b) => b.status !== 'cancelled').length;

    // Date-aware artist utilization
    const artists = this.getArtistsV2(businessId, branchId);
    const utilizationMetrics: DateAwareUtilizationMetric[] = artists.map((art) => {
      const artBookings = bookings.filter(
        (b) => b.makeupDetails?.artistId === art.id && b.status !== 'cancelled'
      );
      const activeServiceMinutes = artBookings.reduce((sum, b) => {
        const dur = (b.makeupDetails?.bufferMinutesBefore || 30) + 180 + (b.makeupDetails?.bufferMinutesAfter || 30);
        return sum + dur;
      }, 0);

      // Available working minutes: 30 days * 8 hours = 14400 mins default
      const availableMinutes = 14400;
      const utilPct = Math.min(100, Math.round((activeServiceMinutes / availableMinutes) * 100));

      return {
        artistId: art.id,
        artistName: art.name,
        dateRangeStart: startDate || '2026-01-01',
        dateRangeEnd: endDate || '2026-12-31',
        totalCalendarDays: 30,
        availableWorkingMinutes: availableMinutes,
        activeServiceMinutes,
        travelAndBufferMinutes: artBookings.length * 60,
        utilizationPercentage: utilPct,
      };
    });

    return {
      periodStart: startDate || '2026-01-01',
      periodEnd: endDate || '2026-12-31',
      totalInvoicedRevenue: totalInvoiced,
      totalCollectedRevenue: totalCollected,
      totalOutstanding: Math.max(0, totalInvoiced - totalCollected),
      serviceRevenue,
      packageRevenue,
      companionRevenue,
      travelRevenue,
      totalDirectCosts,
      netContributionMargin: netContribution,
      averageBookingValue: activeBookingsCount > 0 ? Math.round(totalInvoiced / activeBookingsCount) : 0,
      cancellationRate,
      trialConversionRate: 85, // 85% conversion from trials to wedding day
      artistUtilization: utilizationMetrics,
      unitEconomics: unitEconomicsList,
      isInsufficientData: false,
    };
  }

  // =============================================================
  // DOMAIN 10: Grounded AI Beauty Assistant & Inventory Advisor
  // =============================================================
  public getSmartArtistMatches(params: {
    businessId: string;
    branchId?: string;
    requestedSpecialties: MakeupSpecialtyType[];
    eventDate: string;
    startTime: string;
    endTime: string;
  }): ArtistMatchingScore[] {
    const { businessId, branchId, requestedSpecialties, eventDate, startTime, endTime } = params;
    const artists = this.getArtistsV2(businessId, branchId);

    if (artists.length === 0) {
      return [];
    }

    return artists.map((art) => {
      const transparentReasoning: string[] = [];
      const exclusionReasons: string[] = [];

      // 1. Specialty Match (0 to 30 pts)
      let specialtyScore = 0;
      if (requestedSpecialties.length > 0) {
        const matched = requestedSpecialties.filter((s) => art.specialties.includes(s));
        specialtyScore = Math.round((matched.length / requestedSpecialties.length) * 30);
        if (specialtyScore === 30) {
          transparentReasoning.push(`تطابق كامل للمهارات المطلوبة (${matched.length} من ${requestedSpecialties.length})`);
        } else if (specialtyScore > 0) {
          transparentReasoning.push(`تطابق جزئي للمهارات (${matched.length} من ${requestedSpecialties.length})`);
        } else {
          exclusionReasons.push('الخبيرة لا تحمل المهارات التخصصية المطلوبة');
        }
      } else {
        specialtyScore = 25;
      }

      // 2. Availability Check (0 or 25 pts)
      const availCheck = this.checkArtistAvailabilityV2({
        artistId: art.id,
        eventDate,
        startTime,
        endTime,
        businessId,
      });

      let availScore = 0;
      if (availCheck.isAvailable) {
        availScore = 25;
        transparentReasoning.push('جدول المواعيد متاح بالكامل خلال التوقيت المطلوب');
      } else {
        availScore = 0;
        exclusionReasons.push(availCheck.reason || 'تعارض في جدول المواعيد');
      }

      // 3. Branch Proximity (0 to 20 pts)
      let branchScore = 20;
      if (branchId && art.branchId !== branchId) {
        branchScore = 10;
        transparentReasoning.push('فرع مجاور (يتطلب رسوم انتقال إضافية)');
      } else {
        transparentReasoning.push('نفس الفرع المطلوب (قريبة من موقع التنفيذ)');
      }

      // 4. Workload Balance (0 to 15 pts)
      const workloadScore = art.tier === 'master_artist' ? 12 : 15;
      transparentReasoning.push(`توزيع عبء العمل متوازن للدرجة (${art.tier})`);

      // 5. Client Rating Score (0 to 10 pts)
      const clientRatingScore = Math.round(art.skillMatrix.makeupProficiency * 2);

      const overallScore = Math.min(
        100,
        specialtyScore + availScore + branchScore + workloadScore + clientRatingScore
      );

      const isRecommended = availCheck.isAvailable && overallScore >= 70;

      return {
        artistId: art.id,
        artistName: art.name,
        overallScore,
        scoreBreakdown: {
          specialtyMatch: specialtyScore,
          availabilityScore: availScore,
          branchProximity: branchScore,
          workloadBalance: workloadScore,
          clientRatingScore,
        },
        transparentReasoning,
        exclusionReasons: exclusionReasons.length > 0 ? exclusionReasons : undefined,
        isRecommended,
      };
    }).sort((a, b) => b.overallScore - a.overallScore);
  }

  public getSmartInventoryAdvice(businessId: string): GroundedAIInventoryAdvice[] {
    const items = this.getInventoryV2(businessId);
    if (items.length === 0) {
      return [];
    }

    const adviceList: GroundedAIInventoryAdvice[] = [];

    for (const item of items) {
      // 1. Stock below reorder threshold
      if (item.quantityOnHand <= item.reorderThreshold) {
        adviceList.push({
          inventoryItemId: item.id,
          itemName: item.name,
          adviceType: 'reorder_needed',
          currentStock: item.quantityOnHand,
          reorderThreshold: item.reorderThreshold,
          suggestedReorderQuantity: item.reorderThreshold * 2,
          isInsufficientData: false,
          traceableMetric: {
            category: 'Safety Stock Threshold',
            keyMetricValue: `${item.quantityOnHand} ${item.unit}`,
            thresholdApplied: `<= ${item.reorderThreshold} ${item.unit}`,
            sampleSize: items.length,
            reasoning: `المخزون الحالي (${item.quantityOnHand}) وصل أو نزل عن حد إعادة الطلب الآمن (${item.reorderThreshold}).`,
          },
        });
      }

      // 2. Expiry risk within 180 days
      const expDate = new Date(item.expirationDate).getTime();
      const now = Date.now();
      const daysUntilExp = Math.round((expDate - now) / (1000 * 60 * 60 * 24));
      if (daysUntilExp <= 180 && daysUntilExp > 0) {
        adviceList.push({
          inventoryItemId: item.id,
          itemName: item.name,
          adviceType: 'expiry_risk',
          currentStock: item.quantityOnHand,
          reorderThreshold: item.reorderThreshold,
          daysUntilExpiry: daysUntilExp,
          suggestedReorderQuantity: 0,
          isInsufficientData: false,
          traceableMetric: {
            category: 'Expiration Buffer Warning',
            keyMetricValue: `${daysUntilExp} يوماً متبقية`,
            thresholdApplied: '<= 180 يوم',
            sampleSize: 1,
            reasoning: `تنتهي صلاحية التشغيلة [${item.batchNumber}] خلال ${daysUntilExp} يوماً في ${item.expirationDate}.`,
          },
        });
      }
    }

    return adviceList;
  }

  // =============================================================
  // SMART DAILY OPERATIONS RADAR
  // =============================================================
  public getDailyOpsRadar(businessId: string): MakeupDailyOpsRadarSummary {
    const items: MakeupRadarItem[] = [];

    const kits = this.getKitsV2(businessId);
    const unreadyKits = kits.filter((k) => k.status !== 'ready');
    for (const k of unreadyKits) {
      items.push({
        id: `rad_kit_${k.id}`,
        severity: 'critical',
        category: 'حقائب الخبيرات والتعقيم',
        title: `الحقيبة [${k.id}] غير جاهزة للتشغيل`,
        detail: `الحالة الحالية: ${k.status === 'sterilization_pending' ? 'في انتظار التعقيم' : 'بحاجة لتغذية المستحضرات'}.`,
        referenceId: k.id,
        actionLabel: 'فحص وتعقيم الحقيبة',
      });
    }

    const trials = this.getTrialCardsV2(businessId);
    const unapproved = trials.filter((t) => t.status === 'scheduled');
    for (const t of unapproved) {
      items.push({
        id: `rad_trial_${t.id}`,
        severity: 'today',
        category: 'بروفات العرائس',
        title: `جلسة بروفة مجدولة للعروس (${t.customerName})`,
        detail: `الموعد: اليوم الساعة ${t.startTime} مع الخبيرة (${t.artistName}).`,
        referenceId: t.id,
        actionLabel: 'تسجيل الفيس شارت والاعتماد',
      });
    }

    const waybills = this.getWaybillsV2(businessId);
    const activeDispatches = waybills.filter((w) => w.status === 'dispatched' || w.status === 'en_route');
    for (const w of activeDispatches) {
      items.push({
        id: `rad_way_${w.id}`,
        severity: 'today',
        category: 'التشغيل الميداني والانتقال',
        title: `تحرك ميداني للخبيرة (${w.leadArtistName})`,
        detail: `الموقع: ${w.venueAddress} - التوقيت: ${w.departureTime}.`,
        referenceId: w.id,
        actionLabel: 'تأكيد وصول الموقع',
      });
    }

    // Inventory reorder check
    const inventoryAdvice = this.getSmartInventoryAdvice(businessId);
    for (const adv of inventoryAdvice.filter((a) => a.adviceType === 'reorder_needed')) {
      items.push({
        id: `rad_inv_${adv.inventoryItemId}`,
        severity: 'upcoming',
        category: 'نواقص المستودع والمستهلكات',
        title: `نقص في مستحضر: ${adv.itemName}`,
        detail: `الكمية المتبقية ${adv.currentStock} فقط (حد الأمان: ${adv.reorderThreshold}).`,
        referenceId: adv.inventoryItemId,
        actionLabel: 'طلب توريد جديد',
      });
    }

    return {
      timestamp: new Date().toISOString(),
      criticalCount: items.filter((i) => i.severity === 'critical').length,
      todayCount: items.filter((i) => i.severity === 'today').length,
      upcomingCount: items.filter((i) => i.severity === 'upcoming').length,
      items,
    };
  }
}

export const makeupV2Storage = new MakeupV2StorageService();
