import React, { useState, useMemo } from 'react';
import { Activity, DollarSign, TrendingUp, AlertTriangle, Users, Calendar, ArrowUpRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { makeupV2Storage } from '../services/makeupV2Storage';
import { MakeupOperationalAnalyticsV2, MakeupDailyOpsRadarSummary } from '../types/v2';

export const MakeupV2AnalyticsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || '';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [dateRangeStart, setDateRangeStart] = useState('2026-01-01');
  const [dateRangeEnd, setDateRangeEnd] = useState('2026-12-31');

  const analytics: MakeupOperationalAnalyticsV2 = useMemo(() => {
    return makeupV2Storage.calculateOperationalAnalytics(businessId, branchId, dateRangeStart, dateRangeEnd);
  }, [businessId, branchId, dateRangeStart, dateRangeEnd]);

  const radar: MakeupDailyOpsRadarSummary = useMemo(() => {
    return makeupV2Storage.getDailyOpsRadar(businessId);
  }, [businessId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-[#582F8E] rounded-xl">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">تحليلات التشغيل وهوامش الأرباح (Unit Economics & Radar)</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              متابعة الإيرادات المعترف بها، تكاليف المستهلكات والمساعدات، وهوامش المساهمة الصافية
            </p>
          </div>
        </div>

        {/* Date Filter */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">الفترة:</span>
          <input
            type="date"
            value={dateRangeStart}
            onChange={(e) => setDateRangeStart(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-slate-700 bg-slate-50 focus:outline-none"
          />
          <span className="text-slate-400">إلى</span>
          <input
            type="date"
            value={dateRangeEnd}
            onChange={(e) => setDateRangeEnd(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-slate-700 bg-slate-50 focus:outline-none"
          />
        </div>
      </div>

      {/* Daily Operations Radar Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            رادار العمليات اليومية الذكي (Smart Daily Operations Radar)
          </h2>
          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="text-red-700 bg-red-50 px-2 py-0.5 rounded-md">
              {radar.criticalCount} تنبيهات حرجة
            </span>
            <span className="text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
              {radar.todayCount} أحداث اليوم
            </span>
            <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
              {radar.upcomingCount} قادم قريباً
            </span>
          </div>
        </div>

        {radar.items.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-3">كافة العمليات منتظمة ولا توجد تنبيهات نشطة اليوم.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {radar.items.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  item.severity === 'critical'
                    ? 'bg-red-50/50 border-red-200 text-red-900'
                    : item.severity === 'today'
                    ? 'bg-purple-50/50 border-purple-200 text-purple-900'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">{item.title}</span>
                  <span className="text-[10px] font-semibold opacity-75">{item.category}</span>
                </div>
                <p className="text-slate-600">{item.detail}</p>
                {item.actionLabel && (
                  <span className="font-bold text-[#582F8E] block text-[11px] hover:underline cursor-pointer">
                    ← {item.actionLabel}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 block mb-1">إجمالي الإيرادات المعترف بها</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">
              {analytics.totalInvoicedRevenue.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">{currency}</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-2 block">
            المحصل: {analytics.totalCollectedRevenue.toLocaleString()} {currency}
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 block mb-1">إجمالي التكاليف المباشرة</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-red-600">
              {analytics.totalDirectCosts.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">{currency}</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-2 block">مستهلكات + أجور مساعدات + انتقالات</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 block mb-1">هامش المساهمة الصافي (Contribution)</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#582F8E]">
              {analytics.netContributionMargin.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">{currency}</span>
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-2 block">
            هامش ربح تشغيلي: {analytics.totalInvoicedRevenue > 0 ? Math.round((analytics.netContributionMargin / analytics.totalInvoicedRevenue) * 100) : 0}%
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 block mb-1">متوسط قيمة العقد (AOV)</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">
              {analytics.averageBookingValue.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">{currency}</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-2 block">
            نسبة اعتماد البروفات: {analytics.trialConversionRate}%
          </span>
        </div>
      </div>

      {/* Unit Economics Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#582F8E]" />
            جدول اقتصاديات الوحدة لكل حجز زفاف (Unit Economics Ledger)
          </h2>
        </div>

        {analytics.unitEconomics.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            لا توجد بيانات كافية خلال الفترة المحددة لحساب اقتصاديات الوحدة.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">رقم العقد</th>
                  <th className="py-3.5 px-4">تاريخ الحفل</th>
                  <th className="py-3.5 px-4">إيراد العروس</th>
                  <th className="py-3.5 px-4">إيراد المرافقات</th>
                  <th className="py-3.5 px-4">تكلفة المستهلكات</th>
                  <th className="py-3.5 px-4">أجور المساعدات</th>
                  <th className="py-3.5 px-4">صافي المساهمة</th>
                  <th className="py-3.5 px-4">الهامش %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {analytics.unitEconomics.map((u) => (
                  <tr key={u.bookingId} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#582F8E]">{u.bookingNumber}</td>
                    <td className="py-3.5 px-4 font-mono text-xs">{u.eventDate}</td>
                    <td className="py-3.5 px-4">{u.recognizedRevenue.toLocaleString()} {currency}</td>
                    <td className="py-3.5 px-4">{u.companionRevenue.toLocaleString()} {currency}</td>
                    <td className="py-3.5 px-4 text-red-600">{u.actualConsumablesCost.toLocaleString()} {currency}</td>
                    <td className="py-3.5 px-4 text-slate-600">{u.assistantFees.toLocaleString()} {currency}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {u.serviceContributionMargin.toLocaleString()} {currency}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-600">{u.marginPercentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Artist Date-Aware Utilization */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#582F8E]" />
          معدل استغلال طاقم الخبيرات (Date-Aware Artist Utilization)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {analytics.artistUtilization.map((u) => (
            <div key={u.artistId} className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
              <div className="flex justify-between items-start">
                <span className="font-bold text-slate-900 text-sm">{u.artistName}</span>
                <span className="text-xs font-bold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded">
                  {u.utilizationPercentage}% استغلال
                </span>
              </div>

              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-[#582F8E] h-full rounded-full transition-all"
                  style={{ width: `${Math.min(100, u.utilizationPercentage)}%` }}
                />
              </div>

              <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                <span>ساعات العمل النشطة: {Math.round(u.activeServiceMinutes / 60)} س</span>
                <span>بوالص السفر: {Math.round(u.travelAndBufferMinutes / 60)} س</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
