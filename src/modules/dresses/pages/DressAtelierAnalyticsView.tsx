import React, { useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  Receipt,
  CreditCard,
  Shirt,
  Scissors,
  Sparkles,
  AlertCircle,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

export const DressAtelierAnalyticsView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();

  const analytics = useMemo(() => {
    return dressV2Storage.calculateAtelierAnalytics(currentBusiness?.id);
  }, [currentBusiness?.id]);

  if (!hasPermission('dress.view_reports') && !hasPermission('view_reports')) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-rose-200 text-rose-700 font-bold">
        غير مصرح لك باستعراض لوحة تحليلات الأتيليه (صلاحية dress.view_reports مطلوبة).
      </div>
    );
  }

  // Estimated Gross Margin
  const estimatedGrossRevenue = analytics.totalCollected;
  const estimatedOperationalCosts = analytics.totalAlterationCost + 3000; // estimated dry-cleaning & minor supplies
  const estimatedGrossMargin = Math.max(0, estimatedGrossRevenue - estimatedOperationalCosts);
  const estimatedMarginPct =
    estimatedGrossRevenue > 0
      ? Math.round((estimatedGrossMargin / estimatedGrossRevenue) * 100)
      : 0;

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            لوحة تحليلات وتشغيل الأتيليه (Atelier Financial & Operations Analytics)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            مؤشرات الإيرادات المحصلة، معدلات إشغال الفساتين، تكاليف الخياطة والتعديل، والتأمينات المستردة
          </p>
        </div>

        {/* Mandatory Operational Estimate Label */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold shadow-2xs">
          <AlertCircle className="w-4 h-4 text-amber-600" />
          <span>الربحية والتكاليف: تقديري تشغيلي (Operational Estimate / تقديري)</span>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs space-y-1">
          <span className="text-xs font-bold text-[#64748B] flex items-center gap-1">
            <Receipt className="w-3.5 h-3.5 text-[#582F8E]" />
            إجمالي الفواتير الصادرة
          </span>
          <div className="text-2xl font-black text-[#1E293B]">
            {analytics.totalBilled} {currency}
          </div>
          <span className="text-[11px] text-[#64748B]">المحصل فعلياً: {analytics.totalCollected} {currency}</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs space-y-1">
          <span className="text-xs font-bold text-[#64748B] flex items-center gap-1">
            <CreditCard className="w-3.5 h-3.5 text-amber-600" />
            المبالغ المتبقية للتحصيل
          </span>
          <div className="text-2xl font-black text-amber-600">
            {analytics.totalOutstanding} {currency}
          </div>
          <span className="text-[11px] text-[#64748B]">مستحقة عند استلام الفستان</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs space-y-1">
          <span className="text-xs font-bold text-[#64748B] flex items-center gap-1">
            <Shirt className="w-3.5 h-3.5 text-[#582F8E]" />
            معدل إشغال أسطول الفساتين
          </span>
          <div className="text-2xl font-black text-[#582F8E]">
            {analytics.dressUtilizationRate}%
          </div>
          <span className="text-[11px] text-emerald-600 font-bold">
            {analytics.rentedCount} من أصل {analytics.totalDresses} فستان مؤجر
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs space-y-1">
          <span className="text-xs font-bold text-[#64748B] flex items-center gap-1">
            <Scissors className="w-3.5 h-3.5 text-purple-600" />
            تكاليف الخياطة والتعديل
          </span>
          <div className="text-2xl font-black text-purple-600">
            {analytics.totalAlterationCost} {currency}
          </div>
          <span className="text-[11px] text-[#64748B]">إجمالي {analytics.workOrdersCount} أوامر تشغيل</span>
        </div>
      </div>

      {/* Operational Profitability Box (Explicitly Labeled) */}
      <div className="p-5 bg-gradient-to-l from-purple-50 via-white to-slate-50 rounded-2xl border border-purple-200 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-[#582F8E] flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4" />
              هامش المساهمة التشغيلي التقديري (Gross Operational Margin / تقديري)
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              محسوب على أساس الإيراد المحصل مطروحاً منه تكاليف التعديل والتنظيف المباشرة.
            </p>
          </div>

          <div className="text-left">
            <span className="text-xl font-black text-emerald-700">
              {estimatedGrossMargin} {currency} ({estimatedMarginPct}%)
            </span>
            <span className="text-[10px] text-[#64748B] block">تقديري غير معتمد محاسبياً</span>
          </div>
        </div>
      </div>

      {/* Top Performing vs Least Utilized Dresses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top 5 Dresses */}
        <div className="p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#582F8E]" />
            أكثر الفساتين طلباً وتحقيقاً للإيراد (Top Performers)
          </h3>

          <div className="space-y-2">
            {analytics.topDresses.map((item, idx) => (
              <div
                key={item.dress.id}
                className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-purple-100 text-[#582F8E] font-black text-[11px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <span className="font-bold text-[#1E293B] block">{item.dress.name}</span>
                    <span className="text-[10px] text-[#64748B]">كود: {item.dress.code} | {item.dress.designer}</span>
                  </div>
                </div>

                <div className="text-left">
                  <span className="font-black text-[#582F8E] block">
                    {item.totalRevenue} {currency}
                  </span>
                  <span className="text-[10px] text-[#64748B]">{item.rentalsCount} مرات إيجار</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Operational Flow & Accessories */}
        <div className="p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#582F8E]" />
            مؤشرات الإكسسوارات والتشغيل
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex items-center justify-between">
              <span className="text-[#64748B]">إجمالي أصناف الإكسسوارات:</span>
              <span className="font-bold text-[#1E293B]">{analytics.accessoriesCount} صنف</span>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex items-center justify-between">
              <span className="text-[#64748B]">قطع الإكسسوارات بالمخزون:</span>
              <span className="font-bold text-[#1E293B]">{analytics.totalStockAccessories} قطعة</span>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex items-center justify-between">
              <span className="text-[#64748B]">إجمالي مبالغ التأمين المودعة حالياً:</span>
              <span className="font-bold text-emerald-700">{analytics.totalDepositsHeld} {currency}</span>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex items-center justify-between">
              <span className="text-[#64748B]">إجمالي استقطاعات الأضرار والغرامات:</span>
              <span className="font-bold text-rose-600">{analytics.totalDeductions} {currency}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
