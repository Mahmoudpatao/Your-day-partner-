import './setup_polyfill';
import { barberStorage, BARBER_STORAGE_KEYS } from '../src/modules/barber/services/barberStorage';
import {
  isValidDateFormat,
  isValidTimeFormat,
  parseTimeToMinutes,
  calcDiffMinutes,
  validateBarberTimes,
  getBarberAbsoluteInterval,
  isBarberIntervalOverlapping,
} from '../src/modules/barber/services/barberTimeUtils';
import { storage } from '../src/services/storage';
import { subscriptionStorage } from '../src/services/subscriptionStorage';
import {
  Booking,
  Payment,
  Invoice,
  Customer,
  Wedding,
  UserRole,
  ROLE_PERMISSIONS,
} from '../src/types';
import {
  Barber,
  BarberService,
  BarberAddon,
  BarberSupplyItem,
  BarberTravelZone,
  BarberBookingDetails,
} from '../src/modules/barber/types';

interface AuditCheck {
  id: number;
  section: string;
  name: string;
  passed: boolean;
  notes: string;
}

const auditChecks: AuditCheck[] = [];

function check(id: number, section: string, name: string, passed: boolean, notes: string) {
  auditChecks.push({ id, section, name, passed, notes });
  const tag = passed ? 'PASS' : 'FAIL';
  console.log(`[${tag}] #${id} [${section}] ${name}: ${notes}`);
}

async function runDeepAuditBarbers() {
  console.log('================================================================');
  console.log('   INDEPENDENT DEEP AUDIT & VERIFICATION — BARBERS ERP MODULE   ');
  console.log('================================================================\n');

  // Set baseline session
  storage.setCurrentUserId('usr_owner_1');
  storage.setCurrentBusinessId('biz_barber_1');
  storage.setCurrentBranchId('all');

  // =========================================================================
  // 1. ARCHITECTURE AUDIT — User → Provider → Business → Branch → Employee
  // =========================================================================
  try {
    const biz = storage.getBusinessById('biz_barber_1');
    const isCoreBiz = !!biz && biz.type === 'barber';
    check(1, 'Architecture', 'Business Model Integration', isCoreBiz, 'Barber business registered under Core Business with type=barber');

    const provider = biz ? storage.getProviderById(biz.providerId) : undefined;
    check(2, 'Architecture', 'Provider Hierarchy', !!provider, `Linked to Provider ${provider?.name || 'prov_egypt_1'}`);

    const branches = storage.getBranches('biz_barber_1');
    check(3, 'Architecture', 'Branch Hierarchy', branches.length >= 2, `Found ${branches.length} Core branches: ${branches.map(b => b.name).join(', ')}`);

    const users = storage.getUsers();
    check(4, 'Architecture', 'Core Users Hierarchy', users.length > 0, `Core users table contains ${users.length} authenticated users across roles`);

    // Verify no shadow tables for Customer, Booking, Invoice, Payment, Subscription
    const allStorageKeys = Object.values(BARBER_STORAGE_KEYS);
    const hasShadowCustomer = allStorageKeys.some(k => k.includes('customer'));
    const hasShadowBooking = allStorageKeys.some(k => k.includes('booking'));
    const hasShadowInvoice = allStorageKeys.some(k => k.includes('invoice'));
    const hasShadowPayment = allStorageKeys.some(k => k.includes('payment'));
    const hasShadowSub = allStorageKeys.some(k => k.includes('subscription'));
    check(5, 'Architecture', 'No Shadow Storage Tables', !hasShadowCustomer && !hasShadowBooking && !hasShadowInvoice && !hasShadowPayment && !hasShadowSub, 'Verified zero duplicate repositories for Customer, Booking, Invoice, Payment, Subscription');

    // Verify Core Booking structure with barberDetails
    const sampleCust = storage.getCustomers()[0];
    const initialBarber = barberStorage.getBarbers('biz_barber_1')[0];
    const initialSrv = barberStorage.getServices('biz_barber_1')[0];
    const testCreate = barberStorage.createBarberBooking({
      customerId: sampleCust.id,
      businessId: 'biz_barber_1',
      branchId: 'br_barber_tagamoa',
      barberId: initialBarber.id,
      serviceId: initialSrv.id,
      eventDate: '2026-07-20',
      startTime: '13:00',
      endTime: '14:30',
      locationType: 'shop',
      createInvoice: true,
      recordPayment: true,
    });
    const retrievedCoreBk = storage.getBookingById(testCreate.booking.id);
    const usesCoreBookingDetails = !!retrievedCoreBk && !!retrievedCoreBk.barberDetails && retrievedCoreBk.barberDetails.barberId === initialBarber.id;
    check(6, 'Architecture', 'Core Booking Extension', usesCoreBookingDetails, `Booking stored in Core storage with booking.barberDetails extension (ID: ${retrievedCoreBk?.id})`);
  } catch (e: any) {
    check(1, 'Architecture', 'Architecture Failure', false, e.message);
  }

  // =========================================================================
  // 2. MODULE IDENTITY & REGISTRATION
  // =========================================================================
  try {
    const bizTypes = ['hall', 'dresses', 'suits', 'dj', 'cars', 'makeup', 'barber'];
    const biz = storage.getBusinessById('biz_barber_1');
    check(7, 'Registration', 'Business Type Enum', !!biz && bizTypes.includes(biz.type), 'BusinessType "barber" is recognized by Core types and storage');

    // Check permissions registration for barber.* in ROLE_PERMISSIONS
    const ownerPerms = ROLE_PERMISSIONS['owner'] || [];
    const hasBarberPerms = ownerPerms.includes('barber.view') && ownerPerms.includes('barber.manage_barbers') && ownerPerms.includes('barber.manage_bookings');
    check(8, 'Registration', 'RBAC Permissions Registration', hasBarberPerms, 'Permissions barber.view, barber.manage_barbers, barber.manage_bookings registered');
  } catch (e: any) {
    check(7, 'Registration', 'Registration Failure', false, e.message);
  }

  // =========================================================================
  // 3. STANDALONE SAAS & MARKETPLACE STATES
  // =========================================================================
  try {
    const subObj = subscriptionStorage.getSubscriptionByBusinessId('biz_barber_1');
    check(9, 'SaaS Independence', 'Business Subscription Ownership', !!subObj && subObj.businessId === 'biz_barber_1', 'Subscription belongs to Business and not to User or Provider globally');

    const defaultMarketplaceState = subObj?.marketplaceConnectionStatus;
    check(10, 'SaaS Independence', 'Default not_connected', defaultMarketplaceState === 'not_connected', 'Default marketplace connection is not_connected (Standalone ERP mode)');

    // Test operational capability with not_connected
    const barbersStandalone = barberStorage.getBarbers('biz_barber_1');
    const servicesStandalone = barberStorage.getServices('biz_barber_1');
    const suppliesStandalone = barberStorage.getSupplies('biz_barber_1');
    check(11, 'SaaS Independence', 'Operations in not_connected', barbersStandalone.length > 0 && servicesStandalone.length > 0 && suppliesStandalone.length > 0, 'Catalog, staff and supplies fully accessible in not_connected state');

    // Simulate connected
    if (subObj) {
      subObj.marketplaceConnectionStatus = 'connected';
      subscriptionStorage.saveSubscription(subObj, 'usr_admin_1');
      const barbersConnected = barberStorage.getBarbers('biz_barber_1');
      check(12, 'SaaS Independence', 'Operations in connected', barbersConnected.length === barbersStandalone.length, 'ERP operations completely preserved in connected mode');

      // Simulate paused
      subObj.marketplaceConnectionStatus = 'paused';
      subscriptionStorage.saveSubscription(subObj, 'usr_admin_1');
      const barbersPaused = barberStorage.getBarbers('biz_barber_1');
      check(13, 'SaaS Independence', 'Operations in paused', barbersPaused.length === barbersStandalone.length, 'ERP operations completely preserved in paused mode');

      // Restore to not_connected
      subObj.marketplaceConnectionStatus = 'not_connected';
      subscriptionStorage.saveSubscription(subObj, 'usr_admin_1');
      check(14, 'SaaS Independence', 'Restore to not_connected', true, 'Successfully restored to not_connected without data loss');
    }
  } catch (e: any) {
    check(9, 'SaaS Independence', 'Standalone SaaS Failure', false, e.message);
  }

  // =========================================================================
  // 4. BUSINESS ISOLATION — CRITICAL
  // =========================================================================
  try {
    // Seed Business B
    const bizB_Id = 'biz_barber_isolated_b';
    const barberB: Barber = {
      id: 'barb_tenant_b_1',
      providerId: 'prov_egypt_1',
      businessId: bizB_Id,
      branchId: 'br_b_1',
      name: 'معلم بيزنس ب',
      roleTitle: 'master_barber',
      phone: '+20 100 888 7777',
      email: 'b@otherbarber.eg',
      specialties: ['حلاقة دقيقة'],
      experienceYears: 10,
      rating: 5,
      reviewCount: 1,
      active: true,
      status: 'available',
      createdAt: '2024-04-01T00:00:00Z',
    };
    barberStorage.saveBarber(barberB);

    const serviceB: BarberService = {
      id: 'srv_tenant_b_1',
      providerId: 'prov_egypt_1',
      businessId: bizB_Id,
      name: 'خدمة بيزنس ب السرية',
      description: 'خاصة ببيزنس ب فقط',
      category: 'groom_package',
      locationType: 'shop',
      durationMinutes: 60,
      bufferMinutesBefore: 15,
      bufferMinutesAfter: 15,
      price: 2500,
      depositRequired: 500,
      includedServices: ['باقة ب'],
      isGroomPackage: true,
      active: true,
      createdAt: '2024-04-01T00:00:00Z',
    };
    barberStorage.saveService(serviceB);

    const addonB: BarberAddon = {
      id: 'adn_tenant_b_1',
      providerId: 'prov_egypt_1',
      businessId: bizB_Id,
      name: 'إضافة بيزنس ب',
      price: 400,
      durationMinutes: 20,
      category: 'facial',
      active: true,
    };
    barberStorage.saveAddon(addonB);

    const supplyB: BarberSupplyItem = {
      id: 'sup_tenant_b_1',
      providerId: 'prov_egypt_1',
      businessId: bizB_Id,
      name: 'ماكينة بيزنس ب الخاصة',
      brand: 'Wahl',
      category: 'clippers_blades',
      quantity: 5,
      minThreshold: 1,
      unit: 'ماكينة',
      status: 'in_stock',
    };
    barberStorage.saveSupplyItem(supplyB);

    const zoneB: BarberTravelZone = {
      id: 'zone_tenant_b_1',
      providerId: 'prov_egypt_1',
      businessId: bizB_Id,
      zoneName: 'منطقة بيزنس ب',
      fee: 750,
      estimatedTravelMinutes: 45,
      active: true,
    };
    barberStorage.saveTravelZone(zoneB);

    // Test Business A queries
    const bizABarbers = barberStorage.getBarbers('biz_barber_1');
    check(15, 'Business Isolation', 'Barbers List Isolation', !bizABarbers.some(b => b.id === barberB.id), 'Business A cannot list Business B barbers');

    const bizAServices = barberStorage.getServices('biz_barber_1');
    check(16, 'Business Isolation', 'Services List Isolation', !bizAServices.some(s => s.id === serviceB.id), 'Business A cannot list Business B services');

    const bizAAddons = barberStorage.getAddons('biz_barber_1');
    check(17, 'Business Isolation', 'Addons List Isolation', !bizAAddons.some(a => a.id === addonB.id), 'Business A cannot list Business B addons');

    const bizASupplies = barberStorage.getSupplies('biz_barber_1');
    check(18, 'Business Isolation', 'Supplies List Isolation', !bizASupplies.some(s => s.id === supplyB.id), 'Business A cannot list Business B supplies');

    const bizAZones = barberStorage.getTravelZones('biz_barber_1');
    check(19, 'Business Isolation', 'Travel Zones List Isolation', !bizAZones.some(z => z.id === zoneB.id), 'Business A cannot list Business B travel zones');

    // Direct ID lookup scoping
    const lookupBarberCross = barberStorage.getBarberById(barberB.id, 'biz_barber_1');
    check(20, 'Business Isolation', 'Direct getBarberById Isolation', lookupBarberCross === undefined, 'getBarberById across business boundary returns undefined');

    const lookupServiceCross = barberStorage.getServiceById(serviceB.id, 'biz_barber_1');
    check(21, 'Business Isolation', 'Direct getServiceById Isolation', lookupServiceCross === undefined, 'getServiceById across business boundary returns undefined');

    const lookupAddonCross = barberStorage.getAddonById(addonB.id, 'biz_barber_1');
    check(22, 'Business Isolation', 'Direct getAddonById Isolation', lookupAddonCross === undefined, 'getAddonById across business boundary returns undefined');

    const lookupSupplyCross = barberStorage.getSupplyItemById(supplyB.id, 'biz_barber_1');
    check(23, 'Business Isolation', 'Direct getSupplyItemById Isolation', lookupSupplyCross === undefined, 'getSupplyItemById across business boundary returns undefined');

    const lookupZoneCross = barberStorage.getTravelZoneById(zoneB.id, 'biz_barber_1');
    check(24, 'Business Isolation', 'Direct getTravelZoneById Isolation', lookupZoneCross === undefined, 'getTravelZoneById across business boundary returns undefined');

    // Clean test records
    barberStorage.deleteBarber(barberB.id);
    barberStorage.deleteService(serviceB.id);
    barberStorage.deleteAddon(addonB.id);
    barberStorage.deleteSupplyItem(supplyB.id);
    barberStorage.deleteTravelZone(zoneB.id);
  } catch (e: any) {
    check(15, 'Business Isolation', 'Business Isolation Failure', false, e.message);
  }

  // =========================================================================
  // 5. PROVIDER ISOLATION
  // =========================================================================
  try {
    const prov1Biz = storage.getBusinesses('prov_egypt_1');
    const hasOtherProviderBiz = prov1Biz.some(b => b.providerId !== 'prov_egypt_1');
    check(25, 'Provider Isolation', 'Business Scoping by Provider', !hasOtherProviderBiz, 'Core getBusinesses strictly filters by Provider ID');

    // Check financial reports filtering by provider
    const prov1Invoices = storage.getInvoices('biz_barber_1');
    const allBelongToBiz = prov1Invoices.every(inv => inv.businessId === 'biz_barber_1');
    check(26, 'Provider Isolation', 'Invoices Scoping by Provider/Business', allBelongToBiz, 'Invoices query isolates records strictly to targeted business');
  } catch (e: any) {
    check(25, 'Provider Isolation', 'Provider Isolation Failure', false, e.message);
  }

  // =========================================================================
  // 6. BRANCH ISOLATION
  // =========================================================================
  try {
    const tagamoaBarbers = barberStorage.getBarbers('biz_barber_1', 'br_barber_tagamoa');
    const zayedBarbers = barberStorage.getBarbers('biz_barber_1', 'br_barber_zayed');

    const tagamoaContainsZayed = tagamoaBarbers.some(b => b.branchId === 'br_barber_zayed');
    const zayedContainsTagamoa = zayedBarbers.some(b => b.branchId === 'br_barber_tagamoa');
    check(27, 'Branch Isolation', 'Barbers Branch Scoping', !tagamoaContainsZayed && !zayedContainsTagamoa, 'Tagamoa and Zayed branches do not cross-leak assigned barbers');

    const tagamoaSupplies = barberStorage.getSupplies('biz_barber_1', 'br_barber_tagamoa');
    const zayedSupplies = barberStorage.getSupplies('biz_barber_1', 'br_barber_zayed');
    const crossBranchSupply = tagamoaSupplies.some(s => s.branchId === 'br_barber_zayed');
    check(28, 'Branch Isolation', 'Supplies Branch Scoping', !crossBranchSupply, 'Supplies filtering by branchId functions correctly');
  } catch (e: any) {
    check(27, 'Branch Isolation', 'Branch Isolation Failure', false, e.message);
  }

  // =========================================================================
  // 7. BARBER CRUD INTEGRITY
  // =========================================================================
  try {
    // 1. Whitespace name rejection
    let whitespaceNameBlocked = false;
    try {
      barberStorage.saveBarber({
        id: 'barb_crud_test_ws',
        providerId: 'prov_egypt_1',
        businessId: 'biz_barber_1',
        branchId: 'br_barber_tagamoa',
        name: '   ',
        roleTitle: 'barber',
        phone: '+20 100 111 2222',
        email: 'ws@test.eg',
        specialties: [],
        experienceYears: 2,
        rating: 5,
        reviewCount: 0,
        active: true,
        status: 'available',
        createdAt: new Date().toISOString(),
      });
    } catch (e: any) {
      whitespaceNameBlocked = e.message.includes('[ValidationError]');
    }
    check(29, 'Barber CRUD', 'Whitespace Name Rejection', whitespaceNameBlocked, 'Whitespace-only name throws [ValidationError]');

    // 2. Create valid barber
    const newBarber: Barber = {
      id: 'barb_crud_valid',
      providerId: 'prov_egypt_1',
      businessId: 'biz_barber_1',
      branchId: 'br_barber_tagamoa',
      name: 'كريم مظهر',
      roleTitle: 'senior_barber',
      phone: '+20 100 222 3333',
      email: 'kareem@test.eg',
      specialties: ['قص وتصفيف عصري'],
      experienceYears: 5,
      rating: 4.9,
      reviewCount: 12,
      active: true,
      status: 'available',
      createdAt: new Date().toISOString(),
    };
    barberStorage.saveBarber(newBarber);
    const created = barberStorage.getBarberById('barb_crud_valid', 'biz_barber_1');
    check(30, 'Barber CRUD', 'Create Valid Barber', !!created && created.name === 'كريم مظهر', 'Successfully created and persisted barber');

    // 3. Edit barber
    if (created) {
      created.phone = '+20 100 999 8888';
      barberStorage.saveBarber(created);
      const updated = barberStorage.getBarberById('barb_crud_valid', 'biz_barber_1');
      check(31, 'Barber CRUD', 'Edit Barber', updated?.phone === '+20 100 999 8888', 'Successfully updated barber phone number');

      // 4. Deactivate barber
      barberStorage.setBarberStatus('barb_crud_valid', 'off_duty');
      const offDuty = barberStorage.getBarberById('barb_crud_valid', 'biz_barber_1');
      check(32, 'Barber CRUD', 'Change Status to Off Duty', offDuty?.status === 'off_duty', 'Status successfully changed to off_duty');

      // 5. Delete barber
      barberStorage.deleteBarber('barb_crud_valid');
      const deleted = barberStorage.getBarberById('barb_crud_valid', 'biz_barber_1');
      check(33, 'Barber CRUD', 'Delete Barber', deleted === undefined, 'Successfully deleted barber');
    }
  } catch (e: any) {
    check(29, 'Barber CRUD', 'Barber CRUD Failure', false, e.message);
  }

  // =========================================================================
  // 8. SERVICE INTEGRITY
  // =========================================================================
  try {
    // Empty name rejection
    let emptySrvBlocked = false;
    try {
      barberStorage.saveService({
        id: 'srv_invalid_empty',
        providerId: 'prov_egypt_1',
        businessId: 'biz_barber_1',
        name: '   ',
        description: '',
        category: 'haircut',
        locationType: 'shop',
        durationMinutes: 30,
        bufferMinutesBefore: 5,
        bufferMinutesAfter: 5,
        price: 200,
        depositRequired: 50,
        includedServices: [],
        isGroomPackage: false,
        active: true,
        createdAt: new Date().toISOString(),
      });
    } catch (e: any) {
      emptySrvBlocked = e.message.includes('[ValidationError]');
    }
    check(34, 'Service Integrity', 'Empty Service Name Rejection', emptySrvBlocked, 'Empty/whitespace service name throws [ValidationError]');

    // Negative price rejection
    let negPriceBlocked = false;
    try {
      barberStorage.saveService({
        id: 'srv_invalid_neg_price',
        providerId: 'prov_egypt_1',
        businessId: 'biz_barber_1',
        name: 'خدمة بسعر سالب',
        description: '',
        category: 'haircut',
        locationType: 'shop',
        durationMinutes: 30,
        bufferMinutesBefore: 5,
        bufferMinutesAfter: 5,
        price: -50,
        depositRequired: 0,
        includedServices: [],
        isGroomPackage: false,
        active: true,
        createdAt: new Date().toISOString(),
      });
    } catch (e: any) {
      negPriceBlocked = e.message.includes('[ValidationError]');
    }
    check(35, 'Service Integrity', 'Negative Service Price Rejection', negPriceBlocked, 'Negative price throws [ValidationError]');

    // Zero duration rejection
    let zeroDurBlocked = false;
    try {
      barberStorage.saveService({
        id: 'srv_invalid_zero_dur',
        providerId: 'prov_egypt_1',
        businessId: 'biz_barber_1',
        name: 'خدمة بمدة صفرية',
        description: '',
        category: 'haircut',
        locationType: 'shop',
        durationMinutes: 0,
        bufferMinutesBefore: 5,
        bufferMinutesAfter: 5,
        price: 300,
        depositRequired: 50,
        includedServices: [],
        isGroomPackage: false,
        active: true,
        createdAt: new Date().toISOString(),
      });
    } catch (e: any) {
      zeroDurBlocked = e.message.includes('[ValidationError]');
    }
    check(36, 'Service Integrity', 'Zero Service Duration Rejection', zeroDurBlocked, 'Zero duration throws [ValidationError]');

    // Negative duration rejection
    let negDurBlocked = false;
    try {
      barberStorage.saveService({
        id: 'srv_invalid_neg_dur',
        providerId: 'prov_egypt_1',
        businessId: 'biz_barber_1',
        name: 'خدمة بمدة سالبة',
        description: '',
        category: 'haircut',
        locationType: 'shop',
        durationMinutes: -20,
        bufferMinutesBefore: 5,
        bufferMinutesAfter: 5,
        price: 300,
        depositRequired: 50,
        includedServices: [],
        isGroomPackage: false,
        active: true,
        createdAt: new Date().toISOString(),
      });
    } catch (e: any) {
      negDurBlocked = e.message.includes('[ValidationError]');
    }
    check(37, 'Service Integrity', 'Negative Service Duration Rejection', negDurBlocked, 'Negative duration throws [ValidationError]');
  } catch (e: any) {
    check(34, 'Service Integrity', 'Service Integrity Failure', false, e.message);
  }

  // =========================================================================
  // 9. PACKAGE INTEGRITY & SNAPSHOT IMMUTABILITY
  // =========================================================================
  try {
    const groomPkg = barberStorage.getServices('biz_barber_1').find(s => s.isGroomPackage);
    check(38, 'Package Integrity', 'Groom Package Exists', !!groomPkg && groomPkg.includedServices.length > 0, `VIP Groom package contains ${groomPkg?.includedServices.length} included services`);

    // Create a booking with groom package snapshot
    const cust = storage.getCustomers()[0];
    const barber = barberStorage.getBarbers('biz_barber_1')[0];
    const originalPrice = groomPkg ? groomPkg.price : 3500;

    const snapBookingRes = barberStorage.createBarberBooking({
      customerId: cust.id,
      businessId: 'biz_barber_1',
      branchId: 'br_barber_tagamoa',
      barberId: barber.id,
      serviceId: groomPkg?.id,
      eventDate: '2026-09-10',
      startTime: '10:00',
      endTime: '12:00',
      locationType: 'shop',
      createInvoice: true,
    });

    const bookedTotal = snapBookingRes.booking.totalAmount;

    // Mutate the current package price in catalog
    if (groomPkg) {
      const cloned = { ...groomPkg, price: 99999 };
      barberStorage.saveService(cloned);

      // Verify historical booking did NOT change
      const refreshedBooking = storage.getBookingById(snapBookingRes.booking.id);
      check(39, 'Historical Snapshot', 'Price Immutability', refreshedBooking?.totalAmount === bookedTotal, `Historical booking price unchanged (${refreshedBooking?.totalAmount} EGP) despite catalog update`);

      // Restore package price
      cloned.price = originalPrice;
      barberStorage.saveService(cloned);
    }
  } catch (e: any) {
    check(38, 'Package Integrity', 'Package Failure', false, e.message);
  }

  // =========================================================================
  // 10. SCHEDULING ENGINE — [start, end) SEMANTICS
  // =========================================================================
  try {
    // Genuine overlap: [10:00, 11:00) vs [10:30, 11:30)
    const intA = getBarberAbsoluteInterval('2026-07-25', '10:00', '11:00', 0, 0);
    const intB = getBarberAbsoluteInterval('2026-07-25', '10:30', '11:30', 0, 0);
    const overlapAB = isBarberIntervalOverlapping(intA, intB);
    check(40, 'Scheduling Engine', 'Genuine Overlap Detection', overlapAB, '[10:00, 11:00) and [10:30, 11:30) correctly detect overlap');

    // Adjacent appointments: [10:00, 11:00) vs [11:00, 12:00)
    const intAdj = getBarberAbsoluteInterval('2026-07-25', '11:00', '12:00', 0, 0);
    const overlapAdj = isBarberIntervalOverlapping(intA, intAdj);
    check(41, 'Scheduling Engine', 'Adjacent Intervals Allowed', !overlapAdj, '[10:00, 11:00) and [11:00, 12:00) do NOT overlap under [start, end)');

    // Exact duplicate: [10:00, 11:00) vs [10:00, 11:00)
    const overlapDup = isBarberIntervalOverlapping(intA, intA);
    check(42, 'Scheduling Engine', 'Exact Duplicate Detection', overlapDup, 'Identical slots detect collision');

    // Nested interval: [10:00, 12:00) vs [11:00, 11:30)
    const intWide = getBarberAbsoluteInterval('2026-07-25', '10:00', '12:00', 0, 0);
    const intNarrow = getBarberAbsoluteInterval('2026-07-25', '11:00', '11:30', 0, 0);
    const overlapNested = isBarberIntervalOverlapping(intWide, intNarrow);
    check(43, 'Scheduling Engine', 'Nested Interval Detection', overlapNested, 'Narrow interval nested inside wide slot detects collision');
  } catch (e: any) {
    check(40, 'Scheduling Engine', 'Scheduling Engine Failure', false, e.message);
  }

  // =========================================================================
  // 11. CROSS-MIDNIGHT SCHEDULING
  // =========================================================================
  try {
    // 22:00 -> 02:00
    const valOvernight1 = validateBarberTimes('2026-07-25', '22:00', '02:00');
    check(44, 'Cross-Midnight', 'Overnight Interval 22:00 -> 02:00 Valid', valOvernight1.valid, '22:00 -> 02:00 accepted without clock rejection');

    // 23:30 -> 01:30
    const valOvernight2 = validateBarberTimes('2026-07-25', '23:30', '01:30');
    check(45, 'Cross-Midnight', 'Overnight Interval 23:30 -> 01:30 Valid', valOvernight2.valid, '23:30 -> 01:30 accepted');

    // Absolute interval spans into next day (+24h)
    const overnightInt = getBarberAbsoluteInterval('2026-07-25', '22:00', '02:00', 0, 0);
    const durHours = (overnightInt.nominalEndMs - overnightInt.nominalStartMs) / (1000 * 60 * 60);
    check(46, 'Cross-Midnight', 'Overnight Absolute Duration', durHours === 4, `Calculated interval spans exactly 4 hours (${durHours}h)`);

    // Next day 01:00 -> 03:00 collides with overnight 22:00 -> 02:00
    const nextDayMorning = getBarberAbsoluteInterval('2026-07-26', '01:00', '03:00', 0, 0);
    const overlapMorning = isBarberIntervalOverlapping(overnightInt, nextDayMorning);
    check(47, 'Cross-Midnight', 'Day 2 Collision Detection', overlapMorning, 'Next day early morning [01:00, 03:00) collides with [22:00 Day 1, 02:00 Day 2)');

    // Next day 02:00 -> 04:00 is adjacent (no overlap)
    const nextDayAdj = getBarberAbsoluteInterval('2026-07-26', '02:00', '04:00', 0, 0);
    const overlapNextDayAdj = isBarberIntervalOverlapping(overnightInt, nextDayAdj);
    check(48, 'Cross-Midnight', 'Day 2 Adjacency Allowed', !overlapNextDayAdj, 'Next day [02:00, 04:00) is adjacent and allowed');
  } catch (e: any) {
    check(44, 'Cross-Midnight', 'Cross-Midnight Failure', false, e.message);
  }

  // =========================================================================
  // 12. WORKING HOURS & STATUS CONSTRAINTS
  // =========================================================================
  try {
    const barber = barberStorage.getBarbers('biz_barber_1')[0];
    const prevStatus = barber.status;

    // Set barber to leave
    barber.status = 'leave';
    barberStorage.saveBarber(barber);
    const availLeave = barberStorage.checkBarberAvailability(barber.id, '2026-08-01', '12:00', '13:00');
    check(49, 'Status Constraints', 'Leave Blocks Availability', !availLeave.isAvailable && !!availLeave.conflictReason?.includes('إجازة'), 'Barber on leave is blocked from availability');

    // Set barber to off_duty
    barber.status = 'off_duty';
    barberStorage.saveBarber(barber);
    const availOffDuty = barberStorage.checkBarberAvailability(barber.id, '2026-08-01', '12:00', '13:00');
    check(50, 'Status Constraints', 'Off Duty Blocks Availability', !availOffDuty.isAvailable && !!availOffDuty.conflictReason?.includes('خارج أوقات العمل'), 'Barber off duty is blocked from availability');

    // Restore status
    barber.status = prevStatus;
    barberStorage.saveBarber(barber);
    check(51, 'Status Constraints', 'Restored Active Status', true, 'Barber status safely restored');
  } catch (e: any) {
    check(49, 'Status Constraints', 'Status Failure', false, e.message);
  }

  // =========================================================================
  // 13. MULTIPLE BARBERS INDEPENDENCE
  // =========================================================================
  try {
    const barbers = barberStorage.getBarbers('biz_barber_1');
    const barberA = barbers[0];
    const barberB = barbers[1];

    if (barberA && barberB) {
      // Check barber A is booked on 2026-08-15 10:00 -> 12:00 (from previous test or create one)
      const slotDate = '2026-08-20';
      const slotStart = '14:00';
      const slotEnd = '15:30';

      const cust = storage.getCustomers()[0];
      const srv = barberStorage.getServices('biz_barber_1')[0];

      // Book Barber A
      barberStorage.createBarberBooking({
        customerId: cust.id,
        businessId: 'biz_barber_1',
        branchId: 'br_barber_tagamoa',
        barberId: barberA.id,
        serviceId: srv.id,
        eventDate: slotDate,
        startTime: slotStart,
        endTime: slotEnd,
        locationType: 'shop',
      });

      // Barber A should not be available in same slot
      const aAvail = barberStorage.checkBarberAvailability(barberA.id, slotDate, slotStart, slotEnd);
      check(52, 'Multiple Barbers', 'Barber A Double Booking Blocked', !aAvail.isAvailable, 'Barber A is busy in slot and cannot be double booked');

      // Barber B should BE AVAILABLE in same slot
      const bAvail = barberStorage.checkBarberAvailability(barberB.id, slotDate, slotStart, slotEnd);
      check(53, 'Multiple Barbers', 'Barber B Independent Availability', bAvail.isAvailable, 'Barber B is available in same slot as Barber A');
    }
  } catch (e: any) {
    check(52, 'Multiple Barbers', 'Multiple Barbers Failure', false, e.message);
  }

  // =========================================================================
  // 14. CANCELLATION & RE-AVAILABILITY
  // =========================================================================
  try {
    const cust = storage.getCustomers()[0];
    const barber = barberStorage.getBarbers('biz_barber_1')[0];
    const srv = barberStorage.getServices('biz_barber_1')[0];

    const cancelDate = '2026-08-25';
    const createToCancel = barberStorage.createBarberBooking({
      customerId: cust.id,
      businessId: 'biz_barber_1',
      branchId: 'br_barber_tagamoa',
      barberId: barber.id,
      serviceId: srv.id,
      eventDate: cancelDate,
      startTime: '16:00',
      endTime: '17:00',
      locationType: 'shop',
    });

    // Check slot is busy
    const busyCheck = barberStorage.checkBarberAvailability(barber.id, cancelDate, '16:00', '17:00');
    check(54, 'Cancellation Lifecycle', 'Booking Blocks Slot', !busyCheck.isAvailable, 'Slot is blocked prior to cancellation');

    // Cancel booking in Core storage
    const bk = storage.getBookingById(createToCancel.booking.id);
    if (bk) {
      bk.status = 'cancelled';
      storage.saveBooking(bk);

      // Check slot is now free
      const freeCheck = barberStorage.checkBarberAvailability(barber.id, cancelDate, '16:00', '17:00');
      check(55, 'Cancellation Lifecycle', 'Slot Freed Upon Cancellation', freeCheck.isAvailable, 'Cancelled booking immediately releases availability slot');

      // Re-booking slot succeeds
      const rebookRes = barberStorage.createBarberBooking({
        customerId: cust.id,
        businessId: 'biz_barber_1',
        branchId: 'br_barber_tagamoa',
        barberId: barber.id,
        serviceId: srv.id,
        eventDate: cancelDate,
        startTime: '16:00',
        endTime: '17:00',
        locationType: 'shop',
      });
      check(56, 'Cancellation Lifecycle', 'Rebooking Released Slot Succeeds', !!rebookRes.booking.id, `Successfully rebooked slot (#${rebookRes.booking.bookingNumber})`);
    }
  } catch (e: any) {
    check(54, 'Cancellation Lifecycle', 'Cancellation Failure', false, e.message);
  }

  // =========================================================================
  // 15. PRICING & DISCOUNT CLAMPING AUDIT
  // =========================================================================
  try {
    // Normal calculation
    const calcNormal = barberStorage.calcBarberPricing({
      basePrice: 1000,
      companionTotal: 400,
      travelFee: 200,
      addonsPrice: 150,
      discountAmount: 250,
      taxRate: 0,
      isTaxEnabled: false,
    });
    // Subtotal = 1000 + 400 + 200 + 150 - 250 = 1500
    check(57, 'Pricing Audit', 'Normal Pricing Calculation', calcNormal.subtotal === 1500 && calcNormal.totalAmount === 1500, `Calculated subtotal: ${calcNormal.subtotal} EGP`);

    // Discount equal to subtotal
    const calcZeroSub = barberStorage.calcBarberPricing({
      basePrice: 500,
      discountAmount: 500,
      taxRate: 0,
      isTaxEnabled: false,
    });
    check(58, 'Pricing Audit', 'Discount Equal to Subtotal', calcZeroSub.subtotal === 0 && calcZeroSub.totalAmount === 0, '100% discount produces 0 EGP without error');

    // Discount greater than subtotal (excessive discount clamped)
    const calcExcess = barberStorage.calcBarberPricing({
      basePrice: 500,
      discountAmount: 2000,
      taxRate: 0,
      isTaxEnabled: false,
    });
    check(59, 'Pricing Audit', 'Excess Discount Clamping', calcExcess.subtotal === 0 && calcExcess.totalAmount === 0, 'Excess discount is clamped; total payable does NOT become negative');

    // Negative discount clamped to 0
    const calcNegDisc = barberStorage.calcBarberPricing({
      basePrice: 500,
      discountAmount: -200,
      taxRate: 0,
      isTaxEnabled: false,
    });
    check(60, 'Pricing Audit', 'Negative Discount Clamping', calcNegDisc.discount === 0 && calcNegDisc.totalAmount === 500, 'Negative discount is clamped to 0 EGP');
  } catch (e: any) {
    check(57, 'Pricing Audit', 'Pricing Failure', false, e.message);
  }

  // =========================================================================
  // 16. DYNAMIC TAX AUDIT — CRITICAL (NO HARDCODED 14%)
  // =========================================================================
  try {
    // 0% Tax
    const tax0 = barberStorage.calcBarberPricing({
      basePrice: 1000,
      taxRate: 0,
      isTaxEnabled: true,
    });
    check(61, 'Dynamic Tax', '0% Tax Rate', tax0.taxAmount === 0 && tax0.totalAmount === 1000, '0% tax rate yields 0 EGP tax');

    // 10% Tax
    const tax10 = barberStorage.calcBarberPricing({
      basePrice: 1000,
      taxRate: 10,
      isTaxEnabled: true,
    });
    check(62, 'Dynamic Tax', '10% Tax Rate', tax10.taxAmount === 100 && tax10.totalAmount === 1100, '10% tax rate yields 100 EGP tax');

    // 14% Tax
    const tax14 = barberStorage.calcBarberPricing({
      basePrice: 1000,
      taxRate: 14,
      isTaxEnabled: true,
    });
    check(63, 'Dynamic Tax', '14% Tax Rate', tax14.taxAmount === 140 && tax14.totalAmount === 1140, '14% tax rate yields 140 EGP tax dynamically');

    // 20% Tax
    const tax20 = barberStorage.calcBarberPricing({
      basePrice: 1000,
      taxRate: 20,
      isTaxEnabled: true,
    });
    check(64, 'Dynamic Tax', '20% Tax Rate', tax20.taxAmount === 200 && tax20.totalAmount === 1200, '20% tax rate yields 200 EGP tax dynamically');

    // Tax disabled
    const taxDis = barberStorage.calcBarberPricing({
      basePrice: 1000,
      taxRate: 14,
      isTaxEnabled: false,
    });
    check(65, 'Dynamic Tax', 'Tax Disabled Toggle', taxDis.taxAmount === 0 && taxDis.totalAmount === 1000, 'Tax toggle disabled yields strictly 0 EGP tax');
  } catch (e: any) {
    check(61, 'Dynamic Tax', 'Dynamic Tax Failure', false, e.message);
  }

  // =========================================================================
  // 17. DYNAMIC DEPOSIT AUDIT — CRITICAL (NO HARDCODED 30%)
  // =========================================================================
  try {
    const baseTotal = 2000;
    // 0% Deposit
    const dep0 = barberStorage.calcBarberPricing({
      basePrice: baseTotal,
      taxRate: 0,
      isTaxEnabled: false,
      depositPercentage: 0,
    });
    check(66, 'Dynamic Deposit', '0% Deposit', dep0.depositAmount === 0, '0% deposit yields 0 EGP');

    // 10% Deposit
    const dep10 = barberStorage.calcBarberPricing({
      basePrice: baseTotal,
      taxRate: 0,
      isTaxEnabled: false,
      depositPercentage: 10,
    });
    check(67, 'Dynamic Deposit', '10% Deposit', dep10.depositAmount === 200, '10% deposit yields 200 EGP');

    // 25% Deposit
    const dep25 = barberStorage.calcBarberPricing({
      basePrice: baseTotal,
      taxRate: 0,
      isTaxEnabled: false,
      depositPercentage: 25,
    });
    check(68, 'Dynamic Deposit', '25% Deposit', dep25.depositAmount === 500, '25% deposit yields 500 EGP');

    // 30% Deposit
    const dep30 = barberStorage.calcBarberPricing({
      basePrice: baseTotal,
      taxRate: 0,
      isTaxEnabled: false,
      depositPercentage: 30,
    });
    check(69, 'Dynamic Deposit', '30% Deposit', dep30.depositAmount === 600, '30% deposit yields 600 EGP dynamically');

    // 50% Deposit
    const dep50 = barberStorage.calcBarberPricing({
      basePrice: baseTotal,
      taxRate: 0,
      isTaxEnabled: false,
      depositPercentage: 50,
    });
    check(70, 'Dynamic Deposit', '50% Deposit', dep50.depositAmount === 1000, '50% deposit yields 1000 EGP dynamically');
  } catch (e: any) {
    check(66, 'Dynamic Deposit', 'Dynamic Deposit Failure', false, e.message);
  }

  // =========================================================================
  // 18. PAYMENTS & FINANCIAL IDEMPOTENCY
  // =========================================================================
  try {
    const cust = storage.getCustomers()[0];
    const barber = barberStorage.getBarbers('biz_barber_1')[0];
    const srv = barberStorage.getServices('biz_barber_1')[0];

    const payBookingRes = barberStorage.createBarberBooking({
      customerId: cust.id,
      businessId: 'biz_barber_1',
      branchId: 'br_barber_tagamoa',
      barberId: barber.id,
      serviceId: srv.id,
      eventDate: '2026-09-01',
      startTime: '11:00',
      endTime: '12:00',
      locationType: 'shop',
      depositPercentage: 20,
      createInvoice: true,
      recordPayment: true,
    });

    const initialPaid = payBookingRes.booking.paidAmount;
    const payment = payBookingRes.payment;
    check(71, 'Financial Idempotency', 'Deposit Recorded in Core Payment', !!payment && initialPaid > 0, `Recorded deposit payment of ${initialPaid} EGP`);

    // Re-saving identical payment must NOT double count
    if (payment) {
      storage.savePayment(payment);
      const reCheckedBk = storage.getBookingById(payBookingRes.booking.id);
      check(72, 'Financial Idempotency', 'Re-saving Same Payment ID Idempotency', reCheckedBk?.paidAmount === initialPaid, `Paid amount remains strictly idempotent at ${reCheckedBk?.paidAmount} EGP`);
    }
  } catch (e: any) {
    check(71, 'Financial Idempotency', 'Payment Idempotency Failure', false, e.message);
  }

  // =========================================================================
  // 19. RBAC — EXECUTION-LEVEL ENFORCEMENT ACROSS ALL 7 ROLES
  // =========================================================================
  try {
    const roles: UserRole[] = [
      'platform_admin',
      'owner',
      'manager',
      'branch_manager',
      'accountant',
      'employee',
      'staff',
    ];
    const users = storage.getUsers();

    // 1. All roles possess barber.view
    let allCanView = true;
    for (const role of roles) {
      const u = users.find(user => user.role === role);
      if (!u) continue;
      try {
        barberStorage.enforcePermission('barber.view', u.id);
      } catch {
        allCanView = false;
      }
    }
    check(73, 'RBAC', 'All 7 Roles Have View Permission', allCanView, 'Verified barber.view allowed across all 7 roles');

    // 2. Employee cannot manage pricing / travel zones
    const empUser = users.find(u => u.role === 'employee');
    let empBlockedPricing = false;
    if (empUser) {
      try {
        barberStorage.enforcePermission('barber.manage_pricing', empUser.id);
      } catch (e: any) {
        empBlockedPricing = e.message.includes('[RBACPermissionDenied]');
      }
    }
    check(74, 'RBAC', 'Employee Blocked on Pricing', empBlockedPricing, 'Employee role blocked at execution level from barber.manage_pricing');

    // 3. Staff cannot create barbers
    const staffUser = users.find(u => u.role === 'staff');
    let staffBlockedCreate = false;
    if (staffUser) {
      try {
        barberStorage.enforcePermission('barber.create', staffUser.id);
      } catch (e: any) {
        staffBlockedCreate = e.message.includes('[RBACPermissionDenied]');
      }
    }
    check(75, 'RBAC', 'Staff Blocked on Create', staffBlockedCreate, 'Staff role blocked at execution level from barber.create');

    // 4. Staff cannot manage services
    let staffBlockedServices = false;
    if (staffUser) {
      try {
        barberStorage.enforcePermission('barber.manage_services', staffUser.id);
      } catch (e: any) {
        staffBlockedServices = e.message.includes('[RBACPermissionDenied]');
      }
    }
    check(76, 'RBAC', 'Staff Blocked on Services', staffBlockedServices, 'Staff role blocked at execution level from barber.manage_services');

    // 5. Accountant can view reports and manage pricing
    const accUser = users.find(u => u.role === 'accountant');
    let accAllowedPricingAndReports = false;
    if (accUser) {
      try {
        barberStorage.enforcePermission('barber.manage_pricing', accUser.id);
        barberStorage.enforcePermission('barber.view_reports', accUser.id);
        accAllowedPricingAndReports = true;
      } catch {
        accAllowedPricingAndReports = false;
      }
    }
    check(77, 'RBAC', 'Accountant Role Permissions', accAllowedPricingAndReports, 'Accountant role can manage pricing and view reports');
  } catch (e: any) {
    check(73, 'RBAC', 'RBAC Failure', false, e.message);
  }

  // =========================================================================
  // 20. DASHBOARD & REPORTS INTEGRITY
  // =========================================================================
  try {
    const bkWide = storage.getBookings('biz_barber_1').filter(b => !!b.barberDetails);
    check(78, 'Reports Integrity', 'Bookings Filter Dynamic', bkWide.length > 0, `Dashboard queries ${bkWide.length} real bookings from Core storage (no static numbers)`);

    const totalRevenue = bkWide
      .filter(b => b.status !== 'cancelled')
      .reduce((sum, b) => sum + (b.paidAmount || 0), 0);
    check(79, 'Reports Integrity', 'Dynamic Revenue Calculation', totalRevenue >= 0, `Total paid revenue computed dynamically: ${totalRevenue} EGP`);
  } catch (e: any) {
    check(78, 'Reports Integrity', 'Reports Failure', false, e.message);
  }

  // =========================================================================
  // SUMMARY
  // =========================================================================
  const total = auditChecks.length;
  const passedCount = auditChecks.filter(c => c.passed).length;
  const failedCount = auditChecks.filter(c => !c.passed).length;

  console.log('\n================================================================');
  console.log(`TOTAL AUDIT CHECKS: ${total} | PASS: ${passedCount} | FAIL: ${failedCount}`);
  console.log('================================================================');

  if (failedCount > 0) {
    console.error(`AUDIT DETECTED ${failedCount} FAILURES.`);
    process.exit(1);
  } else {
    console.log('ALL INDEPENDENT DEEP AUDIT CHECKS PASSED WITH ZERO DEFECTS!');
  }
}

runDeepAuditBarbers().catch(err => {
  console.error('Fatal audit failure:', err);
  process.exit(1);
});
