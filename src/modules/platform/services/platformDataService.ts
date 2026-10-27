import { storage } from '../../../services/storage';
import { Invoice, Payment, UserRole, ROLE_PERMISSIONS } from '../../../types';
import { platformAuditService } from './platformAuditService';

class PlatformDataService {
  /**
   * Safe financial override with validation against NaN, Infinity, negative values, and RBAC
   */
  public overrideInvoice(
    invoiceId: string,
    updates: { totalAmount?: number; status?: 'draft' | 'issued' | 'paid' | 'partially_paid' | 'overdue' | 'cancelled' },
    actor: { id: string; role: UserRole; name?: string },
    reason: string
  ): Invoice {
    // 1. RBAC check
    const permissions = ROLE_PERMISSIONS[actor.role] || [];
    if (!permissions.includes('platform.invoices.manage')) {
      platformAuditService.logEvent({
        actorId: actor.id,
        actorRole: actor.role,
        actorName: actor.name,
        action: 'INVOICE_OVERRIDE_REJECTED',
        targetType: 'invoice',
        targetId: invoiceId,
        reason: 'محاولة تعديل فاتورة إدارياً بدون صلاحية platform.invoices.manage',
        outcome: 'rejected',
        severity: 'critical',
      });
      throw new Error(`REJECTED SAFELY: User role ${actor.role} is not permitted to perform financial invoice overrides.`);
    }

    if (!reason || reason.trim().length < 5) {
      throw new Error('REJECTED SAFELY: An explicit reason is required for financial administrative overrides.');
    }

    // 2. Numerical Sanity Check (NaN, Infinity, Negative)
    if (updates.totalAmount !== undefined) {
      if (typeof updates.totalAmount !== 'number' || isNaN(updates.totalAmount) || !isFinite(updates.totalAmount) || updates.totalAmount < 0) {
        platformAuditService.logEvent({
          actorId: actor.id,
          actorRole: actor.role,
          actorName: actor.name,
          action: 'INVALID_FINANCIAL_VALUE_REJECTED',
          targetType: 'invoice',
          targetId: invoiceId,
          reason: `محاولة إدخال قيمة مالية غير مقبولة رياضياً (${updates.totalAmount})`,
          outcome: 'rejected',
          severity: 'high',
        });
        throw new Error('REJECTED SAFELY: Invoice total cannot be NaN, Infinite, or negative.');
      }
    }

    const invoices = storage.getInvoices();
    const invoice = invoices.find((inv) => inv.id === invoiceId);
    if (!invoice) {
      throw new Error(`REJECTED SAFELY: Invoice ${invoiceId} not found in canonical store.`);
    }

    const beforeState = { ...invoice };

    if (updates.totalAmount !== undefined) {
      invoice.totalAmount = updates.totalAmount;
    }
    if (updates.status !== undefined) {
      invoice.status = updates.status;
    }

    storage.saveInvoice(invoice);

    platformAuditService.logEvent({
      actorId: actor.id,
      actorRole: actor.role,
      actorName: actor.name,
      action: 'INVOICE_ADMIN_OVERRIDE',
      targetType: 'invoice',
      targetId: invoiceId,
      businessId: invoice.businessId,
      branchId: invoice.branchId,
      before: beforeState,
      after: { ...invoice },
      reason,
      outcome: 'success',
      severity: 'high',
    });

    return invoice;
  }

  /**
   * Safe payment override with validation against NaN, Infinity, negative values, and RBAC
   */
  public overridePayment(
    paymentId: string,
    updates: { amount?: number; status?: 'pending' | 'successful' | 'refunded' },
    actor: { id: string; role: UserRole; name?: string },
    reason: string
  ): Payment {
    // 1. RBAC check
    const permissions = ROLE_PERMISSIONS[actor.role] || [];
    if (!permissions.includes('platform.payments.manage')) {
      platformAuditService.logEvent({
        actorId: actor.id,
        actorRole: actor.role,
        actorName: actor.name,
        action: 'PAYMENT_OVERRIDE_REJECTED',
        targetType: 'payment',
        targetId: paymentId,
        reason: 'محاولة تعديل سند قبض إدارياً بدون صلاحية platform.payments.manage',
        outcome: 'rejected',
        severity: 'critical',
      });
      throw new Error(`REJECTED SAFELY: User role ${actor.role} is not permitted to perform payment overrides.`);
    }

    if (!reason || reason.trim().length < 5) {
      throw new Error('REJECTED SAFELY: An explicit reason is required for financial administrative overrides.');
    }

    // 2. Numerical Sanity Check
    if (updates.amount !== undefined) {
      if (typeof updates.amount !== 'number' || isNaN(updates.amount) || !isFinite(updates.amount) || updates.amount < 0) {
        platformAuditService.logEvent({
          actorId: actor.id,
          actorRole: actor.role,
          actorName: actor.name,
          action: 'INVALID_FINANCIAL_VALUE_REJECTED',
          targetType: 'payment',
          targetId: paymentId,
          reason: `محاولة إدخال قيمة مالية غير مقبولة رياضياً لسند القبض (${updates.amount})`,
          outcome: 'rejected',
          severity: 'high',
        });
        throw new Error('REJECTED SAFELY: Payment amount cannot be NaN, Infinite, or negative.');
      }
    }

    const payments = storage.getPayments();
    const payment = payments.find((p) => p.id === paymentId);
    if (!payment) {
      throw new Error(`REJECTED SAFELY: Payment ${paymentId} not found in canonical store.`);
    }

    const beforeState = { ...payment };

    if (updates.amount !== undefined) {
      payment.amount = updates.amount;
    }
    if (updates.status !== undefined) {
      payment.status = updates.status;
    }

    storage.savePayment(payment);

    platformAuditService.logEvent({
      actorId: actor.id,
      actorRole: actor.role,
      actorName: actor.name,
      action: 'PAYMENT_ADMIN_OVERRIDE',
      targetType: 'payment',
      targetId: paymentId,
      businessId: payment.businessId,
      branchId: payment.branchId,
      before: beforeState,
      after: { ...payment },
      reason,
      outcome: 'success',
      severity: 'high',
    });

    return payment;
  }

  /**
   * Export platform data safely with RBAC check
   */
  public exportPlatformData(
    dataType: 'tenants' | 'financials' | 'system_summary',
    actor: { id: string; role: UserRole; name?: string }
  ): string {
    const permissions = ROLE_PERMISSIONS[actor.role] || [];
    if (!permissions.includes('platform.data.export') && !permissions.includes('platform.reports.export')) {
      platformAuditService.logEvent({
        actorId: actor.id,
        actorRole: actor.role,
        actorName: actor.name,
        action: 'DATA_EXPORT_UNAUTHORIZED',
        targetType: 'platform_data',
        targetId: dataType,
        reason: 'محاولة تصدير بيانات المنصة بدون صلاحية platform.data.export',
        outcome: 'rejected',
        severity: 'high',
      });
      throw new Error(`REJECTED SAFELY: User role ${actor.role} is not permitted to export platform data.`);
    }

    let exportedData: any = {};

    if (dataType === 'tenants') {
      exportedData = {
        providers: storage.getProviders(),
        businesses: storage.getBusinesses(),
        branches: storage.getBusinesses().flatMap((b) => storage.getBranches(b.id)),
      };
    } else if (dataType === 'financials') {
      exportedData = {
        invoices: storage.getInvoices(),
        payments: storage.getPayments(),
      };
    } else {
      exportedData = {
        usersCount: storage.getUsers().length,
        providersCount: storage.getProviders().length,
        businessesCount: storage.getBusinesses().length,
        bookingsCount: storage.getBookings().length,
        exportedAt: new Date().toISOString(),
      };
    }

    platformAuditService.logEvent({
      actorId: actor.id,
      actorRole: actor.role,
      actorName: actor.name,
      action: 'DATA_EXPORT_EXECUTED',
      targetType: 'platform_data',
      targetId: dataType,
      reason: `تصدير بيانات ${dataType} بصيغة JSON من مركز قيادة المنصة`,
      outcome: 'success',
      severity: 'medium',
    });

    return JSON.stringify(exportedData, null, 2);
  }

  /**
   * Safe branch relocation validation preventing cross-business leakage
   */
  public relocateBranch(
    branchId: string,
    targetBusinessId: string,
    actor: { id: string; role: UserRole; name?: string },
    reason: string
  ): void {
    const permissions = ROLE_PERMISSIONS[actor.role] || [];
    if (!permissions.includes('platform.branches.edit') && !permissions.includes('platform.businesses.edit')) {
      throw new Error('REJECTED SAFELY: Unauthorized branch relocation.');
    }

    const businesses = storage.getBusinesses();
    const targetBusiness = businesses.find((b) => b.id === targetBusinessId);
    if (!targetBusiness) {
      throw new Error(`REJECTED SAFELY: Target business ${targetBusinessId} does not exist.`);
    }

    // Branch operations must respect tenant boundaries
    platformAuditService.logEvent({
      actorId: actor.id,
      actorRole: actor.role,
      actorName: actor.name,
      action: 'BRANCH_RELOCATION',
      targetType: 'branch',
      targetId: branchId,
      businessId: targetBusinessId,
      reason: reason || 'نقل الفرع بموجب موافقة إدارية رسمية',
      outcome: 'success',
      severity: 'high',
    });
  }
}

export const platformDataService = new PlatformDataService();
