import { UserRole, PermissionAction } from '../../../types';

export type PlatformAuditSeverity = 'low' | 'medium' | 'high' | 'critical';
export type PlatformAuditOutcome = 'success' | 'rejected' | 'failed';

export interface PlatformAuditRecord {
  id: string;
  timestamp: string;
  actorId: string;
  actorRole: UserRole | string;
  actorName?: string;
  action: string;
  targetType: string;
  targetId: string;
  businessId?: string;
  branchId?: string;
  before?: Record<string, any> | null;
  after?: Record<string, any> | null;
  reason: string;
  correlationId?: string;
  outcome: PlatformAuditOutcome;
  severity: PlatformAuditSeverity;
}

export type FeatureFlagScope = 'global' | 'provider' | 'business' | 'branch' | 'module' | 'user';

export interface PlatformFeatureFlag {
  key: string;
  name: string;
  nameAr: string;
  description: string;
  enabled: boolean;
  scope: FeatureFlagScope;
  target?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export type AnnouncementSeverity = 'info' | 'warning' | 'urgent';
export type AnnouncementScope = 'platform' | 'providers' | 'businesses' | 'selected_businesses' | 'selected_roles';

export interface PlatformAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: AnnouncementSeverity;
  activePeriod: {
    start: string;
    end: string;
  };
  targetScope: AnnouncementScope;
  targetIds?: string[];
  createdAt: string;
  createdBy: string;
}

export interface PlatformSession {
  id: string;
  userId: string;
  userName: string;
  role: UserRole;
  device: string;
  ipAddress: string;
  userAgent: string;
  lastActive: string;
  createdAt: string;
  status: 'active' | 'revoked';
}

export interface PlatformImpersonationState {
  isActive: boolean;
  adminUserId: string | null;
  adminRole: UserRole | null;
  targetUserId: string | null;
  targetUserName?: string;
  targetUserRole?: UserRole;
  reason?: string;
  startedAt?: string;
}

export interface PlatformEmergencyState {
  isElevated: boolean;
  adminId: string | null;
  scope: string;
  reason: string;
  startedAt: string;
  expiresAt: string;
}

export type PlatformMaintenanceMode = 'NORMAL' | 'LIMITED' | 'READ_ONLY' | 'MAINTENANCE';

export interface PlatformSettingsState {
  platformName: string;
  platformNameAr: string;
  maintenanceMode: PlatformMaintenanceMode;
  maintenanceReason?: string;
  defaultCurrency: string;
  defaultVatRate: number;
  timezone: string;
  updatedAt: string;
  updatedBy: string;
}

export interface SystemCheckItem {
  id: string;
  name: string;
  category: 'build' | 'storage' | 'core_contracts' | 'subscriptions' | 'rbac' | 'modules' | 'audit';
  status: 'healthy' | 'warning' | 'critical';
  details: string;
  timestamp: string;
}

export interface SystemDiagnosticsResult {
  overallStatus: 'healthy' | 'warning' | 'critical';
  checks: SystemCheckItem[];
  timestamp: string;
}

export interface IntegrityScanResult {
  isHealthy: boolean;
  timestamp: string;
  orphans: {
    bookings: { id: string; reason: string }[];
    invoices: { id: string; reason: string }[];
    payments: { id: string; reason: string }[];
  };
  invalidRefs: { entity: string; id: string; refField: string; invalidValue: string }[];
  duplicateIds: { entity: string; id: string; count: number }[];
  financialAnomalies: { id: string; description: string; expected: number; found: number }[];
}

export interface ModuleRegistryItem {
  id: string;
  name: string;
  nameAr: string;
  version: string;
  status: 'active' | 'beta' | 'deprecated';
  enabledGlobally: boolean;
  description: string;
  businessTypes: string[];
  permissionNamespace: string;
  totalActiveBusinesses: number;
  totalBookings: number;
}
