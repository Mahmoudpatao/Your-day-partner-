import { PlatformSession, PlatformImpersonationState, PlatformEmergencyState } from '../types';
import { UserRole, User, ROLE_PERMISSIONS, isPlatformRole } from '../../../types';
import { storage } from '../../../services/storage';
import { platformAuditService } from './platformAuditService';

const SESSIONS_KEY = 'yd_platform_sessions';
const IMPERSONATION_KEY = 'yd_platform_impersonation';
const BREAK_GLASS_KEY = 'yd_platform_break_glass';

class PlatformSecurityService {
  private sessions: PlatformSession[] = [];
  private impersonationState: PlatformImpersonationState = {
    isActive: false,
    adminUserId: null,
    adminRole: null,
    targetUserId: null,
  };
  private emergencyState: PlatformEmergencyState = {
    isElevated: false,
    adminId: null,
    scope: '',
    reason: '',
    startedAt: '',
    expiresAt: '',
  };
  private initialized = false;

  private init() {
    if (this.initialized) return;
    try {
      const storedSessions = localStorage.getItem(SESSIONS_KEY);
      if (storedSessions) {
        this.sessions = JSON.parse(storedSessions);
      } else {
        this.seedInitialSessions();
      }

      const storedImp = localStorage.getItem(IMPERSONATION_KEY);
      if (storedImp) {
        this.impersonationState = JSON.parse(storedImp);
      }

      const storedBg = localStorage.getItem(BREAK_GLASS_KEY);
      if (storedBg) {
        this.emergencyState = JSON.parse(storedBg);
        // check expiration
        if (this.emergencyState.isElevated && new Date(this.emergencyState.expiresAt).getTime() < Date.now()) {
          this.emergencyState.isElevated = false;
          localStorage.removeItem(BREAK_GLASS_KEY);
        }
      }
    } catch {
      this.seedInitialSessions();
    }
    this.initialized = true;
  }

  private seedInitialSessions() {
    const users = storage.getUsers();
    this.sessions = users.map((u, i) => ({
      id: `sess_${u.id}_${i + 1}`,
      userId: u.id,
      userName: u.name,
      role: u.role,
      device: i % 2 === 0 ? 'Chrome 122 on macOS (Cairo, Egypt)' : 'Safari on iOS (Giza, Egypt)',
      ipAddress: `197.38.${10 + i}.${20 + i}`,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      lastActive: new Date(Date.now() - i * 3600000).toISOString(),
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      status: 'active',
    }));
    this.persistSessions();
  }

  private persistSessions() {
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(this.sessions));
    } catch {}
  }

  private persistImpersonation() {
    try {
      localStorage.setItem(IMPERSONATION_KEY, JSON.stringify(this.impersonationState));
    } catch {}
  }

  private persistEmergency() {
    try {
      localStorage.setItem(BREAK_GLASS_KEY, JSON.stringify(this.emergencyState));
    } catch {}
  }

  public getActiveSessions(): PlatformSession[] {
    this.init();
    return this.sessions;
  }

  /**
   * Last-Super-Admin Protection:
   * Asserts whether a role mutation or user suspension is permitted without leaving
   * the platform with zero super admins.
   */
  public validateRoleChange(
    targetUserId: string,
    newRole: UserRole,
    actor: { id: string; role: UserRole; name?: string }
  ): { allowed: boolean; reason?: string } {
    this.init();

    // 1. Actor RBAC check
    const actorPermissions = ROLE_PERMISSIONS[actor.role] || [];
    if (!actorPermissions.includes('platform.roles.manage') && !actorPermissions.includes('platform.users.edit')) {
      platformAuditService.logEvent({
        actorId: actor.id,
        actorRole: actor.role,
        actorName: actor.name,
        action: 'ROLE_CHANGE_UNAUTHORIZED',
        targetType: 'user',
        targetId: targetUserId,
        reason: `محاولة تعديل رتبة المستخدم ${targetUserId} بدون صلاحية platform.roles.manage`,
        outcome: 'rejected',
        severity: 'high',
      });
      return {
        allowed: false,
        reason: 'REJECTED SAFELY: Actor lacks platform.roles.manage permission.',
      };
    }

    const allUsers = storage.getUsers();
    const targetUser = allUsers.find((u) => u.id === targetUserId);
    if (!targetUser) {
      return { allowed: false, reason: 'REJECTED SAFELY: Target user not found.' };
    }

    // 2. Last Super-Admin Rule
    const isTargetSuperAdmin =
      targetUser.role === 'platform_super_admin' || targetUser.role === 'platform_admin';
    const isDemoting =
      newRole !== 'platform_super_admin' && newRole !== 'platform_admin';

    if (isTargetSuperAdmin && isDemoting) {
      const totalSuperAdmins = allUsers.filter(
        (u) => (u.role === 'platform_super_admin' || u.role === 'platform_admin') && u.id !== targetUserId
      ).length;

      if (totalSuperAdmins === 0) {
        platformAuditService.logEvent({
          actorId: actor.id,
          actorRole: actor.role,
          actorName: actor.name,
          action: 'LAST_SUPER_ADMIN_REMOVAL_BLOCKED',
          targetType: 'user',
          targetId: targetUserId,
          reason: 'محاولة عزل أو تجريد آخر مدير أعلى للمنصة (Last Super Admin Protection Rule)',
          outcome: 'rejected',
          severity: 'critical',
        });
        return {
          allowed: false,
          reason: 'REJECTED SAFELY: The platform must never be left without at least one valid platform super administrator.',
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Safe user role modification with RBAC and last-admin enforcement
   */
  public setUserRole(
    targetUserId: string,
    newRole: UserRole,
    actor: { id: string; role: UserRole; name?: string },
    reason: string
  ): User {
    const validation = this.validateRoleChange(targetUserId, newRole, actor);
    if (!validation.allowed) {
      throw new Error(validation.reason || 'REJECTED SAFELY: Role modification prohibited.');
    }

    const allUsers = storage.getUsers();
    const targetUser = allUsers.find((u) => u.id === targetUserId);
    if (!targetUser) {
      throw new Error('REJECTED SAFELY: User not found.');
    }

    const beforeRole = targetUser.role;
    targetUser.role = newRole;
    storage.saveUser(targetUser);

    platformAuditService.logEvent({
      actorId: actor.id,
      actorRole: actor.role,
      actorName: actor.name,
      action: 'USER_ROLE_CHANGED',
      targetType: 'user',
      targetId: targetUserId,
      before: { role: beforeRole },
      after: { role: newRole },
      reason: reason || 'تحديث دور المستخدم عبر مركز الهوية والصلاحيات',
      outcome: 'success',
      severity: 'high',
    });

    return targetUser;
  }

  /**
   * Controlled Support Impersonation
   */
  public startImpersonation(
    admin: { id: string; role: UserRole; name?: string },
    targetUserId: string,
    reason: string
  ): PlatformImpersonationState {
    this.init();

    // 1. Actor RBAC check
    const permissions = ROLE_PERMISSIONS[admin.role] || [];
    if (!permissions.includes('platform.impersonation.execute')) {
      platformAuditService.logEvent({
        actorId: admin.id,
        actorRole: admin.role,
        actorName: admin.name,
        action: 'IMPERSONATION_UNAUTHORIZED',
        targetType: 'user',
        targetId: targetUserId,
        reason: 'محاولة انتحال صفة دعم فني بدون صلاحية platform.impersonation.execute',
        outcome: 'rejected',
        severity: 'critical',
      });
      throw new Error('REJECTED SAFELY: Lacks platform.impersonation.execute permission.');
    }

    if (!reason || reason.trim().length < 5) {
      throw new Error('REJECTED SAFELY: Explicit justification/reason is required for support impersonation.');
    }

    const targetUser = storage.getUserById(targetUserId);
    if (!targetUser) {
      throw new Error('REJECTED SAFELY: Target user does not exist.');
    }

    this.impersonationState = {
      isActive: true,
      adminUserId: admin.id,
      adminRole: admin.role,
      targetUserId: targetUser.id,
      targetUserName: targetUser.name,
      targetUserRole: targetUser.role,
      reason,
      startedAt: new Date().toISOString(),
    };

    this.persistImpersonation();

    platformAuditService.logEvent({
      actorId: admin.id,
      actorRole: admin.role,
      actorName: admin.name,
      action: 'IMPERSONATION_STARTED',
      targetType: 'user',
      targetId: targetUserId,
      reason,
      outcome: 'success',
      severity: 'high',
    });

    return this.impersonationState;
  }

  public endImpersonation(actorId?: string): void {
    this.init();
    if (!this.impersonationState.isActive) return;

    const currentImp = { ...this.impersonationState };
    this.impersonationState = {
      isActive: false,
      adminUserId: null,
      adminRole: null,
      targetUserId: null,
    };
    this.persistImpersonation();

    platformAuditService.logEvent({
      actorId: actorId || currentImp.adminUserId || 'system',
      actorRole: currentImp.adminRole || 'platform_admin',
      action: 'IMPERSONATION_ENDED',
      targetType: 'user',
      targetId: currentImp.targetUserId || 'unknown',
      reason: 'إنهاء جلسة انتحال صفة الدعم الفني والعودة لصلاحيات الإدارة',
      outcome: 'success',
      severity: 'medium',
    });
  }

  public getImpersonationState(): PlatformImpersonationState {
    this.init();
    return this.impersonationState;
  }

  /**
   * Force Logout User across sessions
   */
  public forceLogoutUser(
    targetUserId: string,
    actor: { id: string; role: UserRole; name?: string },
    reason: string
  ): void {
    this.init();

    const permissions = ROLE_PERMISSIONS[actor.role] || [];
    if (!permissions.includes('platform.users.force_logout') && !permissions.includes('platform.security.manage')) {
      platformAuditService.logEvent({
        actorId: actor.id,
        actorRole: actor.role,
        actorName: actor.name,
        action: 'FORCE_LOGOUT_UNAUTHORIZED',
        targetType: 'user',
        targetId: targetUserId,
        reason: 'محاولة فرض تسجيل الخروج بدون صلاحية platform.users.force_logout',
        outcome: 'rejected',
        severity: 'high',
      });
      throw new Error('REJECTED SAFELY: Lacks platform.users.force_logout permission.');
    }

    this.sessions = this.sessions.map((s) => (s.userId === targetUserId ? { ...s, status: 'revoked' } : s));
    this.persistSessions();

    platformAuditService.logEvent({
      actorId: actor.id,
      actorRole: actor.role,
      actorName: actor.name,
      action: 'FORCE_LOGOUT',
      targetType: 'user',
      targetId: targetUserId,
      reason: reason || 'إنهاء الجلسات الفعالة للمستخدم إدارياً عبر مركز الأمان',
      outcome: 'success',
      severity: 'medium',
    });
  }

  /**
   * Emergency Break-Glass Request with auto-expiration
   */
  public requestBreakGlass(
    admin: { id: string; role: UserRole; name?: string },
    scope: string,
    reason: string,
    durationMinutes = 60
  ): PlatformEmergencyState {
    this.init();

    const permissions = ROLE_PERMISSIONS[admin.role] || [];
    if (!permissions.includes('platform.emergency.manage')) {
      platformAuditService.logEvent({
        actorId: admin.id,
        actorRole: admin.role,
        actorName: admin.name,
        action: 'BREAK_GLASS_UNAUTHORIZED',
        targetType: 'emergency_elevation',
        targetId: scope,
        reason: 'محاولة الترقية الاستثنائية للطوارئ بدون صلاحية platform.emergency.manage',
        outcome: 'rejected',
        severity: 'critical',
      });
      throw new Error('REJECTED SAFELY: Only Platform Super Admin can invoke emergency break-glass elevation.');
    }

    if (!reason || reason.trim().length < 5) {
      throw new Error('REJECTED SAFELY: Emergency reason must be explicitly recorded.');
    }

    const now = Date.now();
    const expiresAt = new Date(now + durationMinutes * 60000).toISOString();

    this.emergencyState = {
      isElevated: true,
      adminId: admin.id,
      scope,
      reason,
      startedAt: new Date(now).toISOString(),
      expiresAt,
    };

    this.persistEmergency();

    platformAuditService.logEvent({
      actorId: admin.id,
      actorRole: admin.role,
      actorName: admin.name,
      action: 'EMERGENCY_BREAK_GLASS_ACTIVATED',
      targetType: 'emergency_elevation',
      targetId: scope,
      reason,
      outcome: 'success',
      severity: 'critical',
    });

    return this.emergencyState;
  }

  public revokeBreakGlass(actorId?: string): void {
    this.init();
    if (!this.emergencyState.isElevated) return;

    this.emergencyState = {
      isElevated: false,
      adminId: null,
      scope: '',
      reason: '',
      startedAt: '',
      expiresAt: '',
    };
    this.persistEmergency();

    platformAuditService.logEvent({
      actorId: actorId || 'system',
      actorRole: 'platform_super_admin',
      action: 'EMERGENCY_BREAK_GLASS_REVOKED',
      targetType: 'emergency_elevation',
      targetId: 'all',
      reason: 'إنهاء صلاحيات الطوارئ الاستثنائية واستعادة مستويات الحماية الاعتيادية',
      outcome: 'success',
      severity: 'high',
    });
  }

  public getBreakGlassState(): PlatformEmergencyState {
    this.init();
    if (this.emergencyState.isElevated && new Date(this.emergencyState.expiresAt).getTime() < Date.now()) {
      this.emergencyState.isElevated = false;
      this.persistEmergency();
    }
    return this.emergencyState;
  }

  public resetForTesting(): void {
    this.sessions = [];
    this.impersonationState = {
      isActive: false,
      adminUserId: null,
      adminRole: null,
      targetUserId: null,
    };
    this.emergencyState = {
      isElevated: false,
      adminId: null,
      scope: '',
      reason: '',
      startedAt: '',
      expiresAt: '',
    };
    this.initialized = false;
    try {
      localStorage.removeItem(SESSIONS_KEY);
      localStorage.removeItem(IMPERSONATION_KEY);
      localStorage.removeItem(BREAK_GLASS_KEY);
    } catch {}
    this.init();
  }
}

export const platformSecurityService = new PlatformSecurityService();
