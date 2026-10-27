import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  User,
  Ruler,
  AlertTriangle,
  TrendingUp,
  Tag,
  ShieldCheck,
  ChevronLeft,
  ArrowRight,
  Info,
  CheckCircle,
  Package,
} from 'lucide-react';
import { Select } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { suitV2Storage } from '../services/suitV2Storage';
import { SuitAIInsight } from '../types/v2';

export const SuitV2AIStylistView: React.FC = () => {
  const { currentBusiness, currentProvider, currency } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');

  const branches = storage.getBranches(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);

  // Operational Inventory Insights
  const inventoryInsights: SuitAIInsight[] = useMemo(() => {
    return suitV2Storage.getSmartInventoryRecommendations(
      currentBusiness?.id || '',
      selectedBranch === 'all' ? undefined : selectedBranch
    );
  }, [currentBusiness?.id, selectedBranch]);

  // Selected Customer Measurement Profile & Drop Ratio
  const customerProfile = useMemo(() => {
    if (!selectedCustomerId) return null;
    return suitV2Storage.getMeasurementProfileByCustomerId(selectedCustomerId);
  }, [selectedCustomerId]);

  // Customer-Specific Stylist Insights
  const stylistInsights: SuitAIInsight[] = useMemo(() => {
    return suitV2Storage.getAIGroomStylistInsights(
      currentBusiness?.id || '',
      selectedCustomerId || undefined,
      selectedBranch === 'all' ? undefined : selectedBranch
    );
  }, [currentBusiness?.id, selectedCustomerId, selectedBranch]);

  return (
    <div className="space-y-6 font-['Cairo'] pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#582F8E]/10 text-[#582F8E] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Grounded AI Stylist & Inventory Advisor
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              مؤشرات قطعية موثقة 100%
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800">المستشار الذكي لأناقة العريس وإدارة المخزون</h1>
          <p className="text-sm text-slate-500 mt-1">
            توصيات تفصيلية مبنية حصرياً على نسب الهبوط (Drop Ratios) وسجلات التشغيل الفعلية مع حماية ضد التخمين العشوائي
          </p>
        </div>

        <div className="w-48">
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
      </div>

      {/* Section 1: Customer Personal Stylist Advisor */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <User className="w-5 h-5 text-[#582F8E]" />
              مستشار قصة وتفصيل العريس (Groom Fit & Style Advisor)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              اختر العريس لتحليل قياسات الجسم ونسبة الهبوط وتوصية القصة الأنسب ليوم الزفاف
            </p>
          </div>

          <div className="w-64">
            <Select
              label=""
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              options={[
                { value: '', label: '-- اختر العريس للتحليل --' },
                ...customers.map((c) => ({ value: c.id, label: `${c.name} (${c.phone})` })),
              ]}
            />
          </div>
        </div>

        {selectedCustomerId && customerProfile ? (
          <div className="space-y-4">
            {/* Customer Profile Banner */}
            <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#582F8E] text-white flex items-center justify-center font-bold">
                  {customerProfile.customerName.slice(0, 1)}
                </div>
                <div>
                  <div className="font-bold text-slate-800 text-sm">{customerProfile.customerName}</div>
                  <div className="text-xs text-slate-500">
                    الطول: {customerProfile.currentMeasurements.height || '-'} سم | الوزن:{' '}
                    {customerProfile.currentMeasurements.weight || '-'} كجم
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <div className="bg-white px-3 py-1.5 rounded-lg border border-purple-200">
                  <span className="text-slate-400 ml-1">محيط الصدر:</span>
                  <span className="font-bold text-slate-800">{customerProfile.currentMeasurements.chest} سم</span>
                </div>
                <div className="bg-white px-3 py-1.5 rounded-lg border border-purple-200">
                  <span className="text-slate-400 ml-1">محيط الخصر:</span>
                  <span className="font-bold text-slate-800">{customerProfile.currentMeasurements.waist} سم</span>
                </div>
                <div className="bg-[#582F8E] text-white px-3 py-1.5 rounded-lg font-bold">
                  {customerProfile.dropClassification === 'drop_8'
                    ? 'Drop 8 (رياضي متناسق)'
                    : customerProfile.dropClassification === 'drop_6'
                    ? 'Drop 6 (كلاسيكي قياسي)'
                    : 'Drop 7 (سليم متوازن)'}
                </div>
              </div>
            </div>

            {/* Stylist Insights Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stylistInsights.map((insight) => (
                <div
                  key={insight.id}
                  className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm space-y-3 relative hover:border-[#582F8E]/40 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="p-2 rounded-lg bg-purple-50 text-[#582F8E]">
                        <Ruler className="w-4 h-4" />
                      </span>
                      <h3 className="font-bold text-slate-800 text-sm">{insight.title}</h3>
                    </div>
                    {insight.metricBadge && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#582F8E]/10 text-[#582F8E]">
                        {insight.metricBadge}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{insight.description}</p>

                  {/* Grounded Metric Footer */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1 font-mono">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      المعيار: {insight.traceableMetric.category} = {insight.traceableMetric.keyMetricValue} (الحد:{' '}
                      {insight.traceableMetric.thresholdApplied})
                    </span>
                    {insight.actionLabel && (
                      <span className="font-bold text-[#582F8E] cursor-pointer hover:underline flex items-center gap-0.5">
                        {insight.actionLabel}
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : selectedCustomerId ? (
          <div className="p-6 rounded-xl bg-amber-50/60 border border-amber-200 text-amber-900 flex items-center gap-3 text-xs">
            <Info className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div>
              <div className="font-bold text-sm mb-0.5">لا يوجد بروفايل قياسات مسجل لهذا العريس</div>
              <div>يرجى التوجه لشاشة ورشة الترزي والمقاسات لتسجيل قياسات العريس والبدء في تلقي التوصيات الذكية.</div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
            يرجى اختيار أحد العرسان من القائمة المنسدلة أعلاه لعرض تحليل القياسات والتوصيات المخصصة
          </div>
        )}
      </div>

      {/* Section 2: Smart Inventory & Operations Advisor */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#582F8E]" />
            مستشار قرارات أسطول البدلات والمخزون (Smart Inventory Advisor)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تنبيهات استباقية مبنية على دورات الإهلاك ومعدلات الطلب الفعلية لكل مقاس وموديل
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {inventoryInsights.map((ins) => (
            <div
              key={ins.id}
              className={`p-5 rounded-xl border space-y-3 relative transition ${
                ins.type === 'wear_alert'
                  ? 'bg-amber-50/40 border-amber-200'
                  : ins.type === 'inventory_demand'
                  ? 'bg-purple-50/40 border-purple-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`p-2 rounded-lg ${
                      ins.type === 'wear_alert'
                        ? 'bg-amber-100 text-amber-800'
                        : ins.type === 'inventory_demand'
                        ? 'bg-[#582F8E]/10 text-[#582F8E]'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ins.type === 'wear_alert' ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : ins.type === 'inventory_demand' ? (
                      <Package className="w-4 h-4" />
                    ) : (
                      <TrendingUp className="w-4 h-4" />
                    )}
                  </span>
                  <h3 className="font-bold text-slate-800 text-xs">{ins.title}</h3>
                </div>
                {ins.metricBadge && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                    {ins.metricBadge}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{ins.description}</p>

              {/* Traceable metric */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-mono">
                  المؤشر: {ins.traceableMetric.category} ({ins.traceableMetric.keyMetricValue})
                </span>
                {ins.actionLabel && (
                  <span className="font-bold text-[#582F8E] cursor-pointer hover:underline flex items-center gap-0.5">
                    {ins.actionLabel}
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
