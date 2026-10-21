import React, { useMemo } from 'react';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Wrench,
  Users,
  Speaker,
  CheckCircle,
  ShieldAlert,
  ArrowRight,
  Info,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { djV2Storage } from '../services/djV2Storage';
import { DJAIInsight } from '../types/v2';
import { useAuth } from '../../../context/AuthContext';

export const DJAIInsightsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const insights: DJAIInsight[] = useMemo(() => {
    if (!businessId) return [];
    return djV2Storage.getDJAIInsights(businessId, branchId);
  }, [businessId, branchId]);

  const getInsightIcon = (type: DJAIInsight['type']) => {
    switch (type) {
      case 'maintenance':
        return <Wrench className="w-5 h-5 text-amber-600" />;
      case 'utilization':
        return <Speaker className="w-5 h-5 text-purple-700" />;
      case 'crew_workload':
        return <Users className="w-5 h-5 text-blue-600" />;
      case 'cross_sell':
        return <TrendingUp className="w-5 h-5 text-emerald-600" />;
      case 'risk':
        return <ShieldAlert className="w-5 h-5 text-red-600" />;
      default:
        return <Sparkles className="w-5 h-5 text-purple-700" />;
    }
  };

  const getCardBorder = (type: DJAIInsight['type']) => {
    switch (type) {
      case 'maintenance':
        return 'border-amber-200 bg-amber-50/20';
      case 'risk':
        return 'border-red-200 bg-red-50/20';
      case 'cross_sell':
        return 'border-emerald-200 bg-emerald-50/20';
      default:
        return 'border-purple-200 bg-purple-50/10';
    }
  };

  return (
    <div className="space-y-6 text-slate-800 font-sans" dir="rtl">
      {/* Top Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-purple-800 font-bold text-xs mb-1">
              <Sparkles className="w-4 h-4" />
              <span>محرك الاستشارات التشغيلية الحتمي (Deterministic AI Sound Advisor)</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900">
              توصيات وتحليلات الذكاء الاصطناعي لأسطول الصوت والدي جي
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              استنتاجات دقيقة مستمدة حسابياً 100% من مؤشرات التشغيل الفعلية، فواتير الصيانة، وضغط أفراد الطاقم بدون أي هلوسات
            </p>
          </div>

          <span className="text-xs font-bold font-mono bg-purple-100 text-purple-900 px-3 py-1.5 rounded-xl border border-purple-200">
            {insights.length} توصيات معتمدة
          </span>
        </div>
      </div>

      {/* Grounding Notice */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 flex items-start gap-3">
        <Info className="w-5 h-5 text-purple-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-slate-800">مبدأ الموثوقية البيانية الحتمية (Zero AI Hallucinations):</p>
          <p>
            لا يقوم المستشار بتوليد أرقام أو تخمينات عشوائية. كل توصية أدناه مرتبطة بمعادلة محددة وقيم مرجعية مسجلة وموثقة داخل المنظومة (Traceable Metric Contract).
          </p>
        </div>
      </div>

      {/* Insights Grid */}
      {insights.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <Sparkles className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">لا توجد توصيات حالية</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            جميع مؤشرات التشغيل، كفاءة الأجهزة، وتوزيع الطاقم تقع ضمن النطاق الطبيعي المستهدف.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((insight) => (
            <div
              key={insight.id}
              className={`p-5 rounded-2xl border ${getCardBorder(insight.type)} bg-white shadow-xs space-y-3 flex flex-col justify-between`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                      {getInsightIcon(insight.type)}
                    </div>
                    <h3 className="font-bold text-base text-slate-900 leading-snug">{insight.title}</h3>
                  </div>

                  {insight.metricBadge && (
                    <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 whitespace-nowrap">
                      {insight.metricBadge}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  {insight.description}
                </p>
              </div>

              {/* Traceable Grounded Contract */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>
                  المؤشر المرجعي: {insight.traceableMetric.category} ({String(insight.traceableMetric.keyMetricValue)})
                </span>
                {insight.actionLabel && (
                  <span className="font-bold text-purple-800 font-sans cursor-pointer hover:underline">
                    {insight.actionLabel} ←
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
