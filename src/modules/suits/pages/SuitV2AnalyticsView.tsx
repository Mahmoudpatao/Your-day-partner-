import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  Calendar,
  AlertOctagon,
  Clock,
  Shirt,
  Scissors,
  Sparkles,
  BarChart3,
  Percent,
  CheckCircle2,
  CalendarDays,
} from 'lucide-react';
import { Select, Input } from '../../../components/common/FormInputs';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { suitV2Storage } from '../services/suitV2Storage';
import { SuitUnitEconomics, SuitUtilizationMetric, SuitDailyOpsSummary } from '../types/v2';

export const SuitV2AnalyticsView: React.FC = () => {
  const { currentBusiness, currency } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');

  // Date range filters for time-aware analytics (no fixed period assumptions)
  const todayStr = new Date().toISOString().split('T')[0];
  const firstOfMonthStr = todayStr.slice(0, 8) + '01';
  const [startDate, setStartDate] = useState(firstOfMonthStr);
  const [endDate, setEndDate] = useState(todayStr);

  const branches = storage.getBranches(currentBusiness?.id);

  // Daily Operations Summary
  const opsSummary: SuitDailyOpsSummary = useMemo(() => {
    return suitV2Storage.getDailyOpsSummary(
      currentBusiness?.id || '',
      selectedBranch === 'all' ? undefined : selectedBranch
    );
  }, [currentBusiness?.id, selectedBranch]);

  // Unit Economics
  const unitEconomics: SuitUnitEconomics[] = useMemo(() => {
    return suitV2Storage.calculateUnitEconomics(
      currentBusiness?.id || '',
      selectedBranch === 'all' ? undefined : selectedBranch,
      startDate,
      endDate
    );
  }, [currentBusiness?.id, selectedBranch, startDate, endDate]);

  // Fleet Utilization
  const utilizationMetrics: SuitUtilizationMetric[] = useMemo(() => {
    return suitV2Storage.calculateGarmentUtilization(
      currentBusiness?.id || '',
      selectedBranch === 'all' ? undefined : selectedBranch,
      startDate,
      endDate
    );
  }, [currentBusiness?.id, selectedBranch, startDate, endDate]);

  // Totals calculations
  const totalCommercialRev = unitEconomics.reduce((acc, u) => acc + u.totalCommercialRevenue, 0);
  const totalDirectOpCosts = unitEconomics.reduce((acc, u) => acc + u.directOperationalCosts, 0);
  const totalNetContribution = unitEconomics.reduce((acc, u) => acc + u.unitOperationalContribution, 0);
  const avgMargin = totalCommercialRev > 0 ? Math.round((totalNetContribution / totalCommercialRev) * 100) : 0;

  return (
    <div className="space-y-6 font-['Cairo'] pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#582F8E]/10 text-[#582F8E]">
              V2 Operations & Profitability
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800">تحليلات الأداء وهوامش ربحية البدلات</h1>
          <p className="text-sm text-slate-500 mt-1">
            متابعة العمليات اليومية الحرجة، استغلال أسطول البدلات، وهوامش المساهمة بعد التكاليف التشغيلية المباشرة
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-44">
            <Select
              label=""
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              options={[
                { value: 'all', label: 'جميع الفروع' },
                ...branches.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </div>
          <div className="flex items-center gap-2">
            <Input
              label=""
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="text-xs"
            />
            <span className="text-slate-400 text-xs">إلى</span>
            <Input
              label=""
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="text-xs"
            />
          </div>
        </div>
      </div>

      {/* Section 1: Daily Operational Radar */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#582F8E]" />
          رادار العمليات اليومية المباشرة (Daily Ops Radar)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Critical alerts */}
          <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200 space-y-3">
            <div className="flex items-center justify-between text-rose-800 font-bold text-sm">
              <span className="flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4 text-rose-600" />
                تنبيهات حرجة فورية
              </span>
              <span className="text-xs bg-rose-200/80 px-2 py-0.5 rounded-full">
                {opsSummary.critical.overdueReturns +
                  opsSummary.critical.missingGarments +
                  opsSummary.critical.delayedTailoring +
                  opsSummary.critical.delayedCleaning}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-lg border border-rose-100">
                <div className="text-slate-500">إرجاعات متأخرة</div>
                <div className="text-lg font-bold text-rose-700">{opsSummary.critical.overdueReturns}</div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-rose-100">
                <div className="text-slate-500">قطع مفقودة</div>
                <div className="text-lg font-bold text-rose-700">{opsSummary.critical.missingGarments}</div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-rose-100">
                <div className="text-slate-500">ترزي متأخر</div>
                <div className="text-lg font-bold text-amber-700">{opsSummary.critical.delayedTailoring}</div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-rose-100">
                <div className="text-slate-500">مغسلة متأخرة</div>
                <div className="text-lg font-bold text-amber-700">{opsSummary.critical.delayedCleaning}</div>
              </div>
            </div>
          </div>

          {/* Today's operations */}
          <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-200 space-y-3">
            <div className="flex items-center justify-between text-[#582F8E] font-bold text-sm">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#582F8E]" />
                عمليات اليوم المجدولة
              </span>
              <span className="text-xs bg-purple-200/70 px-2 py-0.5 rounded-full text-[#582F8E]">
                اليوم
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                <div className="text-slate-500">بروفات قياس</div>
                <div className="text-lg font-bold text-[#582F8E]">{opsSummary.today.fittingsToday}</div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                <div className="text-slate-500">تسليمات للعرسان</div>
                <div className="text-lg font-bold text-[#582F8E]">{opsSummary.today.pickupsToday}</div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                <div className="text-slate-500">استلامات متوقعة</div>
                <div className="text-lg font-bold text-slate-800">{opsSummary.today.returnsToday}</div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                <div className="text-slate-500">أوامر ترزي مستحقة</div>
                <div className="text-lg font-bold text-slate-800">{opsSummary.today.tailoringDueToday}</div>
              </div>
            </div>
          </div>

          {/* Upcoming wedding peaks */}
          <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between text-emerald-800 font-bold text-sm">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 text-emerald-600" />
                أعراس قادمة وأفق الذروة
              </span>
              <span className="text-xs bg-emerald-200/70 px-2 py-0.5 rounded-full text-emerald-800">
                استعداد لوجستي
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-lg border border-emerald-100 text-center">
                <div className="text-slate-500">خلال 24 ساعة</div>
                <div className="text-lg font-bold text-emerald-700">{opsSummary.upcoming.weddingsNext24h}</div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-emerald-100 text-center">
                <div className="text-slate-500">خلال 48 ساعة</div>
                <div className="text-lg font-bold text-emerald-700">{opsSummary.upcoming.weddingsNext48h}</div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-emerald-100 text-center">
                <div className="text-slate-500">خلال 7 أيام</div>
                <div className="text-lg font-bold text-emerald-700">{opsSummary.upcoming.weddingsNext7d}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Financial High-Level Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400">إجمالي إيرادات البدلات</div>
            <div className="text-2xl font-bold text-slate-800 mt-1">
              {totalCommercialRev.toLocaleString()} {currency}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">إيجار تعاقدي + بيع مباشر</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-[#582F8E] flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400">التكاليف المباشرة</div>
            <div className="text-2xl font-bold text-rose-600 mt-1">
              {totalDirectOpCosts.toLocaleString()} {currency}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">مغاسل + ترزي + استهلاك</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Scissors className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400">صافي المساهمة التشغيلية</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">
              {totalNetContribution.toLocaleString()} {currency}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">الإيرادات - التكاليف المباشرة</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400">متوسط هامش المساهمة</div>
            <div className="text-2xl font-bold text-[#582F8E] mt-1">{avgMargin}%</div>
            <div className="text-xs text-slate-500 mt-0.5">نسبة الربحية المباشرة</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-[#582F8E] flex items-center justify-center">
            <Percent className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Section 3: Unit Economics Table */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#582F8E]" />
            هوامش ربحية القطع الفيزيائية (Unit Economics Ledger)
          </h2>
          <span className="text-xs text-slate-400">
            الصيغة المعتمدة: الإيراد التجاري - (المغاسل + الترزي + مخصص الإهلاك)
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-100 rounded-xl">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
              <tr>
                <th className="p-3">باركود القطعة</th>
                <th className="p-3">الموديل والمقاس</th>
                <th className="p-3">دورات الإيجار</th>
                <th className="p-3">إيراد الإيجار</th>
                <th className="p-3">إيراد البيع</th>
                <th className="p-3 text-rose-600">تكلفة مغاسل</th>
                <th className="p-3 text-rose-600">تكلفة ترزي</th>
                <th className="p-3 text-rose-600">مخصص إهلاك</th>
                <th className="p-3 font-bold text-emerald-700">صافي المساهمة</th>
                <th className="p-3 font-bold text-[#582F8E]">هامش الربح</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {unitEconomics.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-6 text-center text-slate-400">
                    لا توجد قطع مطابقة للفترة المحددة
                  </td>
                </tr>
              ) : (
                unitEconomics.map((u) => (
                  <tr key={u.garmentId} className="hover:bg-slate-50/50">
                    <td className="p-3 font-mono font-bold text-slate-800">{u.garmentBarcode}</td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-800">{u.modelName}</div>
                      <div className="text-[11px] text-slate-500">مقاس {u.size}</div>
                    </td>
                    <td className="p-3 text-slate-600">{u.rentalCyclesCount} دورات</td>
                    <td className="p-3 text-slate-700">{u.totalRentalRevenue.toLocaleString()} {currency}</td>
                    <td className="p-3 text-slate-700">{u.totalSaleRevenue > 0 ? `${u.totalSaleRevenue.toLocaleString()} ${currency}` : '-'}</td>
                    <td className="p-3 text-rose-600">{u.directCleaningCosts.toLocaleString()} {currency}</td>
                    <td className="p-3 text-rose-600">{u.directTailoringCosts.toLocaleString()} {currency}</td>
                    <td className="p-3 text-rose-600">{u.directMaintenanceCosts.toLocaleString()} {currency}</td>
                    <td className="p-3 font-bold text-emerald-700">
                      {u.unitOperationalContribution.toLocaleString()} {currency}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          u.contributionMarginPercent >= 70
                            ? 'bg-emerald-100 text-emerald-800'
                            : u.contributionMarginPercent >= 40
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {u.contributionMarginPercent}%
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 4: Fleet Utilization Table */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Shirt className="w-5 h-5 text-[#582F8E]" />
            معدلات استغلال أسطول البدلات (Fleet Utilization Rate)
          </h2>
          <span className="text-xs text-slate-400">
            الصيغة المعتمدة: أيام الإيجار الفعلية / (إجمالي أيام الفترة - أيام الحظر للصيانة والمغاسل)
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-100 rounded-xl">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
              <tr>
                <th className="p-3">باركود البدلة</th>
                <th className="p-3">الموديل والمقاس</th>
                <th className="p-3">أيام الإيجار النشطة</th>
                <th className="p-3">أيام الحظر (مغاسل/ترزي)</th>
                <th className="p-3">الأيام المتاحة الصافية</th>
                <th className="p-3 font-bold text-[#582F8E]">نسبة الاستغلال</th>
                <th className="p-3">المؤشر البصري</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {utilizationMetrics.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-400">
                    لا توجد بيانات استغلال للفترة المحددة
                  </td>
                </tr>
              ) : (
                utilizationMetrics.map((m) => (
                  <tr key={m.garmentId} className="hover:bg-slate-50/50">
                    <td className="p-3 font-mono font-bold text-slate-800">{m.garmentBarcode}</td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-800">{m.modelName}</div>
                      <div className="text-[11px] text-slate-500">مقاس {m.size}</div>
                    </td>
                    <td className="p-3 text-slate-800 font-medium">{m.rentalDays} يوم</td>
                    <td className="p-3 text-amber-700">{m.blockedDays} يوم</td>
                    <td className="p-3 text-slate-600">{m.availableDays} يوم</td>
                    <td className="p-3 font-bold text-[#582F8E]">{m.utilizationPercent}%</td>
                    <td className="p-3">
                      <div className="w-28 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            m.utilizationPercent >= 60
                              ? 'bg-emerald-500'
                              : m.utilizationPercent >= 30
                              ? 'bg-[#582F8E]'
                              : 'bg-amber-400'
                          }`}
                          style={{ width: `${Math.min(100, m.utilizationPercent)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
