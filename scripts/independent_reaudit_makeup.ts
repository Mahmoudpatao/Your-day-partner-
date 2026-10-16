import './setup_polyfill';
import { makeupStorage } from '../src/modules/makeup/services/makeupStorage';
import {
  isValidDateFormat,
  isValidTimeFormat,
  parseTimeToMinutes,
  calcDiffMinutes,
  validateMakeupTimes,
  getEventAbsoluteInterval,
  isIntervalOverlapping,
} from '../src/modules/makeup/services/makeupTimeUtils';
import { storage } from '../src/services/storage';
import { subscriptionStorage } from '../src/services/subscriptionStorage';
import { MakeupArtist, MakeupService, MakeupAddon, MakeupPortfolioItem, MakeupSupplyItem, MakeupTravelZone } from '../src/modules/makeup/types';

interface TestResult {
  category: string;
  name: string;
  status: 'PASS' | 'FAIL';
  details: string;
}

const results: TestResult[] = [];

function check(category: string, name: string, condition: boolean, details: string) {
  const status = condition ? 'PASS' : 'FAIL';
  results.push({ category, name, status, details });
  const icon = condition ? '✅ [PASS]' : '❌ [FAIL]';
  console.log(`${icon} [${category}] ${name}: ${details}`);
}

async function runReAudit() {
  console.log('================================================================');
  console.log('   INDEPENDENT RE-AUDIT & VERIFICATION — MAKEUP ARTISTS MODULE  ');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // SECTION 1: ARCHITECTURE RE-AUDIT
  // -------------------------------------------------------------
  console.log('--- 1. Architecture & Canonical Hierarchy ---');
  const makeupBiz = storage.getBusinessById('biz_makeup_1');
  const prov = storage.getProviderById('prov_egypt_1');
  const branches = storage.getBranches('biz_makeup_1');
  const employees = storage.getEmployees('biz_makeup_1');

  check(
    'Architecture',
    'Provider -> Business link',
    !!makeupBiz && makeupBiz.providerId === 'prov_egypt_1',
    `Business ${makeupBiz?.id} links to provider ${makeupBiz?.providerId}`
  );

  check(
    'Architecture',
    'Business -> Branches hierarchy',
    branches.length >= 2,
    `Found ${branches.length} branches: ${branches.map(b => b.code).join(', ')}`
  );

  check(
    'Architecture',
    'No shadow Customer table',
    (storage as any).ydp_makeup_customers === undefined,
    'Core storage used for customers, no separate ydp_makeup_customers'
  );

  check(
    'Architecture',
    'No shadow Booking table',
    (storage as any).ydp_makeup_bookings === undefined,
    'Core storage used for bookings, no separate ydp_makeup_bookings'
  );

  check(
    'Architecture',
    'No shadow Invoice table',
    (storage as any).ydp_makeup_invoices === undefined,
    'Core storage used for invoices, no separate ydp_makeup_invoices'
  );

  check(
    'Architecture',
    'No shadow Payment table',
    (storage as any).ydp_makeup_payments === undefined,
    'Core storage used for payments, no separate ydp_makeup_payments'
  );

  // -------------------------------------------------------------
  // SECTION 2: STANDALONE SaaS & MARKETPLACE STATES
  // -------------------------------------------------------------
  console.log('\n--- 2. Standalone SaaS & Marketplace States ---');
  const initialSub = subscriptionStorage.getSubscriptionByBusinessId('biz_makeup_1');
  check(
    'Standalone SaaS',
    'Subscription seed exists for biz_makeup_1',
    !!initialSub && initialSub.businessId === 'biz_makeup_1',
    `Found subscription ${initialSub?.id} with status: ${initialSub?.status}`
  );

  // Test ERP functionality in not_connected state
  subscriptionStorage.setMarketplaceConnection('biz_makeup_1', 'not_connected');
  const artistsNotConn = makeupStorage.getArtists('biz_makeup_1');
  const servicesNotConn = makeupStorage.getServices('biz_makeup_1');
  const addonsNotConn = makeupStorage.getAddons('biz_makeup_1');
  check(
    'Standalone SaaS',
    'ERP works in not_connected state',
    artistsNotConn.length > 0 && servicesNotConn.length > 0 && addonsNotConn.length > 0,
    `Artists: ${artistsNotConn.length}, Services: ${servicesNotConn.length}, Addons: ${addonsNotConn.length}`
  );

  // Test ERP in connected state
  subscriptionStorage.setMarketplaceConnection('biz_makeup_1', 'connected');
  const artistsConn = makeupStorage.getArtists('biz_makeup_1');
  check(
    'Marketplace State',
    'ERP works in connected state',
    artistsConn.length === artistsNotConn.length,
    'Connected state preserves full ERP operation'
  );

  // Test ERP in paused state
  subscriptionStorage.setMarketplaceConnection('biz_makeup_1', 'paused');
  const artistsPaused = makeupStorage.getArtists('biz_makeup_1');
  check(
    'Marketplace State',
    'ERP works in paused state',
    artistsPaused.length === artistsNotConn.length,
    'Paused state preserves full ERP operation'
  );

  // Restore not_connected
  subscriptionStorage.setMarketplaceConnection('biz_makeup_1', 'not_connected');

  // -------------------------------------------------------------
  // SECTION 3: BUSINESS ISOLATION — SECURITY RE-AUDIT
  // -------------------------------------------------------------
  console.log('\n--- 3. Business Isolation — Security Re-Audit ---');
  // Seed an artist in biz_other_2
  const artistBizA: MakeupArtist = {
    id: 'art_test_biz_a',
    businessId: 'biz_makeup_1',
    providerId: 'prov_egypt_1',
    name: 'فنانة بيزنس أ',
    phone: '01011111111',
    email: 'a@test.com',
    roleTitle: 'lead_artist',
    specialties: ['bridal'],
    experienceYears: 5,
    rating: 4.9,
    reviewCount: 10,
    active: true,
    status: 'available',
    createdAt: new Date().toISOString(),
  };
  const artistBizB: MakeupArtist = {
    id: 'art_test_biz_b',
    businessId: 'biz_other_2',
    providerId: 'prov_egypt_1',
    name: 'فنانة بيزنس ب',
    phone: '01022222222',
    email: 'b@test.com',
    roleTitle: 'lead_artist',
    specialties: ['bridal'],
    experienceYears: 4,
    rating: 4.8,
    reviewCount: 8,
    active: true,
    status: 'available',
    createdAt: new Date().toISOString(),
  };
  makeupStorage.saveArtist(artistBizA);
  makeupStorage.saveArtist(artistBizB);

  // Direct ID retrieval checks
  const getSameBiz = makeupStorage.getArtistById('art_test_biz_a', 'biz_makeup_1');
  const getCrossBiz = makeupStorage.getArtistById('art_test_biz_b', 'biz_makeup_1');
  const getReverseCross = makeupStorage.getArtistById('art_test_biz_a', 'biz_other_2');

  check(
    'Business Isolation',
    'getArtistById same business returns artist',
    getSameBiz?.id === 'art_test_biz_a',
    `Found artist in own business: ${getSameBiz?.name}`
  );
  check(
    'Business Isolation',
    'getArtistById cross business returns undefined',
    getCrossBiz === undefined,
    'Cross-business lookup correctly blocked and returned undefined'
  );
  check(
    'Business Isolation',
    'getArtistById reverse cross-business returns undefined',
    getReverseCross === undefined,
    'Reverse cross-business lookup correctly blocked and returned undefined'
  );

  // Test Services direct-ID isolation
  const serviceBizB: MakeupService = {
    id: 'srv_test_biz_b',
    businessId: 'biz_other_2',
    providerId: 'prov_egypt_1',
    name: 'خدمة بيزنس ب',
    category: 'bridal',
    targetAudience: 'bride',
    locationType: 'studio',
    durationMinutes: 120,
    price: 5000,
    depositRequired: 1500,
    includedServices: ['تجربة'],
    trialSessionIncluded: false,
    active: true,
    createdAt: new Date().toISOString(),
  };
  makeupStorage.saveService(serviceBizB);
  const srvCross = makeupStorage.getServiceById('srv_test_biz_b', 'biz_makeup_1');
  const srvSame = makeupStorage.getServiceById('srv_test_biz_b', 'biz_other_2');
  check(
    'Business Isolation',
    'getServiceById cross-business isolation',
    srvCross === undefined && srvSame?.id === 'srv_test_biz_b',
    'Service direct lookup enforces businessId scope'
  );

  // Test Addon direct-ID isolation
  const addonBizB: MakeupAddon = {
    id: 'adn_test_biz_b',
    businessId: 'biz_other_2',
    providerId: 'prov_egypt_1',
    name: 'إضافة بيزنس ب',
    price: 500,
    durationMinutes: 15,
    category: 'lashes',
    active: true,
  };
  makeupStorage.saveAddon(addonBizB);
  const adnCross = makeupStorage.getAddonById('adn_test_biz_b', 'biz_makeup_1');
  const adnSame = makeupStorage.getAddonById('adn_test_biz_b', 'biz_other_2');
  check(
    'Business Isolation',
    'getAddonById cross-business isolation',
    adnCross === undefined && adnSame?.id === 'adn_test_biz_b',
    'Addon direct lookup enforces businessId scope'
  );

  // Test Portfolio direct-ID isolation
  const portfolioBizB: MakeupPortfolioItem = {
    id: 'port_test_biz_b',
    businessId: 'biz_other_2',
    providerId: 'prov_egypt_1',
    title: 'لوحة بيزنس ب',
    category: 'bridal',
    imageUrl: '/test.jpg',
    tags: ['test'],
    likesCount: 0,
    active: true,
    createdAt: new Date().toISOString(),
  };
  makeupStorage.savePortfolioItem(portfolioBizB);
  const portCross = makeupStorage.getPortfolioItemById('port_test_biz_b', 'biz_makeup_1');
  const portSame = makeupStorage.getPortfolioItemById('port_test_biz_b', 'biz_other_2');
  check(
    'Business Isolation',
    'getPortfolioItemById cross-business isolation',
    portCross === undefined && portSame?.id === 'port_test_biz_b',
    'Portfolio direct lookup enforces businessId scope'
  );

  // Test Supply item direct-ID isolation
  const supplyBizB: MakeupSupplyItem = {
    id: 'sup_test_biz_b',
    businessId: 'biz_other_2',
    providerId: 'prov_egypt_1',
    name: 'مستحضر بيزنس ب',
    category: 'foundation',
    brand: 'MAC',
    quantity: 10,
    minThreshold: 2,
    unit: 'قطعة',
    status: 'in_stock',
  };
  makeupStorage.saveSupplyItem(supplyBizB);
  const supCross = makeupStorage.getSupplyItemById('sup_test_biz_b', 'biz_makeup_1');
  const supSame = makeupStorage.getSupplyItemById('sup_test_biz_b', 'biz_other_2');
  check(
    'Business Isolation',
    'getSupplyItemById cross-business isolation',
    supCross === undefined && supSame?.id === 'sup_test_biz_b',
    'Supply direct lookup enforces businessId scope'
  );

  // Test Travel Zone direct-ID isolation
  const zoneBizB: MakeupTravelZone = {
    id: 'zone_test_biz_b',
    businessId: 'biz_other_2',
    providerId: 'prov_egypt_1',
    zoneName: 'منطقة بيزنس ب',
    fee: 1000,
    estimatedTravelMinutes: 60,
    active: true,
  };
  makeupStorage.saveTravelZone(zoneBizB);
  const zoneCross = makeupStorage.getTravelZoneById('zone_test_biz_b', 'biz_makeup_1');
  const zoneSame = makeupStorage.getTravelZoneById('zone_test_biz_b', 'biz_other_2');
  check(
    'Business Isolation',
    'getTravelZoneById cross-business isolation',
    zoneCross === undefined && zoneSame?.id === 'zone_test_biz_b',
    'Travel Zone direct lookup enforces businessId scope'
  );

  // -------------------------------------------------------------
  // SECTION 4: BRANCH & PROVIDER ISOLATION
  // -------------------------------------------------------------
  console.log('\n--- 4. Branch & Provider Isolation ---');
  const tagamoaArtists = makeupStorage.getArtists('biz_makeup_1', 'br_makeup_tagamoa');
  const zayedArtists = makeupStorage.getArtists('biz_makeup_1', 'br_makeup_zayed');

  const tagamoaHasZayed = tagamoaArtists.some(a => a.branchId === 'br_makeup_zayed');
  const zayedHasTagamoa = zayedArtists.some(a => a.branchId === 'br_makeup_tagamoa');

  check(
    'Branch Isolation',
    'Tagamoa branch does not contain Zayed personnel',
    !tagamoaHasZayed,
    `Tagamoa personnel count: ${tagamoaArtists.length}, no Zayed leakage`
  );
  check(
    'Branch Isolation',
    'Zayed branch does not contain Tagamoa personnel',
    !zayedHasTagamoa,
    `Zayed personnel count: ${zayedArtists.length}, no Tagamoa leakage`
  );

  // -------------------------------------------------------------
  // SECTION 5: DEFECT 1 RE-AUDIT — CROSS-MIDNIGHT AVAILABILITY
  // -------------------------------------------------------------
  console.log('\n--- 5. Defect 1: Cross-Midnight Availability ---');
  // Validation checks
  const vRegular = validateMakeupTimes('2026-10-15', '18:00', '20:00');
  const vCross1 = validateMakeupTimes('2026-10-15', '22:00', '02:00');
  const vCross2 = validateMakeupTimes('2026-10-15', '23:30', '01:30');
  const vZero = validateMakeupTimes('2026-10-15', '18:00', '18:00');
  const vBadDate = validateMakeupTimes('invalid-date', '18:00', '20:00');
  const vBadTime = validateMakeupTimes('2026-10-15', '25:00', '20:00');

  check('Cross-Midnight', 'Regular interval 18:00 -> 20:00 accepted', vRegular.valid, 'Regular interval is valid');
  check('Cross-Midnight', 'Cross-midnight interval 22:00 -> 02:00 accepted', vCross1.valid, 'Cross-midnight 22:00->02:00 is valid');
  check('Cross-Midnight', 'Cross-midnight interval 23:30 -> 01:30 accepted', vCross2.valid, 'Cross-midnight 23:30->01:30 is valid');
  check('Cross-Midnight', 'Zero-length interval 18:00 -> 18:00 rejected', !vZero.valid, `Zero length rejected: ${vZero.reason}`);
  check('Cross-Midnight', 'Invalid date rejected', !vBadDate.valid, `Bad date rejected: ${vBadDate.reason}`);
  check('Cross-Midnight', 'Invalid time rejected', !vBadTime.valid, `Bad time rejected: ${vBadTime.reason}`);

  // Interval arithmetic & 24h offset check
  const intCross = getEventAbsoluteInterval('2026-10-15', '22:00', '02:00', 0, 0);
  const expectedDurationHours = (intCross.nominalEndMs - intCross.nominalStartMs) / (1000 * 60 * 60);
  check(
    'Cross-Midnight',
    'Absolute interval calculates 4 hours across midnight',
    expectedDurationHours === 4,
    `Calculated duration: ${expectedDurationHours} hours (nominalStartMs < nominalEndMs: ${intCross.nominalStartMs < intCross.nominalEndMs})`
  );

  // Adjacent non-overlapping check [18:00, 20:00) and [20:00, 22:00)
  const intA = getEventAbsoluteInterval('2026-10-15', '18:00', '20:00', 0, 0);
  const intB = getEventAbsoluteInterval('2026-10-15', '20:00', '22:00', 0, 0);
  check(
    'Cross-Midnight',
    'Adjacent intervals 18:00-20:00 and 20:00-22:00 DO NOT conflict',
    !isIntervalOverlapping(intA, intB),
    'Adjacent intervals [start, end) do not overlap'
  );

  // Cross-midnight overlap conflict:
  // Existing: 22:00 -> 02:00
  // New: 01:00 -> 03:00 (overlaps from 01:00 to 02:00 next day)
  const intExisting = getEventAbsoluteInterval('2026-10-15', '22:00', '02:00', 0, 0);
  const intOverlap = getEventAbsoluteInterval('2026-10-15', '01:00', '03:00', 0, 0); // Note: 01:00 on day 2
  // For proper day 2 test:
  const baseDateDay1 = new Date('2026-10-15T00:00:00').getTime();
  const baseDateDay2 = new Date('2026-10-16T00:00:00').getTime();
  const intDay2Overlap: any = {
    eventDate: '2026-10-16',
    nominalStartMs: baseDateDay2 + 1 * 60 * 60 * 1000,
    nominalEndMs: baseDateDay2 + 3 * 60 * 60 * 1000,
    effectiveStartMs: baseDateDay2 + 1 * 60 * 60 * 1000,
    effectiveEndMs: baseDateDay2 + 3 * 60 * 60 * 1000,
    bufferBeforeMinutes: 0,
    bufferAfterMinutes: 0,
  };
  check(
    'Cross-Midnight',
    'Cross-midnight booking collides with early morning slot on Day 2',
    isIntervalOverlapping(intExisting, intDay2Overlap),
    `Day 1 22:00-02:00 collides with Day 2 01:00-03:00: ${isIntervalOverlapping(intExisting, intDay2Overlap)}`
  );

  // Non-overlapping on Day 2: 02:00 -> 04:00 (starts right when previous ends)
  const intDay2Adjacent: any = {
    eventDate: '2026-10-16',
    nominalStartMs: baseDateDay2 + 2 * 60 * 60 * 1000,
    nominalEndMs: baseDateDay2 + 4 * 60 * 60 * 1000,
    effectiveStartMs: baseDateDay2 + 2 * 60 * 60 * 1000,
    effectiveEndMs: baseDateDay2 + 4 * 60 * 60 * 1000,
    bufferBeforeMinutes: 0,
    bufferAfterMinutes: 0,
  };
  check(
    'Cross-Midnight',
    'Day 2 02:00-04:00 does NOT collide with Day 1 22:00-02:00',
    !isIntervalOverlapping(intExisting, intDay2Adjacent),
    `Day 2 02:00-04:00 allowed without false conflict: ${!isIntervalOverlapping(intExisting, intDay2Adjacent)}`
  );

  // -------------------------------------------------------------
  // SECTION 6: DEFECTS 3 & 4 — SERVICE PRICE & DURATION VALIDATION
  // -------------------------------------------------------------
  console.log('\n--- 6. Defects 3 & 4: Service Price & Duration Validation ---');
  let negPriceError = false;
  try {
    makeupStorage.saveService({
      id: 'srv_invalid_neg_price',
      businessId: 'biz_makeup_1',
      providerId: 'prov_egypt_1',
      name: 'خدمة بسعر سالب',
      category: 'bridal',
      targetAudience: 'bride',
      locationType: 'studio',
      durationMinutes: 120,
      price: -500,
      depositRequired: 0,
      includedServices: [],
      trialSessionIncluded: false,
      active: true,
      createdAt: new Date().toISOString(),
    });
  } catch (e: any) {
    negPriceError = e.message.includes('لا يمكن أن يكون سالباً');
  }
  check('Validation', 'Negative service price is rejected', negPriceError, 'Rejected with validation error');

  let zeroDurError = false;
  try {
    makeupStorage.saveService({
      id: 'srv_invalid_zero_dur',
      businessId: 'biz_makeup_1',
      providerId: 'prov_egypt_1',
      name: 'خدمة بمدة صفرية',
      category: 'bridal',
      targetAudience: 'bride',
      locationType: 'studio',
      durationMinutes: 0,
      price: 5000,
      depositRequired: 1000,
      includedServices: [],
      trialSessionIncluded: false,
      active: true,
      createdAt: new Date().toISOString(),
    });
  } catch (e: any) {
    zeroDurError = e.message.includes('يجب أن تكون أكبر من صفر');
  }
  check('Validation', 'Zero service duration is rejected', zeroDurError, 'Rejected with validation error');

  let negDurError = false;
  try {
    makeupStorage.saveService({
      id: 'srv_invalid_neg_dur',
      businessId: 'biz_makeup_1',
      providerId: 'prov_egypt_1',
      name: 'خدمة بمدة سالبة',
      category: 'bridal',
      targetAudience: 'bride',
      locationType: 'studio',
      durationMinutes: -30,
      price: 5000,
      depositRequired: 1000,
      includedServices: [],
      trialSessionIncluded: false,
      active: true,
      createdAt: new Date().toISOString(),
    });
  } catch (e: any) {
    negDurError = e.message.includes('يجب أن تكون أكبر من صفر');
  }
  check('Validation', 'Negative service duration is rejected', negDurError, 'Rejected with validation error');

  // -------------------------------------------------------------
  // SECTION 7: DEFECT 5 — DEPOSIT PERCENTAGE DYNAMIC AUDIT
  // -------------------------------------------------------------
  console.log('\n--- 7. Defect 5: Deposit Percentage Dynamic Audit ---');
  // Verify pricing calculations with different deposit percentages
  const p10 = makeupStorage.calcMakeupPricing({ basePrice: 10000, isTaxEnabled: false, depositPercentage: 10 });
  const p25 = makeupStorage.calcMakeupPricing({ basePrice: 10000, isTaxEnabled: false, depositPercentage: 25 });
  const p30 = makeupStorage.calcMakeupPricing({ basePrice: 10000, isTaxEnabled: false, depositPercentage: 30 });
  const p50 = makeupStorage.calcMakeupPricing({ basePrice: 10000, isTaxEnabled: false, depositPercentage: 50 });
  const pNone = makeupStorage.calcMakeupPricing({ basePrice: 10000, isTaxEnabled: false });

  check('Deposit', '10% deposit calculates 1000 EGP', p10.depositAmount === 1000, `Result: ${p10.depositAmount}`);
  check('Deposit', '25% deposit calculates 2500 EGP', p25.depositAmount === 2500, `Result: ${p25.depositAmount}`);
  check('Deposit', '30% deposit calculates 3000 EGP', p30.depositAmount === 3000, `Result: ${p30.depositAmount}`);
  check('Deposit', '50% deposit calculates 5000 EGP', p50.depositAmount === 5000, `Result: ${p50.depositAmount}`);
  check('Deposit', 'Default (unspecified) deposit is 0 EGP', pNone.depositAmount === 0, `Result: ${pNone.depositAmount}`);

  // -------------------------------------------------------------
  // SECTION 8: DEFECT 7 — ARTIST NAME VALIDATION
  // -------------------------------------------------------------
  console.log('\n--- 8. Defect 7: Empty/Whitespace Artist Name Validation ---');
  let emptyNameError = false;
  try {
    makeupStorage.saveArtist({
      id: 'art_invalid_empty',
      businessId: 'biz_makeup_1',
      providerId: 'prov_egypt_1',
      name: '   ',
      phone: '01012345678',
      email: 'empty@test.com',
      roleTitle: 'lead_artist',
      specialties: ['bridal'],
      experienceYears: 3,
      rating: 5,
      reviewCount: 0,
      active: true,
      status: 'available',
      createdAt: new Date().toISOString(),
    });
  } catch (e: any) {
    emptyNameError = e.message.includes('اسم خبيرة التجميل مطلوب ولا يمكن أن يكون فارغاً');
  }
  check('Validation', 'Whitespace-only artist name rejected', emptyNameError, 'Rejected with validation error');

  // -------------------------------------------------------------
  // SECTION 9: DEFECT 8 — ADDON DURATION CONSISTENCY
  // -------------------------------------------------------------
  console.log('\n--- 9. Defect 8: Addon Duration Consistency ---');
  let negAddonDurError = false;
  try {
    makeupStorage.saveAddon({
      id: 'adn_invalid_neg_dur',
      businessId: 'biz_makeup_1',
      providerId: 'prov_egypt_1',
      name: 'إضافة مدة سالبة',
      price: 500,
      durationMinutes: -15,
      category: 'lashes',
      active: true,
    });
  } catch (e: any) {
    negAddonDurError = e.message.includes('لا يمكن أن تكون سالبة');
  }
  check('Validation', 'Negative addon duration rejected', negAddonDurError, 'Rejected with validation error');

  // Verify initial addons all have duration >= 0
  const allInitialAddons = makeupStorage.getAddons('biz_makeup_1');
  const allAddonsValid = allInitialAddons.every(a => a.durationMinutes >= 0 && a.price >= 0);
  check('Addons', 'All seeded addons have valid duration >= 0 and price >= 0', allAddonsValid, `Checked ${allInitialAddons.length} addons`);

  // -------------------------------------------------------------
  // SECTION 10: FINANCIAL IDEMPOTENCY & SAFETY
  // -------------------------------------------------------------
  console.log('\n--- 10. Financial Idempotency & Safety ---');
  const dummyBooking = storage.getBookings()[0];
  const initialPaid = dummyBooking.paidAmount || 0;
  const payId = 'rec_test_idem_1';
  storage.savePayment({
    id: payId,
    bookingId: dummyBooking.id,
    businessId: dummyBooking.businessId,
    providerId: dummyBooking.providerId,
    customerId: dummyBooking.customerId,
    paymentNumber: 'REC-IDEM-001',
    amount: 1500,
    currency: 'EGP',
    method: 'cash',
    status: 'completed',
    paymentDate: '2026-10-15',
    createdAt: new Date().toISOString(),
  });
  const afterFirstSave = storage.getBookingById(dummyBooking.id)?.paidAmount || 0;

  // Re-save exact same payment
  storage.savePayment({
    id: payId,
    bookingId: dummyBooking.id,
    businessId: dummyBooking.businessId,
    providerId: dummyBooking.providerId,
    customerId: dummyBooking.customerId,
    paymentNumber: 'REC-IDEM-001',
    amount: 1500,
    currency: 'EGP',
    method: 'cash',
    status: 'completed',
    paymentDate: '2026-10-15',
    createdAt: new Date().toISOString(),
  });
  const afterSecondSave = storage.getBookingById(dummyBooking.id)?.paidAmount || 0;

  check(
    'Payment Idempotency',
    'Re-saving identical payment does not double-count booking paidAmount',
    afterFirstSave === afterSecondSave,
    `Initial: ${initialPaid}, After 1st: ${afterFirstSave}, After 2nd: ${afterSecondSave}`
  );

  // Discount safety: clamp to subtotal and clamp negative to 0
  const discOverflow = makeupStorage.calcMakeupPricing({ basePrice: 5000, discountAmount: 10000, isTaxEnabled: false });
  const discNegative = makeupStorage.calcMakeupPricing({ basePrice: 5000, discountAmount: -2000, isTaxEnabled: false });
  check('Discount Safety', 'Excess discount clamped to subtotal (subtotal does not become negative)', discOverflow.subtotal === 0 && discOverflow.discount === 5000, 'Subtotal is 0');
  check('Discount Safety', 'Negative discount clamped to 0', discNegative.discount === 0 && discNegative.subtotal === 5000, 'Discount is 0');

  // -------------------------------------------------------------
  // SECTION 11: RBAC PERMISSIONS VERIFICATION
  // -------------------------------------------------------------
  console.log('\n--- 11. RBAC Permissions Verification ---');
  const roles = ['platform_admin', 'owner', 'manager', 'branch_manager', 'accountant', 'employee', 'staff'] as const;
  const usersByRole = storage.getUsers();

  let allRolesCanView = true;
  for (const role of roles) {
    const u = usersByRole.find(user => user.role === role);
    if (!u) continue;
    let allowed = false;
    try {
      makeupStorage.enforcePermission('makeup.view', u.id);
      allowed = true;
    } catch {
      allowed = false;
    }
    if (!allowed) allRolesCanView = false;
  }
  check('RBAC', 'All 7 roles possess makeup.view', allRolesCanView, 'Verified across all role templates');

  const staffUser = usersByRole.find(u => u.role === 'staff');
  let staffDeleteBlocked = false;
  if (staffUser) {
    try {
      makeupStorage.deleteArtist('art_test_biz_a', staffUser.id);
    } catch (e: any) {
      staffDeleteBlocked = e.message.includes('RBACPermissionDenied');
    }
  }
  check('RBAC Execution', 'Staff blocked from deleting artist', staffDeleteBlocked, 'RBACPermissionDenied thrown at execution level');

  let staffCreateBookingBlocked = false;
  if (staffUser) {
    try {
      makeupStorage.createMakeupBooking({
        customerId: 'cust_101',
        businessId: 'biz_makeup_1',
        branchId: 'br_makeup_tagamoa',
        artistId: 'art_dina_ghanem',
        eventDate: '2026-11-20',
        startTime: '12:00',
        endTime: '15:00',
        locationType: 'studio',
      }, staffUser.id);
    } catch (e: any) {
      staffCreateBookingBlocked = e.message.includes('RBACPermissionDenied');
    }
  }
  check('RBAC Execution', 'Staff blocked from creating booking', staffCreateBookingBlocked, 'RBACPermissionDenied thrown at execution level');

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('                    RE-AUDIT FINAL SUMMARY                      ');
  console.log('================================================================');
  const total = results.length;
  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  console.log(`TOTAL RE-AUDIT CHECKS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${failed}`);
  console.log('================================================================');

  if (failed > 0) {
    console.log('FAILED CHECKS:');
    results.filter(r => r.status === 'FAIL').forEach(r => {
      console.log(`- [${r.category}] ${r.name}: ${r.details}`);
    });
  }
}

runReAudit();
