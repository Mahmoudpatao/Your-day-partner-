import React, { useState, useMemo } from 'react';
import {
  Activity,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  Speaker,
  AlertCircle,
  PieChart,
  BarChart3,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { djV2Storage } from '../services/djV2Storage';
import { DJAnalyticsMetrics } from '../types/v2';
import { useAuth } from '../../../context/AuthContext';

export const DJAnalyticsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [dateFilter, setDateFilter] = useState<'today' | 'this_week' | 'this_month' | 'this_year' | 'custom'>('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  // Compute date range
  const { startDate, endDate } = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    if (dateFilter === 'today') {
      return { startDate: todayStr, endDate: todayStr };
    }
    if (dateFilter === 'this_week') {
      const d = new Date(now);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
      const monday = new Date(d.setDate(diff)).toISOString().split('T')[0];
      return { startDate: monday, endDate: todayStr };
    }
    if (dateFilter === 'this_month') {
      const firstDay = todayStr.slice(0, 8) + '01';
      return { startDate: firstDay, endDate: todayStr };
    }
    if (dateFilter === 'this_year') {
      const firstDayOfYear = `${now.getFullYear()}-01-01`;
      return { startDate: firstDayOfYear, endDate: todayStr };
    }
    return { startDate: customStart || todayStr, endDate: customEnd || todayStr };
  }, [dateFilter, customStart, customEnd]);

  const analytics: DJAnalyticsMetrics | null = useMemo(() => {
    if (!businessId) return null;
    return djV2Storage.getDJAnalytics(businessId, branchId, startDate, endDate);
  }, [businessId, branchId, startDate, endDate]);

  if (!analytics) {
    return (
      <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500">
        جاري تحميل التحليلات...
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-800 font-sans" dir="rtl">
      {/* Top Header & Range Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Activity className="w-7 h-7 text-purple-700" />
            <span>التحليلات ومؤشرات الأداء المالي والتشغيلي V2</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            اقتصاديات الحفلات، هوامش الربح الحقيقية، معدلات استهلاك الأجهزة الصوتية، وحجم ضغط طاقم العمل
          </p>
        </div>

        {/* Date Filters */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200 text-xs font-bold">
          <button
            onClick={() => setDateFilter('today')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              dateFilter === 'today' ? 'bg-white text-purple-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            اليوم
          </button>
          <button
            onClick={() => setDateFilter('this_week')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              dateFilter === 'this_week' ? 'bg-white text-purple-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            هذا الأسبوع
          </button>
          <button
            onClick={() => setDateFilter('this_month')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              dateFilter === 'this_month' ? 'bg-white text-purple-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            هذا الشهر
          </button>
          <button
            onClick={() => setDateFilter('this_year')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              dateFilter === 'this_year' ? 'bg-white text-purple-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            هذا العام
          </button>
        </div>
      </div>

      {/* Insufficient Data State */}
      {!analytics.isSufficientData && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl flex items-center gap-3 text-xs">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            لا توجد بيانات تعاقدية أو تشغيلية كافية خلال النطاق الزمني المحدد ({startDate} إلى {endDate}). المؤشرات أدناه مستمدة من العمليات المتاحة حالياً.
          </span>
        </div>
      )}

      {/* Primary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Customer Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold block">إيرادات العقود التجارية</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black font-mono text-purple-950">
              {analytics.totalCustomerRevenue.toLocaleString()}
            </span>
            <span className="text-xs text-purple-800 font-bold">{currency || 'ج.م'}</span>
          </div>
          <span className="text-[11px] text-slate-400 block pt-1">
            إجمالي المحصل: {analytics.totalPaymentsCollected.toLocaleString()} {currency || 'ج.م'}
          </span>
        </div>

        {/* Card 2: Total Operating Costs */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold block">إجمالي المصروفات التشغيلية (OPEX)</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black font-mono text-red-600">
              {analytics.totalDirectExpenses.toLocaleString()}
            </span>
            <span className="text-xs text-red-700 font-bold">{currency || 'ج.م'}</span>
          </div>
          <span className="text-[11px] text-slate-400 block pt-1">
            طاقم: {analytics.totalCrewCompensation.toLocaleString()} · صيانة: {analytics.totalEquipmentMaintenanceCost.toLocaleString()}
          </span>
        </div>

        {/* Card 3: Net Operational Profit */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold block">صافي الربح التشغيلي الميداني</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black font-mono text-emerald-700">
              {analytics.netOperationalProfit.toLocaleString()}
            </span>
            <span className="text-xs text-emerald-700 font-bold">{currency || 'ج.م'}</span>
          </div>
          <span className="text-[11px] text-emerald-600 font-bold block pt-1">
            هامش الربح: {analytics.overallProfitMarginPercent}%
          </span>
        </div>

        {/* Card 4: Equipment Utilization */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold block">متوسط معدل تشغيل المعدات</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black font-mono text-purple-900">
              {analytics.overallEquipmentUtilizationPercent}%
            </span>
            <Speaker className="w-5 h-5 text-purple-700" />
          </div>
          <span className="text-[11px] text-slate-400 block pt-1">
            الحفلات المنجزة: {analytics.completedEventsCount} من {analytics.confirmedEventsCount}
          </span>
        </div>
      </div>

      {/* Events Profitability Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-slate-900">ربحية الحفلات التشغيلية (Unit Economics per Event)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              مقارنة إيراد العقد التجاري مقابل التكاليف التشغيلية الفعلية (أجور الطاقم، النقل، الوقود، والصيانة)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">رقم الحفل / القاعة</th>
                <th className="py-3 px-4">تاريخ الحفل</th>
                <th className="py-3 px-4">إيراد العميل</th>
                <th className="py-3 px-4">أجر الطاقم</th>
                <th className="py-3 px-4">نقل وصيانة</th>
                <th className="py-3 px-4">إجمالي التكاليف</th>
                <th className="py-3 px-4">صافي الربح</th>
                <th className="py-3 px-4 text-center">الهامش %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.eventsProfitability.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    لا توجد حفلات تشغيلية في هذه الفترة.
                  </td>
                </tr>
              ) : (
                analytics.eventsProfitability.map((ep) => (
                  <tr key={ep.eventId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {ep.bookingNumber} <span className="font-normal text-slate-500">({ep.venueName})</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{ep.eventDate}</td>
                    <td className="py-3 px-4 font-bold font-mono text-purple-900">
                      {ep.customerRevenue.toLocaleString()} {currency || 'ج.م'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {ep.directCrewCompensation.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {(ep.transportAndFuelCosts + ep.maintenanceAllocated).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-red-600">
                      {ep.totalOperatingCosts.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                      {ep.netOperationalProfit.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-bold font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {ep.profitMarginPercent}%
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Equipment Utilization & Crew Workload Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Equipment Utilization */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Speaker className="w-5 h-5 text-purple-700" />
              <span>معدلات استخدام معدات الصوت والإضاءة</span>
            </h3>
            <span className="text-xs text-slate-400">ساعات النشاط الفعلي</span>
          </div>

          <div className="space-y-3">
            {analytics.equipmentUtilization.slice(0, 5).map((eq) => (
              <div key={eq.equipmentId} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{eq.equipmentName}</span>
                  <span className="font-mono font-bold text-purple-900">{eq.utilizationRatePercent}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-purple-700 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, eq.utilizationRatePercent)}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>استخدمت في: {eq.totalEventsUsed} حفلات ({eq.totalHoursActive} ساعة)</span>
                  <span>صيانة: {eq.directMaintenanceCost} ج.م</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Crew Workload */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-purple-700" />
              <span>ضغط العمل وبدلات طاقم الدي جي</span>
            </h3>
            <span className="text-xs text-slate-400">توزيع الحفلات</span>
          </div>

          <div className="space-y-2">
            {analytics.crewWorkload.slice(0, 5).map((c) => (
              <div key={c.crewMemberId} className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900 block">{c.crewName}</span>
                  <span className="text-slate-500 text-[11px]">[{c.role}]</span>
                </div>

                <div className="text-left font-mono">
                  <span className="font-bold text-purple-900">{c.totalEventsAssigned} حفلات</span>
                  <span className="block text-[11px] text-slate-500">
                    {c.totalCompensationPaid.toLocaleString()} {currency || 'ج.م'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
