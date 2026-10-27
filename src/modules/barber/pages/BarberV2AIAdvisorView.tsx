import React, { useState } from 'react';
import {
  Sparkles,
  Scissors,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Clock,
  Shirt,
  User,
  Info,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { barberV2Storage } from '../services/barberV2Storage';
import { BarberAIStyleRecommendation, FaceShape, HairType } from '../types/v2';
import { Button } from '../../../components/common/Button';
import { Select } from '../../../components/common/FormInputs';

export const BarberV2AIAdvisorView: React.FC = () => {
  const { currentBusiness } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';

  const [form, setForm] = useState<{
    faceShape: FaceShape;
    hairTexture: HairType;
    beardDensity: 'heavy' | 'medium' | 'patchy' | 'clean_shaven';
    suitType: string;
    weddingTheme: string;
  }>({
    faceShape: 'oval',
    hairTexture: 'wavy',
    beardDensity: 'medium',
    suitType: 'بدلة توكسيدو كلاسيكية بياقة شال ساتان',
    weddingTheme: 'زفاف فندقي ملكي كلاسيكي',
  });

  const [recommendation, setRecommendation] = useState<BarberAIStyleRecommendation>(() =>
    barberV2Storage.getAIStyleRecommendation(form)
  );

  const handleConsult = (e: React.FormEvent) => {
    e.preventDefault();
    const result = barberV2Storage.getAIStyleRecommendation(form);
    setRecommendation(result);
  };

  return (
    <div className="space-y-6 font-['Cairo'] text-[#1E293B]">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">المستشار الذكي لإطلالة العريس (Style AI Advisor V2)</h1>
            <p className="text-sm text-slate-500">
              محرك استشاري محلي مبني على قواعد هندسية لتناسق شكل الوجه، كثافة اللحية، نوع البدلة وموعد الزفاف
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs bg-[#582F8E]/5 border border-[#582F8E]/20 text-[#582F8E] px-3 py-1.5 rounded-xl font-bold">
          <Info className="w-4 h-4" />
          <span>محرك محلي موثوق 100% وقابل للتفسير الهندسي</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Parameters Card */}
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#1E293B] pb-2 border-b border-[#E2E8F0]">
            خصائص العريس والزفاف
          </h2>

          <form onSubmit={handleConsult} className="space-y-4">
            <Select
              label="شكل الوجه والفك"
              value={form.faceShape}
              onChange={(e) => setForm({ ...form, faceShape: e.target.value as any })}
              options={[
                { value: 'oval', label: 'وجه بيضاوي (نسب ذهبية متناسقة)' },
                { value: 'square', label: 'وجه مربع (فك عريض وزوايا حادة)' },
                { value: 'round', label: 'وجه دائري (خدود ممتلئة)' },
                { value: 'heart', label: 'وجه قلبي / مثلث (ذقن محدد وجبين عريض)' },
                { value: 'oblong', label: 'وجه مستطيل (استطالة طولية)' },
              ]}
            />

            <Select
              label="ملمس وطبيعة الشعر"
              value={form.hairTexture}
              onChange={(e) => setForm({ ...form, hairTexture: e.target.value as any })}
              options={[
                { value: 'wavy', label: 'مموج طبيعي (Wavy)' },
                { value: 'straight', label: 'مسترسل وناعم (Straight)' },
                { value: 'curly', label: 'كيرلي مجعد (Curly)' },
                { value: 'coily', label: 'شعر إفريقي كثيف (Coily)' },
                { value: 'thinning', label: 'شعر خفيف أو انحسار جانبي (Thinning)' },
              ]}
            />

            <Select
              label="كثافة اللحية والشارب"
              value={form.beardDensity}
              onChange={(e) => setForm({ ...form, beardDensity: e.target.value as any })}
              options={[
                { value: 'heavy', label: 'لحية كثيفة ومكتملة' },
                { value: 'medium', label: 'لحية متوسطة' },
                { value: 'patchy', label: 'لحية متباعدة أو خفيفة' },
                { value: 'clean_shaven', label: 'حلاقة نظيفة بالموس (بدون لحية)' },
              ]}
            />

            <Select
              label="تصميم بدلة الزفاف"
              value={form.suitType}
              onChange={(e) => setForm({ ...form, suitType: e.target.value })}
              options={[
                { value: 'بدلة توكسيدو كلاسيكية بياقة شال ساتان', label: 'توكسيدو كلاسيكي (Tuxedo) أسود بياقة شال' },
                { value: 'بدلة سهرة عصرية سليم فيت كحلي', label: 'بدلة عصرية سليم فيت كحلي ملكي' },
                { value: 'بدلة صيفية كتان خفيفة', label: 'بدلة أوت دوور خفيفة (Outdoor/Beach)' },
              ]}
            />

            <Select
              label="طابع ومكان الحفل"
              value={form.weddingTheme}
              onChange={(e) => setForm({ ...form, weddingTheme: e.target.value })}
              options={[
                { value: 'زفاف فندقي ملكي كلاسيكي', label: 'زفاف فندقي ملكي كلاسيكي' },
                { value: 'حفل أوت دوور في الهواء الطلق', label: 'حفل أوت دوور في الهواء الطلق' },
                { value: 'حفل عائلي أنيق ومختصر', label: 'حفل عائلي أنيق ومختصر' },
              ]}
            />

            <Button type="submit" className="w-full bg-[#582F8E] hover:bg-[#482575] text-white">
              تحديث الاستشارة الهندسية
            </Button>
          </form>
        </div>

        {/* Output Recommendation Card */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
                <Scissors className="w-5 h-5 text-[#582F8E]" />
                <span>التوصية الاستشارية المعتمدة لإطلالة العريس</span>
              </h2>
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold">
                توافق هندسي بنسبة 98%
              </span>
            </div>

            {/* Recommended Styles Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <span className="text-xs font-bold text-[#582F8E] block">قصة وتصفيف الشعر الموصى بها</span>
                <p className="font-bold text-[#1E293B] text-base">{recommendation.recommendedHairstyle}</p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <span className="text-xs font-bold text-[#582F8E] block">رسمة ونحت اللحية الموصى بها</span>
                <p className="font-bold text-[#1E293B] text-base">{recommendation.recommendedBeardStyle}</p>
              </div>
            </div>

            {/* Timeline & Prep Advice */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-[#E2E8F0] bg-white flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#582F8E] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-500 block">الموعد الأنسب لجلسة التجهيز المسبق</span>
                  <p className="font-bold text-sm text-[#1E293B] mt-0.5">
                    قبل الزفاف بـ {recommendation.prepScheduleDaysBefore} أيام (لتفادي تحسس البشرة والتهابها)
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#E2E8F0] bg-white flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#582F8E] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-slate-500 block">توقيت الحضور يوم الزفاف</span>
                  <p className="font-bold text-sm text-[#1E293B] mt-0.5">
                    {recommendation.dayOfTimelineRecommendation}
                  </p>
                </div>
              </div>
            </div>

            {/* Rationale & Explainability */}
            <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
              <h3 className="font-bold text-sm text-[#1E293B]">المبررات الهندسية والجمالية للاختيار:</h3>
              <ul className="space-y-2">
                {recommendation.rationale.map((rat, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{rat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Cautionary Notes */}
            {recommendation.cautionaryNotes.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>محاذير وتوجيهات خاصة لطاقم التصفيف:</span>
                </div>
                <ul className="list-disc list-inside ps-2 space-y-1">
                  {recommendation.cautionaryNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
