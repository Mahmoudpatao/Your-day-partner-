import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerV2Storage } from '../services/flowerV2Storage';
import { GroundedFloralRecommendation, FloralDailyOpsRadarSummary } from '../types/v2';
import {
  Sparkles,
  AlertTriangle,
  Clock,
  Calendar,
  Layers,
  TrendingUp,
  Package,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

interface FlowerV2AIAdvisorViewProps {
  onNavigate?: (view: string) => void;
}

export const FlowerV2AIAdvisorView: React.FC<FlowerV2AIAdvisorViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [activeCategory, setActiveCategory] = useState<string>('all');

  const radar: FloralDailyOpsRadarSummary = flowerV2Storage.getFloralSmartOperationsRadar(
    businessId,
    currentBranchId
  );
  const recommendations: GroundedFloralRecommendation[] = flowerV2Storage.getGroundedAIRecommendations(
    businessId,
    currentBranchId
  );

  const filteredRecs =
    activeCategory === 'all'
      ? recommendations
      : recommendations.filter((r) => r.category === activeCategory);

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-6 border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
              المستشار الذكي ورادار العمليات الميدانية V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">توصيات مستندة لبيانات فعلية Traceable Grounded AI</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">المستشار الذكي لاستوديو الزهور (Floral AI Advisor)</h2>
          <p className="text-xs text-[#64748B]">
            رصد المخاطر التشغيلية، التنبؤ بضغوط توريد الزهور، استشراف هوامش الأرباح، ورادار العمليات اليومية الحرجة.
          </p>
        </div>
      </div>

      {/* Operations Radar Section */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[10px] bg-[#F3EAFA] text-[#582F8E] flex items-center justify-center font-bold">
              ⚡
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#1E293B]">رادار العمليات التشغيلية (Operations Radar)</h3>
              <p className="text-xs text-[#64748B]">تنبيهات فورية ومباشرة من واقع الحجوزات والمخزون</p>
            </div>
          </div>

          <span className="text-xs font-bold bg-[#F3EAFA] text-[#582F8E] px-3 py-1 rounded-full">
            {radar.totalActionItemsCount} إجراء مطلوب
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Critical Alerts */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-700">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>حرجة وعاجلة ({radar.criticalAlerts.length})</span>
            </div>
            {radar.criticalAlerts.length === 0 ? (
              <div className="p-4 bg-emerald-50 rounded-[12px] border border-emerald-100 text-xs text-emerald-800 text-center">
                ✓ لا توجد مخاطر حرجة اليوم
              </div>
            ) : (
              radar.criticalAlerts.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-rose-50/60 rounded-[12px] border border-rose-200 text-xs space-y-2"
                >
                  <span className="font-extrabold text-rose-900 block">{item.title}</span>
                  <p className="text-[11px] text-rose-800 leading-relaxed">{item.description}</p>
                  {onNavigate && (
                    <button
                      onClick={() => onNavigate(item.actionView)}
                      className="text-[10px] font-bold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {item.actionLabel} ←
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Today Operations */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-700">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>عمليات اليوم ({radar.todayOperations.length})</span>
            </div>
            {radar.todayOperations.length === 0 ? (
              <div className="p-4 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] text-xs text-[#64748B] text-center">
                لا توجد شحنات زهور مجدولة لليوم
              </div>
            ) : (
              radar.todayOperations.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-indigo-50/60 rounded-[12px] border border-indigo-200 text-xs space-y-2"
                >
                  <span className="font-extrabold text-indigo-900 block">{item.title}</span>
                  <p className="text-[11px] text-indigo-800 leading-relaxed">{item.description}</p>
                  {onNavigate && (
                    <button
                      onClick={() => onNavigate(item.actionView)}
                      className="text-[10px] font-bold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {item.actionLabel} ←
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Upcoming Operations */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>الأسبوع القادم ({radar.upcomingOperations.length})</span>
            </div>
            {radar.upcomingOperations.length === 0 ? (
              <div className="p-4 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] text-xs text-[#64748B] text-center">
                لا توجد حفلات قادمة هذا الأسبوع
              </div>
            ) : (
              radar.upcomingOperations.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-emerald-50/60 rounded-[12px] border border-emerald-200 text-xs space-y-2"
                >
                  <span className="font-extrabold text-emerald-900 block">{item.title}</span>
                  <p className="text-[11px] text-emerald-800 leading-relaxed">{item.description}</p>
                  {onNavigate && (
                    <button
                      onClick={() => onNavigate(item.actionView)}
                      className="text-[10px] font-bold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {item.actionLabel} ←
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* AI Recommendations Category Filter */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
        {[
          { key: 'all', label: 'كافة التوصيات' },
          { key: 'inventory', label: 'المخزون والنضارة' },
          { key: 'profitability', label: 'الربحية وهوامش المساهمة' },
          { key: 'design', label: 'التصاميم واللوحات اللونية' },
          { key: 'production', label: 'طاقة الورشة' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveCategory(key)}
            className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all cursor-pointer ${
              activeCategory === key
                ? 'bg-[#582F8E] text-white shadow-xs'
                : 'text-[#64748B] hover:bg-[#F8FAFC]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* AI Recommendations Cards */}
      <div className="space-y-4">
        {filteredRecs.map((rec, idx) => (
          <div
            key={idx}
            className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-3 hover:border-[#582F8E]/40 transition-all"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    rec.urgency === 'critical'
                      ? 'bg-rose-50 text-rose-700'
                      : rec.urgency === 'warning'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-[#F3EAFA] text-[#582F8E]'
                  }`}
                >
                  {rec.category.toUpperCase()}
                </span>
                <h3 className="text-sm font-extrabold text-[#1E293B]">{rec.titleAr}</h3>
              </div>

              <span className="text-[11px] font-semibold text-[#64748B]">
                دقة التوصية: <strong>{Math.round(rec.confidenceScore * 100)}%</strong>
              </span>
            </div>

            <p className="text-xs text-[#475569] leading-relaxed">{rec.summary}</p>

            <div className="p-2.5 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] text-[11px] flex flex-col md:flex-row md:items-center justify-between gap-2">
              <span className="text-[#64748B]">
                المعيار الرقمي الموثق (Traceable Metric):{' '}
                <strong className="text-[#1E293B] font-mono">{rec.traceableMetric}</strong>
              </span>

              <span className="font-bold text-[#582F8E]">الإجراء المقترح: {rec.suggestedAction}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
