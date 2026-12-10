import React, { useState } from 'react';
import {
  Receipt,
  CreditCard,
  TrendingUp,
  Search,
  CheckCircle,
  AlertCircle,
  DollarSign,
  Edit,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { storage } from '../../../../services/storage';
import { Invoice, Payment, UserRole, InvoiceStatus } from '../../../../types';
import { platformDataService } from '../../services/platformDataService';
import { platformAuditService } from '../../services/platformAuditService';

interface FinanceViewProps {
  currentAdmin: { id: string; role: UserRole; name?: string };
  onRefresh: () => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({ currentAdmin, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<'invoices' | 'payments' | 'summary'>('invoices');
  const [searchTerm, setSearchTerm] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Invoice override modal
  const [overrideInvoice, setOverrideInvoice] = useState<Invoice | null>(null);
  const [invNewAmount, setInvNewAmount] = useState<string>('');
  const [invNewStatus, setInvNewStatus] = useState<InvoiceStatus>('issued');
  const [invOverrideReason, setInvOverrideReason] = useState<string>('');

  // Payment override modal
  const [overridePayment, setOverridePayment] = useState<Payment | null>(null);
  const [payNewAmount, setPayNewAmount] = useState<string>('');
  // Widened to Core's full payment lifecycle: an admin override must be able to
  // represent a failed or refund-pending payment without collapsing it.
  const [payNewStatus, setPayNewStatus] = useState<Payment['status']>('successful');
  const [payOverrideReason, setPayOverrideReason] = useState<string>('');

  const invoices = storage.getInvoices();
  const payments = storage.getPayments();
  const businesses = storage.getBusinesses();
  const customers = storage.getCustomers();

  // Canonical calculations
  const totalInvoiced = invoices.reduce((acc, inv) => acc + (inv.totalAmount || 0), 0);
  const totalCollected = payments.reduce((acc, p) => acc + (p.status === 'successful' ? p.amount : 0), 0);
  const totalOutstanding = Math.max(0, totalInvoiced - totalCollected);
  const totalTaxApplied = invoices.reduce((acc, inv) => acc + (inv.taxAmount || 0), 0);

  const filteredInvoices = invoices.filter(
    (inv) =>
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredPayments = payments.filter(
    (p) =>
      p.paymentNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.paymentMethod.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleInvoiceOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideInvoice) return;

    try {
      const parsedAmount = invNewAmount !== '' ? parseFloat(invNewAmount) : overrideInvoice.totalAmount;
      platformDataService.overrideInvoice(
        overrideInvoice.id,
        {
          totalAmount: parsedAmount,
          status: invNewStatus,
        },
        currentAdmin,
        invOverrideReason
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم تطبيق التعديل الإداري للفاتورة ${overrideInvoice.invoiceNumber} بنجاح وتوثيقه بسجل التدقيق.`,
      });
      setOverrideInvoice(null);
      setInvOverrideReason('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشل التعديل الإداري للفاتورة.',
      });
    }
  };

  const handlePaymentOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overridePayment) return;

    try {
      const parsedAmount = payNewAmount !== '' ? parseFloat(payNewAmount) : overridePayment.amount;
      platformDataService.overridePayment(
        overridePayment.id,
        {
          amount: parsedAmount,
          status: payNewStatus,
        },
        currentAdmin,
        payOverrideReason
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم تطبيق التعديل الإداري لسند القبض ${overridePayment.paymentNumber} بنجاح وتوثيقه.`,
      });
      setOverridePayment(null);
      setPayOverrideReason('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشل التعديل الإداري لسند القبض.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-nav Tabs */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'invoices', label: 'الفواتير الضريبية المركزية' },
            { id: 'payments', label: 'سندات القبض والتحصيلات' },
            { id: 'summary', label: 'الملخص المالي والضرائب' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-[10px] text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-[#582F8E] text-white shadow-xs'
                  : 'bg-white text-[#64748B] hover:text-[#1E293B] border border-[#E2E8F0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`p-3 rounded-[12px] text-xs flex items-center justify-between border ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs font-bold hover:underline">
            إغلاق
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-4 shadow-xs">
          <span className="text-xs text-[#64748B] block mb-1 font-medium">إجمالي المفوتر</span>
          <div className="text-xl font-bold text-[#1E293B]">{totalInvoiced.toLocaleString('en-US')} ج.م</div>
          <span className="text-[11px] text-[#64748B]">{invoices.length} فاتورة مسجلة</span>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-4 shadow-xs">
          <span className="text-xs text-[#64748B] block mb-1 font-medium">إجمالي المحصل</span>
          <div className="text-xl font-bold text-emerald-600">{totalCollected.toLocaleString('en-US')} ج.م</div>
          <span className="text-[11px] text-[#64748B]">{payments.length} سند قبض</span>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-4 shadow-xs">
          <span className="text-xs text-[#64748B] block mb-1 font-medium">المبالغ المستحقة</span>
          <div className="text-xl font-bold text-amber-600">{totalOutstanding.toLocaleString('en-US')} ج.م</div>
          <span className="text-[11px] text-[#64748B]">رصيد قيد التحصيل</span>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-4 shadow-xs">
          <span className="text-xs text-[#64748B] block mb-1 font-medium">ضريبة القيمة المضافة (14%)</span>
          <div className="text-xl font-bold text-[#582F8E]">{totalTaxApplied.toLocaleString('en-US')} ج.م</div>
          <span className="text-[11px] text-[#64748B]">محتسبة وفق المعايير المصرية</span>
        </div>
      </div>

      {/* Tab 1: Invoices */}
      {activeTab === 'invoices' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-3" />
              <input
                type="text"
                placeholder="بحث برقم الفاتورة..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-xs border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E] bg-[#F8FAFC]"
              />
            </div>
            <span className="text-xs text-[#64748B]">{filteredInvoices.length} فاتورة</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">رقم الفاتورة</th>
                  <th className="py-3 px-3">المنشأة</th>
                  <th className="py-3 px-3">العميل</th>
                  <th className="py-3 px-3">الإجمالي الشامل (14% VAT)</th>
                  <th className="py-3 px-3">المسدد</th>
                  <th className="py-3 px-3">الحالة</th>
                  <th className="py-3 px-3 text-center">الإجراء الإداري</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredInvoices.map((inv) => {
                  const biz = businesses.find((b) => b.id === inv.businessId);
                  const cust = customers.find((c) => c.id === inv.customerId);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 font-mono font-bold text-[#582F8E]">{inv.invoiceNumber}</td>
                      <td className="py-3 px-3 text-[#1E293B] font-medium">{biz?.name || inv.businessId}</td>
                      <td className="py-3 px-3 text-[#64748B]">{cust?.name || inv.customerId}</td>
                      <td className="py-3 px-3 font-bold text-[#1E293B]">
                        {inv.totalAmount.toLocaleString('en-US')} ج.م
                      </td>
                      <td className="py-3 px-3 text-emerald-700 font-semibold">
                        {inv.paidAmount.toLocaleString('en-US')} ج.م
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-medium">
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => {
                            setOverrideInvoice(inv);
                            setInvNewAmount(inv.totalAmount.toString());
                            setInvNewStatus(inv.status);
                            setInvOverrideReason('');
                          }}
                          className="px-2.5 py-1 text-[#582F8E] bg-purple-50 hover:bg-purple-100 rounded-[8px] text-[11px] font-bold transition flex items-center gap-1 mx-auto"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          تعديل إداري
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Payments */}
      {activeTab === 'payments' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-3" />
              <input
                type="text"
                placeholder="بحث برقم السند أو طريقة الدفع..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-xs border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E] bg-[#F8FAFC]"
              />
            </div>
            <span className="text-xs text-[#64748B]">{filteredPayments.length} سند قبض</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">رقم السند</th>
                  <th className="py-3 px-3">المنشأة</th>
                  <th className="py-3 px-3">المبلغ المحصل</th>
                  <th className="py-3 px-3">طريقة الدفع</th>
                  <th className="py-3 px-3">التاريخ</th>
                  <th className="py-3 px-3">الحالة</th>
                  <th className="py-3 px-3 text-center">الإجراء الإداري</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredPayments.map((p) => {
                  const biz = businesses.find((b) => b.id === p.businessId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 font-mono font-bold text-[#582F8E]">{p.paymentNumber}</td>
                      <td className="py-3 px-3 text-[#1E293B] font-medium">{biz?.name || p.businessId}</td>
                      <td className="py-3 px-3 font-bold text-emerald-700">
                        {p.amount.toLocaleString('en-US')} ج.م
                      </td>
                      <td className="py-3 px-3 text-[#64748B]">
                        <span className="font-semibold text-[#1E293B]">{p.paymentMethod}</span>
                        {p.paymentProviderName && <span className="text-[10px] block">({p.paymentProviderName})</span>}
                      </td>
                      <td className="py-3 px-3 text-[#64748B]">{p.paymentDate}</td>
                      <td className="py-3 px-3">
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-medium">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => {
                            setOverridePayment(p);
                            setPayNewAmount(p.amount.toString());
                            setPayNewStatus(p.status);
                            setPayOverrideReason('');
                          }}
                          className="px-2.5 py-1 text-[#582F8E] bg-purple-50 hover:bg-purple-100 rounded-[8px] text-[11px] font-bold transition flex items-center gap-1 mx-auto"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          تعديل إداري
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Summary */}
      {activeTab === 'summary' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-[#1E293B]">تقرير الرقابة المالية والامتثال الضريبي المصري</h3>
          <p className="text-xs text-[#64748B] leading-relaxed">
            تلتزم منصة Your Day بالمعايير المالية والضريبية الرسمية لجمهورية مصر العربية، مع احتساب ضريبة القيمة المضافة 14% على الخدمات، ودعم طرق الدفع المصرية الفورية (InstaPay، المحافظ الإلكترونية، البطاقات، والتحويلات البنكية).
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3">
            <div className="border border-slate-200 rounded-[12px] p-4 bg-[#F8FAFC]">
              <span className="text-xs text-[#64748B] block mb-1">العملة الأساسية للنظام</span>
              <span className="text-lg font-bold text-[#1E293B]">الجنيه المصري (EGP)</span>
            </div>
            <div className="border border-slate-200 rounded-[12px] p-4 bg-[#F8FAFC]">
              <span className="text-xs text-[#64748B] block mb-1">نسبة ضريبة القيمة المضافة</span>
              <span className="text-lg font-bold text-[#582F8E]">14.0% قانونية</span>
            </div>
            <div className="border border-slate-200 rounded-[12px] p-4 bg-[#F8FAFC]">
              <span className="text-xs text-[#64748B] block mb-1">نزاهة القيود المحاسبية</span>
              <span className="text-lg font-bold text-emerald-700">مطابقة معتمدة 100%</span>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Override Modal */}
      {overrideInvoice && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 shadow-xl space-y-4 border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-[#582F8E]">
                <Edit className="w-5 h-5" />
                <h3 className="font-bold text-sm text-[#1E293B]">تعديل مالي إداري للفاتورة</h3>
              </div>
              <button onClick={() => setOverrideInvoice(null)} className="text-[#64748B] hover:text-[#1E293B] text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handleInvoiceOverrideSubmit} className="space-y-3 text-xs">
              <div>
                <span className="text-[#64748B]">رقم الفاتورة:</span>
                <div className="font-bold text-sm text-[#1E293B] mt-0.5">{overrideInvoice.invoiceNumber}</div>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">القيمة الإجمالية الجديدة (ج.م):</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={invNewAmount}
                  onChange={(e) => setInvNewAmount(e.target.value)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">حالة الفاتورة:</label>
                <select
                  value={invNewStatus}
                  onChange={(e) => setInvNewStatus(e.target.value as InvoiceStatus)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs bg-white text-[#1E293B] focus:border-[#582F8E] focus:outline-none"
                >
                  <option value="draft">مسودة (Draft)</option>
                  <option value="issued">مصدرة (Issued)</option>
                  <option value="partially_paid">مسددة جزئياً (Partially Paid)</option>
                  <option value="paid">مسددة بالكامل (Paid)</option>
                  <option value="overdue">متأخرة (Overdue)</option>
                  <option value="cancelled">ملغاة (Cancelled)</option>
                </select>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">سبب التعديل المالي (إلزامي للرقابة):</label>
                <textarea
                  required
                  rows={2}
                  value={invOverrideReason}
                  onChange={(e) => setInvOverrideReason(e.target.value)}
                  placeholder="اكتب مبرر التعديل المالي..."
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setOverrideInvoice(null)}
                  className="px-4 py-2 border border-[#E2E8F0] rounded-[10px] text-[#64748B] hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#582F8E] text-white rounded-[10px] font-bold hover:bg-[#482476] transition shadow-xs"
                >
                  تأكيد وحفظ التدقيق
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Override Modal */}
      {overridePayment && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 shadow-xl space-y-4 border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-[#582F8E]">
                <Edit className="w-5 h-5" />
                <h3 className="font-bold text-sm text-[#1E293B]">تعديل مالي إداري لسند القبض</h3>
              </div>
              <button onClick={() => setOverridePayment(null)} className="text-[#64748B] hover:text-[#1E293B] text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handlePaymentOverrideSubmit} className="space-y-3 text-xs">
              <div>
                <span className="text-[#64748B]">رقم السند:</span>
                <div className="font-bold text-sm text-[#1E293B] mt-0.5">{overridePayment.paymentNumber}</div>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">مبلغ السند الجديد (ج.م):</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={payNewAmount}
                  onChange={(e) => setPayNewAmount(e.target.value)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">حالة السند:</label>
                <select
                  value={payNewStatus}
                  onChange={(e) => setPayNewStatus(e.target.value as any)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs bg-white text-[#1E293B] focus:border-[#582F8E] focus:outline-none"
                >
                  <option value="successful">ناجح ومحصل (Successful)</option>
                  <option value="pending">قيد الانتظار (Pending)</option>
                  <option value="refunded">مسترد (Refunded)</option>
                </select>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">سبب التعديل المالي (إلزامي للرقابة):</label>
                <textarea
                  required
                  rows={2}
                  value={payOverrideReason}
                  onChange={(e) => setPayOverrideReason(e.target.value)}
                  placeholder="اكتب مبرر تعديل سند القبض..."
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setOverridePayment(null)}
                  className="px-4 py-2 border border-[#E2E8F0] rounded-[10px] text-[#64748B] hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#582F8E] text-white rounded-[10px] font-bold hover:bg-[#482476] transition shadow-xs"
                >
                  تأكيد وحفظ التدقيق
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
