import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  Receipt,
  CreditCard,
  Shirt,
  Calendar,
  AlertTriangle,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Select } from '../../../components/common/FormInputs';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking } from '../../../types';

export const DressReportsView: React.FC = () => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [reportType, setReportType] = useState<'revenue' | 'utilization' | 'returns' | 'alterations'>('revenue');

  if (!hasPermission('dress.view_reports') && !hasPermission('view_reports')) {
    return (
      <div className="p-8 text-center bg-white rounded-[16px] border border-rose-200 text-rose-700 font-bold">
        غير مصرح لك باستعراض تقارير فساتين الزفاف (صلاحية dress.view_reports مطلوبة).
      </div>
    );
  }

  const branches = storage.getBranches(currentBusiness?.id);
  const dresses = dressStorage.getDresses(currentBusiness?.id, selectedBranch);
  const bookings = storage.getBookings(currentBusiness?.id, selectedBranch);
  const invoices = storage.getInvoices(currentBusiness?.id, selectedBranch);
  const alterations = dressStorage.getAlterations(currentBusiness?.id, selectedBranch);
  const returns = dressStorage.getReturns(currentBusiness?.id, selectedBranch);

  // Financial Stats
  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalCollected = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
  const totalOutstanding = Math.max(0, totalInvoiced - totalCollected);

  // Dress Utilization Calculation
  const dressUtilization = useMemo(() => {
    return dresses.map((d) => {
      const dressBookings = bookings.filter((b: Booking) => b.dressDetails?.dressId === d.id);
      const totalRevenue = dressBookings.reduce((sum, b) => sum + b.totalAmount, 0);
      return {
        ...d,
        bookingsCount: dressBookings.length,
        totalRevenue,
      };
    }).sort((a, b) => b.bookingsCount - a.bookingsCount);
  }, [dresses, bookings]);

  // Alteration costs
  const totalAlterationCost = alterations.reduce((sum, a) => sum + (a.estimatedCost || 0), 0);

  // Damage / late fees
  const totalLateFees = returns.reduce((sum, r) => sum + (r.lateFee || 0), 0);
  const totalDamageFees = returns.reduce((sum, r) => sum + (r.damageFee || 0), 0);
  const totalCleaningFees = returns.reduce((sum, r) => sum + (r.cleaningFee || 0), 0);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            تقارير وإحصائيات فساتين الزفاف (Dresses Analytics)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            تحليل الإيرادات، معدلات الإشغال، تكاليف التعديل، وتقارير الاسترجاع والتأمين
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select
            label=""
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            options={[
              { value: 'all', label: 'كافة الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>
      </div>

      {/* Navigation Tabs for Reports */}
      <div className="flex items-center gap-1 p-1 bg-white rounded-[12px] border border-[#E2E8F0] shadow-xs text-xs font-bold overflow-x-auto">
        <button
          onClick={() => setReportType('revenue')}
          className={`px-4 py-2 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
            reportType === 'revenue'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          تقرير الإيرادات المالية
        </button>
        <button
          onClick={() => setReportType('utilization')}
          className={`px-4 py-2 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
            reportType === 'utilization'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          معدل استئجار وتشغيل الفساتين
        </button>
        <button
          onClick={() => setReportType('returns')}
          className={`px-4 py-2 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
            reportType === 'returns'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          تقرير الاسترجاع والتأمين
        </button>
        <button
          onClick={() => setReportType('alterations')}
          className={`px-4 py-2 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
            reportType === 'alterations'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          تكاليف الخياطة والتعديل
        </button>
      </div>

      {/* Report 1: Revenue */}
      {reportType === 'revenue' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] shadow-xs">
              <span className="text-xs text-[#64748B] block">إجمالي قيمة الفواتير المصدرة</span>
              <span className="text-2xl font-extrabold text-[#1E293B] block mt-1">
                {totalInvoiced.toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] shadow-xs">
              <span className="text-xs text-[#64748B] block">المبالغ المحصلة فعلياً</span>
              <span className="text-2xl font-extrabold text-emerald-700 block mt-1">
                {totalCollected.toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] shadow-xs">
              <span className="text-xs text-[#64748B] block">المتبقي قيد السداد</span>
              <span className="text-2xl font-extrabold text-amber-700 block mt-1">
                {totalOutstanding.toLocaleString()} {currency}
              </span>
            </div>
          </div>

          {/* Invoices Breakdown Table */}
          <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-[#1E293B]">سجل فواتير إيجار الفساتين</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-bold">
                  <tr>
                    <th className="py-2.5 px-3 text-start">رقم الفاتورة</th>
                    <th className="py-2.5 px-3 text-start">تاريخ الإصدار</th>
                    <th className="py-2.5 px-3 text-start">الإجمالي ({currency})</th>
                    <th className="py-2.5 px-3 text-start">المدفوع ({currency})</th>
                    <th className="py-2.5 px-3 text-start">المتبقي ({currency})</th>
                    <th className="py-2.5 px-3 text-start">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-bold text-[#582F8E]">{inv.invoiceNumber}</td>
                      <td className="py-2 px-3 text-[#64748B]">{inv.issueDate}</td>
                      <td className="py-2 px-3 font-bold text-[#1E293B]">{inv.totalAmount.toLocaleString()}</td>
                      <td className="py-2 px-3 text-emerald-700 font-bold">{inv.paidAmount.toLocaleString()}</td>
                      <td className="py-2 px-3 text-rose-700 font-bold">
                        {(inv.totalAmount - inv.paidAmount).toLocaleString()}
                      </td>
                      <td className="py-2 px-3">
                        <span className="px-2 py-0.5 rounded font-semibold bg-purple-50 text-[#582F8E]">
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Report 2: Utilization */}
      {reportType === 'utilization' && (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-[#1E293B]">ترتيب الفساتين حسب الأكثر طلباً ومعدل الإشغال</h3>
          <div className="space-y-3">
            {dressUtilization.map((d, index) => (
              <div key={d.id} className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-purple-100 text-[#582F8E] font-bold text-xs flex items-center justify-center">
                    {index + 1}
                  </span>
                  <div>
                    <h4 className="font-bold text-xs text-[#1E293B]">{d.name} [{d.code}]</h4>
                    <span className="text-[11px] text-[#64748B]">{d.designer} · {d.category}</span>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-xs">
                  <div className="text-end">
                    <span className="text-[#64748B] block text-[10px]">مرات الحجز:</span>
                    <span className="font-bold text-[#582F8E]">{d.bookingsCount} عقود</span>
                  </div>
                  <div className="text-end">
                    <span className="text-[#64748B] block text-[10px]">إجمالي الإيراد:</span>
                    <span className="font-extrabold text-[#1E293B]">{d.totalRevenue.toLocaleString()} {currency}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Report 3: Returns & Deductions */}
      {reportType === 'returns' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] shadow-xs">
              <span className="text-xs text-[#64748B] block">إجمالي غرامات التأخير</span>
              <span className="text-2xl font-extrabold text-rose-600 block mt-1">
                {totalLateFees.toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] shadow-xs">
              <span className="text-xs text-[#64748B] block">إجمالي تعويضات التلف</span>
              <span className="text-2xl font-extrabold text-amber-700 block mt-1">
                {totalDamageFees.toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] shadow-xs">
              <span className="text-xs text-[#64748B] block">إجمالي رسوم التنظيف الإضافي</span>
              <span className="text-2xl font-extrabold text-cyan-700 block mt-1">
                {totalCleaningFees.toLocaleString()} {currency}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-[#1E293B]">سجل عمليات الاسترجاع وتسوية مبالغ التأمين</h3>
            {returns.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">لا توجد سجلات استرجاع في الفترة المحددة.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-bold">
                    <tr>
                      <th className="py-2.5 px-3 text-start">تاريخ الإرجاع</th>
                      <th className="py-2.5 px-3 text-start">الحالة</th>
                      <th className="py-2.5 px-3 text-start">التأمين الأصلي ({currency})</th>
                      <th className="py-2.5 px-3 text-start">إجمالي الخصومات ({currency})</th>
                      <th className="py-2.5 px-3 text-start">المبلغ المسترد ({currency})</th>
                      <th className="py-2.5 px-3 text-start">ملاحظات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {returns.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 px-3 font-medium text-[#1E293B]">{r.actualReturnDate}</td>
                        <td className="py-2 px-3 font-bold text-[#582F8E]">{r.condition}</td>
                        <td className="py-2 px-3 font-semibold">{r.depositAmount.toLocaleString()}</td>
                        <td className="py-2 px-3 text-rose-600 font-bold">{r.additionalChargesTotal.toLocaleString()}</td>
                        <td className="py-2 px-3 text-emerald-700 font-bold">{r.depositRefundedAmount.toLocaleString()}</td>
                        <td className="py-2 px-3 text-[#64748B] max-w-xs truncate">{r.damageNotes || 'سليم'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Report 4: Alterations */}
      {reportType === 'alterations' && (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#1E293B]">تحليل تكاليف الخياطة والتعديل</h3>
            <span className="text-xs font-bold text-[#582F8E] bg-purple-50 px-2.5 py-1 rounded">
              إجمالي التكاليف: {totalAlterationCost.toLocaleString()} {currency}
            </span>
          </div>

          <div className="space-y-2">
            {alterations.map((a) => (
              <div key={a.id} className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-xs text-[#1E293B]">{a.description}</h4>
                  <span className="text-[11px] text-[#64748B]">
                    موعد التسليم: {a.dueDate} · الحالة: {a.status}
                  </span>
                </div>
                <span className="font-bold text-xs text-[#582F8E]">
                  {a.estimatedCost.toLocaleString()} {currency}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
