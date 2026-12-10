import React, { useState } from 'react';
import {
  Receipt,
  Plus,
  Printer,
  Eye,
  Building2,
  Calendar,
  CheckCircle,
  QrCode,
  CreditCard,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { coreGateway } from '../../core';
import { syncFromCore, mapCoreError, onCoreSynced } from '../../core/sync/coreDataSync';
import { INVOICE_AMOUNT_DEFAULT, parseInvoiceAmount } from '../../core/gateway/bookingUiPolicy';
import { UuidUtils } from '../../utils/uuid';
import { Invoice, InvoiceStatus, InvoiceItem, Customer } from '../../types';
import { DataTable, Column } from '../common/DataTable';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input, Select } from '../common/FormInputs';
import { StatusBadge } from '../common/StatusBadge';
import { Tabs } from '../common/Tabs';

interface InvoicesViewProps {
  initialOpenModal?: boolean;
}

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  initialOpenModal = false,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency, taxRate, isTaxEnabled, hasPermission } = useAuth();
  const { t } = useLanguage();

  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    storage.getInvoices(currentBusiness?.id, currentBranchId)
  );
  const [activeTab, setActiveTab] = useState<string>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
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

  /**
   * Customer options.
   *
   * In http mode this must be Core's customers (UUID ids, written into storage by
   * syncFromCore). The seeded browser rows (`cust_1`) are not UUIDs, and sending
   * one as `customerId` is a 400. local mode keeps the seeded list.
   */
  const [customers, setCustomers] = useState<Customer[]>(() =>
    storage.getCustomers(currentProvider?.id)
  );
  React.useEffect(() => {
    const read = () => setCustomers(storage.getCustomers(currentProvider?.id));
    read();
    return onCoreSynced(read);
  }, [currentProvider?.id]);
  const branches = storage.getBranches(currentBusiness?.id);

  // Form state
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [branchId, setBranchId] = useState(branches[0]?.id || '');
  const [itemDescription, setItemDescription] = useState('باقة تنظيم وحجز مناسبة الزفاف');
  // Empty by default: a pre-filled 25,000 issued a real invoice if untouched.
  const [itemAmount, setItemAmount] = useState(INVOICE_AMOUNT_DEFAULT);
  const [dueDate, setDueDate] = useState('');

  const appliedTaxRate = isTaxEnabled ? taxRate : 0;

  const reloadData = () => {
    setInvoices(storage.getInvoices(currentBusiness?.id, currentBranchId));
  };

  React.useEffect(() => {
    reloadData();
  }, [currentBusiness?.id, currentBranchId]);

  // Re-read storage whenever a Core sync replaces the snapshot.
  React.useEffect(() => onCoreSynced(() => reloadData()), [currentBusiness?.id, currentBranchId]);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    // An empty amount must not silently become 0 — refuse instead of issuing a
    // zero-value tax invoice.
    const total = parseInvoiceAmount(itemAmount);
    if (!customerId || total === null) return;

    try {
      await coreGateway.issueInvoice(
        {
          providerId: currentProvider?.id || 'prov_egypt_1',
          businessId: currentBusiness?.id || 'biz_hall_1',
          branchId,
          customerId,
          dueDate: dueDate || new Date().toISOString().split('T')[0],
          items: [
            {
              description: itemDescription,
              type: 'service',
              quantity: 1,
              unitPrice: total,
            },
          ],
        },
        UuidUtils.generate()
      );
      setIsAddModalOpen(false);
      setItemDescription('باقة تنظيم وحجز مناسبة الزفاف');
      setItemAmount('');
      await syncFromCore();
      reloadData();
    } catch (err: any) {
      console.error('Failed to issue invoice via coreGateway:', err);
      setActionError(mapCoreError(err));
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (activeTab === 'all') return true;
    return inv.status === activeTab;
  });

  const columns: Column<Invoice>[] = [
    {
      key: 'invoiceNumber',
      header: 'رقم الفاتورة',
      render: (inv) => (
        <span className="font-mono font-bold text-[#582F8E] text-xs">
          {inv.invoiceNumber}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'العميل',
      render: (inv) => {
        const cust = customers.find((c) => c.id === inv.customerId);
        return <span className="font-semibold text-[#1E293B]">{cust?.name || 'عميل'}</span>;
      },
    },
    {
      key: 'issueDate',
      header: 'تاريخ الإصدار',
      render: (inv) => <span className="text-xs text-[#64748B]">{inv.issueDate}</span>,
    },
    {
      key: 'subtotal',
      header: 'المبلغ قبل الضريبة',
      render: (inv) => (
        <span className="text-xs text-[#475569]">
          {inv.subtotal.toLocaleString()} {inv.currency || currency}
        </span>
      ),
    },
    {
      key: 'taxAmount',
      header: `ضريبة القيمة المضافة (${appliedTaxRate}%)`,
      render: (inv) => (
        <span className="text-xs text-[#64748B]">
          {inv.taxAmount.toLocaleString()} {inv.currency || currency}
        </span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'الإجمالي النهائي',
      render: (inv) => (
        <span className="font-bold text-[#1E293B] text-xs">
          {inv.totalAmount.toLocaleString()} {inv.currency || currency}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'حالة الفاتورة',
      render: (inv) => <StatusBadge status={inv.status} />,
    },
    {
      key: 'actions',
      header: 'معاينة وطباعة',
      render: (inv) => (
        <Button
          size="sm"
          variant="outline"
          icon={<Printer className="w-3.5 h-3.5 text-[#582F8E]" />}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedInvoice(inv);
          }}
        >
          الفاتورة
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.invoices')}</h2>
          <p className="text-xs text-[#64748B]">
            الفواتير الضريبية المعتمدة ({isTaxEnabled ? `ضريبة ${taxRate}%` : 'معفاة من الضريبة'})، أذونات الدفع، والتحصيلات
          </p>
        </div>
        {hasPermission('manage_invoices') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            {t('app.newInvoice')}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'all', label: 'كافة الفواتير', count: invoices.length },
          { id: 'paid', label: 'المسددة بالكامل', count: invoices.filter((i) => i.status === 'paid').length },
          { id: 'partially_paid', label: 'مدفوعة جزئياً', count: invoices.filter((i) => i.status === 'partially_paid').length },
          { id: 'issued', label: 'صادرة بانتظار السداد', count: invoices.filter((i) => i.status === 'issued').length },
        ]}
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id)}
      />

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
        data={filteredInvoices}
        keyExtractor={(inv) => inv.id}
        searchPlaceholder="البحث برقم الفاتورة أو اسم العميل..."
        searchFilter={(inv, q) => {
          const cust = customers.find((c) => c.id === inv.customerId);
          return Boolean(
            inv.invoiceNumber.toLowerCase().includes(q) ||
            (cust?.name && cust.name.toLowerCase().includes(q))
          );
        }}
        onRowClick={(inv) => setSelectedInvoice(inv)}
        emptyMessage="لا توجد فواتير"
        emptySubtext="قم بإنشاء فاتورة ضريبية جديدة لأي حجز أو خدمة"
        emptyAction={
          hasPermission('manage_invoices')
            ? {
                label: 'إنشاء فاتورة جديدة',
                onClick: () => setIsAddModalOpen(true),
              }
            : undefined
        }
      />

      {/* Create Invoice Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="إنشاء فاتورة ضريبية جديدة"
        subtitle={`إصدار فاتورة ضريبية (${appliedTaxRate}% ضريبة) لـ ${currentBusiness?.name}`}
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="العميل *"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              options={customers.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Select
              label="الفرع *"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
            />
          </div>
          <Input
            label="بيان الخدمة / الصنف *"
            required
            value={itemDescription}
            onChange={(e) => setItemDescription(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`المبلغ الإجمالي شامل الضريبة (${currency}) *`}
              type="number"
              required
              value={itemAmount}
              onChange={(e) => setItemAmount(e.target.value)}
            />
            <Input
              label="تاريخ استحقاق السداد"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          {isTaxEnabled && appliedTaxRate > 0 && (
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#64748B] space-y-1">
              <div className="flex justify-between">
                <span>المبلغ الخاضع للضريبة (تقديري):</span>
                <span className="font-semibold text-[#1E293B]">
                  {(
                    Math.round(
                      ((parseFloat(itemAmount) || 0) / (1 + appliedTaxRate / 100)) * 100
                    ) / 100
                  ).toLocaleString()} {currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span>ضريبة القيمة المضافة ({appliedTaxRate}%):</span>
                <span className="font-semibold text-[#1E293B]">
                  {(
                    (parseFloat(itemAmount) || 0) -
                    Math.round(
                      ((parseFloat(itemAmount) || 0) / (1 + appliedTaxRate / 100)) * 100
                    ) / 100
                  ).toLocaleString()} {currency}
                </span>
              </div>
            </div>
          )}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              إصدار الفاتورة
            </Button>
          </div>
        </form>
      </Modal>

      {/* Official Tax Invoice Print Modal */}
      <Modal
        isOpen={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        title="الفاتورة الضريبية الرسمية"
        subtitle={selectedInvoice?.invoiceNumber || ''}
        maxWidth="2xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button
              variant="outline"
              size="sm"
              icon={<Printer className="w-4 h-4" />}
              onClick={() => window.print()}
            >
              طباعة الفاتورة
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSelectedInvoice(null)}
            >
              إغلاق
            </Button>
          </div>
        }
      >
        {selectedInvoice && (
          <div className="p-6 bg-white border border-[#E2E8F0] rounded-[12px] space-y-6 text-xs text-[#1E293B]">
            {/* Header info */}
            <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#582F8E]">
                  {currentProvider?.legalName || 'شركة ليلة العمر لتنظيم الحفلات وإدارة المنشآت ش.م.م'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  النشاط: {currentBusiness?.name}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  رقم التسجيل الضريبي: <span className="font-mono font-bold">{currentProvider?.taxRegistrationNumber || '450-892-311'}</span>
                </p>
                <p className="text-[11px] text-[#64748B]">
                  رقم السجل التجاري: <span className="font-mono font-bold">{currentProvider?.commercialRegistrationNumber || '198420'}</span>
                </p>
                {currentProvider?.address && (
                  <p className="text-[11px] text-[#64748B]">
                    العنوان: {currentProvider.city} · {currentProvider.address}
                  </p>
                )}
              </div>

              {/* QR Verification Seal */}
              <div className="flex flex-col items-center justify-center p-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                <QrCode className="w-16 h-16 text-[#582F8E]" />
                <span className="text-[9px] text-[#64748B] mt-1 font-semibold text-center">
                  فاتورة ضريبية إلكترونية
                </span>
                <span className="text-[8px] text-[#94A3B8] font-mono">منظومة الضرائب المصرية</span>
              </div>
            </div>

            {/* Invoice Meta */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-[#F8FAFC] rounded-lg">
              <div>
                <span className="text-[10px] text-[#64748B] block">رقم الفاتورة</span>
                <span className="font-mono font-bold text-[#582F8E]">{selectedInvoice.invoiceNumber}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#64748B] block">تاريخ الإصدار</span>
                <span className="font-semibold">{selectedInvoice.issueDate}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#64748B] block">اسم العميل</span>
                <span className="font-semibold">
                  {customers.find((c) => c.id === selectedInvoice.customerId)?.name}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#64748B] block">حالة السداد</span>
                <StatusBadge status={selectedInvoice.status} />
              </div>
            </div>

            {/* Items Table */}
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-y border-[#E2E8F0] text-[11px] text-[#64748B]">
                  <th className="py-2 px-3 text-start">الوصف / البند</th>
                  <th className="py-2 px-3 text-center">الكمية</th>
                  <th className="py-2 px-3 text-end">سعر الوحدة</th>
                  <th className="py-2 px-3 text-end">الإجمالي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {selectedInvoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3 font-medium">{item.description}</td>
                    <td className="py-2.5 px-3 text-center font-mono">{item.quantity}</td>
                    <td className="py-2.5 px-3 text-end font-mono">
                      {item.unitPrice.toLocaleString()} {selectedInvoice.currency || currency}
                    </td>
                    <td className="py-2.5 px-3 text-end font-mono font-bold">
                      {item.total.toLocaleString()} {selectedInvoice.currency || currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals Summary */}
            <div className="flex justify-end pt-2">
              <div className="w-72 space-y-2 border-t border-[#E2E8F0] pt-3 text-xs">
                <div className="flex justify-between text-[#64748B]">
                  <span>المبلغ الخاضع للضريبة:</span>
                  <span className="font-mono">
                    {selectedInvoice.subtotal.toLocaleString()} {selectedInvoice.currency || currency}
                  </span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>ضريبة القيمة المضافة ({selectedInvoice.taxRateApplied ?? appliedTaxRate}%):</span>
                  <span className="font-mono">
                    {selectedInvoice.taxAmount.toLocaleString()} {selectedInvoice.currency || currency}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm text-[#1E293B] pt-2 border-t border-[#E2E8F0]">
                  <span>الإجمالي شامل الضريبة:</span>
                  <span className="font-mono text-[#582F8E]">
                    {selectedInvoice.totalAmount.toLocaleString()} {selectedInvoice.currency || currency}
                  </span>
                </div>
                <div className="flex justify-between text-xs font-semibold text-emerald-700">
                  <span>المدفوع:</span>
                  <span className="font-mono">
                    {selectedInvoice.paidAmount.toLocaleString()} {selectedInvoice.currency || currency}
                  </span>
                </div>
                <div className="flex justify-between text-xs font-semibold text-rose-600">
                  <span>المتبقي:</span>
                  <span className="font-mono">
                    {(selectedInvoice.totalAmount - selectedInvoice.paidAmount).toLocaleString()}{' '}
                    {selectedInvoice.currency || currency}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer notes */}
            {currentProvider?.invoiceSettings?.footerNotes && (
              <div className="pt-3 border-t border-[#E2E8F0] text-[11px] text-[#64748B]">
                {currentProvider.invoiceSettings.footerNotes}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
