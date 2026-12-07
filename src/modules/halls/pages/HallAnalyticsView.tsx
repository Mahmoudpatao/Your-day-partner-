import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Users,
  Calendar,
  UtensilsCrossed,
  ShieldCheck,
  Percent,
  Clock,
  ArrowUpRight,
  PieChart,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { hallV2Storage } from '../services/hallV2Storage';
import { HallAnalyticsSnapshot } from '../types/v2';
import { Button } from '../../../components/common/Button';

export const HallAnalyticsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const [snapshot, setSnapshot] = useState<HallAnalyticsSnapshot>(() =>
    hallV2Storage.calculateAnalyticsSnapshot(currentBusiness?.id, currentBranchId)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#582F8E]" />
            <span>لوحة تحليلات وإيرادات القاعات المتقدمة (Venue Analytics)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            مؤشرات الأداء الشاملة لمسار المبيعات، الإيرادات والتحصيلات، إشغال القاعات، تكاليف الأغذية، والأرباح التقديرية.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setSnapshot(hallV2Storage.calculateAnalyticsSnapshot(currentBusiness?.id, currentBranchId))
          }
          icon={<TrendingUp className="w-4 h-4" />}
        >
          تحديث المؤشرات الآن
        </Button>
      </div>

      {/* 1. SALES PIPELINE METRICS */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-[#582F8E]" />
          <span>مؤشرات مسار المبيعات والتحويل (Sales Funnel & Conversion)</span>
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="bg-white p-3.5 rounded-[16px] border border-slate-200 shadow-2xs">
            <span className="text-[11px] text-slate-500">إجمالي الاستفسارات</span>
            <p className="text-lg font-black text-slate-900 font-mono mt-1">{snapshot.sales.totalLeads}</p>
            <span className="text-[10px] text-slate-400">عميل محتمل مسجل</span>
          </div>

          <div className="bg-white p-3.5 rounded-[16px] border border-slate-200 shadow-2xs">
            <span className="text-[11px] text-slate-500">الحجوزات المحولة</span>
            <p className="text-lg font-black text-emerald-700 font-mono mt-1">{snapshot.sales.convertedLeads}</p>
            <span className="text-[10px] text-emerald-600 font-medium">حجز مؤكد رسمياً</span>
          </div>

          <div className="bg-white p-3.5 rounded-[16px] border border-slate-200 shadow-2xs">
            <span className="text-[11px] text-slate-500">معدل التحويل (Lead-to-Book)</span>
            <p className="text-lg font-black text-[#582F8E] font-mono mt-1">{snapshot.sales.conversionRate}%</p>
            <span className="text-[10px] text-slate-400">معدل ممتاز أعلى من 30%</span>
          </div>

          <div className="bg-white p-3.5 rounded-[16px] border border-slate-200 shadow-2xs">
            <span className="text-[11px] text-slate-500">عروض الأسعار الصادرة</span>
            <p className="text-lg font-black text-purple-900 font-mono mt-1">{snapshot.sales.proposalsSent}</p>
            <span className="text-[10px] text-slate-400">بروبوزال رسمي مرسل</span>
          </div>

          <div className="bg-white p-3.5 rounded-[16px] border border-slate-200 shadow-2xs">
            <span className="text-[11px] text-slate-500">نسبة الإلغاء</span>
            <p className="text-lg font-black text-slate-700 font-mono mt-1">{snapshot.sales.cancellationRate}%</p>
            <span className="text-[10px] text-emerald-600 font-medium">معدل استقرار مرتفع</span>
          </div>

          <div className="bg-white p-3.5 rounded-[16px] border border-slate-200 shadow-2xs">
            <span className="text-[11px] text-slate-500">متوسط قيمة العقد</span>
            <p className="text-base font-black text-[#582F8E] font-mono mt-1">
              {snapshot.sales.averageBookingValue.toLocaleString()} {currency}
            </p>
            <span className="text-[10px] text-slate-400">لكل حفل زفاف</span>
          </div>
        </div>
      </div>

      {/* 2. REVENUE & FINANCIAL FLOW */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
          <DollarSign className="w-4 h-4 text-[#582F8E]" />
          <span>التدفقات المالية والإيرادات (Revenue & Cash Flow)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-xs space-y-1">
            <span className="text-xs text-slate-500">إجمالي الفواتير الصادرة</span>
            <p className="text-xl font-black text-slate-900 font-mono">
              {snapshot.revenue.totalBilled.toLocaleString()} {currency}
            </p>
            <span className="text-[10px] text-slate-400">قيمة التعاقدات الضريبية</span>
          </div>

          <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-xs space-y-1">
            <span className="text-xs text-slate-500">المحصل الفعلي (سندات القبض)</span>
            <p className="text-xl font-black text-emerald-700 font-mono">
              {snapshot.revenue.totalCollected.toLocaleString()} {currency}
            </p>
            <span className="text-[10px] text-emerald-600 font-medium">سيولة نقدية وبنكية محققة</span>
          </div>

          <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-xs space-y-1">
            <span className="text-xs text-slate-500">المستحقات المتبقية للتحصيل</span>
            <p className="text-xl font-black text-amber-700 font-mono">
              {snapshot.revenue.outstandingBalance.toLocaleString()} {currency}
            </p>
            <span className="text-[10px] text-amber-600 font-medium">مستحقة قبل موعد الزفاف</span>
          </div>

          <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-xs space-y-1">
            <span className="text-xs text-slate-500">العربون والتأمين المودع</span>
            <p className="text-xl font-black text-[#582F8E] font-mono">
              {snapshot.revenue.totalDepositsHeld.toLocaleString()} {currency}
            </p>
            <span className="text-[10px] text-purple-700 font-medium">ضمان الحجز والتلفيات</span>
          </div>
        </div>
      </div>

      {/* 3. F&B & OPERATIONS METRICS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* F&B Costing */}
        <div className="bg-white p-5 rounded-[16px] border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-[#582F8E]" />
              <span>تحليلات تكاليف الأغذية والمشروبات (F&B Costing)</span>
            </h4>
            <span className="text-xs font-mono font-bold text-purple-900">{snapshot.fnb.foodCostPercentage}% كلفة</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl space-y-1">
              <span className="text-slate-500 text-[11px]">إجمالي تكلفة المأكولات:</span>
              <p className="text-base font-bold text-slate-900 font-mono">
                {snapshot.fnb.totalFoodCost.toLocaleString()} {currency}
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-1">
              <span className="text-slate-500 text-[11px]">قيمة الهالك والتالف:</span>
              <p className="text-base font-bold text-rose-700 font-mono">
                {snapshot.fnb.wasteTotalCost.toLocaleString()} {currency}
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-1">
              <span className="text-slate-500 text-[11px]">قيمة بضاعة المخزون:</span>
              <p className="text-base font-bold text-[#582F8E] font-mono">
                {snapshot.fnb.inventoryTotalValue.toLocaleString()} {currency}
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-1">
              <span className="text-slate-500 text-[11px]">متوسط انحراف الاستهلاك:</span>
              <p className="text-base font-bold text-purple-900 font-mono">
                +{snapshot.fnb.consumptionVarianceAverage}%
              </p>
            </div>
          </div>
        </div>

        {/* Estimated Event Profitability (Explicitly Labeled) */}
        <div className="bg-white p-5 rounded-[16px] border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>الربحية التشغيلية التقديرية (Estimated Margin)</span>
            </h4>
            <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-bold">
              تقديري تشغيلي (غير محاسبي)
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <p className="text-slate-500 text-[11px] leading-relaxed">
              يتم احتساب الهامش التقديري بخصم التكاليف المباشرة المسجلة (المأكولات + ساعات أجور الورديات) من إجمالي قيمة التعاقدات.
            </p>

            {!snapshot.profitability.isEligible && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 leading-relaxed">
                لا تتوفر بعد تكاليف مباشرة مسجلة (استهلاك أغذية أو أجور ورديات)، لذلك لا يتم عرض هامش ربحي تقديري لتجنّب أي رقم غير حقيقي.
              </p>
            )}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-slate-600">
                <span>الإيراد الإجمالي للفعاليات:</span>
                <span className="font-mono font-bold">{snapshot.profitability.estimatedGrossRevenue.toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between items-center text-rose-700">
                <span>التكاليف المباشرة المحصورة (أغذية + ورديات):</span>
                <span className="font-mono font-bold">- {snapshot.profitability.estimatedDirectCosts.toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between items-center text-base font-black text-emerald-700 pt-2 border-t">
                <span>مجمل الربح التقديري (Gross Margin):</span>
                <span className="font-mono">{snapshot.profitability.estimatedGrossMargin.toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between items-center text-xs text-slate-500">
                <span>نسبة مجمل الربح التقديرية:</span>
                <span className="font-mono font-bold text-slate-800">{snapshot.profitability.marginPercentage}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
