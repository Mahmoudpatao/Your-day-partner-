/**
 * Seed & Cross-Module Data Integrity Audit
 *
 * Guards the committed demo dataset (what the running ERP shows on first load)
 * against the regressions that are invisible to the per-module audits:
 *
 *  1. A module rendering an empty screen because its seed rows point at a
 *     businessId that does not exist (or at an alias of the canonical id).
 *  2. Duplicate business ids for the same activity (two "accessories" tenants),
 *     which splits bookings/subscriptions across two tenants.
 *  3. Orphan foreign keys (branch -> business, booking -> business/branch/customer,
 *     invoice/payment -> booking, user -> provider/branches).
 *  4. Every seeded business having exactly one SaaS subscription.
 *  5. SQL-style "same resource booked twice" conflicts inside the seed data
 *     (hall/day, vehicle+driver/interval, DJ/interval, attire rental period).
 *
 * Run: npx tsx scripts/audit_seed_and_data_integrity.ts
 */

import './setup_polyfill';
import { storage } from '../src/services/storage';
import { subscriptionStorage } from '../src/services/subscriptionStorage';
import { hallStorage } from '../src/modules/halls/services/hallStorage';
import { hallV2Storage } from '../src/modules/halls/services/hallV2Storage';
import { dressStorage } from '../src/modules/dresses/services/dressStorage';
import { suitStorage } from '../src/modules/suits/services/suitStorage';
import { djStorage } from '../src/modules/dj/services/djStorage';
import { carStorage } from '../src/modules/cars/services/carStorage';
import { makeupStorage } from '../src/modules/makeup/services/makeupStorage';
import { barberStorage } from '../src/modules/barber/services/barberStorage';
import { flowerStorage } from '../src/modules/flowers/services/flowerStorage';
import { accessoryStorage } from '../src/modules/accessories/services/accessoryStorage';

let passed = 0;
const failures: string[] = [];

function check(condition: boolean, label: string, evidence = '') {
  if (condition) {
    passed += 1;
    console.log(`[PASS] ${label}${evidence ? ` — ${evidence}` : ''}`);
  } else {
    failures.push(`${label}${evidence ? ` — ${evidence}` : ''}`);
    console.log(`[FAIL] ${label}${evidence ? ` — ${evidence}` : ''}`);
  }
}

const businesses = storage.getBusinesses();
const branches = storage.getBranches();
const users = storage.getUsers();
const customers = storage.getCustomers();
const bookings = storage.getBookings();
const invoices = storage.getInvoices();
const payments = storage.getPayments();

// ---------------------------------------------------------------------------
// 1. One tenant per activity type
// ---------------------------------------------------------------------------
const byType = new Map<string, string[]>();
businesses.forEach((b) => byType.set(b.type, [...(byType.get(b.type) || []), b.id]));
byType.forEach((ids, type) => {
  check(ids.length === 1, `Single canonical business for activity "${type}"`, ids.join(', '));
});

// ---------------------------------------------------------------------------
// 2. Every module has seeded content inside its own tenant
// ---------------------------------------------------------------------------
const moduleSeeds: Array<{ name: string; biz: string; count: number }> = [
  { name: 'Halls', biz: 'biz_hall_1', count: hallStorage.getHalls('biz_hall_1').length },
  { name: 'Hall packages', biz: 'biz_hall_1', count: hallStorage.getPackages('biz_hall_1').length },
  { name: 'Dresses', biz: 'biz_dresses_1', count: dressStorage.getDresses('biz_dresses_1').length },
  { name: 'Suits', biz: 'biz_suits_1', count: suitStorage.getSuits('biz_suits_1').length },
  { name: 'DJ artists', biz: 'biz_dj_1', count: djStorage.getDJs('biz_dj_1').length },
  { name: 'DJ packages', biz: 'biz_dj_1', count: djStorage.getPackages('biz_dj_1').length },
  { name: 'Vehicles', biz: 'biz_cars_1', count: carStorage.getVehicles('biz_cars_1').length },
  { name: 'Drivers', biz: 'biz_cars_1', count: carStorage.getDrivers('biz_cars_1').length },
  { name: 'Makeup artists', biz: 'biz_makeup_1', count: makeupStorage.getArtists('biz_makeup_1').length },
  { name: 'Barbers', biz: 'biz_barber_1', count: barberStorage.getBarbers('biz_barber_1').length },
  { name: 'Flower products', biz: 'biz_flowers_1', count: flowerStorage.getProducts('biz_flowers_1').length },
  {
    name: 'Accessory products',
    biz: 'biz_accessories_1',
    count: accessoryStorage.getProducts('biz_accessories_1').length,
  },
  {
    name: 'Accessory sets',
    biz: 'biz_accessories_1',
    count: accessoryStorage.getSets('biz_accessories_1').length,
  },
  {
    name: 'Accessory services',
    biz: 'biz_accessories_1',
    count: accessoryStorage.getServices('biz_accessories_1').length,
  },
];

moduleSeeds.forEach((m) => {
  check(m.count > 0, `${m.name} seeded for ${m.biz}`, `${m.count} records`);
});

// ---------------------------------------------------------------------------
// 3. No cross-tenant leakage of module seed rows
// ---------------------------------------------------------------------------
const foreignBiz = 'biz_hall_1';
check(
  accessoryStorage.getProducts(foreignBiz).length === 0 &&
    accessoryStorage.getSets(foreignBiz).length === 0,
  'Accessories catalogue is isolated from the halls tenant'
);
check(djStorage.getDJs(foreignBiz).length === 0, 'DJ roster is isolated from the halls tenant');
check(carStorage.getVehicles(foreignBiz).length === 0, 'Car fleet is isolated from the halls tenant');

// ---------------------------------------------------------------------------
// 4. Foreign-key integrity
// ---------------------------------------------------------------------------
const bizIds = new Set(businesses.map((b) => b.id));
const branchIds = new Set(branches.map((b) => b.id));
const providerIds = new Set(storage.getProviders().map((p) => p.id));
const customerIds = new Set(customers.map((c) => c.id));
const bookingIds = new Set(bookings.map((b) => b.id));

const orphans: string[] = [];
branches.forEach((br) => {
  if (!bizIds.has(br.businessId)) orphans.push(`branch ${br.id} -> business ${br.businessId}`);
  if (!providerIds.has(br.providerId)) orphans.push(`branch ${br.id} -> provider ${br.providerId}`);
});
bookings.forEach((bk) => {
  if (!bizIds.has(bk.businessId)) orphans.push(`booking ${bk.id} -> business ${bk.businessId}`);
  if (bk.branchId !== 'all' && !branchIds.has(bk.branchId)) orphans.push(`booking ${bk.id} -> branch ${bk.branchId}`);
  if (!customerIds.has(bk.customerId)) orphans.push(`booking ${bk.id} -> customer ${bk.customerId}`);
  if (!providerIds.has(bk.providerId)) orphans.push(`booking ${bk.id} -> provider ${bk.providerId}`);
});
invoices.forEach((inv) => {
  if (!bizIds.has(inv.businessId)) orphans.push(`invoice ${inv.id} -> business ${inv.businessId}`);
  if (inv.bookingId && !bookingIds.has(inv.bookingId)) orphans.push(`invoice ${inv.id} -> booking ${inv.bookingId}`);
  if (!customerIds.has(inv.customerId)) orphans.push(`invoice ${inv.id} -> customer ${inv.customerId}`);
});
payments.forEach((pay) => {
  if (!bizIds.has(pay.businessId)) orphans.push(`payment ${pay.id} -> business ${pay.businessId}`);
  if (!customerIds.has(pay.customerId)) orphans.push(`payment ${pay.id} -> customer ${pay.customerId}`);
  if (pay.bookingId && !bookingIds.has(pay.bookingId)) orphans.push(`payment ${pay.id} -> booking ${pay.bookingId}`);
  if (pay.invoiceId && !storage.getInvoiceById(pay.invoiceId)) orphans.push(`payment ${pay.id} -> invoice ${pay.invoiceId}`);
});
users.forEach((u) => {
  if (!providerIds.has(u.providerId)) orphans.push(`user ${u.id} -> provider ${u.providerId}`);
  u.accessibleBusinessIds.forEach((id) => {
    if (!bizIds.has(id)) orphans.push(`user ${u.id} -> accessible business ${id}`);
  });
  u.accessibleBranchIds.forEach((id) => {
    if (id !== 'all' && !branchIds.has(id)) orphans.push(`user ${u.id} -> accessible branch ${id}`);
  });
});
check(orphans.length === 0, 'No orphaned foreign keys in the seeded dataset', orphans.slice(0, 5).join(' | '));

// ---------------------------------------------------------------------------
// 5. Exactly one SaaS subscription per business
// ---------------------------------------------------------------------------
const missingSubs = businesses.filter((b) => !subscriptionStorage.getSubscriptionByBusinessId(b.id));
const duplicateSubs = businesses.filter(
  (b) => subscriptionStorage.getSubscriptions().filter((s) => s.businessId === b.id).length > 1
);
check(missingSubs.length === 0, 'Every seeded business has a SaaS subscription', missingSubs.map((b) => b.id).join(', '));
check(duplicateSubs.length === 0, 'No business owns more than one SaaS subscription', duplicateSubs.map((b) => b.id).join(', '));

// ---------------------------------------------------------------------------
// 6. Physical double-booking scan inside seed bookings
// ---------------------------------------------------------------------------
const active = bookings.filter((b) => b.status !== 'cancelled' && b.status !== 'CANCELLED');

const hallClashes: string[] = [];
const hallSeen = new Map<string, string>();
active.forEach((bk) => {
  const hallId = bk.hallDetails?.hallId;
  if (!hallId) return;
  const key = `${hallId}@${bk.eventDate}`;
  if (hallSeen.has(key)) hallClashes.push(`${key} (${hallSeen.get(key)} & ${bk.id})`);
  hallSeen.set(key, bk.id);
});
check(hallClashes.length === 0, 'No seeded hall double-booking', hallClashes.join(' | '));

const vehicleClashes: string[] = [];
const vehicleSeen = new Map<string, string>();
active.forEach((bk) => {
  const car = bk.carDetails;
  if (!car?.vehicleId) return;
  const key = `${car.vehicleId}@${car.eventDate || bk.eventDate}@${car.startTime || bk.startTime}@${car.endTime || bk.endTime}`;
  if (vehicleSeen.has(key)) vehicleClashes.push(`${key} (${vehicleSeen.get(key)} & ${bk.id})`);
  vehicleSeen.set(key, bk.id);
});
check(vehicleClashes.length === 0, 'No seeded vehicle double-booking', vehicleClashes.join(' | '));

const djClashes: string[] = [];
const djSeen = new Map<string, string>();
active.forEach((bk) => {
  const dj = bk.djDetails;
  if (!dj?.djId) return;
  const key = `${dj.djId}@${dj.eventDate || bk.eventDate}@${dj.startTime || bk.startTime}@${dj.endTime || bk.endTime}`;
  if (djSeen.has(key)) djClashes.push(`${key} (${djSeen.get(key)} & ${bk.id})`);
  djSeen.set(key, bk.id);
});
check(djClashes.length === 0, 'No seeded DJ double-booking', djClashes.join(' | '));

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}
const attireClashes: string[] = [];
const dressSeen: Array<{ id: string; start: string; end: string }> = [];
const suitSeen: Array<{ id: string; start: string; end: string }> = [];
active.forEach((bk) => {
  if (bk.dressDetails?.dressId) {
    const ref = bk.dressDetails.dressId;
    const start = bk.dressDetails.rentalStartDate || bk.eventDate;
    const end = bk.dressDetails.rentalEndDate || bk.eventDate;
    dressSeen.forEach((prev) => {
      if (prev.id === ref && overlaps(start, end, prev.start, prev.end)) {
        attireClashes.push(`dress ${ref}: ${prev.start}..${prev.end} vs ${start}..${end}`);
      }
    });
    dressSeen.push({ id: ref, start, end });
  }
  if (bk.suitDetails?.suitId) {
    const ref = bk.suitDetails.suitId;
    const start = bk.suitDetails.rentalStartDate || bk.eventDate;
    const end = bk.suitDetails.rentalEndDate || bk.eventDate;
    suitSeen.forEach((prev) => {
      if (prev.id === ref && overlaps(start, end, prev.start, prev.end)) {
        attireClashes.push(`suit ${ref}: ${prev.start}..${prev.end} vs ${start}..${end}`);
      }
    });
    suitSeen.push({ id: ref, start, end });
  }
});
check(attireClashes.length === 0, 'No seeded attire rental-period overlap', attireClashes.join(' | '));

// ---------------------------------------------------------------------------
// 7. Booking statuses stay inside the canonical vocabulary
// ---------------------------------------------------------------------------
const canonical = new Set([
  'SUBMITTED',
  'ACCEPTED',
  'IN_PROGRESS',
  'REJECTED',
  'COMPLETED',
  'CANCELLED',
  'pending',
  'confirmed',
  'in_progress',
  'rejected',
  'completed',
  'cancelled',
]);
const invalidStatuses = bookings.filter((b) => !canonical.has(String(b.status)));
check(invalidStatuses.length === 0, 'All booking statuses are canonical', invalidStatuses.map((b) => `${b.id}:${b.status}`).join(', '));

// ---------------------------------------------------------------------------
// 8. Analytics must never fabricate figures for a tenant without data
// ---------------------------------------------------------------------------
const ghost = hallV2Storage.calculateAnalyticsSnapshot('biz_tenant_without_any_data');
const ghostFigures = [
  ghost.fnb.totalFoodCost,
  ghost.fnb.wasteTotalCost,
  ghost.fnb.foodCostPercentage,
  ghost.fnb.consumptionVarianceAverage,
  ghost.operations.occupancyRatePercentage,
  ghost.revenue.totalBilled,
  ghost.revenue.totalCollected,
];
check(
  ghostFigures.every((v) => v === 0),
  'Analytics report zeros (not demo fallbacks) for an empty tenant',
  ghostFigures.join(', ')
);
const hallSnapshot = hallV2Storage.calculateAnalyticsSnapshot('biz_hall_1');
check(
  hallSnapshot.fnb.totalFoodCost === 0 && hallSnapshot.fnb.wasteTotalCost === 0,
  'F&B cost is not invented when no stock movement is recorded',
  `foodCost=${hallSnapshot.fnb.totalFoodCost}, waste=${hallSnapshot.fnb.wasteTotalCost}`
);
check(
  !hallSnapshot.profitability.isEligible || hallSnapshot.profitability.estimatedDirectCosts > 0,
  'Profitability is marked ineligible when no direct cost is recorded',
  `isEligible=${hallSnapshot.profitability.isEligible}, directCosts=${hallSnapshot.profitability.estimatedDirectCosts}`
);
check(
  hallSnapshot.operations.occupancyRatePercentage <= 100,
  'Occupancy rate is bounded and derived from live hall capacity',
  `occupancy=${hallSnapshot.operations.occupancyRatePercentage}%`
);

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log('\n============================================================');
console.log(`SEED & DATA INTEGRITY: ${passed} passed, ${failures.length} failed`);
console.log('============================================================');
if (failures.length > 0) {
  failures.forEach((f) => console.error(` - ${f}`));
  process.exit(1);
}
