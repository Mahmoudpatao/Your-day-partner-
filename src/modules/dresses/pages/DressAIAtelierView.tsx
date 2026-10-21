import React, { useMemo } from 'react';
import {
  Sparkles,
  Bot,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  TrendingUp,
  Scissors,
  Layers,
  Clock,
  ShieldCheck,
  Info,
  DollarSign,
} from 'lucide-react';
import { dressV2Storage } from '../services/dressV2Storage';
import { useAuth } from '../../../context/AuthContext';
import { AIAtelierInsight } from '../types/v2';

export const DressAIAtelierView: React.FC = () => {
  const { currentBusiness, hasPermission } = useAuth();

  const insights: AIAtelierInsight[] = useMemo(() => {
    return dressV2Storage.generateAIInsights(currentBusiness?.id);
  }, [currentBusiness?.id]);

  if (!hasPermission('dress.view_reports') && !hasPermission('view_reports')) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-rose-200 text-rose-700 font-bold font-['Cairo']">
        غير مصرح لك باستعراض رؤى الذكاء الاصطناعي للأتيليه (صلاحية dress.view_reports مطلوبة).
      </div>
    );
  }

  const hasInsufficientData = insights.some((i) => !i.isDataSufficient);

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight flex items-center gap-2">
            المساعد الذكي للأتيليه (AI Bridal Atelier Assistant)
            <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-50 text-[#582F8E] border border-purple-200 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              مبني على البيانات الواقعية 100%
            </span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            تحليلات تنبؤية لضغط البروفات، رصد مخاطر التعديلات الخياطية، وتوصيات تسعير وتنسيق الإكسسوارات
          </p>
        </div>

        {/* Advisory Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-[#64748B] border border-[#E2E8F0] rounded-xl text-xs font-bold">
          <Info className="w-4 h-4 text-[#582F8E]" />
          <span>الرؤى استرشادية والقرار النهائي لخبراء الكوتور</span>
        </div>
      </div>

      {/* Fallback Banner if Data is Insufficient */}
      {hasInsufficientData && (
        <div className="p-6 bg-amber-50 rounded-2xl border border-amber-200 text-amber-800 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>البيانات المتاحة غير كافية لتقديم تحليلات ذكية مؤكدة</span>
          </div>
          <p className="text-xs text-amber-700 leading-relaxed">
            يتطلب محرك الذكاء الاصطناعي تسجيل فساتين زفاف كافية وعقود إيجار ومواعيد بروفات لاستنتاج التوصيات بدقة.
          </p>
        </div>
      )}

      {/* Insights Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {insights.map((insight) => (
          <div
            key={insight.id}
            className="p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4 transition-all hover:border-purple-200"
          >
            {/* Header of Insight */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    insight.severity === 'high'
                      ? 'bg-rose-50 text-rose-600'
                      : insight.severity === 'medium'
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-purple-50 text-[#582F8E]'
                  }`}
                >
                  {insight.category === 'fitting_risk' ? (
                    <Scissors className="w-5 h-5" />
                  ) : insight.category === 'utilization' ? (
                    <TrendingUp className="w-5 h-5" />
                  ) : insight.category === 'accessory_cross_sell' ? (
                    <Layers className="w-5 h-5" />
                  ) : (
                    <Clock className="w-5 h-5" />
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#1E293B]">{insight.title}</h3>
                  <span className="text-[10px] text-[#64748B]">مستوى الثقة في التوصية: {insight.confidenceScore}%</span>
                </div>
              </div>

              {insight.severity && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    insight.severity === 'high'
                      ? 'bg-rose-100 text-rose-800'
                      : insight.severity === 'medium'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {insight.severity === 'high' ? 'أولوية عاجلة' : insight.severity === 'medium' ? 'تنبيه' : 'معلومة'}
                </span>
              )}
            </div>

            {/* 4-Step Grounded Framework */}
            <div className="space-y-2 text-xs">
              {/* 1. Actual Data */}
              <div className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                <span className="text-[10px] font-bold text-[#64748B] block">1. البيانات الفعلية (Actual Data):</span>
                <span className="font-semibold text-[#1E293B]">{insight.actualData}</span>
              </div>

              {/* 2. Calculated Metric */}
              <div className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                <span className="text-[10px] font-bold text-[#64748B] block">2. المؤشر المحسوب (Calculated Metric):</span>
                <span className="font-bold text-[#582F8E]">{insight.calculatedMetric}</span>
              </div>

              {/* 3. AI Interpretation */}
              <div className="p-2.5 bg-purple-50/50 rounded-xl border border-purple-100">
                <span className="text-[10px] font-bold text-[#582F8E] block">3. التحليل الذكي (AI Interpretation):</span>
                <span className="text-[#1E293B] leading-relaxed">{insight.interpretation}</span>
              </div>

              {/* 4. Actionable Recommendation */}
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                <span className="text-[10px] font-bold text-emerald-800 block flex items-center gap-1">
                  <Lightbulb className="w-3.5 h-3.5" />
                  4. التوصية العملية المقترحة (Actionable Recommendation):
                </span>
                <span className="text-emerald-900 font-bold leading-relaxed block mt-0.5">
                  {insight.actionableRecommendation}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
