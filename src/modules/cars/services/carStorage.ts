import { storage } from '../../../services/storage';
import { Booking, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import {
  Vehicle,
  VehicleStatus,
  Driver,
  DriverStatus,
  CarPackage,
  CarAddon,
  CarBookingDetails,
  CarPricingParams,
  CarPricingResult,
  VehicleCategory,
} from '../types';
import {
  initialVehicles,
  initialDrivers,
  initialPackages,
  initialAddons,
} from '../data/demoData';
import {
  isValidTimeFormat,
  isValidDateFormat,
  validateCarTimes,
  getEventAbsoluteInterval,
  calcDiffMinutes,
} from './carTimeUtils';

export {
  isValidTimeFormat,
  isValidDateFormat,
  validateCarTimes,
  getEventAbsoluteInterval,
  calcDiffMinutes,
};

const CAR_STORAGE_KEYS = {
  VEHICLES: 'ydp_cars_vehicles',
  DRIVERS: 'ydp_cars_drivers',
  PACKAGES: 'ydp_cars_packages',
  ADDONS: 'ydp_cars_addons',
};

class CarStorageService {
  private get<T>(key: string, defaultVal: T): T {
    try {
      const item = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
      return item ? JSON.parse(item) : defaultVal;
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

  // --- Vehicles Management ---
  public getVehicles(businessId?: string, branchId?: string): Vehicle[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_cars_1');
    let list = this.get<Vehicle[]>(CAR_STORAGE_KEYS.VEHICLES, initialVehicles);
    if (targetBizId) {
      list = list.filter((v) => v.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((v) => !v.branchId || v.branchId === branchId);
    }
    return list;
  }

  public getVehicleById(id: string): Vehicle | undefined {
    return this.get<Vehicle[]>(CAR_STORAGE_KEYS.VEHICLES, initialVehicles).find((v) => v.id === id);
  }

  public saveVehicle(vehicle: Vehicle, actingUserId?: string): void {
    const list = this.get<Vehicle[]>(CAR_STORAGE_KEYS.VEHICLES, initialVehicles);
    const idx = list.findIndex((v) => v.id === vehicle.id);

    // Enforce execution-level RBAC
    if (idx >= 0) {
      this.enforcePermission('cars.edit', actingUserId);
    } else {
      this.enforcePermission('cars.create', actingUserId);
    }

    const make = (vehicle.make || vehicle.brand || '').trim();
    const model = (vehicle.model || '').trim();
    if (!make) {
      throw new Error('ماركة السيارة مطلوبة.');
    }
    if (!model) {
      throw new Error('موديل وطراز السيارة مطلوب.');
    }
    if (!vehicle.plateNumber || !vehicle.plateNumber.trim()) {
      throw new Error('رقم لوحة السيارة مطلوب.');
    }
    if (vehicle.baseHourlyRate < 0 || vehicle.baseTripRate < 0) {
      throw new Error('أسعار تأجير السيارة لا يمكن أن تكون سالبة.');
    }

    const businessId = vehicle.businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_cars_1');
    const now = new Date().toISOString();
    const updated: Vehicle = {
      ...vehicle,
      make,
      model,
      brand: vehicle.brand || make,
      name: vehicle.name || `${make} ${model}`,
      seats: vehicle.seats || vehicle.capacity || 4,
      capacity: vehicle.capacity || vehicle.seats || 4,
      businessId,
      updatedAt: now,
      createdAt: vehicle.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.unshift(updated);
    }
    this.set(CAR_STORAGE_KEYS.VEHICLES, list);
  }

  public setVehicleStatus(
    id: string,
    status: VehicleStatus,
    actingUserId?: string,
    maintenanceNotes?: string,
    maintenanceStartTime?: string,
    maintenanceEndTime?: string,
    maintenanceDate?: string
  ): void {
    const veh = this.getVehicleById(id);
    if (!veh) throw new Error('السيارة غير موجودة.');
    this.saveVehicle({
      ...veh,
      status,
      active: status !== 'inactive',
      maintenanceNotes: status === 'maintenance' ? (maintenanceNotes || veh.maintenanceNotes || 'فحص فني') : veh.maintenanceNotes,
      maintenanceStartTime,
      maintenanceEndTime,
      maintenanceDate,
    }, actingUserId);
  }

  public setDriverStatus(id: string, status: DriverStatus, actingUserId?: string): void {
    const drv = this.getDriverById(id);
    if (!drv) throw new Error('السائق غير موجود.');
    this.saveDriver({
      ...drv,
      status,
      active: status !== 'inactive',
    }, actingUserId);
  }

  public deleteVehicle(id: string, actingUserId?: string): void {
    this.enforcePermission('cars.delete', actingUserId);
    const list = this.get<Vehicle[]>(CAR_STORAGE_KEYS.VEHICLES, initialVehicles);
    // Soft-inactivation or removal from active list
    this.set(
      CAR_STORAGE_KEYS.VEHICLES,
      list.filter((v) => v.id !== id)
    );
  }

  // --- Drivers Management ---
  public getDrivers(businessId?: string, branchId?: string): Driver[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_cars_1');
    let list = this.get<Driver[]>(CAR_STORAGE_KEYS.DRIVERS, initialDrivers);
    if (targetBizId) {
      list = list.filter((d) => d.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((d) => !d.branchId || d.branchId === branchId);
    }
    return list;
  }

  public getDriverById(id: string): Driver | undefined {
    return this.get<Driver[]>(CAR_STORAGE_KEYS.DRIVERS, initialDrivers).find((d) => d.id === id);
  }

  public saveDriver(driver: Driver, actingUserId?: string): void {
    const list = this.get<Driver[]>(CAR_STORAGE_KEYS.DRIVERS, initialDrivers);
    const idx = list.findIndex((d) => d.id === driver.id);

    if (idx >= 0) {
      this.enforcePermission('cars.edit', actingUserId);
    } else {
      this.enforcePermission('cars.create', actingUserId);
    }

    if (!driver.name || !driver.name.trim()) {
      throw new Error('اسم السائق مطلوب.');
    }
    if (!driver.phone || !driver.phone.trim()) {
      throw new Error('رقم هاتف السائق مطلوب.');
    }
    if (driver.experienceYears < 0) {
      throw new Error('سنوات الخبرة لا يمكن أن تكون سالبة.');
    }

    const businessId = driver.businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_cars_1');
    const now = new Date().toISOString();
    const updated: Driver = {
      ...driver,
      businessId,
      updatedAt: now,
      createdAt: driver.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.unshift(updated);
    }
    this.set(CAR_STORAGE_KEYS.DRIVERS, list);
  }

  public deleteDriver(id: string, actingUserId?: string): void {
    this.enforcePermission('cars.delete', actingUserId);
    const list = this.get<Driver[]>(CAR_STORAGE_KEYS.DRIVERS, initialDrivers);
    this.set(
      CAR_STORAGE_KEYS.DRIVERS,
      list.filter((d) => d.id !== id)
    );
  }

  // --- Packages Management ---
  public getPackages(businessId?: string, branchId?: string): CarPackage[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_cars_1');
    let list = this.get<CarPackage[]>(CAR_STORAGE_KEYS.PACKAGES, initialPackages);
    if (targetBizId) {
      list = list.filter((p) => p.businessId === targetBizId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((p) => !p.branchId || p.branchId === branchId);
    }
    return list;
  }

  public getPackageById(id: string): CarPackage | undefined {
    return this.get<CarPackage[]>(CAR_STORAGE_KEYS.PACKAGES, initialPackages).find((p) => p.id === id);
  }

  public savePackage(pkg: CarPackage, actingUserId?: string): void {
    this.enforcePermission('cars.manage_packages', actingUserId);

    if (!pkg.name || !pkg.name.trim()) {
      throw new Error('اسم باقة سيارات الزفاف مطلوب.');
    }
    if (pkg.basePrice < 0) {
      throw new Error('سعر الباقة الأساسي لا يمكن أن يكون سالباً.');
    }
    if (pkg.durationHours <= 0) {
      throw new Error('مدة الباقة بالساعات يجب أن تكون أكبر من صفر.');
    }
    if (pkg.preparationBufferMinutes < 0 || pkg.postTripBufferMinutes < 0) {
      throw new Error('هوامش وقت التجهيز وعودة السيارة لا يمكن أن تكون سالبة.');
    }

    const businessId = pkg.businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_cars_1');
    const cleanPkg: CarPackage = { ...pkg, businessId };

    const list = this.get<CarPackage[]>(CAR_STORAGE_KEYS.PACKAGES, initialPackages);
    const idx = list.findIndex((p) => p.id === cleanPkg.id);

    if (idx >= 0) {
      list[idx] = cleanPkg;
    } else {
      list.unshift(cleanPkg);
    }
    this.set(CAR_STORAGE_KEYS.PACKAGES, list);
  }

  public deletePackage(id: string, actingUserId?: string): void {
    this.enforcePermission('cars.delete', actingUserId);
    const list = this.get<CarPackage[]>(CAR_STORAGE_KEYS.PACKAGES, initialPackages);
    this.set(
      CAR_STORAGE_KEYS.PACKAGES,
      list.filter((p) => p.id !== id)
    );
  }

  // --- Addons Management ---
  public getAddons(businessId?: string): CarAddon[] {
    const targetBizId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_cars_1');
    let list = this.get<CarAddon[]>(CAR_STORAGE_KEYS.ADDONS, initialAddons);
    if (targetBizId) {
      list = list.filter((a) => a.businessId === targetBizId);
    }
    return list;
  }

  public getAddonById(id: string): CarAddon | undefined {
    return this.get<CarAddon[]>(CAR_STORAGE_KEYS.ADDONS, initialAddons).find((a) => a.id === id);
  }

  public saveAddon(addon: CarAddon, actingUserId?: string): void {
    this.enforcePermission('cars.manage_addons', actingUserId);

    if (!addon.name || !addon.name.trim()) {
      throw new Error('اسم الإضافة أو التزيين مطلوب.');
    }
    if (addon.price < 0) {
      throw new Error('سعر الإضافة لا يمكن أن يكون سالباً.');
    }

    const businessId = addon.businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_cars_1');
    const cleanAddon: CarAddon = { ...addon, businessId };

    const list = this.get<CarAddon[]>(CAR_STORAGE_KEYS.ADDONS, initialAddons);
    const idx = list.findIndex((a) => a.id === cleanAddon.id);

    if (idx >= 0) {
      list[idx] = cleanAddon;
    } else {
      list.unshift(cleanAddon);
    }
    this.set(CAR_STORAGE_KEYS.ADDONS, list);
  }

  public deleteAddon(id: string, actingUserId?: string): void {
    this.enforcePermission('cars.manage_addons', actingUserId);
    const list = this.get<CarAddon[]>(CAR_STORAGE_KEYS.ADDONS, initialAddons);
    this.set(
      CAR_STORAGE_KEYS.ADDONS,
      list.filter((a) => a.id !== id)
    );
  }

  // --- Vehicle Availability Check ---
  public checkVehicleAvailability(
    vehicleId: string,
    eventDate: string,
    startTime: string,
    endTime: string,
    preparationBufferMinutes = 60,
    postTripBufferMinutes = 45,
    excludeBookingId?: string,
    businessId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const val = validateCarTimes(eventDate, startTime, endTime, preparationBufferMinutes, postTripBufferMinutes);
    if (!val.valid) {
      return { isAvailable: false, conflictReason: val.error };
    }

    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) {
      return { isAvailable: false, conflictReason: 'السيارة المحددة غير مسجلة في أسطول المنظومة.' };
    }

    if (businessId && vehicle.businessId !== businessId) {
      return { isAvailable: false, conflictReason: 'السيارة غير تابعة لهذا النشاط التجاري (Business Isolation).' };
    }

    if (!vehicle.active || vehicle.status === 'inactive') {
      return {
        isAvailable: false,
        conflictReason: `السيارة (${vehicle.make} ${vehicle.model} - ${vehicle.plateNumber}) غير نشطة حالياً.`,
      };
    }

    const reqInterval = getEventAbsoluteInterval(
      eventDate,
      startTime,
      endTime,
      preparationBufferMinutes,
      postTripBufferMinutes
    );

    // Maintenance checks: full maintenance status or scheduled window
    if (vehicle.status === 'maintenance') {
      const mDate = vehicle.maintenanceDate;
      const mStart = vehicle.maintenanceStartTime;
      const mEnd = vehicle.maintenanceEndTime;

      if (mStart && mEnd) {
        // If maintenance has specific start/end times
        if (!mDate || mDate === eventDate) {
          const mInterval = getEventAbsoluteInterval(mDate || eventDate, mStart, mEnd, 0, 0);
          const isOverlapping =
            reqInterval.effectiveStartMs < mInterval.effectiveEndMs &&
            mInterval.effectiveStartMs < reqInterval.effectiveEndMs;

          if (isOverlapping) {
            return {
              isAvailable: false,
              conflictReason: `السيارة (${vehicle.make} ${vehicle.model} - ${vehicle.plateNumber}) في وضع الصيانة الدورية من (${mStart}) إلى (${mEnd}) بتاريخ (${mDate || eventDate}): ${vehicle.maintenanceNotes || 'صيانة وفحص فني'}.`,
            };
          }
        }
      } else {
        return {
          isAvailable: false,
          conflictReason: `السيارة (${vehicle.make} ${vehicle.model} - ${vehicle.plateNumber}) في وضع الصيانة الدورية حالياً ولا يمكن حجزها: ${vehicle.maintenanceNotes || 'فحص فني'}.`,
        };
      }
    }

    // Check custom maintenance windows if defined
    if (vehicle.maintenanceWindows && vehicle.maintenanceWindows.length > 0) {
      for (const mw of vehicle.maintenanceWindows) {
        if (!mw.date || mw.date === eventDate) {
          const mwInterval = getEventAbsoluteInterval(mw.date || eventDate, mw.startTime, mw.endTime, 0, 0);
          if (
            reqInterval.effectiveStartMs < mwInterval.effectiveEndMs &&
            mwInterval.effectiveStartMs < reqInterval.effectiveEndMs
          ) {
            return {
              isAvailable: false,
              conflictReason: `السيارة (${vehicle.make} ${vehicle.model} - ${vehicle.plateNumber}) محجوزة للصيانة المجدولة من (${mw.startTime}) إلى (${mw.endTime}) بتاريخ (${mw.date || eventDate}): ${mw.reason || 'صيانة دورية'}.`,
            };
          }
        }
      }
    }

    // Check V2 Maintenance Work Orders
    try {
      const v2MaintKey = 'ydp_cars_v2_maintenance';
      const rawMaint = typeof localStorage !== 'undefined' ? localStorage.getItem(v2MaintKey) : null;
      if (rawMaint) {
        const maintList: any[] = JSON.parse(rawMaint);
        const conflictingMaint = maintList.find((m) => {
          if (m.vehicleId !== vehicleId) return false;
          if (m.status === 'cancelled' || m.status === 'completed') return false;
          if (m.scheduledDate !== eventDate) return false;
          const mInterval = getEventAbsoluteInterval(m.scheduledDate, m.startTime, m.endTime, 0, 0);
          return (
            reqInterval.effectiveStartMs < mInterval.effectiveEndMs &&
            mInterval.effectiveStartMs < reqInterval.effectiveEndMs
          );
        });
        if (conflictingMaint) {
          return {
            isAvailable: false,
            conflictReason: `السيارة (${vehicle.make} ${vehicle.model} - ${vehicle.plateNumber}) محجوزة في أمر صيانة مجدول [${conflictingMaint.title}] بتاريخ (${conflictingMaint.scheduledDate}) من (${conflictingMaint.startTime}) إلى (${conflictingMaint.endTime}).`,
          };
        }
      }
    } catch {
      // Non-blocking fallback
    }

    // Query all active Core Bookings for this business to check vehicle conflicts across all branches
    const allBookings = storage.getBookings(vehicle.businessId);

    const conflictingBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (!b.carDetails || b.carDetails.vehicleId !== vehicleId) return false;

      const bEventDate = b.carDetails.eventDate || b.eventDate;
      const bStartTime = b.carDetails.startTime || b.startTime || '18:00';
      const bEndTime = b.carDetails.endTime || b.endTime || '23:00';

      const bPrep = b.carDetails.preparationBufferMinutes !== undefined
        ? b.carDetails.preparationBufferMinutes
        : preparationBufferMinutes;
      const bPost = b.carDetails.postTripBufferMinutes !== undefined
        ? b.carDetails.postTripBufferMinutes
        : postTripBufferMinutes;

      const bInterval = getEventAbsoluteInterval(
        bEventDate,
        bStartTime,
        bEndTime,
        bPrep,
        bPost
      );

      // Overlap condition: intervals [startA, endA) and [startB, endB) overlap if startA < endB && startB < endA
      return reqInterval.effectiveStartMs < bInterval.effectiveEndMs &&
             bInterval.effectiveStartMs < reqInterval.effectiveEndMs;
    });

    if (conflictingBooking) {
      const cDate = conflictingBooking.carDetails?.eventDate || conflictingBooking.eventDate;
      const cStart = conflictingBooking.carDetails?.startTime || conflictingBooking.startTime;
      const cEnd = conflictingBooking.carDetails?.endTime || conflictingBooking.endTime;
      return {
        isAvailable: false,
        conflictReason: `السيارة (${vehicle.make} ${vehicle.model} - ${vehicle.plateNumber}) محجوزة ومجدولة بالفعل لرحلة زفاف أخرى بتاريخ (${cDate}) من الساعة (${cStart}) إلى (${cEnd}) بموجب العقد رقم [${conflictingBooking.bookingNumber}]. تم منع التعارض المزدوج.`,
      };
    }

    return { isAvailable: true };
  }

  // --- Driver Availability Check ---
  public checkDriverAvailability(
    driverId: string,
    eventDate: string,
    startTime: string,
    endTime: string,
    preparationBufferMinutes = 60,
    postTripBufferMinutes = 45,
    excludeBookingId?: string,
    businessId?: string
  ): { isAvailable: boolean; conflictReason?: string } {
    const val = validateCarTimes(eventDate, startTime, endTime, preparationBufferMinutes, postTripBufferMinutes);
    if (!val.valid) {
      return { isAvailable: false, conflictReason: val.error };
    }

    const driver = this.getDriverById(driverId);
    if (!driver) {
      return { isAvailable: false, conflictReason: 'السائق المحدد غير مسجل في طاقم السائقين.' };
    }

    if (businessId && driver.businessId !== businessId) {
      return { isAvailable: false, conflictReason: 'السائق غير تابع لهذا النشاط التجاري (Business Isolation).' };
    }

    if (!driver.active || driver.status === 'inactive' || driver.status === 'off_duty') {
      return {
        isAvailable: false,
        conflictReason: `السائق (${driver.name}) غير متاح حالياً (في وضع إجازة أو غير نشط).`,
      };
    }

    const reqInterval = getEventAbsoluteInterval(
      eventDate,
      startTime,
      endTime,
      preparationBufferMinutes,
      postTripBufferMinutes
    );

    const allBookings = storage.getBookings(driver.businessId);

    const conflictingBooking = allBookings.find((b: Booking) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === 'cancelled') return false;
      if (!b.carDetails || b.carDetails.driverId !== driverId) return false;

      const bEventDate = b.carDetails.eventDate || b.eventDate;
      const bStartTime = b.carDetails.startTime || b.startTime || '18:00';
      const bEndTime = b.carDetails.endTime || b.endTime || '23:00';

      const bPrep = b.carDetails.preparationBufferMinutes !== undefined
        ? b.carDetails.preparationBufferMinutes
        : preparationBufferMinutes;
      const bPost = b.carDetails.postTripBufferMinutes !== undefined
        ? b.carDetails.postTripBufferMinutes
        : postTripBufferMinutes;

      const bInterval = getEventAbsoluteInterval(
        bEventDate,
        bStartTime,
        bEndTime,
        bPrep,
        bPost
      );

      return reqInterval.effectiveStartMs < bInterval.effectiveEndMs &&
             bInterval.effectiveStartMs < reqInterval.effectiveEndMs;
    });

    if (conflictingBooking) {
      const cDate = conflictingBooking.carDetails?.eventDate || conflictingBooking.eventDate;
      const cStart = conflictingBooking.carDetails?.startTime || conflictingBooking.startTime;
      const cEnd = conflictingBooking.carDetails?.endTime || conflictingBooking.endTime;
      return {
        isAvailable: false,
        conflictReason: `السائق (${driver.name}) معين بالفعل لرحلة زفاف أخرى بتاريخ (${cDate}) من الساعة (${cStart}) إلى (${cEnd}) بموجب العقد رقم [${conflictingBooking.bookingNumber}]. تم منع تعيين نفس السائق في حجزين متداخلين.`,
      };
    }

    return { isAvailable: true };
  }

  // --- Combined Trip Availability (Vehicle + Driver) ---
  public checkTripAvailability(params: {
    vehicleId: string;
    driverId?: string;
    withDriver?: boolean;
    eventDate: string;
    startTime: string;
    endTime: string;
    preparationBufferMinutes?: number;
    postTripBufferMinutes?: number;
    excludeBookingId?: string;
    businessId?: string;
  }): { isAvailable: boolean; conflictReason?: string } {
    const prep = params.preparationBufferMinutes !== undefined ? params.preparationBufferMinutes : 60;
    const post = params.postTripBufferMinutes !== undefined ? params.postTripBufferMinutes : 45;

    // 1. Vehicle check
    const vehCheck = this.checkVehicleAvailability(
      params.vehicleId,
      params.eventDate,
      params.startTime,
      params.endTime,
      prep,
      post,
      params.excludeBookingId,
      params.businessId
    );
    if (!vehCheck.isAvailable) {
      return vehCheck;
    }

    // 2. Driver check (if driverId provided and withDriver !== false)
    const shouldCheckDriver = params.driverId && params.withDriver !== false;
    if (shouldCheckDriver && params.driverId) {
      const drvCheck = this.checkDriverAvailability(
        params.driverId,
        params.eventDate,
        params.startTime,
        params.endTime,
        prep,
        post,
        params.excludeBookingId,
        params.businessId
      );
      if (!drvCheck.isAvailable) {
        return drvCheck;
      }
    }

    return { isAvailable: true };
  }

  // --- Pricing Calculation Engine (Deterministic) ---
  public calculatePricing(params: CarPricingParams): CarPricingResult {
    let basePrice = 0;
    let includedHours = 6;
    let extraHourRate = 1000;

    if (params.packageId) {
      const pkg = this.getPackageById(params.packageId);
      if (pkg) {
        basePrice = Math.max(0, pkg.basePrice);
        includedHours = Math.max(1, pkg.includedHours || pkg.durationHours || 6);
      }
    } else if (params.vehicleId) {
      const veh = this.getVehicleById(params.vehicleId);
      if (veh) {
        basePrice = Math.max(0, veh.baseTripRate || veh.baseHourlyRate * 6);
        extraHourRate = Math.max(0, veh.baseHourlyRate || 1000);
      }
    } else if (params.customBasePrice && params.customBasePrice > 0) {
      basePrice = params.customBasePrice;
    }

    if (params.includedHours !== undefined && params.includedHours > 0) {
      includedHours = params.includedHours;
    }
    if (params.extraHourRate !== undefined && params.extraHourRate >= 0) {
      extraHourRate = params.extraHourRate;
    }

    // Extra hours calculation
    const actualHours = Math.max(0, params.actualHours || includedHours);
    const extraHoursCount = Math.max(0, actualHours - includedHours);
    const extraHoursPrice = Math.max(0, extraHoursCount * extraHourRate);

    // Stops calculation
    const stopsCount = Math.max(0, params.stopsCount || 0);
    const stopRate = Math.max(0, params.stopRate !== undefined ? params.stopRate : 800);
    // 2 stops (pickup & venue) are included by default; extra stops incur fee
    const extraStopsCount = Math.max(0, stopsCount - 2);
    const stopsPrice = Math.max(0, extraStopsCount * stopRate);

    // Driver fee
    const driverFee = params.withDriver ? Math.max(0, params.driverFee !== undefined ? params.driverFee : 0) : 0;

    // Addons price
    let addonsPrice = 0;
    if (params.addonIds && params.addonIds.length > 0) {
      params.addonIds.forEach((id) => {
        const item = this.getAddonById(id);
        if (item) {
          addonsPrice += Math.max(0, item.price);
        }
      });
    }

    const subtotalBeforeDiscount = Math.max(0, basePrice + extraHoursPrice + stopsPrice + driverFee + addonsPrice);
    const requestedDiscount = Math.max(0, params.discountAmount || 0);
    // Clamped discount: cannot exceed subtotalBeforeDiscount
    const discount = Math.min(requestedDiscount, subtotalBeforeDiscount);

    // Net taxable subtotal
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount);

    const safeTaxRate = Math.max(0, params.taxRate || 0);
    const taxAmount =
      params.isTaxEnabled && safeTaxRate > 0
        ? Math.round(subtotal * (safeTaxRate / 100) * 100) / 100
        : 0;

    const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
    const depositAmount = Math.round(totalAmount * 0.25); // 25% confirmation deposit

    return {
      basePrice,
      extraHoursCount,
      extraHoursPrice,
      stopsPrice,
      driverFee,
      addonsPrice,
      subtotalBeforeDiscount,
      discount,
      subtotal,
      taxAmount,
      totalAmount,
      depositAmount,
    };
  }

  // --- Extended Execution-Level RBAC Helper Methods ---
  public saveCarBooking(booking: Booking, actingUserId?: string): void {
    this.enforcePermission('cars.manage_bookings', actingUserId);
    storage.saveBooking(booking);
  }

  public cancelCarBooking(bookingId: string, actingUserId?: string): void {
    this.enforcePermission('cars.manage_bookings', actingUserId);
    const b = storage.getBookingById(bookingId);
    if (!b) throw new Error('العقد / الحجز غير موجود.');
    b.status = 'cancelled';
    storage.saveBooking(b);
  }

  public recordCarPayment(payment: Payment, actingUserId?: string): void {
    this.enforcePermission('record_payments', actingUserId);
    storage.savePayment(payment);
  }

  public getCarReports(businessId?: string, branchId?: string, actingUserId?: string) {
    this.enforcePermission('cars.view_reports', actingUserId);
    const bId = businessId || (typeof storage !== 'undefined' ? storage.getCurrentBusinessId() : 'biz_cars_1');
    const bookings = storage.getBookings(bId, branchId).filter((b) => !!b.carDetails);
    const invoices = storage.getInvoices(bId, branchId);
    const payments = storage.getPayments(bId, branchId);
    return { bookings, invoices, payments };
  }
}

export const carStorage = new CarStorageService();
