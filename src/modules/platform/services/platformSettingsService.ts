import { PlatformSettingsState, PlatformMaintenanceMode, PlatformAnnouncement } from '../types';
import { UserRole, ROLE_PERMISSIONS } from '../../../types';
import { platformAuditService } from './platformAuditService';

const SETTINGS_KEY = 'yd_platform_settings';
const ANNOUNCEMENTS_KEY = 'yd_platform_announcements';

class PlatformSettingsService {
  private settings: PlatformSettingsState = {
    platformName: 'Your Day Partner ERP',
    platformNameAr: 'منصة Your Day لإدارة خدمات الزفاف',
    maintenanceMode: 'NORMAL',
    defaultCurrency: 'EGP',
    defaultVatRate: 14,
    timezone: 'Africa/Cairo',
    updatedAt: '2024-01-01T00:00:00Z',
    updatedBy: 'system',
  };

  private announcements: PlatformAnnouncement[] = [];
  private initialized = false;

  private init() {
    if (this.initialized) return;
    try {
      const storedSettings = localStorage.getItem(SETTINGS_KEY);
      if (storedSettings) {
        this.settings = JSON.parse(storedSettings);
      }
      const storedAnnouncements = localStorage.getItem(ANNOUNCEMENTS_KEY);
      if (storedAnnouncements) {
        this.announcements = JSON.parse(storedAnnouncements);
      } else {
        this.announcements = [
          {
            id: 'ann_welcome_001',
            title: 'ترقية نظام العزل السحابي V2',
            message: 'تم تفعيل التحديث الشامل لقواعد العزل الصارم بين المؤسسات المتعددة وحماية تدفق البيانات المالية.',
            severity: 'info',
            activePeriod: {
              start: '2024-01-01T00:00:00Z',
              end: '2026-12-31T23:59:59Z',
            },
            targetScope: 'platform',
            createdAt: '2024-01-01T00:00:00Z',
            createdBy: 'usr_admin_platform',
          },
        ];
        this.persistAnnouncements();
      }
    } catch {}
    this.initialized = true;
  }

  private persistSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {}
  }

  private persistAnnouncements() {
    try {
      localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify(this.announcements));
    } catch {}
  }

  public getSettings(): PlatformSettingsState {
    this.init();
    return this.settings;
  }

  public getMaintenanceMode(): PlatformMaintenanceMode {
    this.init();
    return this.settings.maintenanceMode;
  }

  /**
   * Set platform maintenance mode with RBAC and audit logging
   */
  public setMaintenanceMode(
    mode: PlatformMaintenanceMode,
    reason: string,
    actor: { id: string; role: UserRole; name?: string }
  ): PlatformSettingsState {
    this.init();

    const permissions = ROLE_PERMISSIONS[actor.role] || [];
    if (!permissions.includes('platform.maintenance.manage') && !permissions.includes('platform.settings.manage')) {
      platformAuditService.logEvent({
        actorId: actor.id,
        actorRole: actor.role,
        actorName: actor.name,
        action: 'MAINTENANCE_MODE_MUTATION_REJECTED',
        targetType: 'platform_maintenance',
        targetId: mode,
        reason: 'محاولة تعديل وضع صيانة المنصة بدون صلاحية platform.maintenance.manage',
        outcome: 'rejected',
        severity: 'critical',
      });
      throw new Error(`REJECTED SAFELY: User role ${actor.role} is not permitted to change maintenance mode.`);
    }

    const beforeMode = this.settings.maintenanceMode;
    this.settings.maintenanceMode = mode;
    this.settings.maintenanceReason = reason;
    this.settings.updatedAt = new Date().toISOString();
    this.settings.updatedBy = actor.id;
    this.persistSettings();

    platformAuditService.logEvent({
      actorId: actor.id,
      actorRole: actor.role,
      actorName: actor.name,
      action: 'PLATFORM_MAINTENANCE_MODE_CHANGED',
      targetType: 'platform_maintenance',
      targetId: mode,
      before: { mode: beforeMode },
      after: { mode, reason },
      reason: reason || 'تحديث وضع صيانة المنصة إدارياً',
      outcome: 'success',
      severity: 'high',
    });

    return this.settings;
  }

  public getAnnouncements(): PlatformAnnouncement[] {
    this.init();
    return this.announcements;
  }

  public createAnnouncement(
    announcement: Omit<PlatformAnnouncement, 'id' | 'createdAt'>,
    actor: { id: string; role: UserRole; name?: string }
  ): PlatformAnnouncement {
    this.init();

    const permissions = ROLE_PERMISSIONS[actor.role] || [];
    if (!permissions.includes('platform.notifications.send') && !permissions.includes('platform.settings.manage')) {
      throw new Error('REJECTED SAFELY: Lacks permission to broadcast announcements.');
    }

    const record: PlatformAnnouncement = {
      ...announcement,
      id: `ann_${Date.now()}`,
      createdAt: new Date().toISOString(),
      createdBy: actor.id,
    };

    this.announcements.unshift(record);
    this.persistAnnouncements();

    platformAuditService.logEvent({
      actorId: actor.id,
      actorRole: actor.role,
      actorName: actor.name,
      action: 'PLATFORM_ANNOUNCEMENT_CREATED',
      targetType: 'announcement',
      targetId: record.id,
      reason: `بث إعلان إداري جديد بعنوان "${record.title}" لنطاق ${record.targetScope}`,
      outcome: 'success',
      severity: 'medium',
    });

    return record;
  }

  public resetForTesting(): void {
    this.settings = {
      platformName: 'Your Day Partner ERP',
      platformNameAr: 'منصة Your Day لإدارة خدمات الزفاف',
      maintenanceMode: 'NORMAL',
      defaultCurrency: 'EGP',
      defaultVatRate: 14,
      timezone: 'Africa/Cairo',
      updatedAt: '2024-01-01T00:00:00Z',
      updatedBy: 'system',
    };
    this.announcements = [];
    this.initialized = false;
    try {
      localStorage.removeItem(SETTINGS_KEY);
      localStorage.removeItem(ANNOUNCEMENTS_KEY);
    } catch {}
    this.init();
  }
}

export const platformSettingsService = new PlatformSettingsService();
