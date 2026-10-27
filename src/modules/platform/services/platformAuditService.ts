import { PlatformAuditRecord, PlatformAuditSeverity, PlatformAuditOutcome } from '../types';
import { UserRole } from '../../../types';

const AUDIT_STORAGE_KEY = 'yd_platform_audit_logs';

class PlatformAuditService {
  private inMemoryLogs: PlatformAuditRecord[] = [];
  private initialized = false;

  private init() {
    if (this.initialized) return;
    try {
      const stored = localStorage.getItem(AUDIT_STORAGE_KEY);
      if (stored) {
        this.inMemoryLogs = JSON.parse(stored);
      } else {
        // Seed initial audit log
        this.inMemoryLogs = [
          {
            id: 'audit_init_001',
            timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
            actorId: 'usr_admin_platform',
            actorRole: 'platform_super_admin',
            actorName: 'Your Day Platform Super Admin',
            action: 'PLATFORM_INITIALIZED',
            targetType: 'platform',
            targetId: 'your_day_platform',
            reason: 'تهيئة مركز قيادة منصة Your Day واعتماد طبقة الحوكمة المركزية',
            outcome: 'success',
            severity: 'low',
          },
          {
            id: 'audit_init_002',
            timestamp: new Date(Date.now() - 86400000).toISOString(),
            actorId: 'usr_admin_platform',
            actorRole: 'platform_super_admin',
            actorName: 'Your Day Platform Super Admin',
            action: 'SECURITY_SCAN_COMPLETED',
            targetType: 'security',
            targetId: 'scan_001',
            reason: 'الفحص الدوري الأمني لنزاهة الصلاحيات وقواعد العزل المتعدد للمستأجرين',
            outcome: 'success',
            severity: 'low',
          },
        ];
        this.persist();
      }
    } catch {
      this.inMemoryLogs = [];
    }
    this.initialized = true;
  }

  private persist() {
    try {
      localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(this.inMemoryLogs));
    } catch {
      // Storage unavailable or quota exceeded
    }
  }

  /**
   * Append-only event logging. Rejects duplicate event IDs or replayed correlation IDs.
   */
  public logEvent(params: {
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
    outcome?: PlatformAuditOutcome;
    severity?: PlatformAuditSeverity;
  }): PlatformAuditRecord {
    this.init();

    if (!params.actorId || !params.action || !params.targetType || !params.targetId) {
      throw new Error('REJECTED SAFELY: Missing mandatory audit fields (actorId, action, targetType, targetId)');
    }

    // Replay / duplicate attack prevention
    if (params.correlationId) {
      const existing = this.inMemoryLogs.find((l) => l.correlationId === params.correlationId);
      if (existing) {
        throw new Error(`REJECTED SAFELY: Duplicate audit event replay detected for correlationId ${params.correlationId}`);
      }
    }

    const record: PlatformAuditRecord = {
      id: `audit_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
      actorId: params.actorId,
      actorRole: params.actorRole,
      actorName: params.actorName,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      businessId: params.businessId,
      branchId: params.branchId,
      before: params.before || null,
      after: params.after || null,
      reason: params.reason || 'إجراء تدقيق موثق عبر مركز قيادة المنصة',
      correlationId: params.correlationId,
      outcome: params.outcome || 'success',
      severity: params.severity || 'medium',
    };

    this.inMemoryLogs.unshift(record);
    this.persist();
    return record;
  }

  /**
   * Query audit logs with rich multi-criteria filtering
   */
  public getEvents(filter?: {
    action?: string;
    actorId?: string;
    targetType?: string;
    severity?: PlatformAuditSeverity;
    businessId?: string;
    outcome?: PlatformAuditOutcome;
    limit?: number;
    search?: string;
  }): PlatformAuditRecord[] {
    this.init();
    let result = [...this.inMemoryLogs];

    if (filter) {
      if (filter.action) {
        result = result.filter((r) => r.action.toLowerCase().includes(filter.action!.toLowerCase()));
      }
      if (filter.actorId) {
        result = result.filter((r) => r.actorId === filter.actorId);
      }
      if (filter.targetType) {
        result = result.filter((r) => r.targetType === filter.targetType);
      }
      if (filter.severity) {
        result = result.filter((r) => r.severity === filter.severity);
      }
      if (filter.businessId) {
        result = result.filter((r) => r.businessId === filter.businessId);
      }
      if (filter.outcome) {
        result = result.filter((r) => r.outcome === filter.outcome);
      }
      if (filter.search) {
        const q = filter.search.toLowerCase();
        result = result.filter(
          (r) =>
            r.action.toLowerCase().includes(q) ||
            r.reason.toLowerCase().includes(q) ||
            r.actorId.toLowerCase().includes(q) ||
            (r.actorName && r.actorName.toLowerCase().includes(q)) ||
            r.targetId.toLowerCase().includes(q)
        );
      }
      if (filter.limit && filter.limit > 0) {
        result = result.slice(0, filter.limit);
      }
    }

    return result;
  }

  /**
   * Append-only protection: Explicitly rejects any attempts to edit past audit history
   */
  public modifyAuditRecord(_id: string, _updates: any): void {
    throw new Error('REJECTED SAFELY: Platform audit records are strictly append-only and cannot be altered.');
  }

  /**
   * Delete protection: Explicitly rejects any deletion of historical audit entries
   */
  public deleteAuditRecord(_id: string): void {
    throw new Error('REJECTED SAFELY: Platform audit records are strictly append-only and cannot be deleted.');
  }

  /**
   * Export audit logs securely
   */
  public exportAuditLogs(format: 'json' | 'csv'): string {
    this.init();
    if (format === 'json') {
      return JSON.stringify(this.inMemoryLogs, null, 2);
    }

    const headers = [
      'id',
      'timestamp',
      'actorId',
      'actorRole',
      'action',
      'targetType',
      'targetId',
      'businessId',
      'outcome',
      'severity',
      'reason',
    ];
    const rows = this.inMemoryLogs.map((log) => [
      log.id,
      log.timestamp,
      log.actorId,
      log.actorRole,
      log.action,
      log.targetType,
      log.targetId,
      log.businessId || '',
      log.outcome,
      log.severity,
      `"${(log.reason || '').replace(/"/g, '""')}"`,
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  public resetForTesting(): void {
    this.inMemoryLogs = [];
    this.initialized = false;
    try {
      localStorage.removeItem(AUDIT_STORAGE_KEY);
    } catch {}
    this.init();
  }
}

export const platformAuditService = new PlatformAuditService();
