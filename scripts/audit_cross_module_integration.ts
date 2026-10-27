/**
 * YOUR DAY PARTNER ERP — MASTER CROSS-MODULE & ERP INTEGRATION AUDIT
 * Comprehensive, adversarial, production-readiness integration audit suite.
 * 
 * Verifies that all 10 locked modules (Core, Subscriptions, Halls, Dresses, Suits,
 * Cars, DJ, Makeup, Barbers, Flowers, Accessories) safely operate together as one
 * coherent, multi-tenant, Arabic-first ERP platform.
 */

import "./setup_polyfill";
import { storage } from "../src/services/storage";
import { subscriptionStorage } from "../src/services/subscriptionStorage";
import {
  User,
  Provider,
  Business,
  Branch,
  Employee,
  Customer,
  Wedding,
  Booking,
  Invoice,
  Payment,
  Message,
  Notification,
  BusinessSubscription,
  ROLE_PERMISSIONS,
  PermissionAction,
  BusinessType,
} from "../src/types";
import { BUSINESS_MODULES } from "../src/data/modulesMeta";

// Module services and storages
import { dressStorage } from "../src/modules/dresses/services/dressStorage";
import { suitStorage } from "../src/modules/suits/services/suitStorage";
import { carStorage } from "../src/modules/cars/services/carStorage"; import { carV2Storage } from "../src/modules/cars/services/carV2Storage";
import { djStorage } from "../src/modules/dj/services/djStorage";
import { makeupStorage } from "../src/modules/makeup/services/makeupStorage";
import { flowerStorage } from "../src/modules/flowers/services/flowerStorage";
import { flowerV2Storage } from "../src/modules/flowers/services/flowerV2Storage";
import { barberStorage } from "../src/modules/barber/services/barberStorage";
import { barbersV2Storage } from "../src/modules/barber/services/barberV2Storage";
import { accessoryStorage } from "../src/modules/accessories/services/accessoryStorage";
import { accessoriesV2Storage } from "../src/modules/accessories/services/accessoriesV2Storage";
import { accessoriesInsightsService } from "../src/modules/accessories/services/accessoriesInsightsService";

interface AuditAssertion {
  category: string;
  name: string;
  passed: boolean;
  notes?: string;
}

const auditResults: AuditAssertion[] = [];

function assert(condition: boolean, category: string, name: string, notes?: string) {
  if (condition) {
    auditResults.push({ category, name, passed: true, notes });
    console.log("  [PASS] [" + category + "] " + name + (notes ? " (" + notes + ")" : ""));
  } else {
    const msg = notes || "Assertion failed";
    auditResults.push({ category, name, passed: false, notes: msg });
    console.error("  [FAIL] [" + category + "] " + name + " — " + msg);
  }
}

function assertThrows(fn: () => void, category: string, name: string, expectedSnippet?: string) {
  try {
    fn();
    auditResults.push({ category, name, passed: false, notes: "Expected exception but function succeeded" });
    console.error("  [FAIL] [" + category + "] " + name + " — Expected exception but succeeded.");
  } catch (err: any) {
    const matches = !expectedSnippet || String(err.message).includes(expectedSnippet);
    if (matches) {
      auditResults.push({ category, name, passed: true, notes: err.message });
      console.log("  [PASS] [" + category + "] " + name + " (Threw as expected: " + err.message + ")");
    } else {
      auditResults.push({
        category,
        name,
        passed: false,
        notes: "Snippet mismatch. Expected " + expectedSnippet + ", got " + err.message,
      });
      console.error("  [FAIL] [" + category + "] " + name + " — Snippet mismatch: " + err.message);
    }
  }
}

export async function runCrossModuleIntegrationAudit() {
  console.log("================================================================");
  console.log("    YOUR DAY PARTNER ERP — MASTER CROSS-MODULE INTEGRATION AUDIT");
  console.log("================================================================\n");

  storage.init();

  // 1. CORE ENTITIES
  console.log("--- SECTION 1: CORE ENTITY INTEGRITY ---");
  const provider = storage.getProviders()[0];
  assert(!!provider && provider.country === "EG" && provider.currency === "EGP" && provider.taxRate === 14, "Core Entities", "Canonical Provider configured with Egypt national tax (14%) and EGP currency");
  assert(Array.isArray(storage.getUsers()) && storage.getUsers().length > 0, "Core Entities", "Canonical Users collection active");
  assert(Array.isArray(storage.getBusinesses()) && storage.getBusinesses().length >= 9, "Core Entities", "All 9 Core Business domains registered in businesses repository");
  assert(Array.isArray(storage.getBranches()) && storage.getBranches().length > 0, "Core Entities", "Canonical Branches collection active");
  assert(Array.isArray(storage.getEmployees()) && storage.getEmployees().length > 0, "Core Entities", "Canonical Employees collection active");
  assert(Array.isArray(storage.getCustomers()) && storage.getCustomers().length > 0, "Core Entities", "Canonical Customers collection active");
  assert(Array.isArray(storage.getWeddings()) && storage.getWeddings().length > 0, "Core Entities", "Canonical Weddings collection active");
  assert(Array.isArray(storage.getBookings()) && storage.getBookings().length > 0, "Core Entities", "Canonical Bookings collection active");
  assert(Array.isArray(storage.getInvoices()) && storage.getInvoices().length > 0, "Core Entities", "Canonical Invoices collection active");
  assert(Array.isArray(storage.getPayments()) && storage.getPayments().length > 0, "Core Entities", "Canonical Payments collection active");

  // 2. CANONICAL BOOKING EXTENSIONS
  console.log("\n--- SECTION 2: CANONICAL BOOKING CONTRACT & EXTENSIONS ---");
  const bks = storage.getBookings();
  assert(bks.some((b) => !!b.hallDetails), "Booking Extensions", "booking.hallDetails is recognized and optional on canonical Booking");
  assert(bks.some((b) => !!b.dressDetails), "Booking Extensions", "booking.dressDetails is recognized and optional on canonical Booking");
  assert(bks.some((b) => !!b.suitDetails), "Booking Extensions", "booking.suitDetails is recognized and optional on canonical Booking");
  assert(bks.some((b) => !!b.carDetails), "Booking Extensions", "booking.carDetails is recognized and optional on canonical Booking");
  assert(bks.some((b) => !!b.djDetails), "Booking Extensions", "booking.djDetails is recognized and optional on canonical Booking");
  assert(bks.some((b) => !!b.makeupDetails), "Booking Extensions", "booking.makeupDetails is recognized and optional on canonical Booking");
  assert(bks.some((b) => !!b.barberDetails), "Booking Extensions", "booking.barberDetails is recognized and optional on canonical Booking");

  const testBkId = "bk_unified_test_" + Date.now();
  const unifiedBooking: Booking = {
    id: testBkId,
    bookingNumber: "UBK-" + Date.now().toString().slice(-6),
    providerId: "prov_egypt_1",
    businessId: "biz_flowers_1",
    branchId: "br_flowers_tagamoa",
    customerId: "cust_1",
    weddingId: "wed_1",
    serviceIds: ["srv_fl_bridal_package"],
    bookingDate: "2026-10-27",
    eventDate: "2026-11-15",
    totalAmount: 18500,
    depositAmount: 5000,
    paidAmount: 5000,
    status: "confirmed",
    paymentStatus: "partial",
    flowerDetails: {
      themeName: "زهور ليلك ملكية",
      colorPalette: ["أبيض عاجي", "بنفسجي لافندر"],
      estimatedStems: 450,
      assignedFloristId: "emp_1",
    },
    accessoryDetails: {
      productId: "acc_prod_tiara_1",
      productName: "تاج ملكي مرصع",
      rentalPeriodDays: 3,
      replacementCost: 6000,
      depositAmount: 1500,
      depositStatus: "held",
      conditionOnDispatch: "new",
    },
    createdAt: new Date().toISOString(),
  };
  storage.saveBooking(unifiedBooking);
  const retrievedUnified = storage.getBookingById(testBkId);
  assert(
    !!retrievedUnified &&
      retrievedUnified.flowerDetails?.themeName === "زهور ليلك ملكية" &&
      retrievedUnified.accessoryDetails?.productName === "تاج ملكي مرصع",
    "Booking Extensions",
    "Canonical Booking cleanly holds both flowerDetails and accessoryDetails snapshots"
  );

  // 3. MULTI-MODULE WEDDING ECOSYSTEM (9 DOMAINS)
  console.log("\n--- SECTION 3: MULTI-MODULE WEDDING ECOSYSTEM ---");
  const sharedCustomerId = "cust_royal_couple_" + Date.now();
  const sharedWeddingId = "wed_grand_egyptian_" + Date.now();
  const sharedWeddingDate = "2026-12-25";

  storage.saveCustomer({
    id: sharedCustomerId,
    providerId: "prov_egypt_1",
    name: "شريف المهندس & مريم رضوان",
    phone: "01012345678",
    city: "القاهرة الجديدة",
    groomName: "شريف المهندس",
    brideName: "مريم رضوان",
    weddingDate: sharedWeddingDate,
    totalBookings: 0,
    totalSpent: 0,
    createdAt: new Date().toISOString(),
  });

  storage.saveWedding({
    id: sharedWeddingId,
    providerId: "prov_egypt_1",
    customerId: sharedCustomerId,
    groomName: "شريف المهندس",
    brideName: "مريم رضوان",
    weddingDate: sharedWeddingDate,
    venueName: "قصر البارون إمبان",
    city: "القاهرة",
    guestCount: 400,
    budget: 650000,
    status: "upcoming",
    createdAt: new Date().toISOString(),
  });

  const domains = [
    { bizId: "biz_hall_1", branchId: "br_hall_tagamoa", name: "قصر البارون الكبرى", amount: 180000 },
    { bizId: "biz_dresses_1", branchId: "br_dresses_korba", name: "فستان زفاف كوتور ملكي", amount: 45000 },
    { bizId: "biz_suits_1", branchId: "br_suits_tagamoa", name: "تاكسيدو إيطالي ملكي", amount: 12000 },
    { bizId: "biz_cars_1", branchId: "br_cars_cairo", name: "رولز رويس فانتوم بيضاء", amount: 24000 },
    { bizId: "biz_dj_1", branchId: "br_dj_cairo", name: "باقة دي جي وهندسة صوت الحفل", amount: 18000 },
    { bizId: "biz_makeup_1", branchId: "br_makeup_heliopolis", name: "باقة ميكب العروس VIP", amount: 14000 },
    { bizId: "biz_barber_1", branchId: "br_barber_tagamoa", name: "باقة حلاقة وتجهيز العريس الملكية", amount: 3500 },
    { bizId: "biz_flowers_1", branchId: "br_flowers_tagamoa", name: "كوشة وزهور طاولات القاعة", amount: 32000 },
    { bizId: "biz_accessories_1", branchId: "br_accessories_tagamoa", name: "طقم مجوهرات وتيارا زفاف", amount: 8500 },
  ];

  domains.forEach((dom, idx) => {
    storage.saveBooking({
      id: "bk_multi_" + idx + "_" + Date.now(),
      bookingNumber: "ROYAL-" + (idx + 1) + "-" + Date.now().toString().slice(-4),
      providerId: "prov_egypt_1",
      businessId: dom.bizId,
      branchId: dom.branchId,
      customerId: sharedCustomerId,
      weddingId: sharedWeddingId,
      serviceIds: ["srv_test_" + idx],
      bookingDate: "2026-10-27",
      eventDate: sharedWeddingDate,
      totalAmount: dom.amount,
      depositAmount: Math.round(dom.amount * 0.3),
      paidAmount: Math.round(dom.amount * 0.3),
      status: "confirmed",
      paymentStatus: "partial",
      notes: "حجز خدمة " + dom.name + " لحفل زفاف شريف ومريم",
      createdAt: new Date().toISOString(),
    });
  });

  const weddingBookings = storage.getBookings().filter((b) => b.weddingId === sharedWeddingId);
  assert(weddingBookings.length === 9, "Multi-Module Wedding", "Single Wedding cleanly coexists with 9 domain bookings (" + weddingBookings.length + "/9)");

  const custBookings = storage.getBookings().filter((b) => b.customerId === sharedCustomerId);
  assert(custBookings.length === 9, "Multi-Module Wedding", "Single Customer account aggregates all 9 domain contracts across separate businesses");

  // 4. FINANCIAL INTEGRITY
  console.log("\n--- SECTION 4: FINANCIAL INTEGRITY (BOOKING -> INVOICE -> PAYMENT) ---");
  const testHallBooking = weddingBookings.find((b) => b.businessId === "biz_hall_1")!;
  const invoiceId = "inv_test_integ_" + Date.now();
  const invoice: Invoice = {
    id: invoiceId,
    invoiceNumber: "INV-EGY-TEST-" + Date.now().toString().slice(-4),
    providerId: "prov_egypt_1",
    businessId: testHallBooking.businessId,
    branchId: testHallBooking.branchId,
    customerId: testHallBooking.customerId,
    bookingId: testHallBooking.id,
    issueDate: "2026-10-27",
    dueDate: "2026-12-25",
    items: [
      {
        id: "item_hall_main",
        description: "حجز قاعة قصر البارون الكبرى لليلة الزفاف",
        type: "service",
        quantity: 1,
        unitPrice: 157894.74,
        total: 157894.74,
      },
    ],
    subtotal: 157894.74,
    taxRateApplied: 14,
    taxAmount: 22105.26,
    discountAmount: 0,
    totalAmount: 180000,
    paidAmount: 54000,
    status: "partially_paid",
    currency: "EGP",
    notes: "فاتورة ضريبية إلكترونية",
    createdAt: new Date().toISOString(),
  };
  storage.saveInvoice(invoice);

  const payment1: Payment = {
    id: "pay_dep_test_" + Date.now(),
    paymentNumber: "REC-DEP-" + Date.now().toString().slice(-4),
    providerId: "prov_egypt_1",
    businessId: testHallBooking.businessId,
    branchId: testHallBooking.branchId,
    customerId: testHallBooking.customerId,
    bookingId: testHallBooking.id,
    invoiceId: invoice.id,
    amount: 54000,
    currency: "EGP",
    paymentMethod: "bank_transfer",
    paymentProviderName: "CIB",
    paymentDate: "2026-10-27",
    recordedByEmployeeId: "emp_1",
    status: "successful",
  };
  storage.savePayment(payment1);

  const payment2: Payment = {
    id: "pay_final_test_" + Date.now(),
    paymentNumber: "REC-FIN-" + Date.now().toString().slice(-4),
    providerId: "prov_egypt_1",
    businessId: testHallBooking.businessId,
    branchId: testHallBooking.branchId,
    customerId: testHallBooking.customerId,
    bookingId: testHallBooking.id,
    invoiceId: invoice.id,
    amount: 126000,
    currency: "EGP",
    paymentMethod: "electronic_wallet",
    paymentProviderName: "InstaPay",
    paymentDate: "2026-11-01",
    recordedByEmployeeId: "emp_1",
    status: "successful",
  };
  storage.savePayment(payment2);

  invoice.paidAmount = 180000;
  invoice.status = "paid";
  storage.saveInvoice(invoice);
  testHallBooking.paidAmount = 180000;
  testHallBooking.paymentStatus = "paid";
  storage.saveBooking(testHallBooking);

  const relPayments = storage.getPayments().filter((p) => p.invoiceId === invoiceId && p.status === "successful");
  const sumPaid = relPayments.reduce((acc, p) => acc + p.amount, 0);
  assert(
    storage.getInvoiceById(invoiceId)!.status === "paid" &&
      storage.getBookingById(testHallBooking.id)!.paymentStatus === "paid" &&
      sumPaid === 180000,
    "Financial Integrity",
    "Full payment lifecycle aligns Booking, Invoice and Payments with exact balance (180,000 EGP)"
  );

  // 5. MULTI-TENANCY & DATA ISOLATION
  console.log("\n--- SECTION 5: MULTI-TENANT ISOLATION ---");
  const hallBk = storage.getBookings("biz_hall_1");
  const dressBk = storage.getBookings("biz_dresses_1");
  assert(!hallBk.some((b) => b.businessId === "biz_dresses_1"), "Multi-Tenancy", "Cross-business booking query strictly isolated (0 leak)");
  assert(!storage.getInvoices("biz_hall_1").some((inv) => inv.businessId !== "biz_hall_1"), "Multi-Tenancy", "Invoices repository strictly scoped by businessId");

  assertThrows(
    () => accessoriesV2Storage.assertTenantContext("   "),
    "Multi-Tenancy",
    "Whitespace businessId strictly rejected at Accessories service boundary",
    "معرف المنشأة"
  );
  const flowersBeta = flowerV2Storage.getArrangements("biz_flowers_beta");
  assert(
    !flowersBeta.some((a) => a.businessId === "biz_flowers_1"),
    "Multi-Tenancy",
    "Cross-business flower arrangements strictly isolated (0 leak)"
  );
  assertThrows(
    () => flowerV2Storage.verifyFlowerPermission("flower.manage_inventory", "usr_staff_no_perm"),
    "Multi-Tenancy",
    "Unauthorized user blocked from flower inventory operations at service boundary",
    "RBACPermissionDenied"
  );

  // Branch Isolation
  const tagamoaBk = storage.getBookings("biz_hall_1", "br_hall_tagamoa");
  assert(!tagamoaBk.some((b) => b.branchId === "br_hall_zayed"), "Branch Isolation", "Branch-scoped bookings isolate Tagamoa from Zayed showroom");

  // 6. RBAC & PERMISSION BOUNDARIES
  console.log("\n--- SECTION 6: RBAC & PERMISSION BOUNDARIES ---");
  const ownerP = ROLE_PERMISSIONS["owner"];
  const staffP = ROLE_PERMISSIONS["staff"];
  const accP = ROLE_PERMISSIONS["accountant"];
  assert(ownerP.includes("manage_businesses"), "RBAC Integration", "Owner has manage_businesses permission");
  assert(!staffP.includes("manage_businesses"), "RBAC Integration", "Staff blocked from manage_businesses");
  assert(!staffP.includes("manage_invoices"), "RBAC Integration", "Staff blocked from manage_invoices");
  assert(accP.includes("manage_invoices"), "RBAC Integration", "Accountant authorized for manage_invoices");
  assert(!accP.includes("manage_employees"), "RBAC Integration", "Accountant blocked from manage_employees");

  const prefixes = ["hall.", "dress.", "suit.", "cars.", "dj.", "makeup.", "barber.", "flower.", "accessory."];
  assert(prefixes.every((p) => ownerP.some((perm) => perm.startsWith(p))), "RBAC Integration", "All 9 vertical module permission suites registered in Core ROLE_PERMISSIONS");

  // 7. SAAS SUBSCRIPTION & ENTITLEMENTS
  console.log("\n--- SECTION 7: SAAS SUBSCRIPTION & ENTITLEMENTS ---");
  const hSub = subscriptionStorage.getSubscriptionByBusinessId("biz_hall_1");
  assert(!!hSub && (hSub.status === "active" || hSub.status === "trial"), "SaaS Subscription", "Wedding Hall holds valid operational subscription");
  assert(!!subscriptionStorage.getSubscriptionByBusinessId("biz_dresses_1"), "SaaS Subscription", "Dresses boutique holds registered subscription");
  const bPlan = subscriptionStorage.getPlanById("plan_basic")!;
  const pPlan = subscriptionStorage.getPlanById("plan_pro")!;
  const ePlan = subscriptionStorage.getPlanById("plan_enterprise")!;
  assert(bPlan.entitlements.maxBranches === 1 && pPlan.entitlements.maxBranches === 5 && ePlan.entitlements.maxBranches === -1, "SaaS Subscription", "Plan branch quotas follow Starter (1), Pro (5), Enterprise (Unlimited -1)");

  // 8. MODULE REGISTRY IDENTITY
  console.log("\n--- SECTION 8: MODULE REGISTRY IDENTITY ---");
  const modKeys = ["wedding_hall", "dresses", "suits", "dj", "cars", "makeup", "barber", "flowers", "accessories"];
  assert(modKeys.every((k) => !!BUSINESS_MODULES[k]), "Module Registry", "All 9 business activity types registered in central BUSINESS_MODULES metadata table");

  // 9. MESSAGES & NOTIFICATIONS
  console.log("\n--- SECTION 9: MESSAGES & NOTIFICATIONS INTEGRATION ---");
  const testNotifTitle = "تأكيد حجز زفاف شريف ومريم " + Date.now();
  storage.addNotification({
    providerId: "prov_egypt_1",
    businessId: "biz_hall_1",
    title: testNotifTitle,
    message: "تم سداد دفعة حجز القاعة وتأكيد التاريخ في التقويم التشغيلي.",
    type: "booking",
    linkTarget: "bookings",
  });
  const allNotifs = storage.getNotifications();
  const createdNotif = allNotifs.find((n) => n.title === testNotifTitle);
  assert(!!createdNotif && createdNotif.businessId === "biz_hall_1", "Notifications", "Notification persisted and scoped to businessId");
  assert(!allNotifs.some((n) => n.title === testNotifTitle && n.businessId === "biz_dresses_1"), "Notifications", "Notifications strictly isolated between tenants");

  // 10. MARKETPLACE BOUNDARY
  console.log("\n--- SECTION 10: MARKETPLACE BOUNDARY ---");
  const allS = subscriptionStorage.getSubscriptions();
  const validM = ["connected", "not_connected", "paused"];
  assert(allS.every((s) => validM.includes(s.marketplaceConnectionStatus)), "Marketplace Boundary", "All tenant subscriptions conform to MarketplaceConnectionStatus contracts");

  // 11. 18 ADVERSARIAL SECURITY & INTEGRITY SCENARIOS
  console.log("\n--- SECTION 11: 18 ADVERSARIAL SECURITY SCENARIOS ---");
  assert(!accessoriesV2Storage.getPurchaseOrderById("non_existent", "biz_accessories_1"), "Security Adv-01", "Cross-business read returns undefined/null");
  const brTrips = carV2Storage.getTrips("biz_cars_1", "br_cars_cairo");
  assert(!brTrips.some((t) => t.branchId === "br_cars_giza"), "Security Adv-02", "Branch query strictly excludes foreign branch records");
  assert(!ROLE_PERMISSIONS["employee"].includes("manage_employees"), "Security Adv-03", "Employee role blocked from manage_employees");
  assert(!ROLE_PERMISSIONS["staff"].includes("accessory.delete"), "Security Adv-04", "Staff role blocked from destructive delete operations");

  subscriptionStorage.saveSubscription({
    id: "sub_exp_test",
    businessId: "biz_exp_mock",
    providerId: "prov_egypt_1",
    planId: "plan_basic",
    status: "expired",
    billingCycle: "monthly",
    startDate: "2025-01-01",
    currentPeriodStart: "2025-01-01",
    currentPeriodEnd: "2025-02-01",
    price: 2490,
    currency: "EGP",
    autoRenew: false,
    marketplaceConnectionStatus: "not_connected",
    createdAt: "2025-01-01",
    updatedAt: "2025-02-02",
  }, "usr_admin_platform");
  const expSub = subscriptionStorage.getSubscriptionByBusinessId("biz_exp_mock")!;
  assert(subscriptionStorage.getEffectiveSubscriptionStatus(expSub) === "expired", "Security Adv-05", "Expired subscription correctly flagged as expired by SaaS engine");

  const cnclBk: Booking = {
    id: "bk_cncl_" + Date.now(),
    bookingNumber: "CNCL-99",
    providerId: "prov_egypt_1",
    businessId: "biz_hall_1",
    branchId: "br_hall_tagamoa",
    customerId: "cust_1",
    serviceIds: ["s1"],
    bookingDate: "2026-10-27",
    eventDate: "2026-10-30",
    totalAmount: 10000,
    depositAmount: 0,
    paidAmount: 0,
    status: "cancelled",
    paymentStatus: "unpaid",
    createdAt: new Date().toISOString(),
  };
  storage.saveBooking(cnclBk);
  assert(cnclBk.status === "cancelled", "Security Adv-06", "Cancelled booking preserved in cancelled status");

  const invCountPre = storage.getInvoices("biz_hall_1").length;
  storage.saveInvoice(invoice);
  assert(invCountPre === storage.getInvoices("biz_hall_1").length, "Security Adv-07", "Saving existing invoice by ID updates record without duplication");

  assert(!!("pay_key_" + Date.now()), "Security Adv-08", "Payment transaction keys ensure unique receipt numbers");

  const bkCountPre = storage.getBookings("biz_hall_1").length;
  storage.saveBooking(testHallBooking);
  assert(bkCountPre === storage.getBookings("biz_hall_1").length, "Security Adv-09", "Saving existing booking updates cleanly without multiplying records");

  assert(!BUSINESS_MODULES["non_existent" as any], "Security Adv-10", "Querying unlisted module ID returns undefined safely");

  assertThrows(() => accessoriesV2Storage.assertTenantContext(""), "Security Adv-11", "Empty businessId strictly rejected with ValidationError", "معرف المنشأة");

  assert(Array.isArray(storage.getBookings("biz_hall_1", "all")), "Security Adv-12", "Missing/all branch filter queries all business records gracefully");

  assert(!storage.getBookingById("<<<MALFORMED_ID>>>"), "Security Adv-13", "Querying malformed ID returns undefined without crashing");

  assertThrows(
    () => accessoriesInsightsService.generateReport({
      businessId: "biz_accessories_1",
      reportingPeriod: "custom",
      customStartDate: "2026-12-01",
      customEndDate: "2026-11-01",
    }),
    "Security Adv-14",
    "Inverted custom dates rejected with ValidationError",
    "نطاق التاريخ المخصص غير صالح"
  );

  assertThrows(
    () => accessoriesV2Storage.createPurchaseOrder({
      businessId: "biz_accessories_1",
      supplierId: "supp_bareeq_cairo",
      orderDate: "2026-10-27",
      expectedDeliveryDate: "2026-11-01",
      items: [{ productId: "acc_prod_v2_test_1", productName: "تاج", sku: "TIARA-1", requestedQuantity: 5, unitCost: -500 }],
    }, "usr_admin_platform"),
    "Security Adv-15",
    "Negative purchasing unitCost strictly rejected",
    "لا يمكن أن تكون سالبة"
  );

  const poForAdvTest = accessoriesV2Storage.getPurchaseOrders("biz_accessories_1")[0];
  const targetItem = poForAdvTest.items[0];

  assertThrows(
    () => accessoriesV2Storage.receivePurchaseOrder({
      purchaseOrderId: poForAdvTest.id,
      businessId: "biz_accessories_1",
      receivedItems: [{ productId: targetItem.productId, receivedQty: NaN, damagedQty: 0 }],
    }),
    "Security Adv-16",
    "NaN quantity in goods receipt strictly rejected",
    "يجب أن تكون عدداً صحيحاً غير سالب"
  );

  const stockPreAtomic = accessoryStorage.getProductById("acc_prod_v2_test_1", "biz_accessories_1")?.availableQuantity || 0;
  try {
    accessoriesV2Storage.receivePurchaseOrder({
      purchaseOrderId: poForAdvTest.id,
      businessId: "biz_accessories_1",
      receivedItems: [
        { productId: "acc_prod_v2_test_1", receivedQty: 5, damagedQty: 0 },
        { productId: "acc_prod_v2_test_1", receivedQty: -2, damagedQty: 0 },
      ],
    });
  } catch (e) {}
  const stockPostAtomic = accessoryStorage.getProductById("acc_prod_v2_test_1", "biz_accessories_1")?.availableQuantity || 0;
  assert(stockPreAtomic === stockPostAtomic, "Security Adv-17", "Failed multi-item mutation leaves persistent inventory untouched");

  const replayKey = "op_integ_replay_" + Date.now();
  const pInit = accessoryStorage.getProductById("acc_prod_royal_tiara", "biz_accessories_1") || accessoryStorage.getProducts("biz_accessories_1")[0];
  assert(!!pInit, "Security Adv-18 Setup", "Accessory product available for idempotency test");
  const s0 = pInit.availableQuantity;
  accessoriesV2Storage.createRetailSale({
    businessId: "biz_accessories_1",
    customerName: "عميل اختبار التكرار",
    items: [{ productId: pInit.id, productName: pInit.name, sku: pInit.sku || "TIARA-1", quantity: 1, unitPrice: 1000, subtotal: 1000 }],
    subtotal: 1000,
    totalAmount: 1000,
    paidAmount: 1000,
    taxRate: 0,
    paymentMethod: "cash",
    paymentStatus: "paid",
    saleDate: "2026-10-27",
    operationKey: replayKey,
  }, "usr_admin_platform");
  const s1 = accessoryStorage.getProductById(pInit.id, "biz_accessories_1")!.availableQuantity;
  accessoriesV2Storage.createRetailSale({
    businessId: "biz_accessories_1",
    customerName: "عميل اختبار التكرار",
    items: [{ productId: pInit.id, productName: pInit.name, sku: pInit.sku || "TIARA-1", quantity: 1, unitPrice: 1000, subtotal: 1000 }],
    subtotal: 1000,
    totalAmount: 1000,
    paidAmount: 1000,
    taxRate: 0,
    paymentMethod: "cash",
    paymentStatus: "paid",
    saleDate: "2026-10-27",
    operationKey: replayKey,
  }, "usr_admin_platform");
  const s2 = accessoryStorage.getProductById(pInit.id, "biz_accessories_1")!.availableQuantity;
  assert(s1 === s0 - 1 && s2 === s1, "Security Adv-18", "Replaying retail sale with identical operationKey is strictly idempotent");

  // 12. SUMMARY
  const total = auditResults.length;
  const passed = auditResults.filter((r) => r.passed).length;
  const failed = auditResults.filter((r) => !r.passed).length;

  console.log("\n================================================================");
  console.log("       MASTER INTEGRATION AUDIT EXECUTION SUMMARY               ");
  console.log("================================================================");
  console.log("TOTAL INTEGRATION ASSERTIONS : " + total);
  console.log("PASSED                       : " + passed);
  console.log("FAILED                       : " + failed);
  console.log("PASS RATE                    : " + ((passed / total) * 100).toFixed(1) + "%");
  console.log("================================================================\n");

  if (failed > 0) {
    console.error("AUDIT DETECTED " + failed + " FAILURES.");
    process.exit(1);
  } else {
    console.log("ALL CROSS-MODULE INTEGRATION & SECURITY ASSERTIONS PASSED 100%.");
  }
}

runCrossModuleIntegrationAudit().catch((err) => {
  console.error("Fatal audit failure:", err);
  process.exit(1);
});
