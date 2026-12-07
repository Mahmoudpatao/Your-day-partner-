import {
  HallLead,
  HallTour,
  HallVendor,
  HallVendorService,
  HallEventVendorAssignment,
  HallVendorPermit,
  HallInventoryItem,
  HallRecipeBOM,
  HallInventoryMovement,
  HallEventConsumption,
  HallQuotation,
  HallContractTemplate,
  HallContract,
  HallShiftAssignment,
  HallBEO,
  HallFloorPlan,
  HallEventSettlement,
  HallAnalyticsSnapshot,
  HallAIInsight,
} from '../types/v2';
import {
  initialLeads,
  initialVendors,
  initialVendorPermits,
  initialInventoryItems,
  initialRecipes,
  initialQuotations,
  initialContractTemplates,
  initialShiftAssignments,
  initialBEOs,
  initialFloorPlans,
  initialSettlements,
  initialAIInsights,
} from '../data/demoDataV2';
import { storage } from '../../../services/storage';
import { hallStorage } from './hallStorage';
import { Customer, Booking, Invoice, Payment } from '../../../types';

const HALL_V2_KEYS = {
  LEADS: 'ydp_halls_v2_leads',
  VENDORS: 'ydp_halls_v2_vendors',
  VENDOR_ASSIGNMENTS: 'ydp_halls_v2_vendor_assignments',
  VENDOR_PERMITS: 'ydp_halls_v2_vendor_permits',
  INVENTORY_ITEMS: 'ydp_halls_v2_inventory_items',
  RECIPES: 'ydp_halls_v2_recipes',
  MOVEMENTS: 'ydp_halls_v2_inventory_movements',
  EVENT_CONSUMPTIONS: 'ydp_halls_v2_event_consumptions',
  QUOTATIONS: 'ydp_halls_v2_quotations',
  CONTRACT_TEMPLATES: 'ydp_halls_v2_contract_templates',
  CONTRACTS: 'ydp_halls_v2_contracts',
  SHIFT_ASSIGNMENTS: 'ydp_halls_v2_shift_assignments',
  BEOS: 'ydp_halls_v2_beos',
  FLOOR_PLANS: 'ydp_halls_v2_floor_plans',
  SETTLEMENTS: 'ydp_halls_v2_settlements',
  AI_INSIGHTS: 'ydp_halls_v2_ai_insights',
};

class HallV2StorageService {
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
      console.error(`Error saving halls v2 data [${key}]:`, e);
    }
  }

  // ==========================================
  // 1. Leads & CRM
  // ==========================================
  public getLeads(businessId?: string, branchId?: string): HallLead[] {
    let list = this.get<HallLead[]>(HALL_V2_KEYS.LEADS, initialLeads);
    if (businessId) list = list.filter((l) => l.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((l) => l.branchId === branchId);
    return list;
  }

  public getLeadById(id: string): HallLead | undefined {
    return this.getLeads().find((l) => l.id === id);
  }

  public saveLead(lead: HallLead): void {
    const list = this.get<HallLead[]>(HALL_V2_KEYS.LEADS, initialLeads);
    const idx = list.findIndex((l) => l.id === lead.id);
    if (idx >= 0) list[idx] = lead;
    else list.unshift(lead);
    this.set(HALL_V2_KEYS.LEADS, list);
  }

  public deleteLead(id: string): void {
    const list = this.get<HallLead[]>(HALL_V2_KEYS.LEADS, initialLeads).filter((l) => l.id !== id);
    this.set(HALL_V2_KEYS.LEADS, list);
  }

  /**
   * Converts a prospective lead to a canonical Core Customer without creating shadow records.
   */
  public convertLeadToCustomer(leadId: string, providerId: string): Customer | null {
    const lead = this.getLeadById(leadId);
    if (!lead) return null;

    // Check if customer already exists in Core
    const existingCustomers = storage.getCustomers(providerId);
    let customer = existingCustomers.find(
      (c) => (c.phone && c.phone === lead.phone) || (lead.customerId && c.id === lead.customerId)
    );

    if (!customer) {
      const customerId = 'cust_' + Date.now();
      customer = {
        id: customerId,
        providerId,
        name: lead.customerName,
        phone: lead.phone,
        email: lead.email,
        city: 'القاهرة',
        totalBookings: 0,
        totalSpent: 0,
        notes: `عميل محول من استفسار قاعة الزفاف (${lead.source}). ملاحظات: ${lead.notes || ''}`,
        createdAt: new Date().toISOString(),
      };
      storage.saveCustomer(customer);
    }

    // Update lead with customer reference and converted status
    lead.customerId = customer.id;
    lead.status = 'converted';
    lead.updatedAt = new Date().toISOString();
    this.saveLead(lead);

    return customer;
  }

  // ==========================================
  // 2. Vendor Master & Services
  // ==========================================
  public getVendors(businessId?: string, branchId?: string): HallVendor[] {
    let list = this.get<HallVendor[]>(HALL_V2_KEYS.VENDORS, initialVendors);
    if (businessId) list = list.filter((v) => v.businessId === businessId);
    if (branchId && branchId !== 'all') {
      list = list.filter((v) => !v.branchId || v.branchId === branchId);
    }
    return list;
  }

  public getVendorById(id: string): HallVendor | undefined {
    return this.getVendors().find((v) => v.id === id);
  }

  public saveVendor(vendor: HallVendor): void {
    const list = this.get<HallVendor[]>(HALL_V2_KEYS.VENDORS, initialVendors);
    const idx = list.findIndex((v) => v.id === vendor.id);
    if (idx >= 0) list[idx] = vendor;
    else list.unshift(vendor);
    this.set(HALL_V2_KEYS.VENDORS, list);
  }

  public deleteVendor(id: string): void {
    const list = this.get<HallVendor[]>(HALL_V2_KEYS.VENDORS, initialVendors).filter((v) => v.id !== id);
    this.set(HALL_V2_KEYS.VENDORS, list);
  }

  // Vendor Event Assignments
  public getVendorAssignments(bookingId?: string, businessId?: string): HallEventVendorAssignment[] {
    let list = this.get<HallEventVendorAssignment[]>(HALL_V2_KEYS.VENDOR_ASSIGNMENTS, []);
    if (businessId) list = list.filter((a) => a.businessId === businessId);
    if (bookingId) list = list.filter((a) => a.bookingId === bookingId);
    return list;
  }

  public saveVendorAssignment(assignment: HallEventVendorAssignment): void {
    const list = this.get<HallEventVendorAssignment[]>(HALL_V2_KEYS.VENDOR_ASSIGNMENTS, []);
    const idx = list.findIndex((a) => a.id === assignment.id);
    if (idx >= 0) list[idx] = assignment;
    else list.unshift(assignment);
    this.set(HALL_V2_KEYS.VENDOR_ASSIGNMENTS, list);
  }

  public deleteVendorAssignment(id: string): void {
    const list = this.get<HallEventVendorAssignment[]>(HALL_V2_KEYS.VENDOR_ASSIGNMENTS, []).filter((a) => a.id !== id);
    this.set(HALL_V2_KEYS.VENDOR_ASSIGNMENTS, list);
  }

  // Vendor Permits
  public getVendorPermits(bookingId?: string, businessId?: string): HallVendorPermit[] {
    let list = this.get<HallVendorPermit[]>(HALL_V2_KEYS.VENDOR_PERMITS, initialVendorPermits);
    if (businessId) list = list.filter((p) => p.businessId === businessId);
    if (bookingId) list = list.filter((p) => p.bookingId === bookingId);
    return list;
  }

  public saveVendorPermit(permit: HallVendorPermit): void {
    const list = this.get<HallVendorPermit[]>(HALL_V2_KEYS.VENDOR_PERMITS, initialVendorPermits);
    const idx = list.findIndex((p) => p.id === permit.id);
    if (idx >= 0) list[idx] = permit;
    else list.unshift(permit);
    this.set(HALL_V2_KEYS.VENDOR_PERMITS, list);
  }

  public deleteVendorPermit(id: string): void {
    const list = this.get<HallVendorPermit[]>(HALL_V2_KEYS.VENDOR_PERMITS, initialVendorPermits).filter((p) => p.id !== id);
    this.set(HALL_V2_KEYS.VENDOR_PERMITS, list);
  }

  // ==========================================
  // 3. F&B & Inventory Management
  // ==========================================
  public getInventoryItems(businessId?: string): HallInventoryItem[] {
    let list = this.get<HallInventoryItem[]>(HALL_V2_KEYS.INVENTORY_ITEMS, initialInventoryItems);
    if (businessId) list = list.filter((i) => i.businessId === businessId);
    return list;
  }

  public getInventoryItemById(id: string): HallInventoryItem | undefined {
    return this.getInventoryItems().find((i) => i.id === id);
  }

  public saveInventoryItem(item: HallInventoryItem): void {
    const list = this.get<HallInventoryItem[]>(HALL_V2_KEYS.INVENTORY_ITEMS, initialInventoryItems);
    const idx = list.findIndex((i) => i.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
    this.set(HALL_V2_KEYS.INVENTORY_ITEMS, list);
  }

  public deleteInventoryItem(id: string): void {
    const list = this.get<HallInventoryItem[]>(HALL_V2_KEYS.INVENTORY_ITEMS, initialInventoryItems).filter((i) => i.id !== id);
    this.set(HALL_V2_KEYS.INVENTORY_ITEMS, list);
  }

  // Recipes / BOM
  public getRecipes(businessId?: string): HallRecipeBOM[] {
    let list = this.get<HallRecipeBOM[]>(HALL_V2_KEYS.RECIPES, initialRecipes);
    if (businessId) list = list.filter((r) => r.businessId === businessId);
    return list;
  }

  public saveRecipe(recipe: HallRecipeBOM): void {
    const list = this.get<HallRecipeBOM[]>(HALL_V2_KEYS.RECIPES, initialRecipes);
    const idx = list.findIndex((r) => r.id === recipe.id);
    if (idx >= 0) list[idx] = recipe;
    else list.unshift(recipe);
    this.set(HALL_V2_KEYS.RECIPES, list);
  }

  public deleteRecipe(id: string): void {
    const list = this.get<HallRecipeBOM[]>(HALL_V2_KEYS.RECIPES, initialRecipes).filter((r) => r.id !== id);
    this.set(HALL_V2_KEYS.RECIPES, list);
  }

  // Inventory Movements (Purchases, Consumption, Waste)
  public getInventoryMovements(businessId?: string, bookingId?: string): HallInventoryMovement[] {
    let list = this.get<HallInventoryMovement[]>(HALL_V2_KEYS.MOVEMENTS, []);
    if (businessId) list = list.filter((m) => m.businessId === businessId);
    if (bookingId) list = list.filter((m) => m.bookingId === bookingId);
    return list;
  }

  public recordStockMovement(movement: HallInventoryMovement): void {
    const list = this.get<HallInventoryMovement[]>(HALL_V2_KEYS.MOVEMENTS, []);
    list.unshift(movement);
    this.set(HALL_V2_KEYS.MOVEMENTS, list);

    // Update item stock level
    const item = this.getInventoryItemById(movement.inventoryItemId);
    if (item) {
      if (movement.type === 'purchase' || movement.type === 'return') {
        item.currentStock += movement.quantity;
      } else if (movement.type === 'event_usage' || movement.type === 'waste') {
        item.currentStock = Math.max(0, item.currentStock - movement.quantity);
      } else if (movement.type === 'adjustment') {
        item.currentStock = movement.quantity;
      }
      item.updatedAt = new Date().toISOString();
      this.saveInventoryItem(item);
    }
  }

  // Event Consumption Tracking
  public getEventConsumptions(businessId?: string, bookingId?: string): HallEventConsumption[] {
    let list = this.get<HallEventConsumption[]>(HALL_V2_KEYS.EVENT_CONSUMPTIONS, []);
    if (businessId) list = list.filter((c) => c.businessId === businessId);
    if (bookingId) list = list.filter((c) => c.bookingId === bookingId);
    return list;
  }

  public saveEventConsumption(consumption: HallEventConsumption): void {
    const list = this.get<HallEventConsumption[]>(HALL_V2_KEYS.EVENT_CONSUMPTIONS, []);
    const idx = list.findIndex((c) => c.id === consumption.id);
    if (idx >= 0) list[idx] = consumption;
    else list.unshift(consumption);
    this.set(HALL_V2_KEYS.EVENT_CONSUMPTIONS, list);
  }

  // ==========================================
  // 4. Quotations & Contracts
  // ==========================================
  public getQuotations(businessId?: string, branchId?: string): HallQuotation[] {
    let list = this.get<HallQuotation[]>(HALL_V2_KEYS.QUOTATIONS, initialQuotations);
    if (businessId) list = list.filter((q) => q.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((q) => q.branchId === branchId);
    return list;
  }

  public getQuotationById(id: string): HallQuotation | undefined {
    return this.getQuotations().find((q) => q.id === id);
  }

  public saveQuotation(quotation: HallQuotation): void {
    const list = this.get<HallQuotation[]>(HALL_V2_KEYS.QUOTATIONS, initialQuotations);
    const idx = list.findIndex((q) => q.id === quotation.id);
    if (idx >= 0) list[idx] = quotation;
    else list.unshift(quotation);
    this.set(HALL_V2_KEYS.QUOTATIONS, list);
  }

  public deleteQuotation(id: string): void {
    const list = this.get<HallQuotation[]>(HALL_V2_KEYS.QUOTATIONS, initialQuotations).filter((q) => q.id !== id);
    this.set(HALL_V2_KEYS.QUOTATIONS, list);
  }

  // Contract Templates
  public getContractTemplates(businessId?: string): HallContractTemplate[] {
    let list = this.get<HallContractTemplate[]>(HALL_V2_KEYS.CONTRACT_TEMPLATES, initialContractTemplates);
    if (businessId) list = list.filter((t) => t.businessId === businessId);
    return list;
  }

  public saveContractTemplate(template: HallContractTemplate): void {
    const list = this.get<HallContractTemplate[]>(HALL_V2_KEYS.CONTRACT_TEMPLATES, initialContractTemplates);
    const idx = list.findIndex((t) => t.id === template.id);
    if (idx >= 0) list[idx] = template;
    else list.push(template);
    this.set(HALL_V2_KEYS.CONTRACT_TEMPLATES, list);
  }

  // Hall Contracts
  public getContracts(businessId?: string, branchId?: string): HallContract[] {
    let list = this.get<HallContract[]>(HALL_V2_KEYS.CONTRACTS, []);
    if (businessId) list = list.filter((c) => c.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((c) => c.branchId === branchId);
    return list;
  }

  public getContractById(id: string): HallContract | undefined {
    return this.getContracts().find((c) => c.id === id);
  }

  public saveContract(contract: HallContract): void {
    const list = this.get<HallContract[]>(HALL_V2_KEYS.CONTRACTS, []);
    const idx = list.findIndex((c) => c.id === contract.id);
    if (idx >= 0) list[idx] = contract;
    else list.unshift(contract);
    this.set(HALL_V2_KEYS.CONTRACTS, list);
  }

  // ==========================================
  // 5. Shift Roster & Conflict Detection
  // ==========================================
  public getShiftAssignments(businessId?: string, bookingId?: string, date?: string): HallShiftAssignment[] {
    let list = this.get<HallShiftAssignment[]>(HALL_V2_KEYS.SHIFT_ASSIGNMENTS, initialShiftAssignments);
    if (businessId) list = list.filter((s) => s.businessId === businessId);
    if (bookingId) list = list.filter((s) => s.bookingId === bookingId);
    if (date) list = list.filter((s) => s.shiftDate === date);
    return list;
  }

  public saveShiftAssignment(shift: HallShiftAssignment): { success: boolean; conflictWarning?: string } {
    const list = this.get<HallShiftAssignment[]>(HALL_V2_KEYS.SHIFT_ASSIGNMENTS, initialShiftAssignments);

    // Detect potential shift conflict on the same date for the same employee
    const conflict = list.find(
      (s) =>
        s.id !== shift.id &&
        s.employeeId === shift.employeeId &&
        s.shiftDate === shift.shiftDate &&
        s.status !== 'absent' &&
        // Overlapping times check
        ((shift.startTime >= s.startTime && shift.startTime < s.endTime) ||
          (shift.endTime > s.startTime && shift.endTime <= s.endTime) ||
          (shift.startTime <= s.startTime && shift.endTime >= s.endTime))
    );

    let conflictWarning: string | undefined = undefined;
    if (conflict) {
      conflictWarning = `تنبيه تعارض مواعيد: الموظف مسجل بالفعل في وردية أخرى بتاريخ (${shift.shiftDate}) من ${conflict.startTime} إلى ${conflict.endTime}`;
    }

    const idx = list.findIndex((s) => s.id === shift.id);
    if (idx >= 0) list[idx] = shift;
    else list.unshift(shift);
    this.set(HALL_V2_KEYS.SHIFT_ASSIGNMENTS, list);

    return { success: true, conflictWarning };
  }

  public deleteShiftAssignment(id: string): void {
    const list = this.get<HallShiftAssignment[]>(HALL_V2_KEYS.SHIFT_ASSIGNMENTS, initialShiftAssignments).filter((s) => s.id !== id);
    this.set(HALL_V2_KEYS.SHIFT_ASSIGNMENTS, list);
  }

  // ==========================================
  // 6. BEO (Banquet Event Order)
  // ==========================================
  public getBEOs(businessId?: string, bookingId?: string): HallBEO[] {
    let list = this.get<HallBEO[]>(HALL_V2_KEYS.BEOS, initialBEOs);
    if (businessId) list = list.filter((b) => b.businessId === businessId);
    if (bookingId) list = list.filter((b) => b.bookingId === bookingId);
    return list;
  }

  public getBEOByBookingId(bookingId: string): HallBEO | undefined {
    return this.getBEOs(undefined, bookingId)[0];
  }

  public saveBEO(beo: HallBEO): void {
    const list = this.get<HallBEO[]>(HALL_V2_KEYS.BEOS, initialBEOs);
    const idx = list.findIndex((b) => b.id === beo.id || b.bookingId === beo.bookingId);
    if (idx >= 0) list[idx] = beo;
    else list.unshift(beo);
    this.set(HALL_V2_KEYS.BEOS, list);
  }

  // ==========================================
  // 7. Floor Plans
  // ==========================================
  public getFloorPlans(businessId?: string, bookingId?: string): HallFloorPlan[] {
    let list = this.get<HallFloorPlan[]>(HALL_V2_KEYS.FLOOR_PLANS, initialFloorPlans);
    if (businessId) list = list.filter((f) => f.businessId === businessId);
    if (bookingId) list = list.filter((f) => f.bookingId === bookingId);
    return list;
  }

  public getFloorPlanByBookingId(bookingId: string): HallFloorPlan | undefined {
    return this.getFloorPlans(undefined, bookingId)[0];
  }

  public saveFloorPlan(floorPlan: HallFloorPlan): void {
    const list = this.get<HallFloorPlan[]>(HALL_V2_KEYS.FLOOR_PLANS, initialFloorPlans);
    const idx = list.findIndex((f) => f.id === floorPlan.id || f.bookingId === floorPlan.bookingId);
    if (idx >= 0) list[idx] = floorPlan;
    else list.unshift(floorPlan);
    this.set(HALL_V2_KEYS.FLOOR_PLANS, list);
  }

  // ==========================================
  // 8. Post-Event Settlements
  // ==========================================
  public getSettlements(businessId?: string, branchId?: string): HallEventSettlement[] {
    let list = this.get<HallEventSettlement[]>(HALL_V2_KEYS.SETTLEMENTS, initialSettlements);
    if (businessId) list = list.filter((s) => s.businessId === businessId);
    if (branchId && branchId !== 'all') list = list.filter((s) => s.branchId === branchId);
    return list;
  }

  public getSettlementByBookingId(bookingId: string): HallEventSettlement | undefined {
    return this.getSettlements().find((s) => s.bookingId === bookingId);
  }

  public saveSettlement(settlement: HallEventSettlement): void {
    const list = this.get<HallEventSettlement[]>(HALL_V2_KEYS.SETTLEMENTS, initialSettlements);
    const idx = list.findIndex((s) => s.id === settlement.id || s.bookingId === settlement.bookingId);
    if (idx >= 0) list[idx] = settlement;
    else list.unshift(settlement);
    this.set(HALL_V2_KEYS.SETTLEMENTS, list);
  }

  // ==========================================
  // 9. Analytics Engine (Sales, Operations, F&B, Profitability)
  // ==========================================
  public calculateAnalyticsSnapshot(businessId?: string, branchId?: string): HallAnalyticsSnapshot {
    const leads = this.getLeads(businessId, branchId);
    const quotations = this.getQuotations(businessId, branchId);
    const bookings = storage.getBookings(businessId, branchId);
    const invoices = storage.getInvoices(businessId, branchId);
    const payments = storage.getPayments(businessId, branchId);
    const shifts = this.getShiftAssignments(businessId);
    const inventory = this.getInventoryItems(businessId);
    const movements = this.getInventoryMovements(businessId);
    const consumptions = this.getEventConsumptions(businessId);
    const settlements = this.getSettlements(businessId, branchId);

    // Sales metrics
    const totalLeads = leads.length;
    const convertedLeads = leads.filter((l) => l.status === 'converted').length;
    const conversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0;
    const proposalsSent = quotations.length;
    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed').length;
    const cancelledBookings = bookings.filter((b) => b.status === 'cancelled').length;
    const cancellationRate = bookings.length > 0 ? Math.round((cancelledBookings / bookings.length) * 100) : 0;
    const totalBookingValue = bookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const averageBookingValue = bookings.length > 0 ? Math.round(totalBookingValue / bookings.length) : 0;

    // Revenue metrics
    const totalBilled = invoices.reduce((sum, i) => sum + i.totalAmount, 0);
    const totalCollected = payments.filter((p) => p.status === 'successful').reduce((sum, p) => sum + p.amount, 0);
    const outstandingBalance = Math.max(0, totalBilled - totalCollected);
    const totalDepositsHeld = bookings.reduce((sum, b) => sum + (b.depositAmount || 0), 0);
    const totalGuestsServed = bookings.reduce((sum, b) => sum + (b.hallDetails?.guestCount || 250), 0);
    const averageRevenuePerGuest = totalGuestsServed > 0 ? Math.round(totalBilled / totalGuestsServed) : 0;

    // Operations metrics
    const upcomingEventsCount = bookings.filter((b) => b.status === 'confirmed' && new Date(b.eventDate) >= new Date()).length;
    const completedEventsCount = bookings.filter((b) => b.status === 'completed' || new Date(b.eventDate) < new Date()).length;
    // Occupancy = confirmed events ÷ (live halls × 30 available event nights), per month snapshot.
    // Never normalize over a hardcoded slot count, otherwise an empty tenant reports fake occupancy.
    const liveHalls = hallStorage.getHalls(businessId, branchId).filter((h) => h.status !== 'closed').length;
    const monthlyCapacitySlots = liveHalls * 30;
    const occupancyRatePercentage =
      monthlyCapacitySlots > 0
        ? Math.min(100, Math.round((confirmedBookings / monthlyCapacitySlots) * 100))
        : 0;
    const totalStaffHoursWorked = shifts.reduce((sum, s) => {
      const startH = parseInt(s.startTime.split(':')[0] || '17');
      const endH = parseInt(s.endTime.split(':')[0] || '02');
      const diff = endH < startH ? endH + 24 - startH : endH - startH;
      return sum + diff;
    }, 0);
    const vendorParticipationCount = this.getVendorAssignments(undefined, businessId).length;

    // F&B metrics
    // All F&B figures are strictly derived from recorded movements, menus and consumptions.
    // No invented fallbacks: a tenant without recorded cost data must read 0, not a demo number.
    const foodMovements = movements.filter((m) => m.type === 'event_usage');
    const totalFoodCost = foodMovements.reduce((sum, m) => sum + m.totalCost, 0);
    const fnbRevenue = bookings.reduce((sum, b) => {
      const menuPerPerson = b.hallDetails?.menuPerPersonPrice || 0;
      const guests = b.hallDetails?.guestCount || 0;
      return sum + menuPerPerson * guests;
    }, 0);
    const foodCostPercentage = fnbRevenue > 0 ? Math.round((totalFoodCost / fnbRevenue) * 100) : 0;
    const wasteTotalCost = movements.filter((m) => m.type === 'waste').reduce((sum, m) => sum + m.totalCost, 0);
    const inventoryTotalValue = inventory.reduce((sum, item) => sum + item.currentStock * item.unitCost, 0);
    const consumptionVarianceAverage = consumptions.length > 0
      ? Math.round(consumptions.reduce((sum, c) => sum + c.variancePercentage, 0) / consumptions.length)
      : 0;

    // Estimated Profitability (Calculated strictly when sufficient cost data exists).
    // Without at least one recorded direct cost the margin is meaningless, so it is
    // reported as not eligible instead of showing a fictitious 100% margin.
    const recordedShiftCosts = shifts.reduce((sum, s) => sum + (s.totalCost || 0), 0);
    const isEligible = bookings.length >= 1 && totalFoodCost + recordedShiftCosts > 0;
    const estimatedDirectCosts = totalFoodCost + recordedShiftCosts;
    const estimatedGrossRevenue = totalBilled;
    const estimatedGrossMargin = Math.max(0, estimatedGrossRevenue - estimatedDirectCosts);
    const marginPercentage = estimatedGrossRevenue > 0 ? Math.round((estimatedGrossMargin / estimatedGrossRevenue) * 100) : 0;

    return {
      period: new Date().toISOString().slice(0, 7),
      sales: {
        totalLeads,
        convertedLeads,
        conversionRate,
        proposalsSent,
        confirmedBookings,
        cancellationRate,
        averageBookingValue,
      },
      revenue: {
        totalBilled,
        totalCollected,
        outstandingBalance,
        totalDepositsHeld,
        averageRevenuePerGuest,
      },
      operations: {
        upcomingEventsCount,
        completedEventsCount,
        occupancyRatePercentage,
        totalStaffHoursWorked,
        vendorParticipationCount,
      },
      fnb: {
        totalFoodCost,
        foodCostPercentage,
        wasteTotalCost,
        inventoryTotalValue,
        consumptionVarianceAverage,
      },
      profitability: {
        isEligible,
        estimatedGrossRevenue,
        estimatedDirectCosts,
        estimatedGrossMargin,
        marginPercentage,
      },
    };
  }

  // ==========================================
  // 10. AI Insights Engine (Data-Grounded)
  // ==========================================
  public getAIInsights(businessId?: string): HallAIInsight[] {
    let list = this.get<HallAIInsight[]>(HALL_V2_KEYS.AI_INSIGHTS, initialAIInsights);
    if (businessId) list = list.filter((i) => i.businessId === businessId);
    return list;
  }

  public saveAIInsight(insight: HallAIInsight): void {
    const list = this.get<HallAIInsight[]>(HALL_V2_KEYS.AI_INSIGHTS, initialAIInsights);
    const idx = list.findIndex((i) => i.id === insight.id);
    if (idx >= 0) list[idx] = insight;
    else list.unshift(insight);
    this.set(HALL_V2_KEYS.AI_INSIGHTS, list);
  }
}

export const hallV2Storage = new HallV2StorageService();
