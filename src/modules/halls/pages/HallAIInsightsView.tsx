import React, { useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  AlertCircle,
  Lightbulb,
  CheckCircle2,
  RefreshCw,
  Clock,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { hallV2Storage } from '../services/hallV2Storage';
import { HallAIInsight } from '../types/v2';
import { Button } from '../../../components/common/Button';

export const HallAIInsightsView: React.FC = () => {
  const { currentBusiness } = useAuth();
  const [insights, setInsights] = useState<HallAIInsight[]>(() =>
    hallV2Storage.getAIInsights(currentBusiness?.id)
  );

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setInsights(hallV2Storage.getAIInsights(currentBusiness?.id));
      setIsRefreshing(false);
    }, 600);
  };

  const filteredInsights = insights.filter((item) =>
    categoryFilter === 'all' ? true : item.category === categoryFilter
  );

  const categoryNames: Record<string, string> = {
    fnb_cost: 'تكلفة وهدر المطبخ',
    occupancy: 'إشغال القاعات والتواريخ',
    sales_funnel: 'مسار المبيعات والعملاء',
    revenue_trend: 'اتجاهات الإيرادات',
    operations_workload: 'أحمال الورديات والتشغيل',
    cancellations: 'تحليل الإلغاءات',
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-r from-[#582F8E] via-[#6F3AA2] to-[#452070] p-6 text-white shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-bold text-white border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-purple-200" />
              <span>محرك التحليلات والذكاء التشغيلي • Hall AI Intelligence</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight">
              الرؤى الذكية والتوصيات التشغيلية المدعومة بالبيانات الفعلية
            </h2>
            <p className="text-xs text-white/80 max-w-2xl leading-relaxed">
              تحليل ذكي غير افتراضي قائم بدقة 100% على السجلات الفعلية لحفلات الزفاف، فواتير المشتريات، ورديات الموظفين، ومعاينات العرسان بالقاعة.
            </p>
          </div>

          <Button
            variant="outline"
            className="bg-white/10 hover:bg-white/20 text-white border-white/30 text-xs shrink-0"
            onClick={handleRefresh}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
          >
            توليد وتحديث الرؤى
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 text-xs rounded-lg font-bold whitespace-nowrap transition-colors ${
            categoryFilter === 'all' ? 'bg-[#582F8E] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          كافة المجالات ({insights.length})
        </button>
        {Object.entries(categoryNames).map(([cat, label]) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs rounded-lg font-bold whitespace-nowrap transition-colors ${
              categoryFilter === cat ? 'bg-[#582F8E] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Insights Cards List (Structured in 4 Pillars) */}
      <div className="space-y-4">
        {filteredInsights.map((insight) => (
          <div
            key={insight.id}
            className="bg-white rounded-[16px] border border-slate-200 p-5 shadow-xs space-y-4 hover:border-purple-200 transition-colors"
          >
            {/* Insight Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#582F8E] bg-purple-50 px-2.5 py-0.5 rounded">
                  {categoryNames[insight.category] || insight.category}
                </span>
                <span className="text-[11px] text-slate-400">·</span>
                <span className="text-[11px] text-slate-500 font-mono">الأساس الحسابي: {insight.metricBasis}</span>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  insight.priority === 'high'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {insight.priority === 'high' ? 'أولوية تشغيلية قصوى' : 'أولوية متوسطة'}
              </span>
            </div>

            {/* 4-Part Analysis Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
              {/* 1. Actual Data */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  1. الواقع والبيانات الفعلية (Actual Data)
                </span>
                <p className="text-slate-900 font-medium leading-relaxed">{insight.actualDataStatement}</p>
              </div>

              {/* 2. Calculated Metric */}
              <div className="bg-purple-50/50 p-3.5 rounded-xl border border-purple-100 space-y-1.5">
                <span className="text-[10px] font-bold text-[#582F8E] uppercase tracking-wider block">
                  2. المعادلة والمؤشر الحسابي (Calculated Metric)
                </span>
                <p className="text-purple-950 font-bold leading-relaxed">{insight.calculatedMetricStatement}</p>
              </div>

              {/* 3. AI Interpretation */}
              <div className="bg-amber-50/50 p-3.5 rounded-xl border border-amber-100 space-y-1.5">
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                  3. التفسير والتحليل الذكي (AI Analysis)
                </span>
                <p className="text-amber-950 font-medium leading-relaxed">{insight.aiInterpretation}</p>
              </div>

              {/* 4. Actionable Recommendation */}
              <div className="bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-200/70 space-y-1.5">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>4. التوصية التنفيذية (Recommendation)</span>
                </span>
                <p className="text-emerald-950 font-bold leading-relaxed">{insight.actionableRecommendation}</p>
              </div>
            </div>
          </div>
        ))}

        {filteredInsights.length === 0 && (
          <div className="p-12 text-center bg-white rounded-[16px] border border-dashed border-slate-200 space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-700">البيانات المتاحة غير كافية لتقديم تحليلات ذكية مؤكدة</h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              يلزم تسجيل المزيد من الحجوزات، حركات المخزون الفعلية، وسجلات الورديات لتفعيل محرك الذكاء التشغيلي بدون أي افتراضات غير مؤكدة.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
