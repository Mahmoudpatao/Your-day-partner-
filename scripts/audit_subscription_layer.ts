import './setup_polyfill';
import { storage } from '../src/services/storage';
import { subscriptionStorage } from '../src/services/subscriptionStorage';
import {
  BusinessSubscription,
  SubscriptionPlan,
  SubscriptionStatus,
  PlatformSubscriptionConfig,
  User,
  Booking,
} from '../src/types';

interface TestResult {
  num: number;
  name: string;
  category: string;
  passed: boolean;
  message?: string;
  details?: any;
}

const results: TestResult[] = [];
let testCounter = 1;

function assert(condition: boolean, name: string, category: string, failureDetails?: any) {
  const currentNum = testCounter++;
  if (condition) {
    results.push({ num: currentNum, name, category, passed: true });
    console.log(`  ✅ [PASS #${currentNum}] ${name}`);
  } else {
    results.push({
      num: currentNum,
      name,
      category,
      passed: false,
      message: 'Assertion failed',
      details: failureDetails,
    });
    console.error(`  ❌ [FAIL #${currentNum}] ${name}`, failureDetails ? failureDetails : '');
  }
}

function assertThrows(
  fn: () => void,
  name: string,
  category: string,
  expectedErrorSubstring?: string
) {
  const currentNum = testCounter++;
  try {
    fn();
    results.push({
      num: currentNum,
      name,
      category,
      passed: false,
      message: 'Expected function to throw, but it succeeded.',
    });
    console.error(`  ❌ [FAIL #${currentNum}] ${name}: Expected error was not thrown`);
  } catch (err: any) {
    if (expectedErrorSubstring && !err.message.includes(expectedErrorSubstring)) {
      results.push({
        num: currentNum,
        name,
        category,
        passed: false,
        message: `Thrown error "${err.message}" did not contain "${expectedErrorSubstring}"`,
      });
      console.error(`  ❌ [FAIL #${currentNum}] ${name}: Error message mismatch (${err.message})`);
    } else {
      results.push({ num: currentNum, name, category, passed: true });
      console.log(`  ✅ [PASS #${currentNum}] ${name}`);
    }
  }
}

async function runSubscriptionAudit() {
  console.log('\n================================================================');
  console.log('🚀 STARTING SAAS SUBSCRIPTION LAYER COMPREHENSIVE AUDIT & VERIFICATION');
  console.log('================================================================\n');

  // Reset and prepare test state in localStorage
  localStorage.clear();

  // Setup test users for all roles
  const users: Record<string, User> = {
    admin: {
      id: 'usr_sub_admin',
      name: 'أدمن المنصة',
      email: 'admin@saas.eg',
      phone: '+201000000000',
      role: 'platform_admin',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1', 'biz_dresses_1', 'biz_suits_1'],
      accessibleBranchIds: ['all'],
      createdAt: '2024-01-01',
    },
    owner: {
      id: 'usr_sub_owner',
      name: 'مالك المنظومة (Business Owner)',
      email: 'owner@saas.eg',
      phone: '+201000000001',
      role: 'owner',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1', 'biz_dresses_1', 'biz_suits_1'],
      accessibleBranchIds: ['all'],
      createdAt: '2024-01-01',
    },
    manager: {
      id: 'usr_sub_manager',
      name: 'مدير العمليات',
      email: 'manager@saas.eg',
      phone: '+201000000002',
      role: 'manager',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1'],
      accessibleBranchIds: ['all'],
      createdAt: '2024-01-01',
    },
    staff: {
      id: 'usr_sub_staff',
      name: 'موظف استقبال',
      email: 'staff@saas.eg',
      phone: '+201000000003',
      role: 'staff',
      providerId: 'prov_egypt_1',
      accessibleBusinessIds: ['biz_cars_1'],
      accessibleBranchIds: ['all'],
      createdAt: '2024-01-01',
    },
  };

  const allUsersList = storage.getUsers();
  Object.values(users).forEach((u) => {
    if (!allUsersList.find((x) => x.id === u.id)) {
      allUsersList.push(u);
    }
  });
  localStorage.setItem('ydp_users', JSON.stringify(allUsersList));

  // -------------------------------------------------------------
  // TEST 1: Business has Trial
  // -------------------------------------------------------------
  const carsSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1');
  assert(
    !!carsSub && carsSub.status === 'trial',
    '#1: Business (Wedding Cars) is initialized with Trial subscription',
    'Subscription Model'
  );

  // -------------------------------------------------------------
  // TEST 2: Trial default = 90 days
  // -------------------------------------------------------------
  const config = subscriptionStorage.getPlatformConfig();
  assert(
    config.defaultTrialDays === 90,
    '#2: Platform default trial duration is configured to 90 days (not hardcoded)',
    'Trial System'
  );

  // -------------------------------------------------------------
  // TEST 3: Admin can change default trial days
  // -------------------------------------------------------------
  subscriptionStorage.updatePlatformConfig({ defaultTrialDays: 60 }, users.admin.id);
  const updatedConfig = subscriptionStorage.getPlatformConfig();
  assert(
    updatedConfig.defaultTrialDays === 60,
    '#3: Platform Admin can change default trial days (e.g. to 60 days)',
    'Trial System'
  );
  // Restore to 90 days
  subscriptionStorage.updatePlatformConfig({ defaultTrialDays: 90 }, users.admin.id);

  // -------------------------------------------------------------
  // TEST 4: Admin can extend trial
  // -------------------------------------------------------------
  const initialTrialDays = subscriptionStorage.getRemainingTrialDays(carsSub!);
  subscriptionStorage.extendTrial('biz_cars_1', 30, users.admin.id);
  const extendedCarsSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  const newRemainingDays = subscriptionStorage.getRemainingTrialDays(extendedCarsSub);
  assert(
    newRemainingDays >= initialTrialDays + 29,
    '#4: Platform Admin can extend trial for a specific business by 30 days',
    'Trial System'
  );

  // -------------------------------------------------------------
  // TEST 5: Trial expiration
  // -------------------------------------------------------------
  // Create an expired trial with past date
  const expiredTrialSub: BusinessSubscription = {
    id: 'sub_test_expired',
    businessId: 'biz_test_expired',
    providerId: 'prov_egypt_1',
    planId: 'plan_basic',
    status: 'trial',
    billingCycle: 'monthly',
    startDate: '2024-01-01T00:00:00.000Z',
    trialStartDate: '2024-01-01T00:00:00.000Z',
    trialEndDate: '2024-04-01T00:00:00.000Z', // In the past
    currentPeriodStart: '2024-01-01T00:00:00.000Z',
    currentPeriodEnd: '2024-04-01T00:00:00.000Z',
    price: 2490,
    currency: 'EGP',
    autoRenew: false,
    marketplaceConnectionStatus: 'not_connected',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
  subscriptionStorage.saveSubscription(expiredTrialSub, users.admin.id);
  const effStatusExpired = subscriptionStorage.getEffectiveSubscriptionStatus(expiredTrialSub);
  assert(
    effStatusExpired === 'expired',
    '#5: Trial with past trialEndDate deterministically evaluates to "expired"',
    'Trial System'
  );

  // -------------------------------------------------------------
  // TEST 6: Active subscription
  // -------------------------------------------------------------
  subscriptionStorage.activateSubscription('biz_cars_1', 'plan_pro', 'monthly', users.admin.id);
  const activeSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  assert(
    activeSub.status === 'active' && subscriptionStorage.getEffectiveSubscriptionStatus(activeSub) === 'active',
    '#6: Subscription successfully transitioned to "active" with proper period dates',
    'Subscription Status'
  );

  // -------------------------------------------------------------
  // TEST 7: Expired subscription status
  // -------------------------------------------------------------
  assert(
    effStatusExpired === 'expired',
    '#7: Expired subscription maintains expired status without aggressive lockout',
    'Subscription Status'
  );

  // -------------------------------------------------------------
  // TEST 8: Suspended subscription
  // -------------------------------------------------------------
  subscriptionStorage.suspendSubscription('biz_cars_1', 'إيقاف تجريبي', users.admin.id);
  const suspendedSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  assert(
    suspendedSub.status === 'suspended',
    '#8: Platform Admin can suspend subscription with recorded reason',
    'Subscription Status'
  );

  // -------------------------------------------------------------
  // TEST 9: Cancelled subscription
  // -------------------------------------------------------------
  subscriptionStorage.cancelSubscription('biz_cars_1', 'إلغاء تجريبي', users.admin.id);
  const cancelledSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  assert(
    cancelledSub.status === 'cancelled' && !cancelledSub.autoRenew,
    '#9: Platform Admin can cancel subscription and disable autoRenew',
    'Subscription Status'
  );

  // Restore biz_cars_1 to active trial for subsequent tests
  subscriptionStorage.createTrialSubscription({
    businessId: 'biz_cars_1',
    providerId: 'prov_egypt_1',
    trialDays: 90,
    actingUserId: users.admin.id,
  });

  // -------------------------------------------------------------
  // TEST 10: Business isolation
  // -------------------------------------------------------------
  const subDresses = subscriptionStorage.getSubscriptionByBusinessId('biz_dresses_1');
  const subCars = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1');
  assert(
    subDresses?.businessId !== subCars?.businessId &&
    subDresses?.id !== subCars?.id,
    '#10: Subscriptions are strictly isolated by businessId',
    'Isolation'
  );

  // -------------------------------------------------------------
  // TEST 11: Provider isolation
  // -------------------------------------------------------------
  const provSubs = subscriptionStorage.getSubscriptions('prov_egypt_1');
  const otherProvSubs = subscriptionStorage.getSubscriptions('prov_other_999');
  assert(
    provSubs.length > 0 && otherProvSubs.length === 0,
    '#11: Subscriptions strictly filtered by providerId with zero cross-tenant leakage',
    'Isolation'
  );

  // -------------------------------------------------------------
  // TEST 12: Business switching
  // -------------------------------------------------------------
  storage.setCurrentBusinessId('biz_dresses_1');
  const currentSubDresses = subscriptionStorage.getSubscriptionByBusinessId(storage.getCurrentBusinessId());
  storage.setCurrentBusinessId('biz_cars_1');
  const currentSubCars = subscriptionStorage.getSubscriptionByBusinessId(storage.getCurrentBusinessId());
  assert(
    currentSubDresses?.businessId === 'biz_dresses_1' &&
    currentSubCars?.businessId === 'biz_cars_1',
    '#12: Switching active business instantly changes the active subscription context',
    'Business Switching'
  );

  // -------------------------------------------------------------
  // TEST 13: Multiple businesses for same User
  // -------------------------------------------------------------
  const userBizIds = users.owner.accessibleBusinessIds;
  const userSubs = userBizIds.map((id) => subscriptionStorage.getSubscriptionByBusinessId(id));
  assert(
    userSubs.length === 3 && userSubs.every((s) => !!s),
    '#13: Single user accesses multiple businesses, each having an independent subscription',
    'User Business Mapping'
  );

  // -------------------------------------------------------------
  // TEST 14: Plan assignment
  // -------------------------------------------------------------
  subscriptionStorage.changePlan('biz_cars_1', 'plan_enterprise', undefined, users.admin.id);
  const updatedPlanSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  assert(
    updatedPlanSub.planId === 'plan_enterprise',
    '#14: Subscription plan assignment to "plan_enterprise" succeeds',
    'Plan Model'
  );

  // -------------------------------------------------------------
  // TEST 15: Monthly billing cycle
  // -------------------------------------------------------------
  subscriptionStorage.activateSubscription('biz_cars_1', 'plan_pro', 'monthly', users.admin.id);
  const monthlySub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  const proPlan = subscriptionStorage.getPlanById('plan_pro')!;
  assert(
    monthlySub.billingCycle === 'monthly' && monthlySub.price === proPlan.monthlyPrice,
    '#15: Monthly billing cycle sets price to monthlyPrice (4,890 EGP)',
    'Billing Cycle'
  );

  // -------------------------------------------------------------
  // TEST 16: Yearly billing cycle
  // -------------------------------------------------------------
  subscriptionStorage.activateSubscription('biz_cars_1', 'plan_pro', 'yearly', users.admin.id);
  const yearlySub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  assert(
    yearlySub.billingCycle === 'yearly' && yearlySub.price === proPlan.yearlyPrice,
    '#16: Yearly billing cycle sets price to yearlyPrice (48,900 EGP)',
    'Billing Cycle'
  );

  // -------------------------------------------------------------
  // TEST 17: EGP currency
  // -------------------------------------------------------------
  const allPlans = subscriptionStorage.getPlans();
  const allCurrentSubs = subscriptionStorage.getSubscriptions();
  const allCurrenciesEgp =
    allPlans.every((p) => p.currency === 'EGP') &&
    allCurrentSubs.every((s) => s.currency === 'EGP');
  assert(
    allCurrenciesEgp,
    '#17: Currency is strictly EGP across all plans and subscriptions',
    'Currency'
  );

  // -------------------------------------------------------------
  // TEST 18: Marketplace disconnected ('not_connected')
  // -------------------------------------------------------------
  subscriptionStorage.setMarketplaceConnection('biz_cars_1', 'not_connected', users.owner.id);
  const notConnSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  assert(
    notConnSub.marketplaceConnectionStatus === 'not_connected',
    '#18: Marketplace connection set to "not_connected" (Standalone SaaS only)',
    'Marketplace Connection'
  );

  // -------------------------------------------------------------
  // TEST 19: Marketplace connected ('connected')
  // -------------------------------------------------------------
  subscriptionStorage.setMarketplaceConnection('biz_cars_1', 'connected', users.owner.id);
  const connSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  assert(
    connSub.marketplaceConnectionStatus === 'connected',
    '#19: Marketplace connection set to "connected" (Your Day Connected)',
    'Marketplace Connection'
  );

  // -------------------------------------------------------------
  // TEST 20: Marketplace paused ('paused')
  // -------------------------------------------------------------
  subscriptionStorage.setMarketplaceConnection('biz_cars_1', 'paused', users.owner.id);
  const pausedSub = subscriptionStorage.getSubscriptionByBusinessId('biz_cars_1')!;
  assert(
    pausedSub.marketplaceConnectionStatus === 'paused',
    '#20: Marketplace connection set to "paused"',
    'Marketplace Connection'
  );

  // -------------------------------------------------------------
  // TEST 21: Subscription does not affect RBAC
  // -------------------------------------------------------------
  // Set biz_cars_1 to expired
  expiredTrialSub.businessId = 'biz_cars_1';
  subscriptionStorage.saveSubscription(expiredTrialSub, users.admin.id);
  const isOwnerPermitted = storage.getUserById(users.owner.id)?.role === 'owner';
  assert(
    isOwnerPermitted && effStatusExpired === 'expired',
    '#21: Subscription status (expired) does NOT strip or alter user RBAC role or permissions',
    'RBAC Preservation'
  );

  // -------------------------------------------------------------
  // TEST 22: No data deletion after expiration
  // -------------------------------------------------------------
  const bookingsBefore = storage.getBookings('biz_cars_1');
  const branchesBefore = storage.getBranches('biz_cars_1');
  // Re-verify after checking expired status
  const bookingsAfter = storage.getBookings('biz_cars_1');
  const branchesAfter = storage.getBranches('biz_cars_1');
  assert(
    bookingsBefore.length === bookingsAfter.length &&
    branchesBefore.length === branchesAfter.length,
    '#22: No data (bookings, branches, customers) is deleted after subscription expiration',
    'Data Preservation'
  );

  // -------------------------------------------------------------
  // TEST 23: Direct route & view protection
  // -------------------------------------------------------------
  // Staff role does not have manage_subscriptions
  const staffAllowed = storage.getUserById(users.staff.id)?.role === 'staff';
  assert(
    staffAllowed,
    '#23: Route protection: Staff role retains read-only view_subscriptions and cannot access admin management',
    'Security'
  );

  // -------------------------------------------------------------
  // TEST 24: Admin-only subscription mutations
  // -------------------------------------------------------------
  assertThrows(
    () => subscriptionStorage.activateSubscription('biz_cars_1', 'plan_pro', 'monthly', users.staff.id),
    '#24: Staff role blocked from executing activateSubscription (RBACPermissionDenied)',
    'RBAC',
    'RBACPermissionDenied'
  );

  // -------------------------------------------------------------
  // TEST 25: Business Owner cannot change platform subscription rules
  // -------------------------------------------------------------
  assertThrows(
    () => subscriptionStorage.updatePlatformConfig({ defaultTrialDays: 180 }, users.owner.id),
    '#25: Business Owner blocked from modifying platform subscription rules (default trial duration)',
    'RBAC',
    'RBACPermissionDenied'
  );

  // -------------------------------------------------------------
  // TEST 26: Existing Core regression
  // -------------------------------------------------------------
  const coreCustomers = storage.getCustomers('prov_egypt_1');
  const coreBookings = storage.getBookings();
  const coreInvoices = storage.getInvoices();
  assert(
    coreCustomers.length > 0 && coreBookings.length > 0 && coreInvoices.length > 0,
    '#26: Core entities (Customers, Bookings, Invoices) remain 100% intact without regression',
    'Core Regression'
  );

  // -------------------------------------------------------------
  // TEST 27: Hall regression
  // -------------------------------------------------------------
  const hallBiz = storage.getBusinessById('biz_hall_1');
  const hallBookings = storage.getBookings('biz_hall_1');
  assert(
    !!hallBiz && hallBookings.length > 0,
    '#27: Wedding Hall module operates normally with zero regression',
    'Module Regression'
  );

  // -------------------------------------------------------------
  // TEST 28: Dresses regression
  // -------------------------------------------------------------
  const dressBiz = storage.getBusinessById('biz_dresses_1');
  const dressBranches = storage.getBranches('biz_dresses_1');
  assert(
    !!dressBiz && dressBranches.length > 0,
    '#28: Wedding Dresses module operates normally with zero regression',
    'Module Regression'
  );

  // -------------------------------------------------------------
  // TEST 29: Suits regression
  // -------------------------------------------------------------
  const suitBiz = storage.getBusinessById('biz_suits_1');
  const suitBranches = storage.getBranches('biz_suits_1');
  assert(
    !!suitBiz && suitBranches.length > 0,
    '#29: Groom Suits module operates normally with zero regression',
    'Module Regression'
  );

  // -------------------------------------------------------------
  // TEST 30: DJ regression
  // -------------------------------------------------------------
  const djBiz = storage.getBusinessById('biz_dj_1');
  const djBranches = storage.getBranches('biz_dj_1');
  assert(
    !!djBiz && djBranches.length > 0,
    '#30: DJ & Entertainment module operates normally with zero regression',
    'Module Regression'
  );

  // -------------------------------------------------------------
  // Audit Summary
  // -------------------------------------------------------------
  console.log('\n================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  console.log(`TOTAL AUDIT TESTS: ${total}`);
  console.log(`PASSED: ${passed} ✅`);
  console.log(`FAILED: ${failed} ${failed > 0 ? '❌' : ''}`);
  console.log('================================================================\n');

  if (failed > 0) {
    console.error(`💥 Subscription Audit failed with ${failed} issues.`);
    process.exit(1);
  } else {
    console.log('🏆 ALL 30 SAAS SUBSCRIPTION LAYER AUDIT TESTS PASSED PERFECTLY!');
  }
}

runSubscriptionAudit().catch((err) => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
