import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Plus,
  Trash2,
  Receipt,
  CreditCard,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import {
  AtelierDepositSettlement,
  AtelierInspectionDeduction,
  DressCondition,
} from '../types/v2';
import { DressReturnCondition } from '../types';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking, Invoice, Payment } from '../../../types';

const returnConditionMap: Record<DressCondition, DressReturnCondition> = {
  brand_new: 'perfect',
  excellent: 'perfect',
  good: 'minor_wear',
  needs_minor_repair: 'torn',
  needs_major_repair: 'damaged',
  retired: 'damaged',
};

interface DepositSettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking?: Booking | null;
  onSettled?: () => void;
}

export const DepositSettlementModal: React.FC<DepositSettlementModalProps> = ({
  isOpen,
  onClose,
  booking,
  onSettled,
}) => {
  const { currentBusiness, currentProvider, currentBranch, currentUser, currency, hasPermission } = useAuth();
  const bookings = storage.getBookings(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const branches = storage.getBranches(currentBusiness?.id);

  const [selectedBookingId, setSelectedBookingId] = useState(booking?.id || '');
  const [dressCondition, setDressCondition] = useState<DressCondition>('good');
  const [deductions, setDeductions] = useState<AtelierInspectionDeduction[]>([]);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Deduction line inputs
  const [dedCategory, setDedCategory] = useState<AtelierInspectionDeduction['category']>('stain_removal');
  const [dedDesc, setDedDesc] = useState('');
  const [dedAmount, setDedAmount] = useState('500');

  const activeBooking = selectedBookingId
    ? bookings.find((b) => b.id === selectedBookingId)
    : bookings.find((b) => b.status === 'confirmed' || b.status === 'in_progress');

  const originalDeposit = activeBooking?.dressDetails?.depositAmount || activeBooking?.depositAmount || 5000;
  const totalDeductions = deductions.reduce((sum, d) => sum + (d.amount || 0), 0);
  const netRefundAmount = Math.max(0, originalDeposit - totalDeductions);
  const additionalDueAmount = Math.max(0, totalDeductions - originalDeposit);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSuccessMsg('');
      const targetBId = booking?.id || (bookings.length > 0 ? bookings[0].id : '');
      setSelectedBookingId(targetBId);
      if (targetBId) {
        const existingSettlement = dressV2Storage.getSettlementByBookingId(targetBId);
        if (existingSettlement) {
          setDressCondition(existingSettlement.dressCondition);
          setDeductions(existingSettlement.deductions);
          setNotes(existingSettlement.notes || '');
        } else {
          setDressCondition('good');
          setDeductions([]);
          setNotes('');
        }
      } else {
        setDressCondition('good');
        setDeductions([]);
        setNotes('');
      }
    }
  }, [isOpen, booking, bookings]);

  const handleAddDeduction = () => {
    if (!dedDesc) {
      setErrorMsg('يرجى إدخال وصف الاستقطاع أو التلف.');
      return;
    }
    const d: AtelierInspectionDeduction = {
      id: 'ded_' + Date.now(),
      category: dedCategory,
      description: dedDesc,
      amount: Number(dedAmount) || 0,
    };
    setDeductions([...deductions, d]);
    setDedDesc('');
    setErrorMsg('');
  };

  const handleRemoveDeduction = (id: string) => {
    setDeductions(deductions.filter((d) => d.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('dress.manage_returns') && !hasPermission('dress.manage_pricing')) {
      setErrorMsg('غير مصرح لك بتسوية تأمينات فساتين الزفاف (صلاحية dress.manage_returns مطلوبة).');
      return;
    }
    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMsg('سياق المنشأة أو مزود الخدمة غير متوفر. لا يمكن إتمام التسوية المالية.');
      return;
    }
    if (!activeBooking) {
      setErrorMsg('يرجى اختيار العقد المراد تسوية تأمينه.');
      return;
    }

    const resolvedBranchId =
      activeBooking.branchId ||
      (currentBranch?.id !== 'all' ? currentBranch?.id : undefined) ||
      branches[0]?.id;

    if (!resolvedBranchId) {
      setErrorMsg('يرجى تحديد فرع الأتيليه التابع له حجز فستان الزفاف.');
      return;
    }

    // Retrieve existing settlement for this booking if present to guarantee logical idempotency
    const existingSettlement = dressV2Storage.getSettlementByBookingId(activeBooking.id);
    const settlementId = existingSettlement?.id || `stl_dr_${activeBooking.id}`;
    const settlementDate = existingSettlement?.settlementDate || new Date().toISOString();

    let coreInvoiceId: string | undefined = existingSettlement?.coreInvoiceId;
    let coreRefundPaymentId: string | undefined = existingSettlement?.coreRefundPaymentId;

    // 1. If additional due amount > 0, issue or update supplementary Core Invoice
    if (additionalDueAmount > 0) {
      if (!coreInvoiceId) {
        coreInvoiceId = `inv_supp_${activeBooking.id}`;
      }
      const existingInvoice = storage.getInvoices(currentBusiness.id).find((inv) => inv.id === coreInvoiceId);
      const suppInvoice: Invoice = {
        id: coreInvoiceId,
        invoiceNumber: existingInvoice?.invoiceNumber || ('INV-DMG-' + Math.floor(1000 + Math.random() * 9000)),
        providerId: currentProvider.id,
        businessId: currentBusiness.id,
        branchId: resolvedBranchId,
        customerId: activeBooking.customerId,
        bookingId: activeBooking.id,
        issueDate: existingInvoice?.issueDate || settlementDate.split('T')[0],
        dueDate: existingInvoice?.dueDate || settlementDate.split('T')[0],
        items: deductions.map((d) => ({
          id: d.id,
          description: `غرامة / تلف فستان زفاف: ${d.description}`,
          type: 'service',
          quantity: 1,
          unitPrice: d.amount,
          total: d.amount,
        })),
        subtotal: additionalDueAmount,
        taxRateApplied: 0,
        taxAmount: 0,
        discountAmount: 0,
        totalAmount: additionalDueAmount,
        paidAmount: existingInvoice?.paidAmount || 0,
        currency: currency,
        status: existingInvoice?.status || 'issued',
        notes: `فاتورة إضافية بدل أضرار وتلفيات تزيد عن قيمة التأمين المسترد (${originalDeposit} ${currency})`,
        createdAt: existingInvoice?.createdAt || settlementDate,
      };
      storage.saveInvoice(suppInvoice);
    }

    // 2. If netRefundAmount > 0, issue or update Core Payment Refund Record
    if (netRefundAmount > 0) {
      if (!coreRefundPaymentId) {
        coreRefundPaymentId = `pay_ref_${activeBooking.id}`;
      }
      const existingPayment = storage.getPayments(currentBusiness.id).find((p) => p.id === coreRefundPaymentId);
      const refundPayment: Payment = {
        id: coreRefundPaymentId,
        paymentNumber: existingPayment?.paymentNumber || ('REF-DR-' + Math.floor(1000 + Math.random() * 9000)),
        providerId: currentProvider.id,
        businessId: currentBusiness.id,
        branchId: resolvedBranchId,
        customerId: activeBooking.customerId,
        bookingId: activeBooking.id,
        amount: netRefundAmount,
        currency: currency,
        paymentDate: existingPayment?.paymentDate || settlementDate.split('T')[0],
        paymentMethod: 'cash',
        paymentProviderName: 'استرداد نقدي من خزينة الأتيليه',
        recordedByEmployeeId: currentUser?.id || 'usr_employee_1',
        status: 'successful',
        notes: `إيصال استرداد صافي تأمين فستان الزفاف بعد استقطاع (${totalDeductions} ${currency})`,
      };
      storage.savePayment(refundPayment);
    }

    // 3. Save Settlement
    const settlement: AtelierDepositSettlement = {
      id: settlementId,
      businessId: currentBusiness.id,
      branchId: resolvedBranchId,
      bookingId: activeBooking.id,
      customerId: activeBooking.customerId,
      dressId: activeBooking.dressDetails?.dressId || 'dress_active',
      originalDepositAmount: originalDeposit,
      inspectionDate: settlementDate.split('T')[0],
      inspectedByEmployeeId: currentUser?.id || 'usr_employee_1',
      dressCondition,
      deductions,
      totalDeductions,
      netRefundAmount,
      additionalDueAmount,
      settlementStatus:
        additionalDueAmount > 0
          ? 'supplementary_invoice_issued'
          : netRefundAmount > 0
          ? 'refunded'
          : 'forfeited',
      coreInvoiceId,
      coreRefundPaymentId,
      settlementDate,
      notes,
    };

    dressV2Storage.saveSettlement(settlement);

    // 4. Update Core Booking dressDetails
    const conditionOnReturn: DressReturnCondition = returnConditionMap[dressCondition] || 'minor_wear';
    const updatedBooking: Booking = {
      ...activeBooking,
      status: 'completed',
      dressDetails: activeBooking.dressDetails
        ? {
            ...activeBooking.dressDetails,
            returnStatus: dressCondition === 'good' || dressCondition === 'brand_new' ? 'ready_again' : 'damaged',
            depositRefundedAmount: netRefundAmount,
            depositRefundStatus:
              additionalDueAmount > 0
                ? 'forfeited'
                : netRefundAmount >= originalDeposit
                ? 'fully_refunded'
                : 'partially_refunded',
            conditionOnReturn,
          }
        : undefined,
    };
    storage.saveBooking(updatedBooking);

    // 5. Update dress condition
    if (activeBooking.dressDetails?.dressId) {
      if (dressCondition === 'needs_minor_repair' || dressCondition === 'needs_major_repair') {
        dressStorage.updateDressStatus(activeBooking.dressDetails.dressId, 'maintenance');
      } else {
        dressStorage.updateDressStatus(activeBooking.dressDetails.dressId, 'cleaning');
      }
    }

    setSuccessMsg('تمت تسوية التأمين وتوليد السندات المالية الرسمية وتحديث حالة الفستان بنجاح!');
    setTimeout(() => {
      onSettled?.();
      onClose();
    }, 900);
  };

  const bookingCustomer = customers.find((c) => c.id === activeBooking?.customerId);
  const bookingDress = dresses.find((d) => d.id === activeBooking?.dressDetails?.dressId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="تسوية التأمين وفحص الاسترجاع (Deposit Settlement & Deductions)"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right font-['Cairo']">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Booking Selection Banner */}
        <div className="p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] space-y-2">
          <Select
            label="اختر حجز / عقد فستان الزفاف المراد تسويته *"
            value={selectedBookingId}
            onChange={(e) => setSelectedBookingId(e.target.value)}
            options={bookings.map((b) => ({
              value: b.id,
              label: `عقد [${b.bookingNumber}] - ${b.notes || 'حجز فستان'} (التأمين: ${b.depositAmount || b.dressDetails?.depositAmount || 5000} ${currency})`,
            }))}
          />

          {activeBooking && (
            <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-3 pt-1">
              <span>العروس: <strong className="text-[#1E293B]">{bookingCustomer?.name}</strong></span>
              <span>•</span>
              <span>الفستان: <strong className="text-[#582F8E]">{bookingDress?.name || activeBooking.dressDetails?.dressName}</strong></span>
              <span>•</span>
              <span>قيمة التأمين المحتجز: <strong className="text-emerald-700 font-bold">{originalDeposit} {currency}</strong></span>
            </div>
          )}
        </div>

        {/* Condition upon Return */}
        <Select
          label="الحالة الفنية للفستان عند الاسترجاع *"
          value={dressCondition}
          onChange={(e) => setDressCondition(e.target.value as DressCondition)}
          options={[
            { value: 'brand_new', label: 'حالة ممتازة كالجديد بدون أي ملاحظات (Excellent)' },
            { value: 'good', label: 'استخدام خفيف طبيعي يحتاج تنظيف دوري (Good)' },
            { value: 'needs_minor_repair', label: 'تلفيات طفيفة / بقع تحتاج تنظيف متخصص (Minor Deductions)' },
            { value: 'needs_major_repair', label: 'تمزق في الدانتيل أو تطريز مفقود (Major Damage)' },
          ]}
        />

        {/* Deductions List */}
        <div className="space-y-3 pt-2">
          <span className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-[#582F8E]" />
            بنود الاستقطاعات والغرامات المسجلة ({deductions.length}):
          </span>

          <div className="space-y-2">
            {deductions.map((ded) => (
              <div
                key={ded.id}
                className="p-3 bg-white rounded-xl border border-[#E2E8F0] shadow-2xs flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-[#1E293B] block">{ded.description}</span>
                  <span className="text-[10px] text-[#64748B]">نوع الاستقطاع: {ded.category}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-black text-rose-600">
                    -{ded.amount} {currency}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDeduction(ded.id)}
                    className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add deduction input */}
          <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2">
            <span className="text-xs font-bold text-[#582F8E] block">إضافة غرامة أو خصم تلف:</span>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <Select
                label="نوع الخصم"
                value={dedCategory}
                onChange={(e) => setDedCategory(e.target.value as AtelierInspectionDeduction['category'])}
                options={[
                  { value: 'stain_removal', label: 'تنظيف بقع' },
                  { value: 'late_fee', label: 'غرامة تأخير' },
                  { value: 'fabric_tear', label: 'تمزق قماش/تول' },
                  { value: 'bead_damage', label: 'خرز مفقود' },
                  { value: 'missing_accessory', label: 'إكسسوار مفقود' },
                  { value: 'zipper_damage', label: 'تلف سحاب' },
                  { value: 'other', label: 'أخرى' },
                ]}
              />
              <div className="sm:col-span-2">
                <Input
                  label="سبب وتقرير التلف"
                  value={dedDesc}
                  onChange={(e) => setDedDesc(e.target.value)}
                  placeholder="e.g. بقعة عصير تستلزم تنظيف جاف بالأوزون"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    label="المبلغ (ج.م)"
                    type="number"
                    value={dedAmount}
                    onChange={(e) => setDedAmount(e.target.value)}
                  />
                </div>
                <Button type="button" variant="outline" onClick={handleAddDeduction}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Settlement Financial Summary Card */}
        <div className="p-4 bg-purple-50/60 rounded-2xl border border-purple-200 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[#64748B]">مبلغ التأمين الأصلي المودع:</span>
            <span className="font-bold text-[#1E293B]">
              {originalDeposit} {currency}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-rose-600 font-bold">إجمالي الاستقطاعات والغرامات:</span>
            <span className="font-bold text-rose-600">
              -{totalDeductions} {currency}
            </span>
          </div>
          <div className="pt-2 border-t border-purple-200 flex items-center justify-between text-sm">
            {additionalDueAmount > 0 ? (
              <>
                <span className="font-black text-rose-700">مبلغ إضافي مستحق على العميل (فاتورة ملحقة):</span>
                <span className="font-black text-rose-700">
                  {additionalDueAmount} {currency}
                </span>
              </>
            ) : (
              <>
                <span className="font-black text-emerald-800">صافي المبلغ المسترد للعروس (سند قبض مرتجع):</span>
                <span className="font-black text-emerald-800">
                  {netRefundAmount} {currency}
                </span>
              </>
            )}
          </div>
        </div>

        <Textarea
          label="ملاحظات التسوية النهائية"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="إقرار استلام العروس لقيمة التأمين، إيصال الاسترداد..."
        />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" icon={<ShieldCheck className="w-4 h-4" />}>
            اعتماد التسوية وإصدار السندات المالية
          </Button>
        </div>
      </form>
    </Modal>
  );
};
