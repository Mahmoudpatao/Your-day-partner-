import { storage } from '../../../services/storage';
import { Booking, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import {
  Dress,
  DressCollection,
  DressFitting,
  DressAlteration,
  DressAccessoryAddon,
  DressReturnRecord,
} from '../types';
import { ExtendedDressStatus } from '../types/v2';
import {
  initialDresses,
  initialDressCollections,
  initialDressAccessories,
  initialDressFittings,
  initialDressAlterations,
  initialDressReturns,
} from '../data/demoData';

const DRESS_STORAGE_KEYS = {
  DRESSES: 'ydp_dresses',
  COLLECTIONS: 'ydp_dress_collections',
  ACCESSORIES: 'ydp_dress_accessories',
  FITTINGS: 'ydp_dress_fittings',
  ALTERATIONS: 'ydp_dress_alterations',
  RETURNS: 'ydp_dress_returns',
};

class DressStorageService {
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

  /**
   * Execution-level permission enforcement
   */
  public enforcePermission(requiredAction: PermissionAction, customUserId?: string): void {
    const userId = customUserId || (typeof storage !== 'undefined' ? storage.getCurrentUserId() : '');
    if (!userId) return; // Permit internal system setup / test suite without active user session
    const user = storage.getUserById(userId);
    if (user) {
      const allowedActions = ROLE_PERMISSIONS[user.role] || [];
      if (!allowedActions.includes(requiredAction)) {
        throw new Error(
          `[RBACPermissionDenied] تم رفض العملية بمستوى دار الأزياء والأتيليه. الدور الحالي (${user.role}) لا يملك صلاحية (${requiredAction}).`
        );
      }
    }
  }

  // --- Dresses ---
  public getDresses(businessId?: string, branchId?: string): Dress[] {
    let list = this.get<Dress[]>(DRESS_STORAGE_KEYS.DRESSES, initialDresses);
    if (businessId) {
      list = list.filter((d) => d.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((d) => d.branchId === branchId);
    }
    return list;
  }

  public getDressById(id: string): Dress | undefined {
    return this.get<Dress[]>(DRESS_STORAGE_KEYS.DRESSES, initialDresses).find((d) => d.id === id);
  }

  public saveDress(dress: Dress, actingUserId?: string): void {
    this.enforcePermission('dress.create', actingUserId);
    const list = this.get<Dress[]>(DRESS_STORAGE_KEYS.DRESSES, initialDresses);
    const idx = list.findIndex((d) => d.id === dress.id);
    const now = new Date().toISOString();
    const updatedDress = {
      ...dress,
      updatedAt: now,
      createdAt: dress.createdAt || now,
    };
    if (idx >= 0) {
      list[idx] = updatedDress;
    } else {
      list.unshift(updatedDress);
    }
    this.set(DRESS_STORAGE_KEYS.DRESSES, list);
  }

  public updateDressStatus(id: string, status: Dress['status'] | ExtendedDressStatus, actingUserId?: string): void {
    this.enforcePermission('dress.edit', actingUserId);
    const list = this.get<Dress[]>(DRESS_STORAGE_KEYS.DRESSES, initialDresses);
    const dress = list.find((d) => d.id === id);
    if (dress) {
      dress.status = status;
      dress.updatedAt = new Date().toISOString();
      this.set(DRESS_STORAGE_KEYS.DRESSES, list);
    }
  }

  public deleteDress(id: string, actingUserId?: string): void {
    this.enforcePermission('dress.delete', actingUserId);
    const list = this.get<Dress[]>(DRESS_STORAGE_KEYS.DRESSES, initialDresses);
    this.set(
      DRESS_STORAGE_KEYS.DRESSES,
      list.filter((d) => d.id !== id)
    );
  }

  // --- Collections ---
  public getCollections(businessId?: string): DressCollection[] {
    let list = this.get<DressCollection[]>(DRESS_STORAGE_KEYS.COLLECTIONS, initialDressCollections);
    if (businessId) {
      list = list.filter((c) => c.businessId === businessId);
    }
    return list;
  }

  public getCollectionById(id: string): DressCollection | undefined {
    return this.get<DressCollection[]>(DRESS_STORAGE_KEYS.COLLECTIONS, initialDressCollections).find((c) => c.id === id);
  }

  public saveCollection(col: DressCollection, actingUserId?: string): void {
    this.enforcePermission('dress.create', actingUserId);
    const list = this.get<DressCollection[]>(DRESS_STORAGE_KEYS.COLLECTIONS, initialDressCollections);
    const idx = list.findIndex((c) => c.id === col.id);
    if (idx >= 0) {
      list[idx] = col;
    } else {
      list.unshift(col);
    }
    this.set(DRESS_STORAGE_KEYS.COLLECTIONS, list);
  }

  public deleteCollection(id: string, actingUserId?: string): void {
    this.enforcePermission('dress.delete', actingUserId);
    const list = this.get<DressCollection[]>(DRESS_STORAGE_KEYS.COLLECTIONS, initialDressCollections);
    this.set(
      DRESS_STORAGE_KEYS.COLLECTIONS,
      list.filter((c) => c.id !== id)
    );
  }

  // --- Accessories Add-ons ---
  public getAccessories(businessId?: string): DressAccessoryAddon[] {
    let list = this.get<DressAccessoryAddon[]>(DRESS_STORAGE_KEYS.ACCESSORIES, initialDressAccessories);
    if (businessId) {
      list = list.filter((a) => a.businessId === businessId);
    }
    return list;
  }

  public getAccessoryById(id: string): DressAccessoryAddon | undefined {
    return this.get<DressAccessoryAddon[]>(DRESS_STORAGE_KEYS.ACCESSORIES, initialDressAccessories).find((a) => a.id === id);
  }

  public saveAccessory(acc: DressAccessoryAddon, actingUserId?: string): void {
    this.enforcePermission('dress.create', actingUserId);
    const list = this.get<DressAccessoryAddon[]>(DRESS_STORAGE_KEYS.ACCESSORIES, initialDressAccessories);
    const idx = list.findIndex((a) => a.id === acc.id);
    if (idx >= 0) {
      list[idx] = acc;
    } else {
      list.push(acc);
    }
    this.set(DRESS_STORAGE_KEYS.ACCESSORIES, list);
  }

  public deleteAccessory(id: string, actingUserId?: string): void {
    this.enforcePermission('dress.delete', actingUserId);
    const list = this.get<DressAccessoryAddon[]>(DRESS_STORAGE_KEYS.ACCESSORIES, initialDressAccessories);
    this.set(
      DRESS_STORAGE_KEYS.ACCESSORIES,
      list.filter((a) => a.id !== id)
    );
  }

  // --- Fittings ---
  public getFittings(businessId?: string, branchId?: string): DressFitting[] {
    let list = this.get<DressFitting[]>(DRESS_STORAGE_KEYS.FITTINGS, initialDressFittings);
    if (businessId) {
      list = list.filter((f) => f.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((f) => f.branchId === branchId);
    }
    return list.sort((a, b) => new Date(`${b.fittingDate}T${b.fittingTime || '00:00'}`).getTime() - new Date(`${a.fittingDate}T${a.fittingTime || '00:00'}`).getTime());
  }

  public getFittingById(id: string): DressFitting | undefined {
    return this.get<DressFitting[]>(DRESS_STORAGE_KEYS.FITTINGS, initialDressFittings).find((f) => f.id === id);
  }

  public saveFitting(fitting: DressFitting, actingUserId?: string): void {
    this.enforcePermission('dress.manage_fittings', actingUserId);
    const list = this.get<DressFitting[]>(DRESS_STORAGE_KEYS.FITTINGS, initialDressFittings);
    const idx = list.findIndex((f) => f.id === fitting.id);
    if (idx >= 0) {
      list[idx] = fitting;
    } else {
      list.unshift(fitting);
    }
    this.set(DRESS_STORAGE_KEYS.FITTINGS, list);
  }

  public deleteFitting(id: string, actingUserId?: string): void {
    this.enforcePermission('dress.manage_fittings', actingUserId);
    const list = this.get<DressFitting[]>(DRESS_STORAGE_KEYS.FITTINGS, initialDressFittings);
    this.set(
      DRESS_STORAGE_KEYS.FITTINGS,
      list.filter((f) => f.id !== id)
    );
  }

  // --- Alterations ---
  public getAlterations(businessId?: string, branchId?: string): DressAlteration[] {
    let list = this.get<DressAlteration[]>(DRESS_STORAGE_KEYS.ALTERATIONS, initialDressAlterations);
    if (businessId) {
      list = list.filter((a) => a.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((a) => a.branchId === branchId);
    }
    return list.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }

  public getAlterationById(id: string): DressAlteration | undefined {
    return this.get<DressAlteration[]>(DRESS_STORAGE_KEYS.ALTERATIONS, initialDressAlterations).find((a) => a.id === id);
  }

  public saveAlteration(alt: DressAlteration, actingUserId?: string): void {
    this.enforcePermission('dress.manage_alterations', actingUserId);
    const list = this.get<DressAlteration[]>(DRESS_STORAGE_KEYS.ALTERATIONS, initialDressAlterations);
    const idx = list.findIndex((a) => a.id === alt.id);
    if (idx >= 0) {
      list[idx] = alt;
    } else {
      list.unshift(alt);
    }
    this.set(DRESS_STORAGE_KEYS.ALTERATIONS, list);
  }

  public deleteAlteration(id: string, actingUserId?: string): void {
    this.enforcePermission('dress.manage_alterations', actingUserId);
    const list = this.get<DressAlteration[]>(DRESS_STORAGE_KEYS.ALTERATIONS, initialDressAlterations);
    this.set(
      DRESS_STORAGE_KEYS.ALTERATIONS,
      list.filter((a) => a.id !== id)
    );
  }

  // --- Returns & Inspections ---
  public getReturns(businessId?: string, branchId?: string): DressReturnRecord[] {
    let list = this.get<DressReturnRecord[]>(DRESS_STORAGE_KEYS.RETURNS, initialDressReturns);
    if (businessId) {
      list = list.filter((r) => r.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((r) => r.branchId === branchId);
    }
    return list;
  }

  public saveReturn(record: DressReturnRecord, actingUserId?: string): void {
    this.enforcePermission('dress.manage_returns', actingUserId);
    const list = this.get<DressReturnRecord[]>(DRESS_STORAGE_KEYS.RETURNS, initialDressReturns);
    const idx = list.findIndex((r) => r.id === record.id);
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.unshift(record);
    }
    this.set(DRESS_STORAGE_KEYS.RETURNS, list);

    // Update dress status according to return result
    if (record.cleaningStatus === 'in_cleaning') {
      this.updateDressStatus(record.dressId, 'cleaning');
    } else if (record.returnStatus === 'returned' || record.returnStatus === 'ready_again') {
      this.updateDressStatus(record.dressId, 'available');
    } else if (record.returnStatus === 'damaged') {
      this.updateDressStatus(record.dressId, 'maintenance');
    }
  }

  // --- Availability & Conflicting Rental Prevention ---
  public checkDressAvailability(
    dressId: string,
    startDate: string,
    endDate: string,
    excludeBookingId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const dress = this.getDressById(dressId);
    if (!dress) {
      return { isAvailable: false, conflictReason: 'الفستان غير موجود في قاعدة البيانات' };
    }

    if (dress.status === 'sold') {
      return { isAvailable: false, conflictReason: 'تم بيع هذا الفستان بالفعل ولم يعد متاحاً للإيجار' };
    }
    if (dress.status === 'archived') {
      return { isAvailable: false, conflictReason: 'هذا الفستان مؤرشف وخارج الخدمة حالياً' };
    }
    if (dress.status === 'maintenance') {
      return { isAvailable: false, conflictReason: 'الفستان قيد الصيانة والترميم ولا يمكن حجزه' };
    }

    // Check Core Bookings for conflicting rental period
    // Intervals [startA, endA] and [startB, endB] conflict if startA <= endB && startB <= endA
    const allBookings = storage.getBookings(dress.businessId);
    const conflictingBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (b.dressDetails?.dressId !== dressId) return false;

      const isReturnedAndClean =
        b.status === 'completed' &&
        (b.dressDetails.returnStatus === 'returned' || b.dressDetails.returnStatus === 'ready_again');

      const bStart = b.dressDetails.rentalStartDate || b.eventDate;
      const bEnd = isReturnedAndClean
        ? (b.dressDetails.actualReturnDate || b.dressDetails.rentalEndDate || b.eventDate)
        : (b.dressDetails.rentalEndDate || b.eventDate);

      const reqStart = startDate || bStart;
      const reqEnd = endDate || reqStart;

      return reqStart <= bEnd && bStart <= reqEnd;
    });

    if (conflictingBooking) {
      const bStart = conflictingBooking.dressDetails?.rentalStartDate || conflictingBooking.eventDate;
      const bEnd = conflictingBooking.dressDetails?.rentalEndDate || conflictingBooking.eventDate;
      return {
        isAvailable: false,
        conflictReason: `الفستان محجوز ومؤجر بالفعل خلال الفترة من (${bStart}) إلى (${bEnd}) بموجب العقد رقم [${conflictingBooking.bookingNumber}]. لا يمكن تكرار الحجز في هذه الفترة.`,
      };
    }

    return { isAvailable: true };
  }

  // --- Pricing Calculation Engine ---
  public calculatePricing(params: {
    dressId: string;
    isSale?: boolean;
    accessoryIds?: string[];
    alterationCost?: number;
    discountAmount?: number;
    taxRate: number;
    isTaxEnabled: boolean;
  }) {
    const dress = this.getDressById(params.dressId);
    const basePrice = params.isSale
      ? (dress?.pricing.salePrice || dress?.pricing.rentalPrice || 0)
      : (dress?.pricing.rentalPrice || 0);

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
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount);

    const taxAmount =
      params.isTaxEnabled && params.taxRate > 0
        ? Math.round((subtotal * (params.taxRate / 100)) * 100) / 100
        : 0;

    const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
    const depositAmount = dress?.pricing.depositAmount || 5000;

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

export const dressStorage = new DressStorageService();
