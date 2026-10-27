import { storage } from '../../../services/storage';
import { Booking, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import {
  Suit,
  SuitCollection,
  SuitFitting,
  SuitAlteration,
  SuitAccessoryAddon,
  SuitReturnRecord,
} from '../types';
import {
  initialSuits,
  initialSuitCollections,
  initialSuitAccessories,
  initialSuitFittings,
  initialSuitAlterations,
  initialSuitReturns,
} from '../data/demoData';

export class UnauthorizedSuitOperationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedSuitOperationError';
  }
}

const SUIT_STORAGE_KEYS = {
  SUITS: 'ydp_suits',
  COLLECTIONS: 'ydp_suit_collections',
  ACCESSORIES: 'ydp_suit_accessories',
  FITTINGS: 'ydp_suit_fittings',
  ALTERATIONS: 'ydp_suit_alterations',
  RETURNS: 'ydp_suit_returns',
};

class SuitStorageService {
  private get<T>(key: string, defaultVal: T): T {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultVal;
    } catch {
      return defaultVal;
    }
  }

  private set<T>(key: string, val: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(val));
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
    }
  }

  // --- Suits ---
  public getSuits(businessId?: string, branchId?: string): Suit[] {
    let list = this.get<Suit[]>(SUIT_STORAGE_KEYS.SUITS, initialSuits);
    if (businessId) {
      list = list.filter((s) => s.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((s) => s.branchId === branchId);
    }
    return list;
  }

  public getSuitById(id: string): Suit | undefined {
    return this.get<Suit[]>(SUIT_STORAGE_KEYS.SUITS, initialSuits).find((s) => s.id === id);
  }

  public saveSuit(suit: Suit, actingUserId?: string): void {
    this.enforcePermission(suit.id && this.getSuitById(suit.id) ? 'suit.edit' : 'suit.create', actingUserId);
    const list = this.get<Suit[]>(SUIT_STORAGE_KEYS.SUITS, initialSuits);
    const idx = list.findIndex((s) => s.id === suit.id);
    const now = new Date().toISOString();
    const updatedSuit = {
      ...suit,
      updatedAt: now,
      createdAt: suit.createdAt || now,
    };
    if (idx >= 0) {
      list[idx] = updatedSuit;
    } else {
      list.unshift(updatedSuit);
    }
    this.set(SUIT_STORAGE_KEYS.SUITS, list);
  }

  public updateSuitStatus(id: string, status: Suit['status'], actingUserId?: string): void {
    this.enforcePermission('suit.edit', actingUserId);
    const list = this.get<Suit[]>(SUIT_STORAGE_KEYS.SUITS, initialSuits);
    const suit = list.find((s) => s.id === id);
    if (suit) {
      suit.status = status;
      suit.updatedAt = new Date().toISOString();
      this.set(SUIT_STORAGE_KEYS.SUITS, list);
    }
  }

  public deleteSuit(id: string, actingUserId?: string): void {
    this.enforcePermission('suit.delete', actingUserId);
    const list = this.get<Suit[]>(SUIT_STORAGE_KEYS.SUITS, initialSuits);
    this.set(
      SUIT_STORAGE_KEYS.SUITS,
      list.filter((s) => s.id !== id)
    );
  }

  // --- Collections ---
  public getCollections(businessId?: string): SuitCollection[] {
    let list = this.get<SuitCollection[]>(SUIT_STORAGE_KEYS.COLLECTIONS, initialSuitCollections);
    if (businessId) {
      list = list.filter((c) => c.businessId === businessId);
    }
    return list;
  }

  public getCollectionById(id: string): SuitCollection | undefined {
    return this.get<SuitCollection[]>(SUIT_STORAGE_KEYS.COLLECTIONS, initialSuitCollections).find((c) => c.id === id);
  }

  public saveCollection(col: SuitCollection, actingUserId?: string): void {
    this.enforcePermission('suit.manage_collections', actingUserId);
    const list = this.get<SuitCollection[]>(SUIT_STORAGE_KEYS.COLLECTIONS, initialSuitCollections);
    const idx = list.findIndex((c) => c.id === col.id);
    if (idx >= 0) {
      list[idx] = col;
    } else {
      list.unshift(col);
    }
    this.set(SUIT_STORAGE_KEYS.COLLECTIONS, list);
  }

  public deleteCollection(id: string, actingUserId?: string): void {
    this.enforcePermission('suit.manage_collections', actingUserId);
    const list = this.get<SuitCollection[]>(SUIT_STORAGE_KEYS.COLLECTIONS, initialSuitCollections);
    this.set(
      SUIT_STORAGE_KEYS.COLLECTIONS,
      list.filter((c) => c.id !== id)
    );
    // Unlink suits without deleting them
    const suits = this.get<Suit[]>(SUIT_STORAGE_KEYS.SUITS, initialSuits);
    let changed = false;
    suits.forEach((s) => {
      if (s.collectionId === id) {
        s.collectionId = undefined;
        changed = true;
      }
    });
    if (changed) {
      this.set(SUIT_STORAGE_KEYS.SUITS, suits);
    }
  }

  // --- Accessories Add-ons ---
  public getAccessories(businessId?: string): SuitAccessoryAddon[] {
    let list = this.get<SuitAccessoryAddon[]>(SUIT_STORAGE_KEYS.ACCESSORIES, initialSuitAccessories);
    if (businessId) {
      list = list.filter((a) => a.businessId === businessId);
    }
    return list;
  }

  public getAccessoryById(id: string): SuitAccessoryAddon | undefined {
    return this.get<SuitAccessoryAddon[]>(SUIT_STORAGE_KEYS.ACCESSORIES, initialSuitAccessories).find((a) => a.id === id);
  }

  public saveAccessory(acc: SuitAccessoryAddon): void {
    const list = this.get<SuitAccessoryAddon[]>(SUIT_STORAGE_KEYS.ACCESSORIES, initialSuitAccessories);
    const idx = list.findIndex((a) => a.id === acc.id);
    if (idx >= 0) {
      list[idx] = acc;
    } else {
      list.push(acc);
    }
    this.set(SUIT_STORAGE_KEYS.ACCESSORIES, list);
  }

  public deleteAccessory(id: string): void {
    const list = this.get<SuitAccessoryAddon[]>(SUIT_STORAGE_KEYS.ACCESSORIES, initialSuitAccessories);
    this.set(
      SUIT_STORAGE_KEYS.ACCESSORIES,
      list.filter((a) => a.id !== id)
    );
  }

  // --- Fittings ---
  public getFittings(businessId?: string, branchId?: string): SuitFitting[] {
    let list = this.get<SuitFitting[]>(SUIT_STORAGE_KEYS.FITTINGS, initialSuitFittings);
    if (businessId) {
      list = list.filter((f) => f.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((f) => f.branchId === branchId);
    }
    return list.sort((a, b) => new Date(`${b.fittingDate}T${b.fittingTime || '00:00'}`).getTime() - new Date(`${a.fittingDate}T${a.fittingTime || '00:00'}`).getTime());
  }

  public getFittingById(id: string): SuitFitting | undefined {
    return this.get<SuitFitting[]>(SUIT_STORAGE_KEYS.FITTINGS, initialSuitFittings).find((f) => f.id === id);
  }

  public saveFitting(fitting: SuitFitting, actingUserId?: string): void {
    this.enforcePermission('suit.manage_fittings', actingUserId);
    const list = this.get<SuitFitting[]>(SUIT_STORAGE_KEYS.FITTINGS, initialSuitFittings);
    const idx = list.findIndex((f) => f.id === fitting.id);
    if (idx >= 0) {
      list[idx] = fitting;
    } else {
      list.unshift(fitting);
    }
    this.set(SUIT_STORAGE_KEYS.FITTINGS, list);
  }

  public deleteFitting(id: string, actingUserId?: string): void {
    this.enforcePermission('suit.manage_fittings', actingUserId);
    const list = this.get<SuitFitting[]>(SUIT_STORAGE_KEYS.FITTINGS, initialSuitFittings);
    this.set(
      SUIT_STORAGE_KEYS.FITTINGS,
      list.filter((f) => f.id !== id)
    );
  }

  // --- Alterations ---
  public getAlterations(businessId?: string, branchId?: string): SuitAlteration[] {
    let list = this.get<SuitAlteration[]>(SUIT_STORAGE_KEYS.ALTERATIONS, initialSuitAlterations);
    if (businessId) {
      list = list.filter((a) => a.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((a) => a.branchId === branchId);
    }
    return list.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }

  public getAlterationById(id: string): SuitAlteration | undefined {
    return this.get<SuitAlteration[]>(SUIT_STORAGE_KEYS.ALTERATIONS, initialSuitAlterations).find((a) => a.id === id);
  }

  public saveAlteration(alt: SuitAlteration, actingUserId?: string): void {
    this.enforcePermission('suit.manage_alterations', actingUserId);
    const list = this.get<SuitAlteration[]>(SUIT_STORAGE_KEYS.ALTERATIONS, initialSuitAlterations);
    const idx = list.findIndex((a) => a.id === alt.id);
    if (idx >= 0) {
      list[idx] = alt;
    } else {
      list.unshift(alt);
    }
    this.set(SUIT_STORAGE_KEYS.ALTERATIONS, list);
  }

  public deleteAlteration(id: string, actingUserId?: string): void {
    this.enforcePermission('suit.manage_alterations', actingUserId);
    const list = this.get<SuitAlteration[]>(SUIT_STORAGE_KEYS.ALTERATIONS, initialSuitAlterations);
    this.set(
      SUIT_STORAGE_KEYS.ALTERATIONS,
      list.filter((a) => a.id !== id)
    );
  }

  // --- Returns & Inspections ---
  public getReturns(businessId?: string, branchId?: string): SuitReturnRecord[] {
    let list = this.get<SuitReturnRecord[]>(SUIT_STORAGE_KEYS.RETURNS, initialSuitReturns);
    if (businessId) {
      list = list.filter((r) => r.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((r) => r.branchId === branchId);
    }
    return list;
  }

  public saveReturn(record: SuitReturnRecord, actingUserId?: string): void {
    this.enforcePermission('suit.manage_returns', actingUserId);
    const list = this.get<SuitReturnRecord[]>(SUIT_STORAGE_KEYS.RETURNS, initialSuitReturns);
    const idx = list.findIndex((r) => r.id === record.id);
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.unshift(record);
    }
    this.set(SUIT_STORAGE_KEYS.RETURNS, list);

    // Update suit status according to return result
    if (record.cleaningStatus === 'in_cleaning') {
      this.updateSuitStatus(record.suitId, 'cleaning');
    } else if (record.repairStatus === 'in_repair') {
      this.updateSuitStatus(record.suitId, 'maintenance');
    } else if (record.returnStatus === 'returned' || record.returnStatus === 'ready_again') {
      this.updateSuitStatus(record.suitId, 'available');
    } else if (record.returnStatus === 'damaged') {
      this.updateSuitStatus(record.suitId, 'damaged');
    }
  }

  // --- Availability & Conflicting Rental Prevention ---
  public checkSuitAvailability(
    suitId: string,
    startDate: string,
    endDate: string,
    excludeBookingId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const suit = this.getSuitById(suitId);
    if (!suit) {
      return { isAvailable: false, conflictReason: 'البدلة غير موجودة في قاعدة البيانات' };
    }

    if (suit.status === 'inactive') {
      return { isAvailable: false, conflictReason: 'هذه البدلة مؤرشفة وغير نشطة حالياً' };
    }
    if (suit.status === 'damaged') {
      return { isAvailable: false, conflictReason: 'البدلة تالفة وبانتظار الفحص والصيانة' };
    }
    if (suit.status === 'maintenance') {
      return { isAvailable: false, conflictReason: 'البدلة قيد الصيانة والترميم ولا يمكن حجزها' };
    }
    if (suit.status === 'cleaning') {
      return { isAvailable: false, conflictReason: 'البدلة في التنظيف الجاف والتعقيم وغير جاهزة للحجز حالياً' };
    }

    // Check Core Bookings for conflicting rental period
    // Closed intervals [startA, endA] and [startB, endB] conflict if reqStart <= bEnd && bStart <= reqEnd
    const allBookings = storage.getBookings(suit.businessId);

    // If there is an uncleared completed return (damaged, cleaning, repair), block availability
    const unclearedBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (b.suitDetails?.suitId !== suitId) return false;
      return (
        b.status === 'completed' &&
        b.suitDetails.returnStatus !== 'returned' &&
        b.suitDetails.returnStatus !== 'ready_again'
      );
    });
    if (unclearedBooking) {
      return {
        isAvailable: false,
        conflictReason: `البدلة غير متاحة لأن العقد السابق رقم [${unclearedBooking.bookingNumber}] مسجل بحالة (${unclearedBooking.suitDetails?.returnStatus}) وبانتظار اعتماد الجاهزية والاسترجاع.`,
      };
    }

    const conflictingBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (b.suitDetails?.suitId !== suitId) return false;

      const isReturnedAndClean =
        b.status === 'completed' &&
        (b.suitDetails.returnStatus === 'returned' || b.suitDetails.returnStatus === 'ready_again');

      const bStart = b.suitDetails.rentalStartDate || b.eventDate;
      const bEnd = isReturnedAndClean
        ? (b.suitDetails.actualReturnDate || b.suitDetails.rentalEndDate || b.eventDate)
        : (b.suitDetails.rentalEndDate || b.eventDate);

      const reqStart = startDate || bStart;
      const reqEnd = endDate || reqStart;

      return reqStart <= bEnd && bStart <= reqEnd;
    });

    if (conflictingBooking) {
      const bStart = conflictingBooking.suitDetails?.rentalStartDate || conflictingBooking.eventDate;
      const bEnd = conflictingBooking.suitDetails?.rentalEndDate || conflictingBooking.eventDate;
      return {
        isAvailable: false,
        conflictReason: `البدلة محجوزة ومؤجرة بالفعل خلال الفترة من (${bStart}) إلى (${bEnd}) بموجب العقد رقم [${conflictingBooking.bookingNumber}]. تم منع الحجز المزدوج.`,
      };
    }

    return { isAvailable: true };
  }

  // --- Pricing Calculation Engine (Deterministic) ---
  public calculatePricing(params: {
    suitId: string;
    isSale?: boolean;
    accessoryIds?: string[];
    alterationCost?: number;
    discountAmount?: number;
    taxRate: number;
    isTaxEnabled: boolean;
  }) {
    const suit = this.getSuitById(params.suitId);
    const basePrice = params.isSale
      ? (suit?.pricing.salePrice || suit?.pricing.rentalPrice || 0)
      : (suit?.pricing.rentalPrice || 0);

    let accessoriesTotal = 0;
    if (params.accessoryIds && params.accessoryIds.length > 0) {
      params.accessoryIds.forEach((id) => {
        const acc = this.getAccessoryById(id);
        if (acc && !acc.isIncluded) {
          accessoriesTotal += acc.rentalPrice;
        }
      });
    }

    const alterationCost = Math.max(0, params.alterationCost || 0);
    const subtotalBeforeDiscount = basePrice + accessoriesTotal + alterationCost;
    const discount = Math.max(0, params.discountAmount || 0);
    
    // Discount applied before tax
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount);

    const taxAmount =
      params.isTaxEnabled && params.taxRate > 0
        ? Math.round((subtotal * (params.taxRate / 100)) * 100) / 100
        : 0;

    const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
    
    // Security deposit is separated from rental revenue
    const depositAmount = suit?.pricing.depositAmount || 3500;

    return {
      basePrice,
      accessoriesTotal,
      alterationCost,
      subtotalBeforeDiscount,
      discount,
      subtotal,
      taxAmount,
      totalAmount,
      depositAmount,
    };
  }
}

export const suitStorage = new SuitStorageService();
