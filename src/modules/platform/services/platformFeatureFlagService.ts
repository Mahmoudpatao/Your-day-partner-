import { PlatformFeatureFlag, FeatureFlagScope } from '../types';
import { UserRole, ROLE_PERMISSIONS } from '../../../types';
import { platformAuditService } from './platformAuditService';

const FLAGS_STORAGE_KEY = 'yd_platform_feature_flags';

class PlatformFeatureFlagService {
  private flags: Map<string, PlatformFeatureFlag> = new Map();
  private initialized = false;

  private init() {
    if (this.initialized) return;
    try {
      const stored = localStorage.getItem(FLAGS_STORAGE_KEY);
      if (stored) {
        const parsed: PlatformFeatureFlag[] = JSON.parse(stored);
        parsed.forEach((f) => this.flags.set(f.key, f));
      } else {
        this.seedDefaults();
      }
    } catch {
      this.seedDefaults();
    }
    this.initialized = true;
  }

  private seedDefaults() {
    const defaultFlags: PlatformFeatureFlag[] = [
      {
        key: 'accessories.aiInsights',
        name: 'Accessories AI Insights',
        nameAr: 'تحليلات ذكاء إكسسوارات العرائس',
        description: 'تفعيل محرك التوصيات والتحليلات الاستشارية لموديول الإكسسوارات',
        enabled: true,
        scope: 'module',
        target: 'accessories',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'system',
        updatedBy: 'system',
      },
      {
        key: 'cars.dispatchV2',
        name: 'Wedding Cars Dispatch V2',
        nameAr: 'نظام إدارة أسطول سيارات الزفاف V2',
        description: 'المتابعة الحية للرحلات والتوجيه اللحظي للسائقين',
        enabled: true,
        scope: 'module',
        target: 'cars',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'system',
        updatedBy: 'system',
      },
      {
        key: 'platform.newDashboard',
        name: 'Platform Command Center Dashboard',
        nameAr: 'لوحة القيادة الموحدة للمنصة',
        description: 'العرض المركزي لمؤشرات المنصة والأداء والتحكم الشامل',
        enabled: true,
        scope: 'global',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'system',
        updatedBy: 'system',
      },
      {
        key: 'suits.aiStylist',
        name: 'Groom Suits AI Stylist',
        nameAr: 'مستشار أناقة بدلات العريس',
        description: 'المقترحات المحددة لقوام وألوان بدلات الزفاف',
        enabled: true,
        scope: 'module',
        target: 'suits',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'system',
        updatedBy: 'system',
      },
      {
        key: 'flowers.procurementAuto',
        name: 'Flowers Auto Procurement',
        nameAr: 'التوليد الآلي لأوامر شراء الزهور الطبيعية',
        description: 'احتساب جداول المكونات وربطها بالموردين تلقائياً',
        enabled: true,
        scope: 'module',
        target: 'flowers',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'system',
        updatedBy: 'system',
      },
      {
        key: 'platform.experimentalInsights',
        name: 'Experimental Platform Analytics',
        nameAr: 'تحليلات المنصة التجريبية',
        description: 'ميزات تجريبية قيد الاختبار الداخلي غير مفعلة افتراضياً',
        enabled: false,
        scope: 'global',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'system',
        updatedBy: 'system',
      },
    ];

    defaultFlags.forEach((f) => this.flags.set(f.key, f));
    this.persist();
  }

  private persist() {
    try {
      localStorage.setItem(FLAGS_STORAGE_KEY, JSON.stringify(Array.from(this.flags.values())));
    } catch {}
  }

  public getAllFlags(): PlatformFeatureFlag[] {
    this.init();
    return Array.from(this.flags.values());
  }

  public getFlag(key: string): PlatformFeatureFlag | undefined {
    this.init();
    return this.flags.get(key);
  }

  /**
   * Multi-scope deterministic flag evaluation
   */
  public evaluateFlag(
    key: string,
    context?: {
      providerId?: string;
      businessId?: string;
      branchId?: string;
      moduleId?: string;
      userId?: string;
    }
  ): boolean {
    this.init();
    const flag = this.flags.get(key);
    if (!flag) return false;
    if (!flag.enabled) return false;

    // Scoped matching
    switch (flag.scope) {
      case 'global':
        return true;
      case 'provider':
        return Boolean(context?.providerId && (!flag.target || context.providerId === flag.target));
      case 'business':
        return Boolean(context?.businessId && (!flag.target || context.businessId === flag.target));
      case 'branch':
        return Boolean(context?.branchId && (!flag.target || context.branchId === flag.target));
      case 'module':
        return Boolean(context?.moduleId && (!flag.target || context.moduleId === flag.target));
      case 'user':
        return Boolean(context?.userId && (!flag.target || context.userId === flag.target));
      default:
        return false;
    }
  }

  /**
   * Update or create a feature flag. Strictly enforces RBAC (platform.feature_flags.manage).
   */
  public setFlag(
    key: string,
    updates: Partial<PlatformFeatureFlag>,
    actor: { id: string; role: UserRole; name?: string },
    reason: string
  ): PlatformFeatureFlag {
    this.init();

    // RBAC enforcement
    const allowed = (ROLE_PERMISSIONS[actor.role] || []).includes('platform.feature_flags.manage');
    if (!allowed) {
      platformAuditService.logEvent({
        actorId: actor.id,
        actorRole: actor.role,
        actorName: actor.name,
        action: 'FEATURE_FLAG_MUTATION_REJECTED',
        targetType: 'feature_flag',
        targetId: key,
        reason: `محاولة تعديل راية الخصائص ${key} بدون صلاحية platform.feature_flags.manage`,
        outcome: 'rejected',
        severity: 'high',
      });
      throw new Error(`REJECTED SAFELY: User role ${actor.role} is not permitted to manage feature flags.`);
    }

    const existing = this.flags.get(key);
    const beforeState = existing ? { ...existing } : null;

    const flag: PlatformFeatureFlag = {
      key,
      name: updates.name || existing?.name || key,
      nameAr: updates.nameAr || existing?.nameAr || key,
      description: updates.description || existing?.description || '',
      enabled: updates.enabled !== undefined ? updates.enabled : existing?.enabled ?? true,
      scope: updates.scope || existing?.scope || 'global',
      target: updates.target !== undefined ? updates.target : existing?.target,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: existing?.createdBy || actor.id,
      updatedBy: actor.id,
    };

    this.flags.set(key, flag);
    this.persist();

    // Audit log
    platformAuditService.logEvent({
      actorId: actor.id,
      actorRole: actor.role,
      actorName: actor.name,
      action: existing ? 'FEATURE_FLAG_UPDATED' : 'FEATURE_FLAG_CREATED',
      targetType: 'feature_flag',
      targetId: key,
      before: beforeState,
      after: { ...flag },
      reason: reason || 'تحديث حالة راية الخصائص عبر مركز التحكم',
      outcome: 'success',
      severity: 'medium',
    });

    return flag;
  }

  public resetForTesting(): void {
    this.flags.clear();
    this.initialized = false;
    try {
      localStorage.removeItem(FLAGS_STORAGE_KEY);
    } catch {}
    this.init();
  }
}

export const platformFeatureFlagService = new PlatformFeatureFlagService();
