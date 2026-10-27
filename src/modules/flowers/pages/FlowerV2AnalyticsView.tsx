import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerV2Storage } from '../services/flowerV2Storage';
import { FloralOperationalAnalyticsV2 } from '../types/v2';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  Calendar,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Truck,
  Percent,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input } from '../../../components/common/FormInputs';

export const FlowerV2AnalyticsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const analytics = flowerV2Storage.calculateOperationalAnalytics(
    businessId,
    currentBranchId,
    startDate || undefined,
    endDate || undefined
  );

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-6 border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
              التحليلات التشغيلية وهوامش المساهمة V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">عزل الحجوزات الملغاة واحتساب الإيراد الفعلي المحقق</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">تحليلات أرباح وهوامش زهور الزفاف</h2>
          <p className="text-xs text-[#64748B]">
            رصد هوامش المساهمة الحقيقية، تكلفة الهدر والتوالف، أداء الموردين، ومقارنة إيرادات الفروع.
          </p>
        </div>

        {/* Date Filter */}
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="text-xs h-9"
          />
          <span className="text-xs text-[#64748B]">إلى</span>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="text-xs h-9"
          />
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#64748B] block">الإيراد المعترف به (Recognized):</span>
          <span className="text-2xl font-black text-[#582F8E]">
            {analytics.recognizedRevenue.toLocaleString()} {currency}
          </span>
          <span className="text-[10px] text-[#94A3B8] block">
            إجمالي الحجوزات النشطة ({analytics.activeBookingsCount})
          </span>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#64748B] block">هامش المساهمة الصافي:</span>
          <span className="text-2xl font-black text-emerald-600">
            {analytics.netContributionMargin.toLocaleString()} {currency}
          </span>
          <span className="text-[10px] font-bold text-emerald-700 block">
            نسبة الهامش: {analytics.marginPercentage}%
          </span>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#64748B] block">إجمالي التكاليف المباشرة:</span>
          <span className="text-2xl font-black text-[#1E293B]">
            {analytics.totalDirectCosts.toLocaleString()} {currency}
          </span>
          <span className="text-[10px] text-[#64748B] block">
            خامات + عمالة + لوجستيات
          </span>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#64748B] block">نسبة وتكلفة الهدر المقاسة:</span>
          <span className="text-2xl font-black text-rose-600">
            {analytics.wastePercentage}%
          </span>
          <span className="text-[10px] text-rose-700 font-semibold block">
            قيمة الهدر: {analytics.totalWasteCost.toLocaleString()} {currency}
          </span>
        </div>
      </div>

      {/* Cost Breakdown & Performance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Most Profitable Arrangements */}
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#582F8E]" />
            أعلى التنسيقات والمسكات تحقيقاً للربحية
          </h3>

          <div className="space-y-3">
            {analytics.mostProfitableArrangements.map((arr, idx) => (
              <div key={idx} className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] flex items-center justify-between text-xs">
                <div>
                  <span className="font-extrabold text-[#1E293B] block">{arr.name}</span>
                  <span className="text-[10px] text-[#64748B]">مباع: {arr.soldCount} باقة | إيراد: {arr.revenue.toLocaleString()} {currency}</span>
                </div>
                <div className="text-left">
                  <span className="font-extrabold text-emerald-600 text-sm">{arr.marginPercentage}%</span>
                  <span className="text-[9px] text-[#64748B] block">هامش ربح</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Supplier Performance */}
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-[#582F8E]" />
            تقييم أداء موردي الزهور وسلسلة التبريد
          </h3>

          <div className="space-y-3">
            {analytics.supplierPerformance.map((sup) => (
              <div key={sup.supplierId} className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1E293B]">{sup.supplierName}</span>
                  <span className="text-xs font-extrabold text-[#582F8E]">{sup.totalSpend.toLocaleString()} {currency}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                  <span>دقة مواعيد التوريد: <strong className="text-emerald-700 font-bold">{sup.onTimeRate}%</strong></span>
                  <span>نسبة التوالف المستلمة: <strong className="text-amber-700 font-bold">{sup.damageRate}%</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
