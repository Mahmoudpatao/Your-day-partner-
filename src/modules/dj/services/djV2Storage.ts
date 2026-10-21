import { storage } from '../../../services/storage';
import { Booking, Customer, Employee, Invoice, Payment, PermissionAction, ROLE_PERMISSIONS } from '../../../types';
import {
  DJLead,
  DJMusicBrief,
  DJMusicBriefSnapshot,
  DJEvent,
  DJCrewMember,
  DJCrewAssignment,
  DJEquipmentItemV2,
  DJEquipmentAssignment,
  DJEquipmentDispatch,
  DJEquipmentInspection,
  DJMaintenanceRecord,
  DJVenueTechnicalProfile,
  DJExpenseLog,
  DJPricingSnapshot,
  DJEventProfitability,
  DJEquipmentUtilizationMetric,
  DJCrewWorkloadMetric,
  DJAnalyticsMetrics,
  DJAIInsight,
} from '../types/v2';
import {
  initialDJLeads,
  initialDJMusicBriefs,
  initialDJEvents,
  initialDJCrew,
  initialDJEquipmentV2,
  initialDJDispatches,
  initialDJInspections,
  initialDJMaintenance,
  initialDJExpenses,
  initialDJVenues,
} from '../data/demoDataV2';
import { getEventAbsoluteInterval, validateEventTimes } from './djTimeUtils';
import { djStorage } from './djStorage';

export const DJ_V2_STORAGE_KEYS = {
  LEADS: 'ydp_dj_v2_leads',
  BRIEFS: 'ydp_dj_v2_music_briefs',
  EVENTS: 'ydp_dj_v2_events',
  CREW: 'ydp_dj_v2_crew',
  EQUIPMENT: 'ydp_dj_v2_equipment',
  DISPATCHES: 'ydp_dj_v2_dispatches',
  INSPECTIONS: 'ydp_dj_v2_inspections',
  MAINTENANCE: 'ydp_dj_v2_maintenance',
  EXPENSES: 'ydp_dj_v2_expenses',
  VENUES: 'ydp_dj_v2_venues',
  SETTINGS: 'ydp_dj_v2_settings',
};

class DJV2StorageService {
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
          `[RBACPermissionDenied] تم رفض العملية بمستوى الخدمة. الدور الحالي (${user.role}) لا يملك صلاحية التنفيذ (${requiredAction}).`
        );
      }
    }
  }

  // -------------------------------------------------------------
  // 1. DJ CRM & Lead Pipeline
  // -------------------------------------------------------------
  public getLeads(businessId?: string, branchId?: string): DJLead[] {
    let list = this.get<DJLead[]>(DJ_V2_STORAGE_KEYS.LEADS, initialDJLeads);
    if (businessId) {
      list = list.filter((l) => l.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((l) => !l.branchId || l.branchId === branchId);
    }
    return list;
  }

  public getLeadById(id: string): DJLead | undefined {
    return this.get<DJLead[]>(DJ_V2_STORAGE_KEYS.LEADS, initialDJLeads).find((l) => l.id === id);
  }

  public saveLead(lead: DJLead, actingUserId?: string): void {
    this.enforcePermission('dj.manage_bookings', actingUserId);

    if (!lead.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لحفظ طلب العميل أو العريس.');
    }
    if (!lead.clientName || !lead.clientName.trim()) {
      throw new Error('اسم العميل أو العريس مطلوب.');
    }
    if (!lead.clientPhone || !lead.clientPhone.trim()) {
      throw new Error('رقم هاتف العميل مطلوب.');
    }

    const list = this.get<DJLead[]>(DJ_V2_STORAGE_KEYS.LEADS, initialDJLeads);
    const idx = list.findIndex((l) => l.id === lead.id);
    const now = new Date().toISOString();
    const cleanLead: DJLead = {
      ...lead,
      updatedAt: now,
      createdAt: lead.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanLead;
    } else {
      list.unshift(cleanLead);
    }
    this.set(DJ_V2_STORAGE_KEYS.LEADS, list);
  }

  public convertLeadToCustomerAndBooking(
    leadId: string,
    bookingParams: {
      providerId: string;
      businessId: string;
      branchId: string;
      packageId?: string;
      packageName?: string;
      djId: string;
      djName: string;
      eventDate: string;
      startTime: string;
      endTime: string;
      totalAmount: number;
      depositAmount: number;
      venueName: string;
      pricingSnapshot?: DJPricingSnapshot;
      musicBriefSnapshot?: DJMusicBriefSnapshot;
      notes?: string;
    },
    actingUserId?: string
  ): { customer: Customer; booking: Booking; event: DJEvent } {
    this.enforcePermission('dj.manage_bookings', actingUserId);

    const lead = this.getLeadById(leadId);
    if (!lead) throw new Error('طلب العميل غير موجود.');

    // 1. Create or Find Canonical Core Customer
    const existingCustomers = storage.getCustomers(bookingParams.providerId);
    let customer = existingCustomers.find((c) => c.phone === lead.clientPhone);

    if (!customer) {
      const newCust: Customer = {
        id: `cust_dj_${Date.now()}`,
        providerId: bookingParams.providerId,
        name: lead.clientName,
        phone: lead.clientPhone,
        email: lead.clientEmail,
        city: lead.venue || 'القاهرة',
        totalBookings: 1,
        totalSpent: bookingParams.totalAmount,
        createdAt: new Date().toISOString(),
      };
      storage.saveCustomer(newCust);
      customer = newCust;
    }

    // 2. Create Canonical Core Booking
    const bookingId = `bk_dj_${Date.now()}`;
    const bookingNumber = `BK-DJ-${Date.now().toString().slice(-6)}`;

    const durationHours = Math.max(1, parseInt(bookingParams.endTime) - parseInt(bookingParams.startTime)) || 4;

    const newBooking: Booking = {
      id: bookingId,
      bookingNumber,
      providerId: bookingParams.providerId,
      businessId: bookingParams.businessId,
      branchId: bookingParams.branchId,
      customerId: customer.id,
      serviceIds: bookingParams.packageId ? [bookingParams.packageId] : ['dj_service_custom'],
      bookingDate: new Date().toISOString().split('T')[0],
      eventDate: bookingParams.eventDate,
      startTime: bookingParams.startTime,
      endTime: bookingParams.endTime,
      totalAmount: bookingParams.totalAmount,
      depositAmount: bookingParams.depositAmount,
      paidAmount: bookingParams.depositAmount,
      status: 'confirmed',
      paymentStatus: bookingParams.depositAmount >= bookingParams.totalAmount ? 'paid' : bookingParams.depositAmount > 0 ? 'partial' : 'unpaid',
      notes: bookingParams.notes || lead.notes,
      djDetails: {
        djId: bookingParams.djId,
        djName: bookingParams.djName,
        packageId: bookingParams.packageId,
        packageName: bookingParams.packageName,
        eventDate: bookingParams.eventDate,
        startTime: bookingParams.startTime,
        endTime: bookingParams.endTime,
        durationHours,
        venueName: bookingParams.venueName,
        mcIncluded: !!bookingParams.pricingSnapshot?.mcIncluded,
        basePackagePrice: bookingParams.pricingSnapshot?.basePackagePrice || bookingParams.totalAmount,
        mcFee: bookingParams.pricingSnapshot?.mcFee || 0,
        equipmentAddonsPrice: bookingParams.pricingSnapshot?.equipmentAddonsPrice || 0,
        pricingSnapshot: bookingParams.pricingSnapshot,
        musicBriefSnapshot: bookingParams.musicBriefSnapshot,
        eventsCount: 1,
      },
      createdAt: new Date().toISOString(),
    };
    storage.saveBooking(newBooking);

    // 3. Create Operational DJ Event
    const eventId = `evt_dj_${Date.now()}`;
    const newEvent: DJEvent = {
      id: eventId,
      bookingId,
      bookingNumber,
      businessId: bookingParams.businessId,
      branchId: bookingParams.branchId,
      providerId: bookingParams.providerId,
      eventDate: bookingParams.eventDate,
      setupStartTime: '16:00',
      soundcheckStartTime: '18:00',
      eventStartTime: bookingParams.startTime,
      eventEndTime: bookingParams.endTime,
      breakdownEndTime: '02:00',
      preparationBufferMinutes: 90,
      teardownBufferMinutes: 60,
      venueName: bookingParams.venueName,
      eventType: lead.eventType,
      operationalStatus: 'scheduled',
      crewAssignments: [
        {
          crewMemberId: bookingParams.djId,
          crewName: bookingParams.djName,
          role: 'main_dj',
          compensationAmount: 1800,
          callTime: '17:30',
          releaseTime: bookingParams.endTime,
        },
      ],
      equipmentAssignments: [],
      createdAt: new Date().toISOString(),
    };
    this.saveEvent(newEvent, actingUserId);

    // 4. Update Lead to Confirmed
    lead.status = 'confirmed';
    lead.convertedCustomerId = customer.id;
    lead.convertedBookingId = bookingId;
    this.saveLead(lead, actingUserId);

    return { customer, booking: newBooking, event: newEvent };
  }

  // -------------------------------------------------------------
  // 2. Music & Event Brief
  // -------------------------------------------------------------
  public getMusicBriefs(businessId?: string, branchId?: string): DJMusicBrief[] {
    let list = this.get<DJMusicBrief[]>(DJ_V2_STORAGE_KEYS.BRIEFS, initialDJMusicBriefs);
    if (businessId) {
      list = list.filter((b) => b.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((b) => !b.branchId || b.branchId === branchId);
    }
    return list;
  }

  public getMusicBriefByBookingId(bookingId: string): DJMusicBrief | undefined {
    return this.get<DJMusicBrief[]>(DJ_V2_STORAGE_KEYS.BRIEFS, initialDJMusicBriefs).find((b) => b.bookingId === bookingId);
  }

  public saveMusicBrief(brief: DJMusicBrief, actingUserId?: string): void {
    this.enforcePermission('dj.manage_song_requests', actingUserId);

    if (!brief.bookingId) {
      throw new Error('رقم العقد أو الحجز مطلوب لربط بريف الموسيقى.');
    }
    if (!brief.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب.');
    }

    const list = this.get<DJMusicBrief[]>(DJ_V2_STORAGE_KEYS.BRIEFS, initialDJMusicBriefs);
    const idx = list.findIndex((b) => b.id === brief.id);
    const now = new Date().toISOString();
    const cleanBrief: DJMusicBrief = {
      ...brief,
      updatedAt: now,
      createdAt: brief.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanBrief;
    } else {
      list.unshift(cleanBrief);
    }
    this.set(DJ_V2_STORAGE_KEYS.BRIEFS, list);

    // Synchronize snapshot onto Core Booking
    const booking = storage.getBookingById(brief.bookingId);
    if (booking && booking.djDetails) {
      booking.djDetails.musicBriefSnapshot = this.createMusicBriefSnapshot(cleanBrief);
      storage.saveBooking(booking);
    }
  }

  public createMusicBriefSnapshot(brief: DJMusicBrief): DJMusicBriefSnapshot {
    return {
      capturedAt: new Date().toISOString(),
      musicBriefId: brief.id,
      musicLanguages: [...(brief.musicLanguages || [])],
      musicStyles: [...(brief.musicStyles || [])],
      mustPlayList: [...(brief.mustPlayList || [])],
      doNotPlayList: [...(brief.doNotPlayList || [])],
      moments: { ...brief.moments },
      atmosphereMood: brief.atmosphereMood || '',
      preferredTempo: brief.preferredTempo || 'upbeat',
      mcNeeded: !!brief.mcRequirements?.needed,
    };
  }

  // -------------------------------------------------------------
  // 3. Operational DJ Events & Unified Scheduling Engine
  // -------------------------------------------------------------
  public getEvents(businessId?: string, branchId?: string): DJEvent[] {
    let list = this.get<DJEvent[]>(DJ_V2_STORAGE_KEYS.EVENTS, initialDJEvents);
    if (businessId) {
      list = list.filter((e) => e.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((e) => !e.branchId || e.branchId === branchId);
    }
    return list;
  }

  public getEventById(id: string): DJEvent | undefined {
    return this.get<DJEvent[]>(DJ_V2_STORAGE_KEYS.EVENTS, initialDJEvents).find((e) => e.id === id);
  }

  public getEventsByBookingId(bookingId: string): DJEvent[] {
    return this.get<DJEvent[]>(DJ_V2_STORAGE_KEYS.EVENTS, initialDJEvents).filter((e) => e.bookingId === bookingId);
  }

  public saveEvent(event: DJEvent, actingUserId?: string): void {
    this.enforcePermission('dj.manage_events', actingUserId);

    if (!event.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لجدولة الحدث الفني.');
    }
    if (!event.venueName || !event.venueName.trim()) {
      throw new Error('اسم القاعة أو موقع الحفل مطلوب.');
    }
    if (!event.eventDate || !event.eventStartTime || !event.eventEndTime) {
      throw new Error('يرجى تحديد تاريخ وتوقيت بداية ونهاية الحفل.');
    }

    const val = validateEventTimes(
      event.eventDate,
      event.setupStartTime || event.eventStartTime,
      event.breakdownEndTime || event.eventEndTime,
      event.preparationBufferMinutes || 60,
      event.teardownBufferMinutes || 45
    );
    if (!val.valid) {
      throw new Error(val.error || 'أوقات الحدث وهوامش التجهيز غير صالحة.');
    }

    // 1. Crew Assignment Validation
    if (event.crewAssignments && event.crewAssignments.length > 0) {
      for (const assignment of event.crewAssignments) {
        const eligibility = this.validateCrewEligibility(assignment.crewMemberId);
        if (!eligibility.isEligible) {
          throw new Error(`تعذر إسناد الفني (${assignment.crewName}): ${eligibility.reason}`);
        }
      }
    }

    // 2. Resource Collision & Overlap Check
    const reqInterval = getEventAbsoluteInterval(
      event.eventDate,
      event.setupStartTime || event.eventStartTime,
      event.breakdownEndTime || event.eventEndTime,
      event.preparationBufferMinutes || 60,
      event.teardownBufferMinutes || 45
    );

    const existingEvents = this.getEvents(event.businessId);

    // Check Crew Member Scheduling Conflicts
    if (event.crewAssignments && event.crewAssignments.length > 0) {
      for (const assignment of event.crewAssignments) {
        const conflictingEvent = existingEvents.find((e) => {
          if (e.id === event.id) return false;
          if (e.operationalStatus === 'cancelled') return false;
          const hasCrew = (e.crewAssignments || []).some((c) => c.crewMemberId === assignment.crewMemberId);
          if (!hasCrew) return false;

          const eInterval = getEventAbsoluteInterval(
            e.eventDate,
            e.setupStartTime || e.eventStartTime,
            e.breakdownEndTime || e.eventEndTime,
            e.preparationBufferMinutes || 60,
            e.teardownBufferMinutes || 45
          );

          return reqInterval.effectiveStartMs < eInterval.effectiveEndMs &&
                 eInterval.effectiveStartMs < reqInterval.effectiveEndMs;
        });

        if (conflictingEvent) {
          throw new Error(
            `تضارب في جدول طاقم العمل: الفني/الدي جي (${assignment.crewName}) مرتبط بحفل زفاف آخر [${conflictingEvent.bookingNumber}] بنفس التوقيت بتاريخ (${conflictingEvent.eventDate}).`
          );
        }
      }
    }

    // Check Serialized Equipment Conflicts & Maintenance Lockout
    if (event.equipmentAssignments && event.equipmentAssignments.length > 0) {
      const allMaintenance = this.getMaintenanceRecords(event.businessId);

      for (const eqAssignment of event.equipmentAssignments) {
        // A. Maintenance Check
        const maintCollision = allMaintenance.find((m) => {
          if (m.equipmentId !== eqAssignment.equipmentId) return false;
          if (m.status === 'cancelled' || m.status === 'completed') return false;
          if (m.scheduledDate !== event.eventDate) return false;

          const mInterval = getEventAbsoluteInterval(m.scheduledDate, m.startTime, m.endTime, 0, 0);
          return reqInterval.effectiveStartMs < mInterval.effectiveEndMs &&
                 mInterval.effectiveStartMs < reqInterval.effectiveEndMs;
        });

        if (maintCollision) {
          throw new Error(
            `المعدة [${eqAssignment.equipmentName}] محجوزة في ورشة الصيانة [${maintCollision.title}] بتاريخ (${maintCollision.scheduledDate}) من (${maintCollision.startTime}) إلى (${maintCollision.endTime}). تم منع التضارب مع الحدث.`
          );
        }

        // B. Serialized Equipment Double Booking Check
        if (eqAssignment.isSerialized) {
          const conflictingEvent = existingEvents.find((e) => {
            if (e.id === event.id) return false;
            if (e.operationalStatus === 'cancelled') return false;
            const hasEq = (e.equipmentAssignments || []).some(
              (eq) => eq.equipmentId === eqAssignment.equipmentId || (eq.serialNumber && eq.serialNumber === eqAssignment.serialNumber)
            );
            if (!hasEq) return false;

            const eInterval = getEventAbsoluteInterval(
              e.eventDate,
              e.setupStartTime || e.eventStartTime,
              e.breakdownEndTime || e.eventEndTime,
              e.preparationBufferMinutes || 60,
              e.teardownBufferMinutes || 45
            );

            return reqInterval.effectiveStartMs < eInterval.effectiveEndMs &&
                   eInterval.effectiveStartMs < reqInterval.effectiveEndMs;
          });

          if (conflictingEvent) {
            throw new Error(
              `تضارب في مخزون المعدات المسلسلة: الجهاز [${eqAssignment.equipmentName}] برقم (${eqAssignment.serialNumber || eqAssignment.equipmentId}) مخصص بالفعل للحدث [${conflictingEvent.bookingNumber}] بنفس الفترة الزمنية.`
            );
          }
        }
      }
    }

    const list = this.get<DJEvent[]>(DJ_V2_STORAGE_KEYS.EVENTS, initialDJEvents);
    const idx = list.findIndex((e) => e.id === event.id);
    const now = new Date().toISOString();
    const cleanEvent: DJEvent = {
      ...event,
      updatedAt: now,
      createdAt: event.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanEvent;
    } else {
      list.unshift(cleanEvent);
    }
    this.set(DJ_V2_STORAGE_KEYS.EVENTS, list);
  }

  public updateEventStatus(
    eventId: string,
    status: DJEvent['operationalStatus'],
    actualTimes?: {
      actualSetupStartTime?: string;
      actualSoundcheckTime?: string;
      actualEventStartTime?: string;
      actualEventEndTime?: string;
      actualBreakdownEndTime?: string;
    },
    actingUserId?: string
  ): DJEvent {
    this.enforcePermission('dj.manage_events', actingUserId);
    const event = this.getEventById(eventId);
    if (!event) throw new Error('الحدث غير موجود.');

    const updated: DJEvent = {
      ...event,
      operationalStatus: status,
      ...actualTimes,
      updatedAt: new Date().toISOString(),
    };
    this.saveEvent(updated, actingUserId);
    return updated;
  }

  public cancelEvent(eventId: string, actingUserId?: string): void {
    this.enforcePermission('dj.manage_events', actingUserId);
    const event = this.getEventById(eventId);
    if (!event) throw new Error('الحدث غير موجود.');

    event.operationalStatus = 'cancelled';
    event.updatedAt = new Date().toISOString();
    this.saveEvent(event, actingUserId);
  }

  // -------------------------------------------------------------
  // 4. Crew Management & Core Employee Linkage
  // -------------------------------------------------------------
  public getCrew(businessId?: string, branchId?: string): DJCrewMember[] {
    let list = this.get<DJCrewMember[]>(DJ_V2_STORAGE_KEYS.CREW, initialDJCrew);
    if (businessId) {
      list = list.filter((c) => c.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((c) => !c.branchId || c.branchId === branchId);
    }
    return list;
  }

  public getCrewMemberById(id: string): DJCrewMember | undefined {
    return this.get<DJCrewMember[]>(DJ_V2_STORAGE_KEYS.CREW, initialDJCrew).find((c) => c.id === id);
  }

  public getResolvedCrewMember(crew: DJCrewMember): DJCrewMember & { isCoreEmployee: boolean; employeeStatus?: string; isAssignable: boolean; blockReason?: string } {
    if (!crew.employeeId) {
      const isAssignable = crew.active && crew.status === 'available';
      return {
        ...crew,
        isCoreEmployee: false,
        isAssignable,
        blockReason: !isAssignable ? `الفني غير متاح حالياً (${crew.status})` : undefined,
      };
    }

    const employee = storage.getEmployeeById(crew.employeeId);
    if (!employee) {
      return {
        ...crew,
        isCoreEmployee: false,
        isAssignable: false,
        blockReason: 'سجل الموظف المرتبط غير موجود في المنظومة.',
      };
    }

    const isEmpActive = employee.status === 'active';
    const isCrewAvail = crew.active && crew.status !== 'inactive' && crew.status !== 'off_duty';
    const isAssignable = isEmpActive && isCrewAvail;

    let blockReason: string | undefined;
    if (!isEmpActive) {
      blockReason = `الموظف في وضع [${employee.status === 'on_leave' ? 'إجازة رسمية' : 'غير نشط'}] في شؤون العاملين، لا يمكن تعيينه للحفل.`;
    } else if (!isCrewAvail) {
      blockReason = `الفني في وضع [${crew.status}] حالياً.`;
    }

    return {
      ...crew,
      name: employee.name || crew.name,
      phone: employee.phone || crew.phone,
      branchId: employee.branchId || crew.branchId,
      employeeStatus: employee.status,
      isCoreEmployee: true,
      isAssignable,
      blockReason,
    };
  }

  public validateCrewEligibility(crewMemberId: string): { isEligible: boolean; reason?: string } {
    const crew = this.getCrewMemberById(crewMemberId);
    if (!crew) {
      // Backward compatibility with V1 DJ Profiles
      const v1DJ = djStorage.getDJById(crewMemberId);
      if (v1DJ) {
        if (v1DJ.employeeId) {
          const emp = storage.getEmployeeById(v1DJ.employeeId);
          if (emp && (emp.status === 'on_leave' || emp.status === 'inactive')) {
            return {
              isEligible: false,
              reason: `الموظف في وضع [${emp.status === 'on_leave' ? 'إجازة رسمية' : 'غير نشط'}] بشؤون العاملين.`,
            };
          }
        }
        return { isEligible: v1DJ.active, reason: !v1DJ.active ? 'الملف غير نشط حالياً.' : undefined };
      }
      return { isEligible: false, reason: 'الفني غير مسجل في منظومة الدي جي.' };
    }
    const resolved = this.getResolvedCrewMember(crew);
    return {
      isEligible: resolved.isAssignable,
      reason: resolved.blockReason,
    };
  }

  public saveCrewMember(member: DJCrewMember, actingUserId?: string): void {
    this.enforcePermission('dj.manage_crew', actingUserId);

    if (!member.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لتسجيل فني الصوت أو الدي جي.');
    }
    if (!member.name || !member.name.trim()) {
      throw new Error('اسم الفني مطلوب.');
    }
    if (!member.phone || !member.phone.trim()) {
      throw new Error('رقم هاتف الفني مطلوب.');
    }

    const list = this.get<DJCrewMember[]>(DJ_V2_STORAGE_KEYS.CREW, initialDJCrew);
    const idx = list.findIndex((c) => c.id === member.id);
    const now = new Date().toISOString();
    const cleanMember: DJCrewMember = {
      ...member,
      updatedAt: now,
      createdAt: member.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanMember;
    } else {
      list.unshift(cleanMember);
    }
    this.set(DJ_V2_STORAGE_KEYS.CREW, list);
  }

  // -------------------------------------------------------------
  // 5. Equipment Master & Serialized Inventory
  // -------------------------------------------------------------
  public getEquipment(businessId?: string, branchId?: string, category?: string): DJEquipmentItemV2[] {
    let list = this.get<DJEquipmentItemV2[]>(DJ_V2_STORAGE_KEYS.EQUIPMENT, initialDJEquipmentV2);
    if (businessId) {
      list = list.filter((e) => e.businessId === businessId);
    }
    if (branchId && branchId !== 'all') {
      list = list.filter((e) => !e.branchId || e.branchId === branchId);
    }
    if (category && category !== 'all') {
      list = list.filter((e) => e.category === category);
    }
    return list;
  }

  public getEquipmentById(id: string): DJEquipmentItemV2 | undefined {
    return this.get<DJEquipmentItemV2[]>(DJ_V2_STORAGE_KEYS.EQUIPMENT, initialDJEquipmentV2).find((e) => e.id === id);
  }

  public saveEquipment(item: DJEquipmentItemV2, actingUserId?: string): void {
    this.enforcePermission('dj.manage_equipment', actingUserId);

    if (!item.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لحفظ معدة الصوت والإضاءة.');
    }
    if (!item.name || !item.name.trim()) {
      throw new Error('اسم المعدة مطلوب.');
    }
    if (item.rentalPrice < 0) {
      throw new Error('سعر تأجير المعدة لا يمكن أن يكون سالباً.');
    }
    if (item.quantity < 0 || item.availableQuantity < 0) {
      throw new Error('كميات المخزون لا يمكن أن تكون سالبة.');
    }

    const list = this.get<DJEquipmentItemV2[]>(DJ_V2_STORAGE_KEYS.EQUIPMENT, initialDJEquipmentV2);
    const idx = list.findIndex((e) => e.id === item.id);
    const now = new Date().toISOString();
    const cleanItem: DJEquipmentItemV2 = {
      ...item,
      updatedAt: now,
      createdAt: item.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanItem;
    } else {
      list.unshift(cleanItem);
    }
    this.set(DJ_V2_STORAGE_KEYS.EQUIPMENT, list);
  }

  public checkEquipmentAvailability(
    equipmentId: string,
    eventDate: string,
    startTime: string,
    endTime: string,
    requiredQuantity: number = 1,
    excludeEventId?: string
  ): { isAvailable: boolean; availableQuantity: number; conflictReason?: string } {
    const item = this.getEquipmentById(equipmentId);
    if (!item) {
      return { isAvailable: false, availableQuantity: 0, conflictReason: 'المعدة غير موجودة بالمخزون.' };
    }
    if (item.status === 'maintenance' || item.status === 'damaged' || item.status === 'lost') {
      return { isAvailable: false, availableQuantity: 0, conflictReason: `المعدة غير متاحة حالياً (الحالة: ${item.status}).` };
    }

    const reqInterval = getEventAbsoluteInterval(eventDate, startTime, endTime, 60, 45);

    // Maintenance check
    const maintenance = this.getMaintenanceRecords(item.businessId, undefined, item.id);
    const activeMaint = maintenance.find((m) => {
      if (m.status === 'cancelled' || m.status === 'completed') return false;
      if (m.scheduledDate !== eventDate) return false;
      const mInt = getEventAbsoluteInterval(m.scheduledDate, m.startTime, m.endTime, 0, 0);
      return reqInterval.effectiveStartMs < mInt.effectiveEndMs && mInt.effectiveStartMs < reqInterval.effectiveEndMs;
    });

    if (activeMaint) {
      return { isAvailable: false, availableQuantity: 0, conflictReason: `المعدة مجدولة في صيانة دورية [${activeMaint.title}] بالتاريخ المطلوب.` };
    }

    // Existing event commitments
    const events = this.getEvents(item.businessId).filter((e) => {
      if (e.id === excludeEventId || e.operationalStatus === 'cancelled') return false;
      const eInt = getEventAbsoluteInterval(
        e.eventDate,
        e.setupStartTime || e.eventStartTime,
        e.breakdownEndTime || e.eventEndTime,
        e.preparationBufferMinutes || 60,
        e.teardownBufferMinutes || 45
      );
      return reqInterval.effectiveStartMs < eInt.effectiveEndMs && eInt.effectiveStartMs < reqInterval.effectiveEndMs;
    });

    let committedQty = 0;
    events.forEach((e) => {
      const assignment = (e.equipmentAssignments || []).find((eq) => eq.equipmentId === equipmentId);
      if (assignment) {
        committedQty += assignment.quantity || 1;
      }
    });

    const netAvailable = Math.max(0, item.quantity - committedQty);
    const isAvailable = netAvailable >= requiredQuantity;

    return {
      isAvailable,
      availableQuantity: netAvailable,
      conflictReason: !isAvailable ? `الكمية المتاحة (${netAvailable}) أقل من المطلوب (${requiredQuantity}) خلال هذه الفترة.` : undefined,
    };
  }

  // -------------------------------------------------------------
  // 6. Equipment Dispatch & Handover Inspections
  // -------------------------------------------------------------
  public getDispatches(businessId?: string, branchId?: string, eventId?: string): DJEquipmentDispatch[] {
    let list = this.get<DJEquipmentDispatch[]>(DJ_V2_STORAGE_KEYS.DISPATCHES, initialDJDispatches);
    if (businessId) list = list.filter((d) => d.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((d) => !d.branchId || d.branchId === branchId);
    if (eventId) list = list.filter((d) => d.eventId === eventId);
    return list;
  }

  public saveDispatch(dispatch: DJEquipmentDispatch, actingUserId?: string): void {
    this.enforcePermission('dj.dispatch', actingUserId);

    if (!dispatch.businessId || !dispatch.eventId) {
      throw new Error('سياق المنشأة والحدث مطلوبان لتسجيل أمر خروج وتعتيق المعدات.');
    }

    const list = this.get<DJEquipmentDispatch[]>(DJ_V2_STORAGE_KEYS.DISPATCHES, initialDJDispatches);
    const idx = list.findIndex((d) => d.id === dispatch.id);
    const now = new Date().toISOString();
    const cleanDispatch: DJEquipmentDispatch = {
      ...dispatch,
      createdAt: dispatch.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanDispatch;
    } else {
      list.unshift(cleanDispatch);
    }
    this.set(DJ_V2_STORAGE_KEYS.DISPATCHES, list);

    // Update event pointer
    const event = this.getEventById(dispatch.eventId);
    if (event) {
      event.dispatchId = dispatch.id;
      event.operationalStatus = 'setup';
      this.saveEvent(event, actingUserId);
    }
  }

  public getInspections(businessId?: string, branchId?: string, eventId?: string): DJEquipmentInspection[] {
    let list = this.get<DJEquipmentInspection[]>(DJ_V2_STORAGE_KEYS.INSPECTIONS, initialDJInspections);
    if (businessId) list = list.filter((i) => i.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((i) => !i.branchId || i.branchId === branchId);
    if (eventId) list = list.filter((i) => i.eventId === eventId);
    return list;
  }

  public saveInspection(inspection: DJEquipmentInspection, actingUserId?: string): void {
    this.enforcePermission('dj.manage_equipment', actingUserId);

    if (!inspection.businessId || !inspection.eventId) {
      throw new Error('بيانات الحفل والمنشأة مطلوبة لتسجيل محضر فحص واستلام المعدات.');
    }

    const list = this.get<DJEquipmentInspection[]>(DJ_V2_STORAGE_KEYS.INSPECTIONS, initialDJInspections);
    const idx = list.findIndex((i) => i.id === inspection.id);
    const now = new Date().toISOString();
    const cleanInsp: DJEquipmentInspection = {
      ...inspection,
      createdAt: inspection.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanInsp;
    } else {
      list.unshift(cleanInsp);
    }
    this.set(DJ_V2_STORAGE_KEYS.INSPECTIONS, list);

    // If post-event inspection, check for damaged/missing equipment and log operational status
    if (inspection.type === 'post_event') {
      const allEq = this.getEquipment(inspection.businessId);
      for (const item of inspection.items) {
        const eq = allEq.find((e) => e.id === item.equipmentId);
        if (eq) {
          if (item.status === 'damaged') {
            eq.status = 'damaged';
            this.saveEquipment(eq, actingUserId);
          } else if (item.status === 'missing') {
            eq.status = 'lost';
            this.saveEquipment(eq, actingUserId);
          }
        }
      }
    }
  }

  // -------------------------------------------------------------
  // 7. Maintenance Work Orders (Two-Way Conflict Lockout)
  // -------------------------------------------------------------
  public getMaintenanceRecords(businessId?: string, branchId?: string, equipmentId?: string): DJMaintenanceRecord[] {
    let list = this.get<DJMaintenanceRecord[]>(DJ_V2_STORAGE_KEYS.MAINTENANCE, initialDJMaintenance);
    if (businessId) list = list.filter((m) => m.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((m) => !m.branchId || m.branchId === branchId);
    if (equipmentId) list = list.filter((m) => m.equipmentId === equipmentId);
    return list;
  }

  public saveMaintenanceRecord(record: DJMaintenanceRecord, actingUserId?: string): void {
    this.enforcePermission('dj.manage_equipment', actingUserId);

    if (!record.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لإنشاء أمر صيانة المعدات.');
    }
    if (!record.equipmentId) {
      throw new Error('يرجى تحديد المعدة المراد إدخالها في الصيانة.');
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

    // Two-Way Conflict Check: Maintenance cannot be scheduled over an active scheduled event equipment assignment
    const mInterval = getEventAbsoluteInterval(record.scheduledDate, record.startTime, record.endTime, 0, 0);
    const activeEvents = this.getEvents(record.businessId).filter(
      (e) => e.operationalStatus !== 'cancelled' && e.operationalStatus !== 'completed'
    );

    const conflictingEvent = activeEvents.find((e) => {
      const hasEq = (e.equipmentAssignments || []).some((eq) => eq.equipmentId === record.equipmentId);
      if (!hasEq) return false;

      const eInterval = getEventAbsoluteInterval(
        e.eventDate,
        e.setupStartTime || e.eventStartTime,
        e.breakdownEndTime || e.eventEndTime,
        e.preparationBufferMinutes || 60,
        e.teardownBufferMinutes || 45
      );

      return mInterval.effectiveStartMs < eInterval.effectiveEndMs &&
             eInterval.effectiveStartMs < mInterval.effectiveEndMs;
    });

    if (conflictingEvent) {
      throw new Error(
        `تعارض صيانة مع حفل مجدول: المعدة مخصصة للحفل [${conflictingEvent.bookingNumber}] بتاريخ (${conflictingEvent.eventDate}) من (${conflictingEvent.setupStartTime}) إلى (${conflictingEvent.breakdownEndTime}). يرجى تعديل موعد الصيانة أو استبدال الجهاز بالحفل.`
      );
    }

    const list = this.get<DJMaintenanceRecord[]>(DJ_V2_STORAGE_KEYS.MAINTENANCE, initialDJMaintenance);
    const idx = list.findIndex((m) => m.id === record.id);
    const now = new Date().toISOString();
    const cleanRecord: DJMaintenanceRecord = {
      ...record,
      updatedAt: now,
      createdAt: record.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanRecord;
    } else {
      list.unshift(cleanRecord);
    }
    this.set(DJ_V2_STORAGE_KEYS.MAINTENANCE, list);
  }

  // -------------------------------------------------------------
  // 8. Venue Technical Profiles
  // -------------------------------------------------------------
  public getVenues(businessId?: string, branchId?: string): DJVenueTechnicalProfile[] {
    let list = this.get<DJVenueTechnicalProfile[]>(DJ_V2_STORAGE_KEYS.VENUES, initialDJVenues);
    if (businessId) list = list.filter((v) => v.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((v) => !v.branchId || v.branchId === branchId);
    return list;
  }

  public getVenueById(id: string): DJVenueTechnicalProfile | undefined {
    return this.get<DJVenueTechnicalProfile[]>(DJ_V2_STORAGE_KEYS.VENUES, initialDJVenues).find((v) => v.id === id);
  }

  public saveVenue(venue: DJVenueTechnicalProfile, actingUserId?: string): void {
    this.enforcePermission('dj.manage_events', actingUserId);

    if (!venue.businessId) throw new Error('سياق المنشأة (businessId) مطلوب.');
    if (!venue.venueName || !venue.venueName.trim()) throw new Error('اسم القاعة أو الفندق مطلوب.');

    const list = this.get<DJVenueTechnicalProfile[]>(DJ_V2_STORAGE_KEYS.VENUES, initialDJVenues);
    const idx = list.findIndex((v) => v.id === venue.id);
    const now = new Date().toISOString();
    const cleanVenue: DJVenueTechnicalProfile = {
      ...venue,
      updatedAt: now,
      createdAt: venue.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanVenue;
    } else {
      list.unshift(cleanVenue);
    }
    this.set(DJ_V2_STORAGE_KEYS.VENUES, list);
  }

  // -------------------------------------------------------------
  // 9. Operational Expenses & Cost Tracking
  // -------------------------------------------------------------
  public getExpenses(businessId?: string, branchId?: string, eventId?: string, bookingId?: string): DJExpenseLog[] {
    let list = this.get<DJExpenseLog[]>(DJ_V2_STORAGE_KEYS.EXPENSES, initialDJExpenses);
    if (businessId) list = list.filter((e) => e.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((e) => !e.branchId || e.branchId === branchId);
    if (eventId) list = list.filter((e) => e.eventId === eventId);
    if (bookingId) list = list.filter((e) => e.bookingId === bookingId);
    return list;
  }

  public saveExpense(expense: DJExpenseLog, actingUserId?: string): void {
    this.enforcePermission('dj.manage_pricing', actingUserId);

    if (!expense.businessId) {
      throw new Error('سياق المنشأة (businessId) مطلوب لتسجيل المصروف التشغيلي.');
    }
    if (expense.amount <= 0) {
      throw new Error('قيمة المصروف يجب أن تكون أكبر من صفر.');
    }

    const list = this.get<DJExpenseLog[]>(DJ_V2_STORAGE_KEYS.EXPENSES, initialDJExpenses);
    const idx = list.findIndex((e) => e.id === expense.id);
    const now = new Date().toISOString();
    const cleanExpense: DJExpenseLog = {
      ...expense,
      createdAt: expense.createdAt || now,
    };

    if (idx >= 0) {
      list[idx] = cleanExpense;
    } else {
      list.unshift(cleanExpense);
    }
    this.set(DJ_V2_STORAGE_KEYS.EXPENSES, list);
  }

  public deleteExpense(id: string, actingUserId?: string): void {
    this.enforcePermission('dj.manage_pricing', actingUserId);
    const list = this.get<DJExpenseLog[]>(DJ_V2_STORAGE_KEYS.EXPENSES, initialDJExpenses);
    this.set(DJ_V2_STORAGE_KEYS.EXPENSES, list.filter((e) => e.id !== id));
  }

  // -------------------------------------------------------------
  // 10. Financial Model & Unit Profitability Engine
  // -------------------------------------------------------------
  public calculateEventProfitability(
    businessId: string,
    branchId?: string,
    startDate?: string,
    endDate?: string
  ): DJEventProfitability[] {
    const events = this.getEvents(businessId, branchId).filter((e) => {
      if (e.operationalStatus === 'cancelled') return false;
      if (startDate && e.eventDate < startDate) return false;
      if (endDate && e.eventDate > endDate) return false;
      return true;
    });

    const allBookings = storage.getBookings(businessId, branchId);
    const allExpenses = this.getExpenses(businessId, branchId);
    const allMaintenance = this.getMaintenanceRecords(businessId, branchId);

    return events.map((evt) => {
      // 1. Customer Revenue from Core Booking
      const booking = allBookings.find((b) => b.id === evt.bookingId && b.status !== 'cancelled');
      const customerRevenue = booking?.totalAmount || 0;

      // 2. Direct Crew Compensation
      const directCrewCompensation = (evt.crewAssignments || []).reduce(
        (sum, c) => sum + (c.compensationAmount || 0),
        0
      );

      // 3. Direct Operational Expenses logged to event/booking
      const evtExpenses = allExpenses.filter((e) => e.eventId === evt.id || (e.bookingId && e.bookingId === evt.bookingId));

      const transportAndFuelCosts = evtExpenses
        .filter((e) => e.category === 'transportation' || e.category === 'fuel' || e.category === 'parking')
        .reduce((sum, e) => sum + e.amount, 0);

      const venueAndPermitFees = evtExpenses
        .filter((e) => e.category === 'venue_fee')
        .reduce((sum, e) => sum + e.amount, 0);

      const directEquipmentCosts = evtExpenses
        .filter((e) => e.category === 'equipment_procurement' || e.category === 'consumables' || e.category === 'repairs')
        .reduce((sum, e) => sum + e.amount, 0);

      const otherDirectExpenses = evtExpenses
        .filter((e) => e.category === 'other_operational')
        .reduce((sum, e) => sum + e.amount, 0);

      // 4. Equipment Maintenance Pro-rata
      const assignedEqIds = (evt.equipmentAssignments || []).map((eq) => eq.equipmentId);
      const maintenanceAllocated = allMaintenance
        .filter((m) => assignedEqIds.includes(m.equipmentId) && m.scheduledDate === evt.eventDate && m.status !== 'cancelled')
        .reduce((sum, m) => sum + m.cost, 0);

      const totalOperatingCosts =
        directCrewCompensation +
        transportAndFuelCosts +
        venueAndPermitFees +
        directEquipmentCosts +
        otherDirectExpenses +
        maintenanceAllocated;

      const netOperationalProfit = customerRevenue - totalOperatingCosts;
      const profitMarginPercent =
        customerRevenue > 0 ? Math.round((netOperationalProfit / customerRevenue) * 1000) / 10 : 0;

      return {
        eventId: evt.id,
        bookingId: evt.bookingId,
        bookingNumber: evt.bookingNumber,
        eventDate: evt.eventDate,
        venueName: evt.venueName,
        customerRevenue,
        directCrewCompensation,
        directEquipmentCosts,
        maintenanceAllocated,
        transportAndFuelCosts,
        venueAndPermitFees,
        otherDirectExpenses,
        totalOperatingCosts,
        netOperationalProfit,
        profitMarginPercent,
      };
    });
  }

  // -------------------------------------------------------------
  // 11. Date-Aware Equipment Utilization Engine
  // -------------------------------------------------------------
  public calculateEquipmentUtilization(
    businessId: string,
    branchId?: string,
    startDateStr?: string,
    endDateStr?: string
  ): DJEquipmentUtilizationMetric[] {
    const todayStr = new Date().toISOString().split('T')[0];
    const sDate = startDateStr || todayStr.slice(0, 8) + '01';
    const eDate = endDateStr || todayStr;

    const equipmentList = this.getEquipment(businessId, branchId);
    const events = this.getEvents(businessId, branchId).filter(
      (e) => e.operationalStatus !== 'cancelled' && e.eventDate >= sDate && e.eventDate <= eDate
    );
    const maintenance = this.getMaintenanceRecords(businessId, branchId).filter(
      (m) => m.status !== 'cancelled' && m.scheduledDate >= sDate && m.scheduledDate <= eDate
    );

    const [sy, sm, sd] = sDate.split('-').map(Number);
    const [ey, em, ed] = eDate.split('-').map(Number);
    const startMs = Date.UTC(sy, sm - 1, sd, 0, 0, 0);
    const endMs = Date.UTC(ey, em - 1, ed, 23, 59, 59);
    const totalDays = Math.max(1, Math.round((endMs - startMs) / (24 * 60 * 60 * 1000)));

    const OPERATING_HOURS_PER_DAY = 16;
    const basePotentialHours = totalDays * OPERATING_HOURS_PER_DAY;

    return equipmentList.map((eq) => {
      // 1. Calculate active hours across committed events
      let totalHoursActive = 0;
      let totalEventsUsed = 0;
      let totalRevenueGenerated = 0;

      events.forEach((evt) => {
        const assignment = (evt.equipmentAssignments || []).find((a) => a.equipmentId === eq.id);
        if (assignment) {
          totalEventsUsed += 1;
          const interval = getEventAbsoluteInterval(
            evt.eventDate,
            evt.setupStartTime || evt.eventStartTime,
            evt.breakdownEndTime || evt.eventEndTime,
            evt.preparationBufferMinutes || 60,
            evt.teardownBufferMinutes || 45
          );
          totalHoursActive += interval.durationMinutes / 60;
          totalRevenueGenerated += (assignment.rentalPricePerUnit || eq.rentalPrice) * (assignment.quantity || 1);
        }
      });

      // 2. Calculate downtime hours in maintenance
      let downtimeHours = 0;
      let directMaintenanceCost = 0;
      maintenance
        .filter((m) => m.equipmentId === eq.id)
        .forEach((m) => {
          const mInt = getEventAbsoluteInterval(m.scheduledDate, m.startTime, m.endTime, 0, 0);
          downtimeHours += mInt.durationMinutes / 60;
          directMaintenanceCost += m.cost || 0;
        });

      const netAvailableHours = Math.max(1, basePotentialHours - downtimeHours);
      const utilizationRatePercent =
        Math.min(100, Math.round((totalHoursActive / netAvailableHours) * 1000) / 10);

      return {
        equipmentId: eq.id,
        equipmentName: eq.name,
        category: eq.category,
        isSerialized: eq.isSerialized,
        totalEventsUsed,
        totalHoursActive: Math.round(totalHoursActive * 10) / 10,
        downtimeHours: Math.round(downtimeHours * 10) / 10,
        utilizationRatePercent,
        directMaintenanceCost,
        totalRevenueGenerated,
      };
    });
  }

  // -------------------------------------------------------------
  // 12. Crew Workload Analytics
  // -------------------------------------------------------------
  public calculateCrewWorkload(
    businessId: string,
    branchId?: string,
    startDate?: string,
    endDate?: string
  ): DJCrewWorkloadMetric[] {
    const crewMembers = this.getCrew(businessId, branchId);
    const events = this.getEvents(businessId, branchId).filter((e) => {
      if (e.operationalStatus === 'cancelled') return false;
      if (startDate && e.eventDate < startDate) return false;
      if (endDate && e.eventDate > endDate) return false;
      return true;
    });

    return crewMembers.map((member) => {
      let totalEventsAssigned = 0;
      let totalHoursWorked = 0;
      let totalCompensationPaid = 0;

      events.forEach((e) => {
        const assignment = (e.crewAssignments || []).find((c) => c.crewMemberId === member.id);
        if (assignment) {
          totalEventsAssigned += 1;
          totalCompensationPaid += assignment.compensationAmount || member.defaultCompensationRate;
          const interval = getEventAbsoluteInterval(
            e.eventDate,
            assignment.callTime || e.setupStartTime || e.eventStartTime,
            assignment.releaseTime || e.breakdownEndTime || e.eventEndTime,
            0,
            0
          );
          totalHoursWorked += interval.durationMinutes / 60;
        }
      });

      return {
        crewMemberId: member.id,
        crewName: member.name,
        role: member.role,
        isExternalFreelance: member.isExternalFreelance,
        totalEventsAssigned,
        totalHoursWorked: Math.round(totalHoursWorked * 10) / 10,
        totalCompensationPaid,
      };
    });
  }

  // -------------------------------------------------------------
  // 13. Master DJ Analytics Aggregator
  // -------------------------------------------------------------
  public getDJAnalytics(
    businessId: string,
    branchId?: string,
    startDateStr?: string,
    endDateStr?: string
  ): DJAnalyticsMetrics {
    const todayStr = new Date().toISOString().split('T')[0];
    const sDate = startDateStr || todayStr.slice(0, 8) + '01';
    const eDate = endDateStr || todayStr;

    const allBookings = storage.getBookings(businessId, branchId).filter(
      (b) => b.eventDate >= sDate && b.eventDate <= eDate
    );
    const allEvents = this.getEvents(businessId, branchId).filter(
      (e) => e.eventDate >= sDate && e.eventDate <= eDate
    );
    const allExpenses = this.getExpenses(businessId, branchId).filter(
      (e) => e.expenseDate >= sDate && e.expenseDate <= eDate
    );

    const totalCustomerRevenue = allBookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    const totalPaymentsCollected = allBookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + (b.paidAmount || 0), 0);

    const eventsProfitability = this.calculateEventProfitability(businessId, branchId, sDate, eDate);
    const equipmentUtilization = this.calculateEquipmentUtilization(businessId, branchId, sDate, eDate);
    const crewWorkload = this.calculateCrewWorkload(businessId, branchId, sDate, eDate);

    const totalCrewCompensation = eventsProfitability.reduce((sum, p) => sum + p.directCrewCompensation, 0);
    const totalEquipmentMaintenanceCost = eventsProfitability.reduce((sum, p) => sum + p.maintenanceAllocated, 0);
    const totalTransportAndFuelCost = eventsProfitability.reduce((sum, p) => sum + p.transportAndFuelCosts, 0);
    const totalDirectExpenses = allExpenses.reduce((sum, e) => sum + e.amount, 0);

    const netOperationalProfit = totalCustomerRevenue - (totalCrewCompensation + totalDirectExpenses);
    const overallProfitMarginPercent =
      totalCustomerRevenue > 0 ? Math.round((netOperationalProfit / totalCustomerRevenue) * 1000) / 10 : 0;

    const activeEqList = equipmentUtilization.filter((eq) => eq.totalHoursActive > 0);
    const overallEquipmentUtilizationPercent =
      activeEqList.length > 0
        ? Math.round((activeEqList.reduce((sum, eq) => sum + eq.utilizationRatePercent, 0) / activeEqList.length) * 10) / 10
        : 0;

    const confirmedCount = allBookings.filter((b) => b.status === 'confirmed').length;
    const completedCount = allBookings.filter((b) => b.status === 'completed').length;
    const cancelledCount = allBookings.filter((b) => b.status === 'cancelled').length;
    const averageBookingValue =
      allBookings.length > 0 ? Math.round(totalCustomerRevenue / Math.max(1, allBookings.length - cancelledCount)) : 0;

    const isSufficientData = allEvents.length >= 1 || allBookings.length >= 1;

    return {
      reportingWindow: { start: sDate, end: eDate },
      totalBookingsCount: allBookings.length,
      confirmedEventsCount: confirmedCount,
      completedEventsCount: completedCount,
      cancelledEventsCount: cancelledCount,
      totalCustomerRevenue,
      totalPaymentsCollected,
      averageBookingValue,
      totalCrewCompensation,
      totalEquipmentMaintenanceCost,
      totalTransportAndFuelCost,
      totalDirectExpenses,
      netOperationalProfit,
      overallProfitMarginPercent,
      overallEquipmentUtilizationPercent,
      eventsProfitability,
      equipmentUtilization,
      crewWorkload,
      isSufficientData,
    };
  }

  // -------------------------------------------------------------
  // 14. Deterministic Grounded AI Insights Engine
  // -------------------------------------------------------------
  public getDJAIInsights(
    businessId: string,
    branchId?: string,
    startDateStr?: string,
    endDateStr?: string
  ): DJAIInsight[] {
    const analytics = this.getDJAnalytics(businessId, branchId, startDateStr, endDateStr);
    const insights: DJAIInsight[] = [];

    // Insufficient Data Safeguard
    if (!analytics.isSufficientData) {
      insights.push({
        id: 'ai_dj_no_data',
        type: 'summary',
        title: 'لا توجد بيانات تشغيلية كافية',
        description: 'لا توجد بيانات كافية لإنتاج توصية موثوقة خلال الفترة الزمنية المحددة. يرجى تسجيل تعاقدات أو فعاليات لتفعيل التحليل الذكي.',
        metricBadge: 'بيانات غير كافية',
        traceableMetric: {
          category: 'insufficient_data',
          keyMetricValue: 0,
          thresholdApplied: 1,
        },
      });
      return insights;
    }

    // 1. Equipment Underutilization Anomaly
    const underutilized = analytics.equipmentUtilization.find(
      (eq) => eq.utilizationRatePercent < 15 && eq.directMaintenanceCost > 0
    );
    if (underutilized) {
      insights.push({
        id: `ai_util_${underutilized.equipmentId}`,
        type: 'utilization',
        title: `معدل تشغيل منخفض لمعدة: ${underutilized.equipmentName}`,
        description: `حققت المعدة نسبة استخدام (${underutilized.utilizationRatePercent}%) فقط مع تكاليف صيانة بلغت (${underutilized.directMaintenanceCost} جنيه). ينصح بدمجها ضمن باقة عروض ترويجية لرفع العائد.`,
        actionLabel: 'إنشاء باقة ترويجية',
        metricBadge: `تشغيل ${underutilized.utilizationRatePercent}%`,
        traceableMetric: {
          category: 'equipment_utilization',
          keyMetricValue: underutilized.utilizationRatePercent,
          thresholdApplied: 15,
        },
      });
    }

    // 2. High Crew Workload Imbalance
    const overworked = analytics.crewWorkload.find((c) => c.totalEventsAssigned >= 4 && c.totalHoursWorked >= 30);
    if (overworked) {
      insights.push({
        id: `ai_crew_${overworked.crewMemberId}`,
        type: 'crew_workload',
        title: `ضغط تشغيلي مرتفع على: ${overworked.crewName}`,
        description: `تم إسناد ${overworked.totalEventsAssigned} فعاليات بإجمالي ${overworked.totalHoursWorked} ساعة عمل ميدانية لنفس الفني خلال فترة وجيزة. ينصح بإسناد بعض الحفلات لفنيين آخرين لتفادي الإجهاد.`,
        actionLabel: 'توزيع جدول الطاقم',
        metricBadge: `${overworked.totalEventsAssigned} حفلات`,
        traceableMetric: {
          category: 'crew_workload',
          keyMetricValue: overworked.totalHoursWorked,
          thresholdApplied: 30,
        },
      });
    }

    // 3. Operational Profit Margin Health
    insights.push({
      id: 'ai_margin_health',
      type: 'summary',
      title: `كفاءة الهامش التشغيلي للحفلات (${analytics.overallProfitMarginPercent}%)`,
      description: `بلغ صافي الربح التشغيلي (${analytics.netOperationalProfit.toLocaleString()} جنيه) من إجمالي إيرادات تعاقدية قدرها (${analytics.totalCustomerRevenue.toLocaleString()} جنيه) بمتوسط قيمة حجز (${analytics.averageBookingValue.toLocaleString()} جنيه).`,
      metricBadge: `هامش ${analytics.overallProfitMarginPercent}%`,
      traceableMetric: {
        category: 'net_profit_margin',
        keyMetricValue: analytics.overallProfitMarginPercent,
        thresholdApplied: 40,
      },
    });

    return insights;
  }
}

export const djV2Storage = new DJV2StorageService();
