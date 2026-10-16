import { storage } from './storage';
import {
  BusinessSubscription,
  SubscriptionPlan,
  SubscriptionStatus,
  SubscriptionBillingCycle,
  MarketplaceConnectionStatus,
  PlatformSubscriptionConfig,
  PermissionAction,
  ROLE_PERMISSIONS,
} from '../types';

const SUBSCRIPTION_STORAGE_KEYS = {
  SUBSCRIPTIONS: 'ydp_saas_subscriptions',
  PLANS: 'ydp_saas_plans',
  CONFIG: 'ydp_saas_platform_config',
};

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan_basic',
    name: 'الباقة الأساسية (Starter)',
    nameEn: 'Starter Basic Plan',
    description: 'مثالية للمنشآت والمحلات الناشئة مع نشاط مستقل وموقع تشغيل واحد',
    monthlyPrice: 2490,
    yearlyPrice: 24900,
    currency: 'EGP',
    trialDays: 90,
    features: [
      'نظام SaaS مستقل بالكامل للنشاط المحدد',
      'إدارة فرع رئيسي واحد',
      'حتى 5 موظفين ومنسقين',
      'إدارة الحجوزات والتعاقدات',
      'فواتير ضريبية وسندات قبض إلكترونية',
      'ربط اختياري مع Your Day Marketplace',
    ],
    entitlements: {
      maxBranches: 1,
      maxEmployees: 5,
      maxUsers: 2,
      reports: true,
      advancedReports: false,
      analytics: false,
      inventory: true,
      multiBranch: false,
      marketplaceConnection: true,
    },
    isActive: true,
  },
  {
    id: 'plan_pro',
    name: 'الباقة الاحترافية (Professional)',
    nameEn: 'Professional Pro Plan',
    description: 'الأكثر طلباً للأنشطة التنافسية والمتوسعة مع فروع متعددة وتقارير متقدمة',
    monthlyPrice: 4890,
    yearlyPrice: 48900,
    currency: 'EGP',
    trialDays: 90,
    features: [
      'نظام SaaS تخصصي متكامل',
      'إدارة فروع متعددة (حتى 5 فروع)',
      'حتى 25 موظفاً مع إدارة صلاحيات دقيقة',
      'محرك متقدم للتوفر ومنع التعارض المزدوج',
      'تقارير مالية وأداء تشغيلي تفصيلي',
      'أولوية ظهور ومزامنة في Your Day Marketplace',
    ],
    entitlements: {
      maxBranches: 5,
      maxEmployees: 25,
      maxUsers: 10,
      reports: true,
      advancedReports: true,
      analytics: true,
      inventory: true,
      multiBranch: true,
      marketplaceConnection: true,
    },
    isActive: true,
  },
  {
    id: 'plan_enterprise',
    name: 'باقة الأعمال والشركات الكبرى (Business Enterprise)',
    nameEn: 'Enterprise Business Plan',
    description: 'للسلاسل والشركات الكبرى ذات الفروع غير المحدودة وأعلى معايير الدعم',
    monthlyPrice: 8990,
    yearlyPrice: 89900,
    currency: 'EGP',
    trialDays: 90,
    features: [
      'فروع ومواقع تشغيل غير محدودة',
      'طواقم عمل وموظفين غير محدودين',
      'تحليلات ذكاء أعمال متقدمة ومؤشرات حية',
      'أولوية قصوى للدعم الفني VIP ومدير حساب خاص',
      'تكامل شامل مع سوق Your Day ومزامنة حية',
      'تخصيص الهوية التجارية بالكامل',
    ],
    entitlements: {
      maxBranches: -1,
      maxEmployees: -1,
      maxUsers: -1,
      reports: true,
      advancedReports: true,
      analytics: true,
      inventory: true,
      multiBranch: true,
      marketplaceConnection: true,
      customBranding: true,
      apiAccess: true,
    },
    isActive: true,
  },
];

export const DEFAULT_PLATFORM_CONFIG: PlatformSubscriptionConfig = {
  defaultTrialDays: 90,
  allowedTrialDurations: [30, 60, 90, 120, 180],
  autoTrialOnBusinessCreation: true,
  gracePeriodDays: 7,
  updatedAt: '2024-01-01T00:00:00.000Z',
};

// Initial demo subscriptions for existing businesses
function getInitialSubscriptions(): BusinessSubscription[] {
  const now = new Date();
  const startStr = now.toISOString();

  // 90 days from now for active trials
  const trialEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString();
  // 1 year from now for active paid
  const paidEnd = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'sub_hall_1',
      businessId: 'biz_hall_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_enterprise',
      status: 'active',
      billingCycle: 'yearly',
      startDate: '2024-01-01T00:00:00.000Z',
      currentPeriodStart: startStr,
      currentPeriodEnd: paidEnd,
      price: 89900,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'connected',
      notes: 'اشتراك سنوي نشط لقصر البارون مع ربط متجر Your Day',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: startStr,
    },
    {
      id: 'sub_dresses_1',
      businessId: 'biz_dresses_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_pro',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: startStr,
      trialStartDate: startStr,
      trialEndDate: trialEnd,
      currentPeriodStart: startStr,
      currentPeriodEnd: trialEnd,
      price: 4890,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'connected',
      notes: 'فترة تجريبية 90 يوم لبوتيك الفساتين',
      createdAt: startStr,
      updatedAt: startStr,
    },
    {
      id: 'sub_suits_1',
      businessId: 'biz_suits_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_basic',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: startStr,
      trialStartDate: startStr,
      trialEndDate: trialEnd,
      currentPeriodStart: startStr,
      currentPeriodEnd: trialEnd,
      price: 2490,
      currency: 'EGP',
      autoRenew: false,
      marketplaceConnectionStatus: 'paused',
      notes: 'فترة تجريبية 90 يوم لبدل العريس مع إيقاف مؤقت للربط بالمتجر',
      createdAt: startStr,
      updatedAt: startStr,
    },
    {
      id: 'sub_dj_1',
      businessId: 'biz_dj_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_pro',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: startStr,
      trialStartDate: startStr,
      trialEndDate: trialEnd,
      currentPeriodStart: startStr,
      currentPeriodEnd: trialEnd,
      price: 4890,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'not_connected',
      notes: 'نظام SaaS مستقل لشركة الدي جي بدون ربط بالمتجر',
      createdAt: startStr,
      updatedAt: startStr,
    },
    {
      id: 'sub_cars_1',
      businessId: 'biz_cars_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_pro',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: startStr,
      trialStartDate: startStr,
      trialEndDate: trialEnd,
      currentPeriodStart: startStr,
      currentPeriodEnd: trialEnd,
      price: 4890,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'connected',
      notes: 'فترة تجريبية معتمدة لأسطول سيارات الزفاف (90 يوم)',
      createdAt: startStr,
      updatedAt: startStr,
    },
    {
      id: 'sub_makeup_1',
      businessId: 'biz_makeup_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_pro',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: startStr,
      trialStartDate: startStr,
      trialEndDate: trialEnd,
      currentPeriodStart: startStr,
      currentPeriodEnd: trialEnd,
      price: 4890,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'not_connected',
      notes: 'فترة تجريبية 90 يوم لمركز لمسة حرير لميكب العرائس والجمال',
      createdAt: startStr,
      updatedAt: startStr,
    },
    {
      id: 'sub_barber_1',
      businessId: 'biz_barber_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_pro',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: startStr,
      trialStartDate: startStr,
      trialEndDate: trialEnd,
      currentPeriodStart: startStr,
      currentPeriodEnd: trialEnd,
      price: 4890,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'not_connected',
      notes: 'فترة تجريبية 90 يوم لصالون العريس الملكي للحلاقة والعناية',
      createdAt: startStr,
      updatedAt: startStr,
    },
    {
      id: 'sub_flowers_1',
      businessId: 'biz_flowers_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_pro',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: startStr,
      trialStartDate: startStr,
      trialEndDate: trialEnd,
      currentPeriodStart: startStr,
      currentPeriodEnd: trialEnd,
      price: 4890,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'not_connected',
      notes: 'فترة تجريبية 90 يوم لبوتيك توليب لتصميم زهور وزينة الأعراس',
      createdAt: startStr,
      updatedAt: startStr,
    },
    {
      id: 'sub_accessories_1',
      businessId: 'biz_accessories_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_pro',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: startStr,
      trialStartDate: startStr,
      trialEndDate: trialEnd,
      currentPeriodStart: startStr,
      currentPeriodEnd: trialEnd,
      price: 4890,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'not_connected',
      notes: 'فترة تجريبية 90 يوم لدار بريق لإكسسوارات ومجوهرات الزفاف الملكية',
      createdAt: startStr,
      updatedAt: startStr,
    },
    {
      id: 'sub_acc_1',
      businessId: 'biz_acc_1',
      providerId: 'prov_egypt_1',
      planId: 'plan_pro',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: startStr,
      trialStartDate: startStr,
      trialEndDate: trialEnd,
      currentPeriodStart: startStr,
      currentPeriodEnd: trialEnd,
      price: 4890,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'not_connected',
      notes: 'فترة تجريبية 90 يوم لبريق للألماظ وإكسسوارات العرائس',
      createdAt: startStr,
      updatedAt: startStr,
    },
  ];
}

class SubscriptionStorageService {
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
   * Execution-level permission enforcement
   */
  public enforcePermission(requiredAction: PermissionAction, customUserId?: string): void {
    const userId = customUserId || (typeof storage !== 'undefined' ? storage.getCurrentUserId() : '');
    if (!userId) return; // Permit internal system setup if no active session
    const user = storage.getUserById(userId);
    if (user) {
      const allowedActions = ROLE_PERMISSIONS[user.role] || [];
      if (!allowedActions.includes(requiredAction)) {
        throw new Error(
          `[RBACPermissionDenied] تم رفض العملية بمستوى الاشتراكات. الدور الحالي (${user.role}) لا يملك صلاحية (${requiredAction}).`
        );
      }
    }
  }

  // --- Platform Config ---
  public getPlatformConfig(): PlatformSubscriptionConfig {
    return this.get<PlatformSubscriptionConfig>(
      SUBSCRIPTION_STORAGE_KEYS.CONFIG,
      DEFAULT_PLATFORM_CONFIG
    );
  }

  public updatePlatformConfig(
    config: Partial<PlatformSubscriptionConfig>,
    actingUserId?: string
  ): PlatformSubscriptionConfig {
    this.enforcePermission('manage_subscriptions', actingUserId);

    if (config.defaultTrialDays !== undefined && config.defaultTrialDays <= 0) {
      throw new Error('المدة الافتراضية للفترة التجريبية يجب أن تكون أكبر من صفر.');
    }

    const current = this.getPlatformConfig();
    const updated: PlatformSubscriptionConfig = {
      ...current,
      ...config,
      updatedAt: new Date().toISOString(),
    };
    this.set(SUBSCRIPTION_STORAGE_KEYS.CONFIG, updated);
    return updated;
  }

  // --- Plans Management ---
  public getPlans(): SubscriptionPlan[] {
    return this.get<SubscriptionPlan[]>(
      SUBSCRIPTION_STORAGE_KEYS.PLANS,
      DEFAULT_SUBSCRIPTION_PLANS
    );
  }

  public getPlanById(planId: string): SubscriptionPlan | undefined {
    return this.getPlans().find((p) => p.id === planId);
  }

  public savePlan(plan: SubscriptionPlan, actingUserId?: string): void {
    this.enforcePermission('manage_subscriptions', actingUserId);

    if (!plan.name || !plan.name.trim()) {
      throw new Error('اسم باقة الاشتراك مطلوب.');
    }
    if (plan.monthlyPrice < 0 || plan.yearlyPrice < 0) {
      throw new Error('أسعار الباقات لا يمكن أن تكون سالبة.');
    }

    const list = this.getPlans();
    const idx = list.findIndex((p) => p.id === plan.id);
    if (idx >= 0) {
      list[idx] = plan;
    } else {
      list.push(plan);
    }
    this.set(SUBSCRIPTION_STORAGE_KEYS.PLANS, list);
  }

  // --- Subscriptions Management ---
  public getSubscriptions(providerId?: string): BusinessSubscription[] {
    let list = this.get<BusinessSubscription[]>(
      SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS,
      getInitialSubscriptions()
    );
    if (providerId) {
      list = list.filter((s) => s.providerId === providerId);
    }
    return list;
  }

  public getSubscriptionByBusinessId(businessId: string): BusinessSubscription | undefined {
    const list = this.getSubscriptions();
    return list.find((s) => s.businessId === businessId);
  }

  public saveSubscription(sub: BusinessSubscription, actingUserId?: string): void {
    // Only users with manage_subscriptions can manually save arbitrary subscriptions
    this.enforcePermission('manage_subscriptions', actingUserId);

    const list = this.getSubscriptions();
    const idx = list.findIndex((s) => s.id === sub.id || s.businessId === sub.businessId);
    const now = new Date().toISOString();
    const cleanSub: BusinessSubscription = {
      ...sub,
      updatedAt: now,
    };

    if (idx >= 0) {
      list[idx] = cleanSub;
    } else {
      list.unshift(cleanSub);
    }
    this.set(SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS, list);
  }

  /**
   * Computes the effective subscription status deterministically based on date boundaries.
   * If a subscription is in 'trial' but current date exceeds trialEndDate, it effectively evaluates to 'expired'.
   */
  public getEffectiveSubscriptionStatus(sub: BusinessSubscription): SubscriptionStatus {
    if (!sub) return 'expired';

    // If explicit suspended or cancelled or expired, keep as is
    if (sub.status === 'suspended' || sub.status === 'cancelled' || sub.status === 'expired') {
      return sub.status;
    }

    const now = new Date();

    if (sub.status === 'trial') {
      if (sub.trialEndDate) {
        const end = new Date(sub.trialEndDate);
        if (now.getTime() > end.getTime()) {
          return 'expired';
        }
      }
      return 'trial';
    }

    if (sub.status === 'active') {
      if (sub.currentPeriodEnd) {
        const end = new Date(sub.currentPeriodEnd);
        if (now.getTime() > end.getTime()) {
          // If past current period, check grace period
          const config = this.getPlatformConfig();
          const graceEnd = new Date(end.getTime() + (config.gracePeriodDays || 7) * 24 * 60 * 60 * 1000);
          if (now.getTime() > graceEnd.getTime()) {
            return 'expired';
          }
          return 'past_due';
        }
      }
      return 'active';
    }

    return sub.status;
  }

  /**
   * Returns remaining days for trial (or 0 if not trial / expired)
   */
  public getRemainingTrialDays(sub: BusinessSubscription): number {
    if (!sub || sub.status !== 'trial' || !sub.trialEndDate) return 0;
    const end = new Date(sub.trialEndDate).getTime();
    const now = new Date().getTime();
    const diffMs = end - now;
    if (diffMs <= 0) return 0;
    return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  }

  /**
   * Returns remaining days until next billing renewal
   */
  public getDaysUntilRenewal(sub: BusinessSubscription): number {
    if (!sub || !sub.currentPeriodEnd) return 0;
    const end = new Date(sub.currentPeriodEnd).getTime();
    const now = new Date().getTime();
    const diffMs = end - now;
    if (diffMs <= 0) return 0;
    return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  }

  /**
   * Create trial subscription for a new or un-subscribed business
   */
  public createTrialSubscription(params: {
    businessId: string;
    providerId: string;
    planId?: string;
    trialDays?: number;
    actingUserId?: string;
  }): BusinessSubscription {
    this.enforcePermission('manage_subscriptions', params.actingUserId);

    const config = this.getPlatformConfig();
    const days = params.trialDays !== undefined ? params.trialDays : config.defaultTrialDays;
    const plan = this.getPlanById(params.planId || 'plan_pro') || this.getPlans()[0];

    const now = new Date();
    const trialStart = now.toISOString();
    const trialEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

    const newSub: BusinessSubscription = {
      id: `sub_${params.businessId}_${Date.now()}`,
      businessId: params.businessId,
      providerId: params.providerId,
      planId: plan.id,
      status: 'trial',
      billingCycle: 'monthly',
      startDate: trialStart,
      trialStartDate: trialStart,
      trialEndDate: trialEnd,
      currentPeriodStart: trialStart,
      currentPeriodEnd: trialEnd,
      price: plan.monthlyPrice,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'connected',
      notes: `فترة تجريبية معتمدة (${days} يوم)`,
      createdAt: trialStart,
      updatedAt: trialStart,
    };

    const list = this.getSubscriptions();
    const existingIdx = list.findIndex((s) => s.businessId === params.businessId);
    if (existingIdx >= 0) {
      list[existingIdx] = newSub;
    } else {
      list.push(newSub);
    }
    this.set(SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS, list);
    return newSub;
  }

  /**
   * Extend trial for a business
   */
  public extendTrial(
    businessId: string,
    additionalDays: number,
    actingUserId?: string
  ): BusinessSubscription {
    this.enforcePermission('manage_subscriptions', actingUserId);

    if (additionalDays <= 0) {
      throw new Error('أيام التمديد يجب أن تكون أكبر من صفر.');
    }

    const sub = this.getSubscriptionByBusinessId(businessId);
    if (!sub) {
      throw new Error(`لم يتم العثور على اشتراك للنشاط [${businessId}].`);
    }

    const currentEnd = sub.trialEndDate ? new Date(sub.trialEndDate) : new Date();
    const baseTime = currentEnd.getTime() < Date.now() ? Date.now() : currentEnd.getTime();
    const newEnd = new Date(baseTime + additionalDays * 24 * 60 * 60 * 1000).toISOString();

    const updated: BusinessSubscription = {
      ...sub,
      status: 'trial', // Re-activate trial if it was expired
      trialEndDate: newEnd,
      currentPeriodEnd: newEnd,
      notes: `${sub.notes || ''} [تم تمديد التجربة ${additionalDays} يوم إضافي بتاريخ ${new Date().toLocaleDateString('ar-EG')}]`,
      updatedAt: new Date().toISOString(),
    };

    const list = this.getSubscriptions();
    const idx = list.findIndex((s) => s.id === sub.id);
    list[idx] = updated;
    this.set(SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS, list);
    return updated;
  }

  /**
   * Activate subscription with plan and billing cycle
   */
  public activateSubscription(
    businessId: string,
    planId: string,
    billingCycle: SubscriptionBillingCycle,
    actingUserId?: string
  ): BusinessSubscription {
    this.enforcePermission('manage_subscriptions', actingUserId);

    const sub = this.getSubscriptionByBusinessId(businessId);
    const plan = this.getPlanById(planId);
    if (!plan) throw new Error('الباقة المحددة غير صالحة.');

    const now = new Date();
    const startStr = now.toISOString();
    const durationDays = billingCycle === 'yearly' ? 365 : 30;
    const endStr = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString();
    const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;

    const baseSub: BusinessSubscription = sub || {
      id: `sub_${businessId}_${Date.now()}`,
      businessId,
      providerId: (typeof storage !== 'undefined' ? storage.getBusinessById(businessId)?.providerId : '') || 'prov_egypt_1',
      planId: plan.id,
      status: 'active',
      billingCycle,
      startDate: startStr,
      currentPeriodStart: startStr,
      currentPeriodEnd: endStr,
      price,
      currency: 'EGP',
      autoRenew: true,
      marketplaceConnectionStatus: 'connected',
      createdAt: startStr,
      updatedAt: startStr,
    };

    const updated: BusinessSubscription = {
      ...baseSub,
      planId: plan.id,
      status: 'active',
      billingCycle,
      currentPeriodStart: startStr,
      currentPeriodEnd: endStr,
      price,
      currency: 'EGP',
      notes: `اشتراك مدفوع نشط: ${plan.name} (${billingCycle === 'yearly' ? 'سنوي' : 'شهري'})`,
      updatedAt: startStr,
    };

    const list = this.getSubscriptions();
    const idx = list.findIndex((s) => s.businessId === businessId);
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    this.set(SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS, list);
    return updated;
  }

  /**
   * Suspend subscription
   */
  public suspendSubscription(
    businessId: string,
    reason?: string,
    actingUserId?: string
  ): BusinessSubscription {
    this.enforcePermission('manage_subscriptions', actingUserId);

    const sub = this.getSubscriptionByBusinessId(businessId);
    if (!sub) throw new Error('الاشتراك غير موجود.');

    const updated: BusinessSubscription = {
      ...sub,
      status: 'suspended',
      notes: `${sub.notes || ''} [تم إيقاف الاشتراك: ${reason || 'إيقاف إداري'}]`,
      updatedAt: new Date().toISOString(),
    };

    const list = this.getSubscriptions();
    const idx = list.findIndex((s) => s.businessId === businessId);
    list[idx] = updated;
    this.set(SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS, list);
    return updated;
  }

  /**
   * Cancel subscription
   */
  public cancelSubscription(
    businessId: string,
    reason?: string,
    actingUserId?: string
  ): BusinessSubscription {
    this.enforcePermission('manage_subscriptions', actingUserId);

    const sub = this.getSubscriptionByBusinessId(businessId);
    if (!sub) throw new Error('الاشتراك غير موجود.');

    const updated: BusinessSubscription = {
      ...sub,
      status: 'cancelled',
      autoRenew: false,
      notes: `${sub.notes || ''} [تم إلغاء الاشتراك: ${reason || 'طلب العميل'}]`,
      updatedAt: new Date().toISOString(),
    };

    const list = this.getSubscriptions();
    const idx = list.findIndex((s) => s.businessId === businessId);
    list[idx] = updated;
    this.set(SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS, list);
    return updated;
  }

  /**
   * Renew subscription
   */
  public renewSubscription(businessId: string, actingUserId?: string): BusinessSubscription {
    this.enforcePermission('manage_subscriptions', actingUserId);

    const sub = this.getSubscriptionByBusinessId(businessId);
    if (!sub) throw new Error('الاشتراك غير موجود.');

    const plan = this.getPlanById(sub.planId);
    const durationDays = sub.billingCycle === 'yearly' ? 365 : 30;
    const now = new Date();
    const curEnd = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd) : now;
    const baseTime = curEnd.getTime() < now.getTime() ? now.getTime() : curEnd.getTime();
    const newEnd = new Date(baseTime + durationDays * 24 * 60 * 60 * 1000).toISOString();

    const updated: BusinessSubscription = {
      ...sub,
      status: 'active',
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: newEnd,
      price: plan ? (sub.billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice) : sub.price,
      updatedAt: now.toISOString(),
    };

    const list = this.getSubscriptions();
    const idx = list.findIndex((s) => s.businessId === businessId);
    list[idx] = updated;
    this.set(SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS, list);
    return updated;
  }

  /**
   * Change plan / billing cycle
   */
  public changePlan(
    businessId: string,
    newPlanId: string,
    billingCycle?: SubscriptionBillingCycle,
    actingUserId?: string
  ): BusinessSubscription {
    this.enforcePermission('manage_subscriptions', actingUserId);

    const sub = this.getSubscriptionByBusinessId(businessId);
    if (!sub) throw new Error('الاشتراك غير موجود.');
    const plan = this.getPlanById(newPlanId);
    if (!plan) throw new Error('الباقة المحددة غير موجودة.');

    const cycle = billingCycle || sub.billingCycle;
    const price = cycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;

    const updated: BusinessSubscription = {
      ...sub,
      planId: newPlanId,
      billingCycle: cycle,
      price,
      updatedAt: new Date().toISOString(),
    };

    const list = this.getSubscriptions();
    const idx = list.findIndex((s) => s.businessId === businessId);
    list[idx] = updated;
    this.set(SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS, list);
    return updated;
  }

  /**
   * Set Marketplace connection status
   * Allowed for business owner / manager or admin
   */
  public setMarketplaceConnection(
    businessId: string,
    status: MarketplaceConnectionStatus,
    actingUserId?: string
  ): BusinessSubscription {
    // Check permission - owners/managers can connect their business
    this.enforcePermission('view_subscriptions', actingUserId);

    const sub = this.getSubscriptionByBusinessId(businessId);
    if (!sub) throw new Error('الاشتراك غير موجود.');

    const updated: BusinessSubscription = {
      ...sub,
      marketplaceConnectionStatus: status,
      updatedAt: new Date().toISOString(),
    };

    const list = this.getSubscriptions();
    const idx = list.findIndex((s) => s.businessId === businessId);
    list[idx] = updated;
    this.set(SUBSCRIPTION_STORAGE_KEYS.SUBSCRIPTIONS, list);
    return updated;
  }
}

export const subscriptionStorage = new SubscriptionStorageService();
