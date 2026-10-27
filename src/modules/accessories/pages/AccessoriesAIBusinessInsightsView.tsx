import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { accessoriesInsightsService } from '../services/accessoriesInsightsService';
import { accessoriesV2Storage } from '../services/accessoriesV2Storage';
import { AIAnalysisReport, InsightCategory } from '../types/v2';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Package,
  Calendar,
  Layers,
  ArrowRight,
  Info,
  DollarSign,
  ShoppingCart,
  Percent,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

interface AccessoriesAIBusinessInsightsViewProps {
  onNavigate?: (view: string) => void;
}

export const AccessoriesAIBusinessInsightsView: React.FC<AccessoriesAIBusinessInsightsViewProps> = ({
  onNavigate,
}) => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year' | 'custom'>('month');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const report: AIAnalysisReport = useMemo(() => {
    return accessoriesInsightsService.generateReport({
      businessId,
      branchId,
      reportingPeriod: period,
    });
  }, [businessId, branchId, period, refreshTrigger]);

  const productMetrics = useMemo(() => {
    return accessoriesV2Storage.calculateProductProfitability(businessId, branchId, report.dateRange);
  }, [businessId, branchId, report.dateRange, refreshTrigger]);

  const filteredInsights = useMemo(() => {
    if (selectedCategory === 'all') return report.insights;
    return report.insights.filter((i) => i.category === selectedCategory);
  }, [report.insights, selectedCategory]);

  const handleRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="space-y-6 text-right font-['Cairo'] text-[#1E293B]" dir="rtl">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#F3EAFA] text-[#582F8E]">
              التحليل الذكي للإكسسوارات V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">Accessories AI Business Insights</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#1E293B]">التحليل الذكي وهوامش الربحية</h1>
          <p className="text-xs md:text-sm text-[#64748B]">
            محرك تحليلي محلي موثوق يراجع المبيعات، هوامش الربح، سرعة دوران المخزون، ويقدم توصيات توريد دقيقة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Period Selector */}
          <div className="flex items-center bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0] text-xs font-bold">
            <button
              onClick={() => setPeriod('day')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                period === 'day' ? 'bg-[#582F8E] text-white shadow-xs' : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              اليوم
            </button>
            <button
              onClick={() => setPeriod('week')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                period === 'week' ? 'bg-[#582F8E] text-white shadow-xs' : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              الأسبوع
            </button>
            <button
              onClick={() => setPeriod('month')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                period === 'month' ? 'bg-[#582F8E] text-white shadow-xs' : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              الشهر
            </button>
            <button
              onClick={() => setPeriod('year')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                period === 'year' ? 'bg-[#582F8E] text-white shadow-xs' : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              السنة
            </button>
          </div>

          <Button
            onClick={handleRefresh}
            className="bg-[#582F8E] hover:bg-[#482475] text-white text-xs font-bold gap-1.5 px-4 py-2"
          >
            <Sparkles className="w-4 h-4 ml-1" />
            <span>حلّل البيانات</span>
          </Button>
        </div>
      </div>

      {/* Date Range Subtext */}
      <div className="flex items-center justify-between text-xs text-[#64748B] px-1">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#582F8E]" />
          <span>
            الفترة الحالية: <strong>{report.dateRange.startDate}</strong> إلى{' '}
            <strong>{report.dateRange.endDate}</strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            مقارنة بالفترة السابقة: <strong>{report.comparisonDateRange.startDate}</strong> إلى{' '}
            <strong>{report.comparisonDateRange.endDate}</strong>
          </span>
        </div>
        <div>
          <span>آخر تحديث: {new Date(report.generatedAt).toLocaleTimeString('ar-EG')}</span>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Net Revenue */}
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#64748B]">صافي مبيعات التجزئة</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#582F8E] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#1E293B]">
            {report.summary.totalRevenue.toLocaleString()} <span className="text-xs font-normal">ج.م</span>
          </div>
          {report.summary.revenueGrowthPct !== undefined && (
            <div className="flex items-center gap-1 text-xs">
              <span
                className={`font-bold ${
                  report.summary.revenueGrowthPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {report.summary.revenueGrowthPct >= 0 ? '+' : ''}
                {report.summary.revenueGrowthPct}%
              </span>
              <span className="text-[#64748B]">مقارنة بالفترة السابقة</span>
            </div>
          )}
        </div>

        {/* Gross Profit */}
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#64748B]">إجمالي مجمل الربح</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-emerald-800">
            {report.summary.grossProfit.toLocaleString()} <span className="text-xs font-normal">ج.م</span>
          </div>
          <div className="text-xs text-[#64748B]">
            هامش الربح الإجمالي: <strong>{report.summary.grossMarginPct}%</strong>
          </div>
        </div>

        {/* Low Stock Items */}
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#64748B]">تنبيهات المخزون الحرج</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-rose-800">
            {report.summary.lowStockItemsCount} <span className="text-xs font-normal">صنف</span>
          </div>
          <div className="text-xs text-rose-700 font-medium">
            {report.summary.lowStockItemsCount > 0 ? 'أصناف نافدة أو تحت حد الأمان' : 'المخزون كافٍ تماماً'}
          </div>
        </div>

        {/* Slow Moving Items */}
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#64748B]">أصناف راكدة (Slow-Moving)</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <RotateCcw className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-amber-800">
            {report.summary.slowMovingItemsCount} <span className="text-xs font-normal">صنف</span>
          </div>
          <div className="text-xs text-amber-700 font-medium">
            تتطلب عروض حزم لتسييل المخزون
          </div>
        </div>
      </div>

      {/* Main Section: Insights & Actionable Recommendations */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-lg font-bold text-[#1E293B]">الرؤى والتحليلات ذات الأولوية (Priority Insights)</h2>
            <p className="text-xs text-[#64748B]">ملاحظات مستندة مباشرة للأرقام المسجلة دون تنبؤات عشوائية</p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#582F8E] text-white'
                  : 'bg-slate-100 text-[#64748B] hover:bg-slate-200'
              }`}
            >
              الكل ({report.insights.length})
            </button>
            <button
              onClick={() => setSelectedCategory('sales')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                selectedCategory === 'sales'
                  ? 'bg-[#582F8E] text-white'
                  : 'bg-slate-100 text-[#64748B] hover:bg-slate-200'
              }`}
            >
              المبيعات
            </button>
            <button
              onClick={() => setSelectedCategory('inventory')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                selectedCategory === 'inventory'
                  ? 'bg-[#582F8E] text-white'
                  : 'bg-slate-100 text-[#64748B] hover:bg-slate-200'
              }`}
            >
              المخزون
            </button>
            <button
              onClick={() => setSelectedCategory('profitability')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                selectedCategory === 'profitability'
                  ? 'bg-[#582F8E] text-white'
                  : 'bg-slate-100 text-[#64748B] hover:bg-slate-200'
              }`}
            >
              الربحية
            </button>
            <button
              onClick={() => setSelectedCategory('recommendation')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                selectedCategory === 'recommendation'
                  ? 'bg-[#582F8E] text-white'
                  : 'bg-slate-100 text-[#64748B] hover:bg-slate-200'
              }`}
            >
              التوصيات
            </button>
          </div>
        </div>

        {/* Insight Cards List */}
        {filteredInsights.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-xs text-[#64748B]">
            لا توجد ملاحظات منشورة في هذا التصنيف خلال الفترة المحددة.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredInsights.map((insight) => {
              const borderClass =
                insight.severity === 'critical'
                  ? 'border-rose-200 bg-rose-50/50'
                  : insight.severity === 'warning'
                  ? 'border-amber-200 bg-amber-50/50'
                  : insight.severity === 'opportunity'
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : 'border-[#E2E8F0] bg-[#F8FAFC]';

              const badgeClass =
                insight.severity === 'critical'
                  ? 'bg-rose-100 text-rose-800'
                  : insight.severity === 'warning'
                  ? 'bg-amber-100 text-amber-800'
                  : insight.severity === 'opportunity'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-[#F3EAFA] text-[#582F8E]';

              const badgeText =
                insight.severity === 'critical'
                  ? 'تنبيه حرج'
                  : insight.severity === 'warning'
                  ? 'تحذير تشغيلي'
                  : insight.severity === 'opportunity'
                  ? 'فرصة نمو'
                  : 'معلومة تحليلية';

              return (
                <div
                  key={insight.id}
                  className={`p-4 rounded-xl border ${borderClass} space-y-3 flex flex-col justify-between`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${badgeClass}`}>
                        {badgeText}
                      </span>
                      <span className="text-[11px] text-[#64748B] font-mono">
                        {insight.supportingMetric.label}: <strong>{insight.supportingMetric.value}</strong>
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#1E293B] leading-snug">{insight.title}</h3>
                    <p className="text-xs text-[#64748B] leading-relaxed">{insight.description}</p>
                  </div>

                  {insight.recommendation && (
                    <div className="pt-2 border-t border-slate-200/60 space-y-2">
                      <div className="flex items-start gap-1.5 text-xs text-[#1E293B]">
                        <span className="font-bold text-[#582F8E]">التوصية:</span>
                        <span className="text-[#64748B]">{insight.recommendation}</span>
                      </div>

                      {insight.actionLabel && insight.actionTargetView && onNavigate && (
                        <div className="flex justify-end">
                          <button
                            onClick={() => onNavigate(insight.actionTargetView!)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#582F8E] hover:underline"
                          >
                            <span>{insight.actionLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Profitability & Margins Breakdown Table */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#1E293B]">تحليل هوامش ربحية الأصناف (Product Margins)</h2>
            <p className="text-xs text-[#64748B]">
              صافي المبيعات، تكلفة البضاعة المباعة (COGS)، ومجمل الربح لكل صنف في الكتالوج
            </p>
          </div>
          <span className="text-xs font-bold bg-[#F3EAFA] text-[#582F8E] px-3 py-1 rounded-full">
            {productMetrics.filter((m) => m.unitsSold > 0).length} صنف تم بيعه
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] text-[#64748B] border-y border-[#E2E8F0]">
                <th className="py-3 px-4 font-bold">الصنف / الكود</th>
                <th className="py-3 px-4 font-bold text-center">الكمية المباعة</th>
                <th className="py-3 px-4 font-bold">صافي المبيعات</th>
                <th className="py-3 px-4 font-bold">تكلفة البضاعة (COGS)</th>
                <th className="py-3 px-4 font-bold">مجمل الربح</th>
                <th className="py-3 px-4 font-bold text-center">هامش الربح</th>
                <th className="py-3 px-4 font-bold text-center">حالة البيانات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {productMetrics
                .sort((a, b) => b.netSalesRevenue - a.netSalesRevenue)
                .map((metric) => {
                  const isHighMargin = metric.grossMarginPercentage >= 35;
                  const isLowMargin = metric.grossMarginPercentage < 25 && metric.unitsSold > 0;

                  return (
                    <tr key={metric.productId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#1E293B]">{metric.productName}</div>
                        <div className="text-[10px] text-[#64748B] font-mono">{metric.sku}</div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold">{metric.unitsSold}</td>
                      <td className="py-3 px-4 font-bold text-[#1E293B]">
                        {metric.netSalesRevenue.toLocaleString()} ج.م
                      </td>
                      <td className="py-3 px-4 text-[#64748B]">
                        {metric.cogs.toLocaleString()} ج.م
                      </td>
                      <td className="py-3 px-4 font-bold text-emerald-800">
                        {metric.grossProfit.toLocaleString()} ج.م
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md font-bold text-[11px] ${
                            isHighMargin
                              ? 'bg-emerald-100 text-emerald-800'
                              : isLowMargin
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {metric.grossMarginPercentage}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {metric.isCostEstimated ? (
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                            تكلفة تقديرية
                          </span>
                        ) : (
                          <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-medium">
                            تكلفة مؤكدة
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
