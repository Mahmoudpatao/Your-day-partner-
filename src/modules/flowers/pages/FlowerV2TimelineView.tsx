import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerV2Storage } from '../services/flowerV2Storage';
import { ReverseFloralTimelineResult } from '../types/v2';
import {
  Clock,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers,
  MapPin,
  ArrowRight,
  User,
  Wrench,
  Truck,
  RotateCcw,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input } from '../../../components/common/FormInputs';

export const FlowerV2TimelineView: React.FC = () => {
  const { currentBusiness, currentBranchId } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  // Calculator params
  const [targetTime, setTargetTime] = useState('20:00');
  const [eventDate, setEventDate] = useState('2026-09-20');
  const [arrangementsCount, setArrangementsCount] = useState('24');
  const [setupHours, setSetupHours] = useState('3');
  const [travelMins, setTravelMins] = useState('45');

  const [timeline, setTimeline] = useState<ReverseFloralTimelineResult>(() =>
    flowerV2Storage.generateReverseTimeline({
      eventTargetReadyTime: '20:00',
      eventDate: '2026-09-20',
      totalArrangementsCount: 24,
      venueSetupHours: 3,
      travelMinutes: 45,
    })
  );

  const handleRecalculate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = flowerV2Storage.generateReverseTimeline({
      eventTargetReadyTime: targetTime,
      eventDate,
      totalArrangementsCount: parseInt(arrangementsCount, 10) || 20,
      venueSetupHours: parseFloat(setupHours) || 2.5,
      travelMinutes: parseInt(travelMins, 10) || 45,
    });
    setTimeline(res);
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-6 border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
              مخطط الجداول الزمنية العكسية V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">Reverse Timeline Engine لحفلات الزفاف</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">الجدول الزمني العكسي لتجهيز زهور الزفاف</h2>
          <p className="text-xs text-[#64748B]">
            حساب مواعيد انطلاق الورشة، التحميل المبرد، التركيب بالقاعة، والفحص النهائي رجوعاً من ساعة انطلاق الزفاف.
          </p>
        </div>
      </div>

      {/* Control Panel Card */}
      <form
        onSubmit={handleRecalculate}
        className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">ساعة جاهزية القاعة *</label>
          <Input
            type="time"
            value={targetTime}
            onChange={(e) => setTargetTime(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">تاريخ الحفل *</label>
          <Input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">إجمالي التنسيقات (قطعة)</label>
          <Input
            type="number"
            value={arrangementsCount}
            onChange={(e) => setArrangementsCount(e.target.value)}
            min="1"
            required
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">ساعات التركيب بالقاعة</label>
          <Input
            type="number"
            step="0.5"
            value={setupHours}
            onChange={(e) => setSetupHours(e.target.value)}
            min="1"
            required
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">زمن النقل والمواصلات (د)</label>
          <Input
            type="number"
            value={travelMins}
            onChange={(e) => setTravelMins(e.target.value)}
            min="15"
            required
          />
        </div>

        <Button type="submit" className="bg-[#582F8E] text-white text-xs h-10 w-full font-bold">
          إعادة حساب الجدول العكسي
        </Button>
      </form>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-[16px] border border-[#E2E8F0] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#64748B] block">موعد بدء الإنتاج بالورشة:</span>
            <span className="text-xl font-extrabold text-[#582F8E]">
              {timeline.earliestProductionStartTime} صباحاً
            </span>
          </div>
          <Clock className="w-8 h-8 text-[#582F8E]/20" />
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-[#E2E8F0] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#64748B] block">إجمالي زمن الإعداد واللوجستيات:</span>
            <span className="text-xl font-extrabold text-[#1E293B]">
              {Math.floor(timeline.totalLeadTimeMinutes / 60)} ساعة و {timeline.totalLeadTimeMinutes % 60} دقيقة
            </span>
          </div>
          <Layers className="w-8 h-8 text-indigo-500/20" />
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-[#E2E8F0] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#64748B] block">ساعة التسليم التام للقاعة:</span>
            <span className="text-xl font-extrabold text-emerald-600">
              {timeline.eventTargetReadyTime} مساءً
            </span>
          </div>
          <CheckCircle2 className="w-8 h-8 text-emerald-500/20" />
        </div>
      </div>

      {/* Timeline Steps Card */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-6 shadow-xs space-y-6">
        <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#582F8E]" />
          المسار الحرج للعمليات الميدانية (Critical Path Milestones)
        </h3>

        <div className="relative border-r-2 border-[#582F8E]/20 mr-4 space-y-8 pr-6">
          {timeline.steps.map((step, idx) => (
            <div key={step.stepId} className="relative">
              {/* Timeline dot */}
              <div className="absolute -right-[31px] top-1 w-4 h-4 rounded-full bg-[#582F8E] border-4 border-white shadow-xs" />

              <div className="bg-[#F8FAFC] rounded-[12px] p-4 border border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#1E293B]">{step.titleAr}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
                      {step.durationMinutes} دقيقة
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-[#64748B]" />
                      الفريق: <strong>{step.assignedTeam}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#64748B]" />
                      الموقع: <strong>{step.location}</strong>
                    </span>
                  </p>
                </div>

                <div className="text-left bg-white px-3 py-1.5 rounded-[10px] border border-[#E2E8F0] shadow-xs shrink-0">
                  <span className="text-[10px] text-[#64748B] block">الفترة الزمنية:</span>
                  <span className="text-xs font-extrabold text-[#582F8E]">
                    {step.calculatedStartTime} ← {step.calculatedEndTime}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
