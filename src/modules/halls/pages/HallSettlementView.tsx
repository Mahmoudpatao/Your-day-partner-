import React, { useState } from 'react';
import {
  FileSpreadsheet,
  AlertOctagon,
  Clock,
  DollarSign,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Receipt,
  Printer,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { hallV2Storage } from '../services/hallV2Storage';
import { HallEventSettlement, DamageDeduction } from '../types/v2';
import { Button } from '../../../components/common/Button';
import { storage } from '../../../services/storage';
import { Invoice, Payment } from '../../../types';

export const HallSettlementView: React.FC = () => {
  const { currentBusiness, currentBranchId, currentProvider, currency } = useAuth();
  const bookings = storage.getBookings(currentBusiness?.id, currentBranchId);
  const settlements = hallV2Storage.getSettlements(currentBusiness?.id, currentBranchId);

  const [selectedBookingId, setSelectedBookingId] = useState(bookings[0]?.id || 'book_baron_demo_past');
  const [settlement, setSettlement] = useState<HallEventSettlement | undefined>(() =>
    hallV2Storage.getSettlementByBookingId(selectedBookingId) || settlements[0]
  );

  // Form states for new deduction
  const [isDeductionModalOpen, setIsDeductionModalOpen] = useState(false);
  const [deductItem, setDeductItem] = useState('');
  const [deductCat, setDeductCat] = useState<'glassware' | 'furniture' | 'decor' | 'lighting' | 'facility'>('glassware');
  const [deductCost, setDeductCost] = useState('500');
  const [deductNotes, setDeductNotes] = useState('');

  // Overtime state
  const [overtimeHours, setOvertimeHours] = useState(settlement?.overtimeHours?.toString() || '1');
  const [overtimeRate, setOvertimeRate] = useState(settlement?.overtimeHourlyRate?.toString() || '3500');

  const selectedBooking = bookings.find((b) => b.id === selectedBookingId);
  const initialDeposit = selectedBooking?.hallDetails?.baseHallPrice
    ? Math.round(selectedBooking.totalAmount * 0.1) // 10% or default 10,000 EGP
    : 10000;

  const handleBookingChange = (bId: string) => {
    setSelectedBookingId(bId);
    let s = hallV2Storage.getSettlementByBookingId(bId);
    if (!s) {
      const b = bookings.find((item) => item.id === bId);
      s = {
        id: 'stl_' + Date.now(),
        bookingId: bId,
        businessId: currentBusiness?.id || 'biz_halls_baron',
        branchId: currentBranchId || 'branch_halls_cairo',
        hallId: b?.hallDetails?.hallId || 'hall_baron_royal',
        customerId: b?.customerId || 'cust_1',
        eventDate: b?.eventDate || '2026-10-15',
        initialDepositHeld: initialDeposit,
        damages: [],
        totalDamageAmount: 0,
        overtimeHours: 0,
        overtimeHourlyRate: 3500,
        overtimeTotalAmount: 0,
        additionalChargesAmount: 0,
        totalDeductions: 0,
        netRefundAmount: initialDeposit,
        settlementStatus: 'pending',
        createdAt: new Date().toISOString(),
      };
      hallV2Storage.saveSettlement(s);
    }
    setSettlement(s);
  };

  const handleAddDamage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlement || !deductItem) return;

    const cost = parseFloat(deductCost) || 0;
    const newDamage: DamageDeduction = {
      id: 'dmg_' + Date.now(),
      item: deductItem,
      category: deductCat,
      cost,
      notes: deductNotes,
    };

    const updatedDamages = [...settlement.damages, newDamage];
    const totalDamageAmount = updatedDamages.reduce((sum, d) => sum + d.cost, 0);
    const otHours = parseFloat(overtimeHours) || 0;
    const otRate = parseFloat(overtimeRate) || 3500;
    const overtimeTotalAmount = otHours * otRate;
    const totalDeductions = totalDamageAmount + overtimeTotalAmount + settlement.additionalChargesAmount;
    const netRefundAmount = settlement.initialDepositHeld - totalDeductions;

    const updatedSettlement: HallEventSettlement = {
      ...settlement,
      damages: updatedDamages,
      totalDamageAmount,
      overtimeHours: otHours,
      overtimeHourlyRate: otRate,
      overtimeTotalAmount,
      totalDeductions,
      netRefundAmount,
    };

    hallV2Storage.saveSettlement(updatedSettlement);
    setSettlement(updatedSettlement);
    setIsDeductionModalOpen(false);
    setDeductItem('');
    setDeductNotes('');
  };

  const handleFinalizeSettlement = () => {
    if (!settlement) return;

    // Record formal canonical payment / invoice record if customer owes extra
    if (settlement.netRefundAmount < 0) {
      const extraDue = Math.abs(settlement.netRefundAmount);
      const invoiceId = 'inv_damages_' + Date.now();
      const extraInvoice: Invoice = {
        id: invoiceId,
        invoiceNumber: 'INV-DMG-' + Math.floor(1000 + Math.random() * 9000),
        providerId: currentProvider?.id || 'prov_egypt_1',
        businessId: settlement.businessId,
        branchId: settlement.branchId,
        customerId: settlement.customerId,
        bookingId: settlement.bookingId,
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: new Date().toISOString().slice(0, 10),
        items: [
          {
            id: 'ii_dmg_1',
            description: `فروق تلفيات وتأخير حفل زفاف بتاريخ ${settlement.eventDate}`,
            type: 'custom',
            quantity: 1,
            unitPrice: extraDue,
            total: extraDue,
          },
        ],
        subtotal: extraDue,
        taxRateApplied: 0,
        taxAmount: 0,
        discountAmount: 0,
        totalAmount: extraDue,
        paidAmount: 0,
        status: 'issued',
        currency,
        notes: 'فاتورة تسوية مستحقات ما بعد الحفل (تلفيات + ساعات إضافية)',
        createdAt: new Date().toISOString(),
      };
      storage.saveInvoice(extraInvoice);
      settlement.generatedInvoiceId = invoiceId;
    } else {
      // Record refund voucher payment
      const paymentId = 'pay_refund_' + Date.now();
      const refundPayment: Payment = {
        id: paymentId,
        paymentNumber: 'PAY-REF-' + Math.floor(1000 + Math.random() * 9000),
        providerId: currentProvider?.id || 'prov_egypt_1',
        businessId: settlement.businessId,
        branchId: settlement.branchId,
        customerId: settlement.customerId,
        bookingId: settlement.bookingId,
        amount: settlement.netRefundAmount,
        currency,
        paymentMethod: 'electronic_wallet',
        paymentProviderName: 'إنستاباي InstaPay',
        transactionRef: 'INSTA-REF-' + Date.now(),
        paymentDate: new Date().toISOString().slice(0, 10),
        recordedByEmployeeId: 'emp_halls_1',
        notes: 'سداد واسترداد صافي تأمين القاعة بعد استقطاع التلفيات وساعات التأخير',
        status: 'successful',
      };
      storage.savePayment(refundPayment);
      settlement.generatedPaymentId = paymentId;
    }

    settlement.settlementStatus = 'settled';
    settlement.settledAt = new Date().toISOString();
    settlement.hallManagerSignature = 'حازم الدسوقي - مدير القاعة';
    settlement.clientSignature = 'معتمد من العميل';

    hallV2Storage.saveSettlement(settlement);
    setSettlement({ ...settlement });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#582F8E]" />
            <span>فحص ما بعد الحفل وتسوية التأمين (Post-Event Settlement)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            محضر فحص القاعة بعد انتهاء الحفل، حصر التلفيات وساعات التأخير، واحتساب صافي استرداد مبلغ التأمين أو الفروق المستحقة.
          </p>
        </div>

        {/* Booking selector */}
        <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 px-2 font-medium">حجز المناسبة:</span>
          <select
            value={selectedBookingId}
            onChange={(e) => handleBookingChange(e.target.value)}
            className="text-xs font-bold text-[#582F8E] bg-slate-50 py-1.5 px-3 rounded-lg border border-slate-200"
          >
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                عقد {b.bookingNumber} • {b.eventDate} ({b.totalAmount.toLocaleString()} {currency})
              </option>
            ))}
          </select>
        </div>
      </div>

      {settlement && (
        <div className="bg-white rounded-[16px] border border-slate-200 p-6 shadow-xs space-y-6">
          {/* Status Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900">محضر تسوية تأمين القاعة</span>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded font-bold ${
                    settlement.settlementStatus === 'settled'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {settlement.settlementStatus === 'settled' ? 'تمت التسوية وإغلاق الحساب' : 'قيد الفحص والمراجعة'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                تاريخ المناسبة: <span className="font-mono">{settlement.eventDate}</span> • مبلغ التأمين المودع مسبقاً:{' '}
                <strong className="text-slate-800 font-mono">
                  {settlement.initialDepositHeld.toLocaleString()} {currency}
                </strong>
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDeductionModalOpen(true)}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              تسجيل بند تلفيات جديد
            </Button>
          </div>

          {/* Damages Table */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 flex items-center justify-between">
              <span>بنود التلفيات والكسور المحصورة بالموقع ({settlement.damages.length})</span>
              <span className="font-mono text-rose-700 font-bold">
                إجمالي التلفيات: {settlement.totalDamageAmount.toLocaleString()} {currency}
              </span>
            </h4>

            {settlement.damages.length > 0 ? (
              <table className="w-full text-right text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="p-3">البند / المادة التالفة</th>
                    <th className="p-3">التصنيف</th>
                    <th className="p-3">تكلفة التعويض / الإصلاح</th>
                    <th className="p-3">ملاحظات المعاينة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {settlement.damages.map((dmg) => (
                    <tr key={dmg.id} className="hover:bg-slate-50/60">
                      <td className="p-3 font-bold text-slate-900">{dmg.item}</td>
                      <td className="p-3 text-slate-600">{dmg.category}</td>
                      <td className="p-3 font-mono font-bold text-rose-700">
                        {dmg.cost.toLocaleString()} {currency}
                      </td>
                      <td className="p-3 text-slate-500 text-[11px]">{dmg.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-4 text-center bg-slate-50 rounded-xl text-xs text-slate-400 border border-dashed border-slate-200">
                لم يتم رصد أي تلفيات أو كسور بالقاعة حتى الآن.
              </div>
            )}
          </div>

          {/* Overtime Charges & Financial Math Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-purple-50/60 p-4 rounded-xl border border-purple-100 text-xs">
            <div className="space-y-1">
              <span className="text-slate-600 block">ساعات التأخير بعد موعد الإخلاء (Curfew):</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 text-sm">{settlement.overtimeHours} ساعة</span>
                <span className="text-[11px] text-slate-500">
                  (بمعدل {settlement.overtimeHourlyRate.toLocaleString()} {currency}/ساعة)
                </span>
              </div>
              <span className="font-mono font-bold text-purple-900 block">
                تكلفة الساعات الإضافية: {settlement.overtimeTotalAmount.toLocaleString()} {currency}
              </span>
            </div>

            <div className="space-y-1 border-r border-purple-200 pr-4">
              <span className="text-slate-600 block">إجمالي الاستقطاعات (تلفيات + تأخير):</span>
              <span className="text-base font-black text-rose-700 font-mono block">
                - {settlement.totalDeductions.toLocaleString()} {currency}
              </span>
              <span className="text-[10px] text-slate-400">تخصم من قيمة التأمين المودع</span>
            </div>

            <div className="space-y-1 border-r border-purple-200 pr-4">
              <span className="text-slate-600 block">
                {settlement.netRefundAmount >= 0 ? 'صافي المبلغ المسترد للعميل:' : 'فروق إضافية مستحقة على العميل:'}
              </span>
              <span
                className={`text-lg font-black font-mono block ${
                  settlement.netRefundAmount >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {Math.abs(settlement.netRefundAmount).toLocaleString()} {currency}
              </span>
              <span className="text-[10px] text-slate-400">
                {settlement.netRefundAmount >= 0 ? 'تحويل فوري عبر إنستاباي / نقدي' : 'توليد فاتورة ضريبية رسمية'}
              </span>
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {settlement.settlementStatus === 'settled' ? (
                <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> تم إتمام التسوية المالية بالكامل وربطها بسجلات الفواتير والسندات.
                </span>
              ) : (
                <span>عند الضغط على "اعتماد التسوية وإغلاق الحساب"، يتم تحديث قيود الدفع والفواتير المركزية تلقائياً.</span>
              )}
            </div>

            {settlement.settlementStatus !== 'settled' && (
              <Button
                variant="primary"
                onClick={handleFinalizeSettlement}
                icon={<CheckCircle2 className="w-4 h-4" />}
              >
                اعتماد التسوية وإغلاق الحساب
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Add Damage Modal */}
      {isDeductionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-[20px] max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertOctagon className="w-5 h-5 text-rose-600" />
              <span>تسجيل كسر أو تلفيات بالقاعة</span>
            </h3>

            <form onSubmit={handleAddDamage} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">وصف المادة أو التجهيز التالف *</label>
                <input
                  type="text"
                  value={deductItem}
                  onChange={(e) => setDeductItem(e.target.value)}
                  placeholder="مثال: كسر 4 كؤوس كريستال فرنسي على مائدة رقم 8"
                  className="w-full p-2 border border-slate-200 rounded-lg"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">التصنيف</label>
                  <select
                    value={deductCat}
                    onChange={(e) => setDeductCat(e.target.value as any)}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  >
                    <option value="glassware">زجاج وكريستال</option>
                    <option value="furniture">كراسي وطاولات</option>
                    <option value="decor">ديكور وكوشة</option>
                    <option value="lighting">إضاءة وصوت</option>
                    <option value="facility">مرافق وسجاد</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">تكلفة التعويض (ج.م) *</label>
                  <input
                    type="number"
                    value={deductCost}
                    onChange={(e) => setDeductCost(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">ملاحظات التحقيق والمعاينة</label>
                <textarea
                  value={deductNotes}
                  onChange={(e) => setDeductNotes(e.target.value)}
                  rows={2}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                  placeholder="تم فحص وتصوير القطع بحضور وكيل العريس..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button variant="outline" type="button" onClick={() => setIsDeductionModalOpen(false)}>
                  إلغاء
                </Button>
                <Button variant="primary" type="submit">
                  إضافة البند
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
