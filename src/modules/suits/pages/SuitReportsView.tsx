import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  Receipt,
  CreditCard,
  Briefcase,
  Calendar,
  AlertTriangle,
  Scissors,
  Sparkles,
  ShieldCheck,
  CheckCircle,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Select } from '../../../components/common/FormInputs';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking } from '../../../types';

export const SuitReportsView: React.FC = () => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [reportType, setReportType] = useState<'revenue' | 'utilization' | 'returns' | 'alterations'>('revenue');

  if (!hasPermission('suit.view_reports') && !hasPermission('view_reports')) {
    return (
      <div className="p-8 text-center bg-white rounded-[16px] border border-rose-200 text-rose-700 font-bold">
        غير مصرح لك باستعراض تقارير بدل العريس (صلاحية suit.view_reports مطلوبة).
      </div>
    );
  }

  const branches = storage.getBranches(currentBusiness?.id);
  const suits = suitStorage.getSuits(currentBusiness?.id, selectedBranch);
  const bookings = storage.getBookings(currentBusiness?.id, selectedBranch);
  const invoices = storage.getInvoices(currentBusiness?.id, selectedBranch);
  const alterations = suitStorage.getAlterations(currentBusiness?.id, selectedBranch);
  const returns = suitStorage.getReturns(currentBusiness?.id, selectedBranch);

  // Financial Stats
  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalCollected = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
  const totalOutstanding = Math.max(0, totalInvoiced - totalCollected);

  // Suit Utilization Calculation
  const suitUtilization = useMemo(() => {
    return suits.map((s) => {
      const suitBookings = bookings.filter((b: Booking) => b.suitDetails?.suitId === s.id);
      const totalRevenue = suitBookings.reduce((sum, b) => sum + b.totalAmount, 0);
      return {
        ...s,
        bookingsCount: suitBookings.length,
        totalRevenue,
      };
    }).sort((a, b) => b.bookingsCount - a.bookingsCount);
  }, [suits, bookings]);

  // Alteration costs
  const totalAlterationCost = alterations.reduce((sum, a) => sum + (a.estimatedCost || 0), 0);

  // Damage / late fees
  const totalLateFees = returns.reduce((sum, r) => sum + (r.lateCharge || 0), 0);
  const totalDamageFees = returns.reduce((sum, r) => sum + (r.damageCharge || 0), 0);
  const totalCleaningFees = returns.reduce((sum, r) => sum + (r.cleaningCharge || 0), 0);
  const totalDepositRefunded = returns.reduce((sum, r) => sum + (r.depositRefundedAmount || 0), 0);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            تقارير وإحصائيات بدل العريس والتاكسيدو (Suits Analytics)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            تحليل الإيرادات، معدلات الإشغال، تكاليف الخياطة والتعديل، وتقارير الاسترجاع والتأمين المسترد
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
          تحليل الإيرادات والتحصيلات
        </button>
        <button
          onClick={() => setReportType('utilization')}
          className={`px-4 py-2 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
            reportType === 'utilization'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          معدل إشغال وطلب البدلات
        </button>
        <button
          onClick={() => setReportType('returns')}
          className={`px-4 py-2 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
            reportType === 'returns'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          تقارير المرتجعات والغرامات
        </button>
        <button
          onClick={() => setReportType('alterations')}
          className={`px-4 py-2 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
            reportType === 'alterations'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          تكاليف وأوامر التعديل
        </button>
      </div>

      {/* 1. Revenue Overview */}
      {reportType === 'revenue' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
              <span className="text-xs text-[#64748B] font-medium block">إجمالي الفواتير الصادرة</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-extrabold text-[#1E293B]">
                  {totalInvoiced.toLocaleString()} {currency}
                </span>
                <Receipt className="w-5 h-5 text-[#582F8E]" />
              </div>
            </div>

            <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
              <span className="text-xs text-[#64748B] font-medium block">التحصيلات الفعلية</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-extrabold text-emerald-600">
                  {totalCollected.toLocaleString()} {currency}
                </span>
                <CreditCard className="w-5 h-5 text-emerald-600" />
              </div>
            </div>

            <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
              <span className="text-xs text-[#64748B] font-medium block">المبالغ المستحقة غير المسددة</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-extrabold text-rose-600">
                  {totalOutstanding.toLocaleString()} {currency}
                </span>
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
            </div>

            <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
              <span className="text-xs text-[#64748B] font-medium block">إجمالي العقود النشطة</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-extrabold text-[#582F8E]">
                  {bookings.filter((b: Booking) => b.status !== 'cancelled').length}
                </span>
                <Calendar className="w-5 h-5 text-[#582F8E]" />
              </div>
            </div>
          </div>

          {/* Invoices Breakdown Table */}
          <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-[#1E293B]">سجل فواتير بدلات العريس</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#E2E8F0]">
                  <tr>
                    <th className="p-3">رقم الفاتورة</th>
                    <th className="p-3">العميل</th>
                    <th className="p-3">تاريخ الإصدار</th>
                    <th className="p-3">القيمة الإجمالية</th>
                    <th className="p-3">المدفوع</th>
                    <th className="p-3">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#F8FAFC]">
                      <td className="p-3 font-mono font-bold text-[#582F8E]">{inv.invoiceNumber}</td>
                      <td className="p-3 font-medium">
                        {storage.getCustomerById(inv.customerId)?.name || inv.customerId}
                      </td>
                      <td className="p-3 text-[#64748B]">{inv.issueDate}</td>
                      <td className="p-3 font-bold">{inv.totalAmount.toLocaleString()} {currency}</td>
                      <td className="p-3 text-emerald-600 font-bold">{(inv.paidAmount || 0).toLocaleString()} {currency}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {inv.status === 'paid' ? 'مسددة بالكامل' : inv.status === 'partially_paid' ? 'سداد جزئي' : 'مستحقة'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-[#64748B]">
                        لا توجد فواتير مسجلة في هذا النشاط
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. Suit Utilization */}
      {reportType === 'utilization' && (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-[#1E293B]">
            أداء البدلات والتاكسيدو الأكثر طلباً وتحقيقاً للإيرادات
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#E2E8F0]">
                <tr>
                  <th className="p-3">كود البدلة</th>
                  <th className="p-3">اسم البدلة والستايل</th>
                  <th className="p-3">التصنيف</th>
                  <th className="p-3">سعر الإيجار</th>
                  <th className="p-3">عدد مرات الحجز</th>
                  <th className="p-3">إجمالي الإيراد المحقق</th>
                  <th className="p-3">الحالة الحالية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {suitUtilization.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]">
                    <td className="p-3 font-mono font-bold text-[#582F8E]">{s.code}</td>
                    <td className="p-3 font-bold text-[#1E293B]">
                      {s.name}
                      <span className="block text-[10px] text-[#64748B] font-normal">{s.designer}</span>
                    </td>
                    <td className="p-3 text-[#475569]">{s.category}</td>
                    <td className="p-3 font-bold">{s.pricing.rentalPrice.toLocaleString()} {currency}</td>
                    <td className="p-3 font-bold text-center">{s.bookingsCount}</td>
                    <td className="p-3 font-extrabold text-[#582F8E]">
                      {s.totalRevenue.toLocaleString()} {currency}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === 'available' ? 'bg-emerald-50 text-emerald-700' :
                        s.status === 'rented' ? 'bg-blue-50 text-blue-700' :
                        s.status === 'reserved' ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Returns & Penalties */}
      {reportType === 'returns' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
              <span className="text-xs text-[#64748B] font-medium block">غرامات التأخير</span>
              <span className="text-lg font-extrabold text-amber-600">
                {totalLateFees.toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
              <span className="text-xs text-[#64748B] font-medium block">رسوم التلفيات والعيوب</span>
              <span className="text-lg font-extrabold text-rose-600">
                {totalDamageFees.toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
              <span className="text-xs text-[#64748B] font-medium block">رسوم التنظيف الجاف المتخصص</span>
              <span className="text-lg font-extrabold text-blue-600">
                {totalCleaningFees.toLocaleString()} {currency}
              </span>
            </div>
            <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
              <span className="text-xs text-[#64748B] font-medium block">التأمين المسترد للعرسان</span>
              <span className="text-lg font-extrabold text-emerald-600">
                {totalDepositRefunded.toLocaleString()} {currency}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-[#1E293B]">سجل فحص المرتجعات والتسليم</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#E2E8F0]">
                  <tr>
                    <th className="p-3">العقد / البدلة</th>
                    <th className="p-3">تاريخ الاسترجاع</th>
                    <th className="p-3">الحالة الفنية</th>
                    <th className="p-3">أيام التأخير</th>
                    <th className="p-3">الرسوم الإضافية</th>
                    <th className="p-3">التأمين المسترد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {returns.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FAFC]">
                      <td className="p-3">
                        <span className="font-bold text-[#1E293B] block">
                          {suitStorage.getSuitById(r.suitId)?.name || r.suitId}
                        </span>
                        <span className="font-mono text-[10px] text-[#64748B]">
                          عقد: {storage.getBookingById(r.bookingId)?.bookingNumber || r.bookingId}
                        </span>
                      </td>
                      <td className="p-3 text-[#64748B]">{r.actualReturnDate || r.expectedReturnDate}</td>
                      <td className="p-3">
                        <span className="font-semibold text-slate-800">{r.returnStatus}</span>
                      </td>
                      <td className="p-3 font-bold">{r.lateDays || 0} يوم</td>
                      <td className="p-3 font-bold text-rose-600">
                        {(r.additionalChargesTotal || 0).toLocaleString()} {currency}
                      </td>
                      <td className="p-3 font-bold text-emerald-600">
                        {r.depositRefundedAmount.toLocaleString()} {currency}
                      </td>
                    </tr>
                  ))}
                  {returns.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-[#64748B]">
                        لا توجد سجلات مرتجعات مسجلة
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. Alterations */}
      {reportType === 'alterations' && (
        <div className="space-y-6">
          <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-[#64748B]">إجمالي تكاليف الخياطة والتعديل المعتمدة</span>
              <p className="text-xl font-extrabold text-[#582F8E] mt-0.5">
                {totalAlterationCost.toLocaleString()} {currency}
              </p>
            </div>
            <Scissors className="w-6 h-6 text-[#582F8E]" />
          </div>

          <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-[#1E293B]">أوامر الخياطة والتعديل للبدلات</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#E2E8F0]">
                  <tr>
                    <th className="p-3">البدلة</th>
                    <th className="p-3">نوع التعديل</th>
                    <th className="p-3">موعد التسليم</th>
                    <th className="p-3">الترزي المسؤول</th>
                    <th className="p-3">التكلفة التقديرية</th>
                    <th className="p-3">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {alterations.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F8FAFC]">
                      <td className="p-3 font-bold text-[#1E293B]">
                        {suitStorage.getSuitById(a.suitId)?.name || a.suitId}
                      </td>
                      <td className="p-3 text-[#475569]">{a.description}</td>
                      <td className="p-3 text-[#64748B]">{a.dueDate}</td>
                      <td className="p-3 text-slate-800">
                        {storage.getEmployees().find((e) => e.id === a.assignedEmployeeId)?.name || 'ترزي المعرض'}
                      </td>
                      <td className="p-3 font-bold text-[#582F8E]">
                        {a.estimatedCost.toLocaleString()} {currency}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          a.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {a.status === 'completed' ? 'جاهز للتسليم' : a.status === 'in_progress' ? 'قيد التعديل' : 'مطلوب'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {alterations.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-[#64748B]">
                        لا توجد أوامر خياطة مسجلة
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
