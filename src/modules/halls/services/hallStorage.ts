import {
  Hall,
  HallService,
  WeddingPackage,
  WeddingMenu,
  WeddingCake,
  WeddingDecoration,
  WeddingEntertainment,
  BlockedDate,
} from '../types';
import {
  initialHalls,
  initialPackages,
  initialHallServices,
  initialMenus,
  initialCakes,
  initialDecorations,
  initialEntertainments,
  initialBlockedDates,
} from '../data/demoData';
import { storage } from '../../../services/storage';
import { Booking, Invoice } from '../../../types';

const HALL_STORAGE_KEYS = {
  HALLS: 'ydp_halls_data',
  PACKAGES: 'ydp_halls_packages',
  SERVICES: 'ydp_halls_services',
  MENUS: 'ydp_halls_menus',
  CAKES: 'ydp_halls_cakes',
  DECORATIONS: 'ydp_halls_decorations',
  ENTERTAINMENTS: 'ydp_halls_entertainments',
  BLOCKED_DATES: 'ydp_halls_blocked_dates',
};

class HallStorageService {
  private get<T>(key: string, fallback: T): T {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch {
      return fallback;
    }
  }

  private set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error(`Error saving hall data [${key}]:`, e);
    }
  }

  // --- Halls ---
  public getHalls(businessId?: string, branchId?: string): Hall[] {
    let list = this.get<Hall[]>(HALL_STORAGE_KEYS.HALLS, initialHalls);
    if (businessId) list = list.filter((h) => h.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((h) => h.branchId === branchId);
    return list;
  }

  public getHallById(id: string): Hall | undefined {
    return this.getHalls().find((h) => h.id === id);
  }

  public saveHall(hall: Hall): void {
    const list = this.get<Hall[]>(HALL_STORAGE_KEYS.HALLS, initialHalls);
    const idx = list.findIndex((h) => h.id === hall.id);
    if (idx >= 0) list[idx] = hall;
    else list.unshift(hall);
    this.set(HALL_STORAGE_KEYS.HALLS, list);
  }

  public deleteHall(id: string): void {
    const list = this.get<Hall[]>(HALL_STORAGE_KEYS.HALLS, initialHalls).filter((h) => h.id !== id);
    this.set(HALL_STORAGE_KEYS.HALLS, list);
  }

  // --- Packages ---
  public getPackages(businessId?: string, hallId?: string): WeddingPackage[] {
    let list = this.get<WeddingPackage[]>(HALL_STORAGE_KEYS.PACKAGES, initialPackages);
    if (businessId) list = list.filter((p) => p.businessId === businessId);
    if (hallId) {
      list = list.filter((p) => p.hallIds.length === 0 || p.hallIds.includes(hallId));
    }
    return list;
  }

  public getPackageById(id: string): WeddingPackage | undefined {
    return this.getPackages().find((p) => p.id === id);
  }

  public savePackage(pkg: WeddingPackage): void {
    const list = this.get<WeddingPackage[]>(HALL_STORAGE_KEYS.PACKAGES, initialPackages);
    const idx = list.findIndex((p) => p.id === pkg.id);
    if (idx >= 0) list[idx] = pkg;
    else list.unshift(pkg);
    this.set(HALL_STORAGE_KEYS.PACKAGES, list);
  }

  public duplicatePackage(id: string): WeddingPackage | undefined {
    const existing = this.getPackageById(id);
    if (!existing) return undefined;
    const duplicated: WeddingPackage = {
      ...existing,
      id: 'pkg_' + Date.now(),
      name: `${existing.name} (نسخة جديدة)`,
      nameEn: `${existing.nameEn} (Copy)`,
      createdAt: new Date().toISOString(),
    };
    this.savePackage(duplicated);
    return duplicated;
  }

  public deletePackage(id: string): void {
    const list = this.get<WeddingPackage[]>(HALL_STORAGE_KEYS.PACKAGES, initialPackages).filter(
      (p) => p.id !== id
    );
    this.set(HALL_STORAGE_KEYS.PACKAGES, list);
  }

  // --- Services ---
  public getServices(businessId?: string, hallId?: string): HallService[] {
    let list = this.get<HallService[]>(HALL_STORAGE_KEYS.SERVICES, initialHallServices);
    if (businessId) list = list.filter((s) => s.businessId === businessId);
    if (hallId) {
      list = list.filter((s) => s.hallIds.length === 0 || s.hallIds.includes(hallId));
    }
    return list;
  }

  public getServiceById(id: string): HallService | undefined {
    return this.getServices().find((s) => s.id === id);
  }

  public saveService(service: HallService): void {
    const list = this.get<HallService[]>(HALL_STORAGE_KEYS.SERVICES, initialHallServices);
    const idx = list.findIndex((s) => s.id === service.id);
    if (idx >= 0) list[idx] = service;
    else list.push(service);
    this.set(HALL_STORAGE_KEYS.SERVICES, list);
  }

  public deleteService(id: string): void {
    const list = this.get<HallService[]>(HALL_STORAGE_KEYS.SERVICES, initialHallServices).filter(
      (s) => s.id !== id
    );
    this.set(HALL_STORAGE_KEYS.SERVICES, list);
  }

  // --- Menus ---
  public getMenus(businessId?: string): WeddingMenu[] {
    let list = this.get<WeddingMenu[]>(HALL_STORAGE_KEYS.MENUS, initialMenus);
    if (businessId) list = list.filter((m) => m.businessId === businessId);
    return list;
  }

  public getMenuById(id: string): WeddingMenu | undefined {
    return this.getMenus().find((m) => m.id === id);
  }

  public saveMenu(menu: WeddingMenu): void {
    const list = this.get<WeddingMenu[]>(HALL_STORAGE_KEYS.MENUS, initialMenus);
    const idx = list.findIndex((m) => m.id === menu.id);
    if (idx >= 0) list[idx] = menu;
    else list.push(menu);
    this.set(HALL_STORAGE_KEYS.MENUS, list);
  }

  public deleteMenu(id: string): void {
    const list = this.get<WeddingMenu[]>(HALL_STORAGE_KEYS.MENUS, initialMenus).filter(
      (m) => m.id !== id
    );
    this.set(HALL_STORAGE_KEYS.MENUS, list);
  }

  // --- Cakes ---
  public getCakes(businessId?: string): WeddingCake[] {
    let list = this.get<WeddingCake[]>(HALL_STORAGE_KEYS.CAKES, initialCakes);
    if (businessId) list = list.filter((c) => c.businessId === businessId);
    return list;
  }

  public getCakeById(id: string): WeddingCake | undefined {
    return this.getCakes().find((c) => c.id === id);
  }

  public saveCake(cake: WeddingCake): void {
    const list = this.get<WeddingCake[]>(HALL_STORAGE_KEYS.CAKES, initialCakes);
    const idx = list.findIndex((c) => c.id === cake.id);
    if (idx >= 0) list[idx] = cake;
    else list.push(cake);
    this.set(HALL_STORAGE_KEYS.CAKES, list);
  }

  public deleteCake(id: string): void {
    const list = this.get<WeddingCake[]>(HALL_STORAGE_KEYS.CAKES, initialCakes).filter(
      (c) => c.id !== id
    );
    this.set(HALL_STORAGE_KEYS.CAKES, list);
  }

  // --- Decorations ---
  public getDecorations(businessId?: string): WeddingDecoration[] {
    let list = this.get<WeddingDecoration[]>(HALL_STORAGE_KEYS.DECORATIONS, initialDecorations);
    if (businessId) list = list.filter((d) => d.businessId === businessId);
    return list;
  }

  public getDecorationById(id: string): WeddingDecoration | undefined {
    return this.getDecorations().find((d) => d.id === id);
  }

  public saveDecoration(decor: WeddingDecoration): void {
    const list = this.get<WeddingDecoration[]>(HALL_STORAGE_KEYS.DECORATIONS, initialDecorations);
    const idx = list.findIndex((d) => d.id === decor.id);
    if (idx >= 0) list[idx] = decor;
    else list.push(decor);
    this.set(HALL_STORAGE_KEYS.DECORATIONS, list);
  }

  public deleteDecoration(id: string): void {
    const list = this.get<WeddingDecoration[]>(HALL_STORAGE_KEYS.DECORATIONS, initialDecorations).filter(
      (d) => d.id !== id
    );
    this.set(HALL_STORAGE_KEYS.DECORATIONS, list);
  }

  // --- Entertainments ---
  public getEntertainments(businessId?: string): WeddingEntertainment[] {
    let list = this.get<WeddingEntertainment[]>(HALL_STORAGE_KEYS.ENTERTAINMENTS, initialEntertainments);
    if (businessId) list = list.filter((e) => e.businessId === businessId);
    return list;
  }

  public getEntertainmentById(id: string): WeddingEntertainment | undefined {
    return this.getEntertainments().find((e) => e.id === id);
  }

  public saveEntertainment(ent: WeddingEntertainment): void {
    const list = this.get<WeddingEntertainment[]>(HALL_STORAGE_KEYS.ENTERTAINMENTS, initialEntertainments);
    const idx = list.findIndex((e) => e.id === ent.id);
    if (idx >= 0) list[idx] = ent;
    else list.push(ent);
    this.set(HALL_STORAGE_KEYS.ENTERTAINMENTS, list);
  }

  public deleteEntertainment(id: string): void {
    const list = this.get<WeddingEntertainment[]>(HALL_STORAGE_KEYS.ENTERTAINMENTS, initialEntertainments).filter(
      (e) => e.id !== id
    );
    this.set(HALL_STORAGE_KEYS.ENTERTAINMENTS, list);
  }

  // --- Blocked Dates ---
  public getBlockedDates(hallId?: string): BlockedDate[] {
    let list = this.get<BlockedDate[]>(HALL_STORAGE_KEYS.BLOCKED_DATES, initialBlockedDates);
    if (hallId) list = list.filter((b) => b.hallId === hallId);
    return list;
  }

  public addBlockedDate(blocked: BlockedDate): void {
    const list = this.getBlockedDates();
    list.push(blocked);
    this.set(HALL_STORAGE_KEYS.BLOCKED_DATES, list);
  }

  public removeBlockedDate(id: string): void {
    const list = this.getBlockedDates().filter((b) => b.id !== id);
    this.set(HALL_STORAGE_KEYS.BLOCKED_DATES, list);
  }

  // --- Availability & Double-Booking Prevention ---
  public checkHallAvailability(
    hallId: string,
    eventDate: string,
    excludeBookingId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const hall = this.getHallById(hallId);
    if (!hall) {
      return { isAvailable: false, conflictReason: 'القاعة غير موجودة' };
    }
    if (hall.status !== 'available') {
      const statusLabels: Record<string, string> = {
        temporarily_unavailable: 'القاعة غير متاحة مؤقتاً',
        maintenance: 'القاعة تحت أعمال الصيانة والتطوير',
        closed: 'القاعة مغلقة حالياً',
      };
      return { isAvailable: false, conflictReason: statusLabels[hall.status] || 'القاعة غير متاحة' };
    }

    // Check blocked dates
    const isBlocked = this.getBlockedDates(hallId).some((b) => b.date === eventDate);
    if (isBlocked) {
      return { isAvailable: false, conflictReason: 'تم حظر وتجميد هذا التاريخ لصيانة القاعة أو مناسبة خاصة' };
    }

    // Check existing Core bookings for this hall on the same date
    const allBookings = storage.getBookings(hall.businessId);
    const conflictingBooking = allBookings.find(
      (b: Booking) =>
        b.id !== excludeBookingId &&
        b.status !== 'cancelled' &&
        b.eventDate === eventDate &&
        (b.hallDetails?.hallId === hallId || b.serviceIds.includes('srv_hall_royal') && hallId === 'hall_baron_royal')
    );

    if (conflictingBooking) {
      return {
        isAvailable: false,
        conflictReason: `القاعة محجوزة بالفعل في هذا التاريخ لحجز العقد رقم (${conflictingBooking.bookingNumber}) بحالة [${conflictingBooking.status}]. لا يمكن تكرار الحجز.`,
      };
    }

    return { isAvailable: true };
  }

  // --- Dynamic Pricing Engine ---
  public calculatePricing(params: {
    hallId: string;
    packageId?: string;
    guestCount: number;
    menuId?: string;
    cakeId?: string;
    decorationId?: string;
    entertainmentIds?: string[];
    additionalServiceIds?: string[];
    discountAmount?: number;
    taxRate: number;
    isTaxEnabled: boolean;
  }) {
    const hall = this.getHallById(params.hallId);
    const baseHallPrice = hall?.pricing.basePrice || 0;

    let packagePrice = 0;
    if (params.packageId) {
      const pkg = this.getPackageById(params.packageId);
      packagePrice = pkg?.price || 0;
    }

    let menuCost = 0;
    if (params.menuId) {
      const menu = this.getMenuById(params.menuId);
      if (menu) {
        // If package is selected and package price already covers menu, we charge extra if guests > minGuests
        menuCost = menu.pricePerPerson * params.guestCount;
      }
    }

    let cakeCost = 0;
    if (params.cakeId) {
      const cake = this.getCakeById(params.cakeId);
      cakeCost = cake?.additionalPrice || 0;
    }

    let decorCost = 0;
    if (params.decorationId) {
      const decor = this.getDecorationById(params.decorationId);
      decorCost = decor?.additionalPrice || 0;
    }

    let entertainmentCost = 0;
    if (params.entertainmentIds && params.entertainmentIds.length > 0) {
      params.entertainmentIds.forEach((eId) => {
        const ent = this.getEntertainmentById(eId);
        entertainmentCost += ent?.price || 0;
      });
    }

    let additionalServicesCost = 0;
    if (params.additionalServiceIds && params.additionalServiceIds.length > 0) {
      params.additionalServiceIds.forEach((sId) => {
        const s = this.getServiceById(sId);
        if (s) additionalServicesCost += s.price;
      });
    }

    // If package is chosen, it usually covers base hall + package amenities, else sum components
    const subtotalBeforeDiscount = packagePrice > 0
      ? packagePrice + cakeCost + decorCost + entertainmentCost + additionalServicesCost
      : baseHallPrice + menuCost + cakeCost + decorCost + entertainmentCost + additionalServicesCost;

    const discount = Math.max(0, params.discountAmount || 0);
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount);

    const taxAmount = params.isTaxEnabled && params.taxRate > 0
      ? Math.round((subtotal * (params.taxRate / 100)) * 100) / 100
      : 0;

    const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
    const depositPercentage = hall?.pricing.depositPercentage || 25;
    const depositAmount = Math.round((totalAmount * (depositPercentage / 100)) * 100) / 100;

    return {
      baseHallPrice,
      packagePrice,
      menuCost,
      cakeCost,
      decorCost,
      entertainmentCost,
      additionalServicesCost,
      subtotalBeforeDiscount,
      discount,
      subtotal,
      taxAmount,
      totalAmount,
      depositAmount,
      depositPercentage,
    };
  }
}

export const hallStorage = new HallStorageService();
