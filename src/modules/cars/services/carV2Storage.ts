import { storage } from '../../../services/storage';
import { Booking, Employee, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import {
  CarTrip,
  CarMaintenanceRecord,
  CarExpenseLog,
  CarInspectionSheet,
  VehicleProfitabilityMetric,
  FleetUtilizationMetric,
  DocumentComplianceItem,
} from '../types/v2';
import { Vehicle, Driver } from '../types';
import { carStorage } from './carStorage';
import {
  validateCarTimes,
  getEventAbsoluteInterval,
} from './carTimeUtils';
import {
  initialTrips,
  initialMaintenanceRecords,
  initialExpenses,
  initialInspections,
} from '../data/demoDataV2';

export const CAR_V2_STORAGE_KEYS = {
  TRIPS: 'ydp_cars_v2_trips',
  MAINTENANCE: 'ydp_cars_v2_maintenance',
  EXPENSES: 'ydp_cars_v2_expenses',
  INSPECTIONS: 'ydp_cars_v2_inspections',
  SETTINGS: 'ydp_cars_v2_settings',
};

class CarV2StorageService {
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

  public enforcePermission(requiredAction: PermissionAction, customUserId?: string): void {
    const userId = customUserId || (typeof storage !== 'undefined' ? storage.getCurrentUserId() : '');
    if (!userId) return;
    const user = storage.getUserById(userId);
    if (user) {
      const allowedActions = ROLE_PERMISSIONS[user.role] || [];
      if (!allowedActions.includes(requiredAction)) {
        throw new Error(
          `[RBACPermissionDenied] تم رفض العملية. الدور الحالي (${user.role}) لا يملك صلاحية (${requiredAction}).`
        );
      }
    }
  }

  // -------------------------------------------------------------
  // Chauffeur / Driver Canonical Core Employee Linkage
  // -------------------------------------------------------------
  public getDriverWithEmployeeDetails(driver: Driver): Driver & { employeeStatus?: string; isAssignable: boolean; blockReason?: string } {
    if (!driver.employeeId) {
      const isAssignable = driver.active && driver.status === 'available';
      return {
        ...driver,
        isAssignable,
        blockReason: !isAssignable ? `السائق غير متاح حالياً (${driver.status})` : undefined,
      };
    }

    const employee = storage.getEmployeeById(driver.employeeId);
    if (!employee) {
      return {
        ...driver,
        isAssignable: false,
        blockReason: 'سجل الموظف المرتبط غير موجود في المنظومة.',
      };
    }

    // Source of truth from Core Employee
    const isEmpActive = employee.status === 'active';
    const isDriverAvail = driver.active && driver.status !== 'inactive' && driver.status !== 'off_duty';
    const isAssignable = isEmpActive && isDriverAvail;

    let blockReason: string | undefined;
    if (!isEmpActive) {
      blockReason = `الموظف في وضع [${employee.status === 'on_leave' ? 'إجازة رسمية' : 'غير نشط'}] في شؤون العاملين، لا يمكن تعيينه للرحلة.`;
    } else if (!isDriverAvail) {
      blockReason = `السائق في وضع [${driver.status}] حالياً.`;
    }

    return {
      ...driver,
      name: employee.name || driver.name,
      phone: employee.phone || driver.phone,
      branchId: employee.branchId || driver.branchId,
      employeeStatus: employee.status,
      isAssignable,
      blockReason,
    };
  }

  // -------------------------------------------------------------
  // Operational CarTrips (1 Booking -> N Trips)
  // -------------------------------------------------------------
  public getTrips(businessId?: string, branchId?: string): CarTrip[] {
    let list = this.get<CarTrip[]>(CAR_V2_STORAGE_KEYS.TRIPS, initialTrips);
    if (businessId) {
      list = list.filter((t) => t.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((t) => !t.branchId || t.branchId === branchId);
    }
    return list;
  }

  public getTripById(id: string): CarTrip | undefined {
    return this.get<CarTrip[]>(CAR_V2_STORAGE_KEYS.TRIPS, initialTrips).find((t) => t.id === id);
  }

  public getTripsByBookingId(bookingId: string): CarTrip[] {
    return this.get<CarTrip[]>(CAR_V2_STORAGE_KEYS.TRIPS, initialTrips).filter((t) => t.bookingId === bookingId);
  }

  public saveTrip(trip: CarTrip, actingUserId?: string): void {
    this.enforcePermission('cars.manage_bookings', actingUserId);

    if (!trip.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لجدولة رحلة سيارة الزفاف.');
    }
    if (!trip.vehicleId) {
      throw new Error('يرجى اختيار سيارة الزفاف للرحلة.');
    }
    if (!trip.bookingId) {
      throw new Error('رقم العقد التجاري (bookingId) مطلوب لربط الرحلة.');
    }
    if (!trip.scheduledDate || !trip.scheduledStartTime || !trip.scheduledEndTime) {
      throw new Error('يرجى تحديد تاريخ ووقت بداية ونهاية الرحلة.');
    }

    const val = validateCarTimes(
      trip.scheduledDate,
      trip.scheduledStartTime,
      trip.scheduledEndTime,
      trip.preparationBufferMinutes,
      trip.postTripBufferMinutes
    );
    if (!val.valid) {
      throw new Error(val.error || 'أوقات الرحلة وهوامش التجهيز غير صالحة.');
    }

    // 1. Check Driver employment eligibility
    if (trip.driverId) {
      const driver = carStorage.getDriverById(trip.driverId);
      if (driver) {
        const enriched = this.getDriverWithEmployeeDetails(driver);
        if (!enriched.isAssignable) {
          throw new Error(`تعذر إسناد الرحلة للسائق (${enriched.name}): ${enriched.blockReason}`);
        }
      }
    }

    // 2. Check Trip Interval Conflict against other Trips for Vehicle
    const reqInterval = getEventAbsoluteInterval(
      trip.scheduledDate,
      trip.scheduledStartTime,
      trip.scheduledEndTime,
      trip.preparationBufferMinutes,
      trip.postTripBufferMinutes
    );

    const existingTrips = this.getTrips(trip.businessId);
    const conflictingTrip = existingTrips.find((t) => {
      if (t.id === trip.id) return false;
      if (t.status === 'cancelled') return false;
      if (t.vehicleId !== trip.vehicleId) return false;

      const tInterval = getEventAbsoluteInterval(
        t.scheduledDate,
        t.scheduledStartTime,
        t.scheduledEndTime,
        t.preparationBufferMinutes,
        t.postTripBufferMinutes
      );

      return (
        reqInterval.effectiveStartMs < tInterval.effectiveEndMs &&
        tInterval.effectiveStartMs < reqInterval.effectiveEndMs
      );
    });

    if (conflictingTrip) {
      throw new Error(
        `تضارب في جدول الرحلات: السيارة محجوزة لرحلة أخرى [${conflictingTrip.bookingNumber} - ${conflictingTrip.pickupLocation}] من الساعة (${conflictingTrip.scheduledStartTime}) إلى (${conflictingTrip.scheduledEndTime}) بتاريخ (${conflictingTrip.scheduledDate}).`
      );
    }

    // 3. Check Driver Overlap across all Trips
    if (trip.driverId) {
      const conflictingDriverTrip = existingTrips.find((t) => {
        if (t.id === trip.id) return false;
        if (t.status === 'cancelled') return false;
        if (t.driverId !== trip.driverId) return false;

        const tInterval = getEventAbsoluteInterval(
          t.scheduledDate,
          t.scheduledStartTime,
          t.scheduledEndTime,
          t.preparationBufferMinutes,
          t.postTripBufferMinutes
        );

        return (
          reqInterval.effectiveStartMs < tInterval.effectiveEndMs &&
          tInterval.effectiveStartMs < reqInterval.effectiveEndMs
        );
      });

      if (conflictingDriverTrip) {
        throw new Error(
          `تضارب في جدول السائق: الكابتن معين بالفعل لرحلة زفاف أخرى [${conflictingDriverTrip.bookingNumber}] بنفس التوقيت بتاريخ (${conflictingDriverTrip.scheduledDate}).`
        );
      }
    }

    // 4. Check Vehicle Maintenance Downtime Lockout
    const maintenanceRecords = this.getMaintenanceRecords(trip.businessId, undefined, trip.vehicleId);
    const conflictingMaint = maintenanceRecords.find((m) => {
      if (m.status === 'cancelled' || m.status === 'completed') return false;
      if (m.scheduledDate !== trip.scheduledDate) return false;

      const mInterval = getEventAbsoluteInterval(
        m.scheduledDate,
        m.startTime,
        m.endTime,
        0,
        0
      );

      return (
        reqInterval.effectiveStartMs < mInterval.effectiveEndMs &&
        mInterval.effectiveStartMs < reqInterval.effectiveEndMs
      );
    });

    if (conflictingMaint) {
      throw new Error(
        `السيارة محجوزة في ورشة الصيانة [${conflictingMaint.title}] بتاريخ (${conflictingMaint.scheduledDate}) من الساعة (${conflictingMaint.startTime}) إلى (${conflictingMaint.endTime}). تم منع تضارب الرحلة مع الصيانة.`
      );
    }

    const list = this.get<CarTrip[]>(CAR_V2_STORAGE_KEYS.TRIPS, initialTrips);
    const idx = list.findIndex((t) => t.id === trip.id);
    const now = new Date().toISOString();
    const cleanTrip: CarTrip = {
      ...trip,
      updatedAt: now,
      createdAt: trip.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanTrip;
    } else {
      list.unshift(cleanTrip);
    }
    this.set(CAR_V2_STORAGE_KEYS.TRIPS, list);
  }

  public updateTripMilestone(
    tripId: string,
    status: CarTrip['status'],
    actualTime?: string,
    odometer?: number,
    notes?: string,
    actingUserId?: string
  ): CarTrip {
    this.enforcePermission('cars.manage_bookings', actingUserId);
    const trip = this.getTripById(tripId);
    if (!trip) throw new Error('الرحلة غير موجودة.');

    const updated: CarTrip = {
      ...trip,
      status,
      notes: notes !== undefined ? notes : trip.notes,
      actualStartTime: status === 'in_transit' || status === 'at_pickup' ? (actualTime || trip.actualStartTime || new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: false })) : trip.actualStartTime,
      actualEndTime: status === 'completed' ? (actualTime || new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: false })) : trip.actualEndTime,
      startOdometerKm: trip.startOdometerKm || (status === 'dispatched' ? odometer : trip.startOdometerKm),
      endOdometerKm: status === 'completed' ? (odometer || trip.endOdometerKm) : trip.endOdometerKm,
      updatedAt: new Date().toISOString(),
    };

    this.saveTrip(updated, actingUserId);
    return updated;
  }

  public deleteTrip(id: string, actingUserId?: string): void {
    this.enforcePermission('cars.manage_bookings', actingUserId);
    const list = this.get<CarTrip[]>(CAR_V2_STORAGE_KEYS.TRIPS, initialTrips);
    this.set(CAR_V2_STORAGE_KEYS.TRIPS, list.filter((t) => t.id !== id));
  }

  // -------------------------------------------------------------
  // Maintenance Work Orders & Availability Lockouts
  // -------------------------------------------------------------
  public getMaintenanceRecords(businessId?: string, branchId?: string, vehicleId?: string): CarMaintenanceRecord[] {
    let list = this.get<CarMaintenanceRecord[]>(CAR_V2_STORAGE_KEYS.MAINTENANCE, initialMaintenanceRecords);
    if (businessId) {
      list = list.filter((m) => m.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((m) => !m.branchId || m.branchId === branchId);
    }
    if (vehicleId) {
      list = list.filter((m) => m.vehicleId === vehicleId);
    }
    return list;
  }

  public getMaintenanceRecordById(id: string): CarMaintenanceRecord | undefined {
    return this.get<CarMaintenanceRecord[]>(CAR_V2_STORAGE_KEYS.MAINTENANCE, initialMaintenanceRecords).find((m) => m.id === id);
  }

  public saveMaintenanceRecord(record: CarMaintenanceRecord, actingUserId?: string): void {
    this.enforcePermission('cars.manage_vehicles', actingUserId);

    if (!record.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لإنشاء أمر الصيانة.');
    }
    if (!record.vehicleId) {
      throw new Error('يرجى تحديد السيارة المراد إدخالها في الصيانة.');
    }
    if (!record.title || !record.title.trim()) {
      throw new Error('عنوان أو سبب أمر الصيانة مطلوب.');
    }
    if (!record.scheduledDate || !record.startTime || !record.endTime) {
      throw new Error('يرجى تحديد تاريخ ووقت بداية ونهاية أمر الصيانة.');
    }
    if (record.cost < 0) {
      throw new Error('تكلفة الصيانة لا يمكن أن تكون سالبة.');
    }

    // Two-Way Conflict Check: Maintenance cannot be scheduled over an existing confirmed active trip
    const mInterval = getEventAbsoluteInterval(
      record.scheduledDate,
      record.startTime,
      record.endTime,
      0,
      0
    );

    const activeTrips = this.getTrips(record.businessId, undefined).filter(
      (t) => t.vehicleId === record.vehicleId && t.status !== 'cancelled' && t.status !== 'completed'
    );

    const conflictingTrip = activeTrips.find((t) => {
      const tInterval = getEventAbsoluteInterval(
        t.scheduledDate,
        t.scheduledStartTime,
        t.scheduledEndTime,
        t.preparationBufferMinutes,
        t.postTripBufferMinutes
      );

      return (
        mInterval.effectiveStartMs < tInterval.effectiveEndMs &&
        tInterval.effectiveStartMs < mInterval.effectiveEndMs
      );
    });

    if (conflictingTrip) {
      throw new Error(
        `تعارض صيانة مع رحلة زفاف مجدولة: السيارة مرتبطة بالرحلة [${conflictingTrip.bookingNumber}] بتاريخ (${conflictingTrip.scheduledDate}) من (${conflictingTrip.scheduledStartTime}) إلى (${conflictingTrip.scheduledEndTime}). يرجى استبدال السيارة أو تعديل توقيت الصيانة.`
      );
    }

    const list = this.get<CarMaintenanceRecord[]>(CAR_V2_STORAGE_KEYS.MAINTENANCE, initialMaintenanceRecords);
    const idx = list.findIndex((m) => m.id === record.id);
    const now = new Date().toISOString();
    const cleanRecord: CarMaintenanceRecord = {
      ...record,
      updatedAt: now,
      createdAt: record.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanRecord;
    } else {
      list.unshift(cleanRecord);
    }
    this.set(CAR_V2_STORAGE_KEYS.MAINTENANCE, list);

    // Sync vehicle status if maintenance is in progress
    const vehicle = carStorage.getVehicleById(record.vehicleId);
    if (vehicle) {
      if (record.status === 'in_progress') {
        carStorage.setVehicleStatus(
          vehicle.id,
          'maintenance',
          actingUserId,
          `أمر صيانة قيد التنفيذ: ${record.title}`,
          record.startTime,
          record.endTime,
          record.scheduledDate
        );
      } else if (record.status === 'completed' && vehicle.status === 'maintenance') {
        carStorage.setVehicleStatus(vehicle.id, 'available', actingUserId);
      }
    }
  }

  public deleteMaintenanceRecord(id: string, actingUserId?: string): void {
    this.enforcePermission('cars.manage_vehicles', actingUserId);
    const list = this.get<CarMaintenanceRecord[]>(CAR_V2_STORAGE_KEYS.MAINTENANCE, initialMaintenanceRecords);
    this.set(CAR_V2_STORAGE_KEYS.MAINTENANCE, list.filter((m) => m.id !== id));
  }

  // -------------------------------------------------------------
  // Operational Expenses & OPEX (Strictly Outgoing Costs)
  // -------------------------------------------------------------
  public getExpenses(businessId?: string, branchId?: string, vehicleId?: string, tripId?: string): CarExpenseLog[] {
    let list = this.get<CarExpenseLog[]>(CAR_V2_STORAGE_KEYS.EXPENSES, initialExpenses);
    if (businessId) {
      list = list.filter((e) => e.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((e) => !e.branchId || e.branchId === branchId);
    }
    if (vehicleId) {
      list = list.filter((e) => e.vehicleId === vehicleId);
    }
    if (tripId) {
      list = list.filter((e) => e.tripId === tripId);
    }
    return list;
  }

  public saveExpense(expense: CarExpenseLog, actingUserId?: string): void {
    this.enforcePermission('cars.manage_pricing', actingUserId);

    if (!expense.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لتسجيل المصروف التشغيلي.');
    }
    if (!expense.vehicleId) {
      throw new Error('يرجى تحديد السيارة التابع لها هذا المصروف.');
    }
    if (!expense.amount || expense.amount <= 0) {
      throw new Error('مبلغ المصروف التشغيلي يجب أن يكون أكبر من صفر.');
    }
    if (!expense.expenseDate) {
      throw new Error('تاريخ تسجيل المصروف مطلوب.');
    }

    const list = this.get<CarExpenseLog[]>(CAR_V2_STORAGE_KEYS.EXPENSES, initialExpenses);
    const idx = list.findIndex((e) => e.id === expense.id);
    const now = new Date().toISOString();
    const cleanExp: CarExpenseLog = {
      ...expense,
      createdAt: expense.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanExp;
    } else {
      list.unshift(cleanExp);
    }
    this.set(CAR_V2_STORAGE_KEYS.EXPENSES, list);
  }

  public deleteExpense(id: string, actingUserId?: string): void {
    this.enforcePermission('cars.manage_pricing', actingUserId);
    const list = this.get<CarExpenseLog[]>(CAR_V2_STORAGE_KEYS.EXPENSES, initialExpenses);
    this.set(CAR_V2_STORAGE_KEYS.EXPENSES, list.filter((e) => e.id !== id));
  }

  // -------------------------------------------------------------
  // Handover & Return Inspection Sheets
  // -------------------------------------------------------------
  public getInspections(tripId?: string, vehicleId?: string): CarInspectionSheet[] {
    let list = this.get<CarInspectionSheet[]>(CAR_V2_STORAGE_KEYS.INSPECTIONS, initialInspections);
    if (tripId) {
      list = list.filter((i) => i.tripId === tripId);
    }
    if (vehicleId) {
      list = list.filter((i) => i.vehicleId === vehicleId);
    }
    return list;
  }

  public saveInspection(sheet: CarInspectionSheet, actingUserId?: string): void {
    this.enforcePermission('cars.manage_bookings', actingUserId);

    if (!sheet.vehicleId || !sheet.tripId) {
      throw new Error('الرحلة والسيارة مطلوبتان لربط كشف المعاينة والفحص.');
    }
    if (!sheet.inspectorName || !sheet.inspectorName.trim()) {
      throw new Error('اسم القائم بالفحص الفني مطلوب.');
    }

    const list = this.get<CarInspectionSheet[]>(CAR_V2_STORAGE_KEYS.INSPECTIONS, initialInspections);
    const idx = list.findIndex((i) => i.id === sheet.id);
    const now = new Date().toISOString();
    const cleanSheet: CarInspectionSheet = {
      ...sheet,
      createdAt: sheet.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanSheet;
    } else {
      list.unshift(cleanSheet);
    }
    this.set(CAR_V2_STORAGE_KEYS.INSPECTIONS, list);

    // Update trip with inspection pointer
    const trip = this.getTripById(sheet.tripId);
    if (trip) {
      if (sheet.type === 'pre_trip_handover') {
        trip.preTripHandoverId = sheet.id;
        if (sheet.odometerKm > 0) trip.startOdometerKm = sheet.odometerKm;
      } else {
        trip.postTripReturnId = sheet.id;
        if (sheet.odometerKm > 0) trip.endOdometerKm = sheet.odometerKm;
      }
      this.saveTrip(trip, actingUserId);
    }
  }

  // -------------------------------------------------------------
  // Unit Economics & Operational Profitability Engine
  // -------------------------------------------------------------
  public calculateVehicleProfitability(
    businessId: string,
    branchId?: string,
    startDate?: string,
    endDate?: string
  ): VehicleProfitabilityMetric[] {
    const vehicles = carStorage.getVehicles(businessId, branchId);
    const allTrips = this.getTrips(businessId, branchId);
    const allExpenses = this.getExpenses(businessId, branchId);
    const allMaintenance = this.getMaintenanceRecords(businessId, branchId);
    const allBookings = storage.getBookings(businessId, branchId);

    return vehicles.map((v) => {
      // 1. Identify relevant trips within date window
      const vTrips = allTrips.filter((t) => {
        if (t.vehicleId !== v.id || t.status === 'cancelled') return false;
        if (startDate && t.scheduledDate < startDate) return false;
        if (endDate && t.scheduledDate > endDate) return false;
        return true;
      });

      // 2. Identify revenue allocated from linked Core Bookings
      let totalRevenue = 0;
      const countedBookingIds = new Set<string>();

      vTrips.forEach((t) => {
        if (!countedBookingIds.has(t.bookingId)) {
          countedBookingIds.add(t.bookingId);
          const b = allBookings.find((x) => x.id === t.bookingId);
          if (b && b.status !== 'cancelled') {
            totalRevenue += b.totalAmount || 0;
          }
        }
      });

      // 3. Direct Trip OPEX
      const vExpenses = allExpenses.filter((e) => {
        if (e.vehicleId !== v.id) return false;
        if (startDate && e.expenseDate < startDate) return false;
        if (endDate && e.expenseDate > endDate) return false;
        return true;
      });

      const directFuelCosts = vExpenses
        .filter((e) => e.category === 'fuel')
        .reduce((sum, e) => sum + e.amount, 0);

      const otherDirectExpenses = vExpenses
        .filter((e) => e.category !== 'fuel')
        .reduce((sum, e) => sum + e.amount, 0);

      // 4. Maintenance Costs
      const vMaintenance = allMaintenance.filter((m) => {
        if (m.vehicleId !== v.id || m.status === 'cancelled') return false;
        if (startDate && m.scheduledDate < startDate) return false;
        if (endDate && m.scheduledDate > endDate) return false;
        return true;
      });

      const directMaintenanceCosts = vMaintenance.reduce((sum, m) => sum + (m.cost || 0), 0);

      // 5. Driver Actual Compensation
      const directDriverCompensation = vTrips.reduce(
        (sum, t) => sum + (t.driverCompensationAmount || 0),
        0
      );

      const totalOperatingCosts =
        directFuelCosts + directMaintenanceCosts + directDriverCompensation + otherDirectExpenses;
      const netOperationalProfit = totalRevenue - totalOperatingCosts;
      const profitMarginPercent =
        totalRevenue > 0 ? Math.round((netOperationalProfit / totalRevenue) * 1000) / 10 : 0;

      const totalKmLogged = vTrips.reduce((sum, t) => {
        if (t.startOdometerKm && t.endOdometerKm && t.endOdometerKm > t.startOdometerKm) {
          return sum + (t.endOdometerKm - t.startOdometerKm);
        }
        return sum;
      }, 0);

      return {
        vehicleId: v.id,
        vehicleName: v.name || `${v.make} ${v.model}`,
        plateNumber: v.plateNumber,
        totalRevenue,
        directFuelCosts,
        directMaintenanceCosts,
        directDriverCompensation,
        otherDirectExpenses,
        totalOperatingCosts,
        netOperationalProfit,
        profitMarginPercent,
        completedTripsCount: vTrips.filter((t) => t.status === 'completed').length,
        totalKmLogged,
      };
    });
  }

  // -------------------------------------------------------------
  // Date-Aware Fleet Utilization Engine
  // -------------------------------------------------------------
  public calculateFleetUtilization(
    businessId: string,
    branchId?: string,
    startDateStr?: string,
    endDateStr?: string
  ): FleetUtilizationMetric {
    const todayStr = new Date().toISOString().split('T')[0];
    const sDate = startDateStr || todayStr.slice(0, 8) + '01'; // First day of current month
    const eDate = endDateStr || todayStr;

    const vehicles = carStorage.getVehicles(businessId, branchId);
    const activeVehicles = vehicles.filter((v) => v.active && v.status !== 'inactive');
    const trips = this.getTrips(businessId, branchId).filter(
      (t) => t.status !== 'cancelled' && t.scheduledDate >= sDate && t.scheduledDate <= eDate
    );
    const maintenance = this.getMaintenanceRecords(businessId, branchId).filter(
      (m) => m.status !== 'cancelled' && m.scheduledDate >= sDate && m.scheduledDate <= eDate
    );

    // 1. Calculate Occupied Hours (Numerator)
    let totalOccupiedHours = 0;
    trips.forEach((t) => {
      const prep = t.preparationBufferMinutes || 60;
      const post = t.postTripBufferMinutes || 45;
      const interval = getEventAbsoluteInterval(
        t.scheduledDate,
        t.scheduledStartTime,
        t.scheduledEndTime,
        prep,
        post
      );
      totalOccupiedHours += interval.durationMinutes / 60;
    });

    // 2. Calculate Available Fleet Hours (Denominator)
    const [sy, sm, sd] = sDate.split('-').map(Number);
    const [ey, em, ed] = eDate.split('-').map(Number);
    const startMs = Date.UTC(sy, sm - 1, sd, 0, 0, 0);
    const endMs = Date.UTC(ey, em - 1, ed, 23, 59, 59);
    const totalDays = Math.max(1, Math.round((endMs - startMs) / (24 * 60 * 60 * 1000)));

    // Standard Egyptian luxury wedding car operating day: 16 available hours/day (08:00 to 24:00)
    const OPERATIONAL_HOURS_PER_DAY = 16;
    let rawPotentialHours = activeVehicles.length * totalDays * OPERATIONAL_HOURS_PER_DAY;

    // Subtract maintenance downtime from denominator
    let totalMaintenanceDowntimeHours = 0;
    maintenance.forEach((m) => {
      const mInt = getEventAbsoluteInterval(m.scheduledDate, m.startTime, m.endTime, 0, 0);
      totalMaintenanceDowntimeHours += mInt.durationMinutes / 60;
    });

    const totalAvailableHours = Math.max(1, rawPotentialHours - totalMaintenanceDowntimeHours);
    const utilizationRatePercent =
      Math.min(100, Math.round((totalOccupiedHours / totalAvailableHours) * 1000) / 10);

    const totalRevenue = storage
      .getBookings(businessId, branchId)
      .filter((b) => b.eventDate >= sDate && b.eventDate <= eDate && b.status !== 'cancelled')
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    const averageRevenuePerTrip =
      trips.length > 0 ? Math.round(totalRevenue / trips.length) : 0;

    return {
      dateRange: { start: sDate, end: eDate },
      totalFleetCount: vehicles.length,
      activeVehiclesCount: activeVehicles.length,
      totalOccupiedHours: Math.round(totalOccupiedHours * 10) / 10,
      totalAvailableHours: Math.round(totalAvailableHours * 10) / 10,
      utilizationRatePercent,
      averageRevenuePerTrip,
      totalTripsScheduled: trips.length,
    };
  }

  // -------------------------------------------------------------
  // Document Compliance Scanner (Vehicles & Chauffeurs)
  // -------------------------------------------------------------
  public getDocumentCompliance(businessId: string, branchId?: string): DocumentComplianceItem[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();

    const items: DocumentComplianceItem[] = [];
    const vehicles = carStorage.getVehicles(businessId, branchId);
    const drivers = carStorage.getDrivers(businessId, branchId);

    // 1. Vehicle Documents
    vehicles.forEach((v) => {
      const vName = v.name || `${v.make} ${v.model}`;
      const checks: Array<{ type: DocumentComplianceItem['documentType']; label: string; expiry?: string }> = [
        { type: 'traffic_license', label: 'رخصة التسيير المرورية', expiry: v.trafficLicenseExpiry || v.licenseExpiryDate },
        { type: 'inspection', label: 'الفحص الفني الدوري', expiry: v.periodicInspectionExpiry },
        { type: 'insurance', label: 'وثيقة التأمين الشامل', expiry: v.insuranceExpiry || v.insuranceExpiryDate },
      ];

      checks.forEach((chk, idx) => {
        if (chk.expiry) {
          const [y, m, d] = chk.expiry.split('-').map(Number);
          const expMs = Date.UTC(y, m - 1, d, 0, 0, 0);
          const diffDays = Math.round((expMs - todayMs) / (24 * 60 * 60 * 1000));

          let status: DocumentComplianceItem['status'] = 'valid';
          if (diffDays <= 0) {
            status = 'expired';
          } else if (diffDays <= 7) {
            status = 'critical';
          } else if (diffDays <= 30) {
            status = 'expiring_soon';
          }

          items.push({
            id: `doc_v_${v.id}_${idx}`,
            entityId: v.id,
            entityType: 'vehicle',
            entityName: vName,
            plateOrPhone: v.plateNumber,
            documentType: chk.type,
            documentLabel: chk.label,
            expiryDate: chk.expiry,
            daysRemaining: diffDays,
            status,
          });
        }
      });
    });

    // 2. Chauffeur Licenses
    drivers.forEach((d) => {
      const expiry = d.licenseExpiryDate;
      if (expiry) {
        const [y, m, dNum] = expiry.split('-').map(Number);
        const expMs = Date.UTC(y, m - 1, dNum, 0, 0, 0);
        const diffDays = Math.round((expMs - todayMs) / (24 * 60 * 60 * 1000));

        let status: DocumentComplianceItem['status'] = 'valid';
        if (diffDays <= 0) {
          status = 'expired';
        } else if (diffDays <= 7) {
          status = 'critical';
        } else if (diffDays <= 30) {
          status = 'expiring_soon';
        }

        items.push({
          id: `doc_d_${d.id}`,
          entityId: d.id,
          entityType: 'driver',
          entityName: d.name,
          plateOrPhone: d.phone,
          documentType: 'driver_license',
          documentLabel: 'رخصة القيادة المهنية',
          expiryDate: expiry,
          daysRemaining: diffDays,
          status,
        });
      }
    });

    return items.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }

  // -------------------------------------------------------------
  // Data-Grounded AI Fleet Advisor (Zero Hallucinations)
  // -------------------------------------------------------------
  public getAIFleetInsights(businessId: string, branchId?: string): Array<{
    id: string;
    type: 'warning' | 'opportunity' | 'maintenance' | 'compliance';
    title: string;
    description: string;
    actionLabel?: string;
    metricBadge?: string;
  }> {
    const insights: Array<{
      id: string;
      type: 'warning' | 'opportunity' | 'maintenance' | 'compliance';
      title: string;
      description: string;
      actionLabel?: string;
      metricBadge?: string;
    }> = [];

    const utilization = this.calculateFleetUtilization(businessId, branchId);
    const profitability = this.calculateVehicleProfitability(businessId, branchId);
    const compliance = this.getDocumentCompliance(businessId, branchId);
    const activeTrips = this.getTrips(businessId, branchId);

    // 1. Compliance Alerts (Documents expiring)
    const urgentDocs = compliance.filter((c) => c.status === 'expired' || c.status === 'critical');
    if (urgentDocs.length > 0) {
      insights.push({
        id: 'ai_comp_urgent',
        type: 'compliance',
        title: `تنبيه تراخيص عاجل (${urgentDocs.length} وثيقة بحاجة لتجديد فوري)`,
        description: `يوجد ${urgentDocs.length} مستند مروري أو تأميني منتهي أو يوشك على الانتهاء خلال 7 أيام لسيارات وطاقم الأسطول، أبرزها: ${urgentDocs[0].entityName} (${urgentDocs[0].documentLabel}).`,
        actionLabel: 'مراجعة المستندات',
        metricBadge: `${urgentDocs.length} وثائق حرجة`,
      });
    }

    // 2. High Margin / Low Utilization Anomaly
    const underutilized = profitability.find((p) => p.completedTripsCount <= 1 && p.totalRevenue > 0);
    if (underutilized) {
      insights.push({
        id: 'ai_util_opp',
        type: 'opportunity',
        title: `فرصة رفع تشغيل السيارة: ${underutilized.vehicleName}`,
        description: `حققت السيارة هامش ربح متميز قدره (${underutilized.profitMarginPercent}%) بمجموع صافي ربح (${underutilized.netOperationalProfit} جنيه)، لكنها لم تسجل سوى رحلة واحدة هذا الشهر. ينصح بإنشاء باقة زفاف مخصصة لترويجها.`,
        actionLabel: 'إنشاء باقة ترويجية',
        metricBadge: `هامش ${underutilized.profitMarginPercent}%`,
      });
    }

    // 3. Maintenance Cost Ratio Alert
    const highMaint = profitability.find((p) => p.directMaintenanceCosts > p.totalRevenue * 0.4 && p.totalRevenue > 0);
    if (highMaint) {
      insights.push({
        id: 'ai_maint_alert',
        type: 'maintenance',
        title: `ارتفاع تكاليف الصيانة الدورية: ${highMaint.vehicleName}`,
        description: `بلغت تكاليف ورش الصيانة ${highMaint.directMaintenanceCosts} جنيه ما يمثل نسبة مرتفعة من إجمالي إيراداتها (${highMaint.totalRevenue} جنيه). ينصح بمراجعة جدول الفحص الوقائي.`,
        actionLabel: 'سجل الصيانة',
        metricBadge: `${highMaint.directMaintenanceCosts} ج.م صيانة`,
      });
    }

    // 4. Overall Fleet Operating Efficiency
    insights.push({
      id: 'ai_fleet_summary',
      type: 'opportunity',
      title: `مؤشر كفاءة التشغيل الميداني للأسطول (${utilization.utilizationRatePercent}%)`,
      description: `تم إنجاز وجدولة ${utilization.totalTripsScheduled} رحلة زفاف بإجمالي ${utilization.totalOccupiedHours} ساعة تشغيل فعلية، بمتوسط إيراد تعاقدي قدره ${utilization.averageRevenuePerTrip} جنيه مصري لكل رحلة.`,
      metricBadge: `تشغيل ${utilization.utilizationRatePercent}%`,
    });

    return insights;
  }
}

export const carV2Storage = new CarV2StorageService();
