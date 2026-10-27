import React, { useState, useMemo } from 'react';
import { Sparkles, Users, PackageCheck, AlertTriangle, CheckCircle, ShieldCheck, HelpCircle, ArrowRight, Star } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { makeupV2Storage } from '../services/makeupV2Storage';
import { MakeupSpecialtyType, ArtistMatchingScore, GroundedAIInventoryAdvice } from '../types/v2';
import { Button } from '../../../components/common/Button';

export const MakeupV2AIAdvisorView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || '';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  // Smart Matching Test Inputs
  const [selectedSpecialties, setSelectedSpecialties] = useState<MakeupSpecialtyType[]>(['bridal_contour', 'airbrush']);
  const [matchDate, setMatchDate] = useState('2026-10-24');
  const [matchStart, setMatchStart] = useState('11:00');
  const [matchEnd, setMatchEnd] = useState('15:00');

  const artistMatches: ArtistMatchingScore[] = useMemo(() => {
    return makeupV2Storage.getSmartArtistMatches({
      businessId,
      branchId,
      requestedSpecialties: selectedSpecialties,
      eventDate: matchDate,
      startTime: matchStart,
      endTime: matchEnd,
    });
  }, [businessId, branchId, selectedSpecialties, matchDate, matchStart, matchEnd]);

  const inventoryAdvice: GroundedAIInventoryAdvice[] = useMemo(() => {
    return makeupV2Storage.getSmartInventoryAdvice(businessId);
  }, [businessId]);

  const toggleSpecialty = (sp: MakeupSpecialtyType) => {
    if (selectedSpecialties.includes(sp)) {
      setSelectedSpecialties(selectedSpecialties.filter((s) => s !== sp));
    } else {
      setSelectedSpecialties([...selectedSpecialties, sp]);
    }
  };

  const specialtyOptions: { id: MakeupSpecialtyType; label: string }[] = [
    { id: 'bridal_contour', label: 'كونتور عروس ملكي (Bridal Contour)' },
    { id: 'airbrush', label: 'مكياج هوائي معتمد (Airbrush)' },
    { id: 'natural_glam', label: 'سوفت جلام أوروبي (Natural Glam)' },
    { id: 'bold_glam', label: 'مكياج سموكي وفخم (Bold Glam)' },
    { id: 'hair_waves', label: 'ريترو ويفي (Hollywood Waves)' },
    { id: 'veil_classic', label: 'لف الطرحة الكلاسيكي والتاج' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-[#582F8E] rounded-xl">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">المستشار الذكي للتجميل والمخزون (Grounded Beauty Advisor)</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              توصيات ذكية مبنية بالكامل على مؤشرات وبيانات واقعية محددة مع إظهار أسباب الترشيح والاستبعاد
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          نظام محكم (Traceable & Grounded)
        </span>
      </div>

      {/* Domain 1: Smart Artist Assignment Engine */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#582F8E]" />
            محرك الترشيح الذكي للخبيرات (Smart Artist Assignment)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            يقوم النظام بحساب التوافق عبر 5 معايير حتمية: المهارات (30%)، التوفر الزمني (25%)، القرب الجغرافي (20%)، موازنة عبء العمل (15%)، وتقييم الجودة (10%).
          </p>
        </div>

        {/* Filters */}
        <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
          <span className="font-bold text-slate-700 block">حدد المهارات والتوقيت المطلوب لحفل الزفاف:</span>
          
          <div className="flex flex-wrap gap-2">
            {specialtyOptions.map((sp) => {
              const active = selectedSpecialties.includes(sp.id);
              return (
                <button
                  key={sp.id}
                  onClick={() => toggleSpecialty(sp.id)}
                  className={`px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                    active
                      ? 'bg-[#582F8E] text-white border-[#582F8E]'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-purple-300'
                  }`}
                >
                  {sp.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-slate-500 mb-1">تاريخ المناسبة</label>
              <input
                type="date"
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">وقت البدء</label>
              <input
                type="time"
                value={matchStart}
                onChange={(e) => setMatchStart(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">وقت الانتهاء</label>
              <input
                type="time"
                value={matchEnd}
                onChange={(e) => setMatchEnd(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Match Results */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-800">نتائج التقييم الحتمي للخبيرات:</h3>

          {artistMatches.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">لا توجد خبيرات مسجلات بهذا النشاط.</p>
          ) : (
            <div className="space-y-3">
              {artistMatches.map((m) => (
                <div
                  key={m.artistId}
                  className={`p-4 rounded-xl border text-xs space-y-2 transition-all ${
                    m.isRecommended
                      ? 'bg-purple-50/40 border-purple-200'
                      : 'bg-slate-50/60 border-slate-200 opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{m.artistName}</span>
                      {m.isRecommended && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          موصى بها بشدة
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">درجة التوافق:</span>
                      <span className="text-base font-bold text-[#582F8E]">{m.overallScore}%</span>
                    </div>
                  </div>

                  {/* Transparent Reasoning */}
                  <div className="space-y-1 pt-1">
                    <div className="flex flex-wrap gap-2">
                      {m.transparentReasoning.map((r, idx) => (
                        <span key={idx} className="text-[11px] text-emerald-700 bg-emerald-50/80 px-2 py-0.5 rounded flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          {r}
                        </span>
                      ))}
                    </div>

                    {m.exclusionReasons && m.exclusionReasons.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {m.exclusionReasons.map((ex, idx) => (
                          <span key={idx} className="text-[11px] text-red-700 bg-red-50/80 px-2 py-0.5 rounded flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-red-600" />
                            {ex}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Domain 2: Smart Inventory & Replenishment Advisor */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-[#582F8E]" />
            مستشار توريد ونواقص المستودع (Smart Replenishment Advisor)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            متابعة استباقية للمستحضرات التي اقتربت من حد الأمان أو تشغيلات تنتهي صلاحيتها قريباً
          </p>
        </div>

        {inventoryAdvice.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 rounded-xl">
            كافة مستحضرات التجميل متوفرة بأرصدة أمان كافية وصلاحيات سارية.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {inventoryAdvice.map((adv) => (
              <div
                key={adv.inventoryItemId + adv.adviceType}
                className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 text-xs space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-bold text-slate-900 text-sm block">{adv.itemName}</span>
                    <span className="text-[10px] text-amber-800 font-semibold uppercase">
                      {adv.adviceType === 'reorder_needed' ? 'تنبيه: انخفاض الرصيد عن حد الأمان' : 'تنبيه: اقتراب انتهاء الصلاحية'}
                    </span>
                  </div>

                  <span className="text-xs font-bold font-mono text-red-600 bg-white px-2 py-0.5 rounded border border-amber-200">
                    الرصيد: {adv.currentStock}
                  </span>
                </div>

                <div className="p-2.5 bg-white rounded-lg border border-amber-100 text-[11px] text-slate-600 space-y-1">
                  <p>
                    <span className="font-semibold text-slate-800">المؤشر القابل للتتبع (Traceable Metric): </span>
                    {adv.traceableMetric.category} ({adv.traceableMetric.keyMetricValue})
                  </p>
                  <p className="text-slate-500">{adv.traceableMetric.reasoning}</p>
                </div>

                {adv.suggestedReorderQuantity > 0 && (
                  <div className="flex justify-between items-center pt-1 text-slate-700">
                    <span>الكمية المقترحة للتوريد: </span>
                    <span className="font-bold text-[#582F8E]">{adv.suggestedReorderQuantity} وحدات إضافية</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
