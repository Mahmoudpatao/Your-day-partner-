import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  CheckCircle,
  FileText,
  DollarSign,
  ArrowDownLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { Payment, PaymentMethod } from '../../types';
import { coreGateway } from '../../core';
import { syncFromCore, mapCoreError, onCoreSynced } from '../../core/sync/coreDataSync';
import { UuidUtils } from '../../utils/uuid';
import { DataTable, Column } from '../common/DataTable';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input, Select, Textarea } from '../common/FormInputs';
import { StatusBadge } from '../common/StatusBadge';

interface PaymentsViewProps {
  initialOpenModal?: boolean;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  initialOpenModal = false,
}) => {
  const { currentUser, currentBusiness, currentBranchId, currentProvider, currency, hasPermission } = useAuth();
  const { t } = useLanguage();

  const [payments, setPayments] = useState<Payment[]>(() =>
    storage.getPayments(currentBusiness?.id, currentBranchId)
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(initialOpenModal);
  // Surfaced when Core rejects the write, so a failure is never silent.
  const [actionError, setActionError] = useState<string | null>(null);

  /** Re-run the Core sync and re-read storage on demand. */
  const retrySync = async () => {
    setActionError(null);
    try {
      await syncFromCore();
      reloadData();
    } catch (err) {
      setActionError(mapCoreError(err));
    }
  };

  const customers = storage.getCustomers(currentProvider?.id);
  const invoices = storage.getInvoices(currentBusiness?.id, currentBranchId);
  const branches = storage.getBranches(currentBusiness?.id);

  // Form state
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [invoiceId, setInvoiceId] = useState(invoices[0]?.id || '');
  const [amount, setAmount] = useState('10000');
  // Cash is the default: most counter receipts are cash, and defaulting to a
  // wallet made electronic transfers appear in the books by inertia.
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentProviderName, setPaymentProviderName] = useState('');
  // Empty: the form must never pre-fill a reference the user did not read off a
  // real statement. A generated ref is stored by Core as a genuine transfer id.
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('دفعة تأكيد حجز الزفاف');

  const reloadData = () => {
    setPayments(storage.getPayments(currentBusiness?.id, currentBranchId));
  };

  React.useEffect(() => {
    reloadData();
  }, [currentBusiness?.id, currentBranchId]);

  // Re-read storage whenever a Core sync replaces the snapshot.
  React.useEffect(() => onCoreSynced(() => reloadData()), [currentBusiness?.id, currentBranchId]);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('record_payments')) return;
    if (!customerId || !amount || !currentBusiness) return;

    const selectedInv = invoiceId ? invoices.find((i) => i.id === invoiceId) : undefined;
    const paymentBranch =
      selectedInv?.branchId ||
      (currentBranchId !== 'all' ? currentBranchId : branches[0]?.id || 'br_hall_tagamoa');

    try {
      await coreGateway.recordManualPayment(
        {
          providerId: currentProvider?.id || currentBusiness.providerId,
          businessId: currentBusiness.id,
          branchId: paymentBranch,
          invoiceId: invoiceId || undefined,
          bookingId: selectedInv?.bookingId || undefined,
          customerId,
          amount: parseFloat(amount) || 0,
          paymentMethod,
          paymentProviderName,
          // Only what the user actually typed.
          transactionRef: transactionRef.trim() || undefined,
          // Identity comes from the session; Core ignores a client-sent id.
          recordedByEmployeeId: currentUser?.id || '',
          notes,
        },
        UuidUtils.generate()
      );

      setIsAddModalOpen(false);
      // Re-read from Core so the receipt is visible after a refresh and the
      // booking's paid total reflects Core's arithmetic, not ours.
      await syncFromCore();
      reloadData();
    } catch (err: any) {
      console.error('Failed to record payment via coreGateway:', err);
      setActionError(mapCoreError(err));
    }
  };

  const columns: Column<Payment>[] = [
    {
      key: 'paymentNumber',
      header: 'رقم السند',
      render: (p) => (
        <span className="font-mono font-bold text-[#582F8E] text-xs">
          {p.paymentNumber}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'العميل المستلم منه',
      render: (p) => {
        const cust = customers.find((c) => c.id === p.customerId);
        return <span className="font-semibold text-[#1E293B]">{cust?.name || 'عميل'}</span>;
      },
    },
    {
      key: 'amount',
      header: 'المبلغ المقبوض',
      render: (p) => (
        <span className="font-bold text-emerald-700 text-xs">
          +{p.amount.toLocaleString()} {p.currency || currency}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'طريقة وقناة الدفع',
      render: (p) => {
        const methodLabels: Record<PaymentMethod, string> = {
          electronic_wallet: 'محفظة إلكترونية / إنستاباي',
          card: 'بطاقة بنكية (Visa/Mastercard/Meeza)',
          bank_transfer: 'تحويل بنكي',
          cash: 'نقداً',
          cheque: 'شيك بنكي',
          other: 'أخرى',
        };
        return (
          <div>
            <span className="text-xs text-[#1E293B] font-semibold block">
              {methodLabels[p.paymentMethod] || p.paymentMethod}
            </span>
            {p.paymentProviderName && (
              <span className="text-[10px] text-[#64748B]">
                {p.paymentProviderName}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'transactionRef',
      header: 'المرجع البنكي / رقم العملية',
      render: (p) => (
        <span className="font-mono text-xs text-[#64748B]">
          {p.transactionRef || '—'}
        </span>
      ),
    },
    {
      key: 'paymentDate',
      header: 'تاريخ القبض',
      render: (p) => <span className="text-xs text-[#64748B]">{p.paymentDate}</span>,
    },
    {
      key: 'status',
      header: 'الحالة',
      render: (p) => <StatusBadge status={p.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.payments')}</h2>
          <p className="text-xs text-[#64748B]">
            سندات القبض الإلكترونية، حركة السيولة النقدية، وتوثيق طرق وقنوات السداد
          </p>
        </div>
        {hasPermission('record_payments') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            {t('app.recordPayment')}
          </Button>
        )}
      </div>

      {/* A Core rejection is surfaced here rather than dropped to the console:
          the list still shows the last known Core state, so an unshown error
          would read as success. */}
      {actionError && (
        <div
          role="alert"
          className="p-3 bg-red-50 border border-red-200 rounded-[10px] text-xs font-semibold text-red-800 flex items-center justify-between gap-2"
        >
          <span>{actionError}</span>
          <div className="flex items-center gap-1">
            {/* A failed sync keeps the last known Core state on screen, so the
                only honest exit is an explicit retry. */}
            <button
              type="button"
              onClick={retrySync}
              className="text-[10px] px-2 py-1 rounded border border-red-300 bg-white hover:bg-red-100 cursor-pointer"
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-[10px] px-2 py-1 rounded border border-red-300 bg-white hover:bg-red-100 cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <DataTable
        columns={columns}
        data={payments}
        keyExtractor={(p) => p.id}
        searchPlaceholder="البحث برقم السند أو المرجع البنكي..."
        searchFilter={(p, q) =>
          Boolean(
            p.paymentNumber.toLowerCase().includes(q) ||
            (p.transactionRef && p.transactionRef.toLowerCase().includes(q))
          )
        }
        emptyMessage="لا توجد سندات قبض مسجلة"
        emptySubtext="قم بتسجيل الدفعات النقدية والمحافظ الإلكترونية والتحويلات البنكية"
        emptyAction={
          hasPermission('record_payments')
            ? {
                label: 'تسجيل دفعة قبض',
                onClick: () => setIsAddModalOpen(true),
              }
            : undefined
        }
      />

      {/* Record Payment Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="تسجيل سند قبض / دفعة نقدية"
        subtitle={`توثيق عملية دفع لصالح ${currentBusiness?.name}`}
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="العميل *"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              options={customers.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Select
              label="ربط بفاتورة (اختياري)"
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              options={[
                { value: '', label: 'بدون فاتورة محددة' },
                ...invoices.map((inv) => ({
                  value: inv.id,
                  label: `${inv.invoiceNumber} (${inv.totalAmount.toLocaleString()} ${inv.currency || currency})`,
                })),
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`المبلغ المقبوض (${currency}) *`}
              type="number"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <Select
              label="طريقة الدفع *"
              value={paymentMethod}
              onChange={(e) => {
                const val = e.target.value as PaymentMethod;
                setPaymentMethod(val);
                if (val === 'electronic_wallet') setPaymentProviderName('إنستاباي InstaPay');
                else if (val === 'card') setPaymentProviderName('بطاقة بنكية / ميزة Meeza');
                else if (val === 'bank_transfer') setPaymentProviderName('البنك التجاري الدولي CIB');
                else setPaymentProviderName('');
              }}
              options={[
                { value: 'electronic_wallet', label: 'محفظة إلكترونية / إنستاباي' },
                { value: 'card', label: 'بطاقة بنكية (Visa/Mastercard/Meeza)' },
                { value: 'bank_transfer', label: 'تحويل بنكي' },
                { value: 'cash', label: 'نقداً' },
                { value: 'cheque', label: 'شيك بنكي' },
                { value: 'other', label: 'طريقة أخرى' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="الجهة / البنك / المزود (اختياري)"
              value={paymentProviderName}
              onChange={(e) => setPaymentProviderName(e.target.value)}
              placeholder="مثال: إنستاباي، فودافون كاش، CIB، الأهلي المصري"
            />
            <Input
              label="رقم المرجع أو إيصال التحويل"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="مثال: INSTA-8819 أو TRX-9921"
            />
          </div>

          <Textarea
            label="ملاحظات وتفاصيل الدفعة"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="عربون حجز، سداد الدفعة النهائية..."
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              توثيق سند القبض
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
