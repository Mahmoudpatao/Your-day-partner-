import React, { useState, useMemo } from 'react';
import { Navigation, MapPin, Clock, CheckCircle2, AlertCircle, Calendar, Sparkles, User, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { makeupV2Storage } from '../services/makeupV2Storage';
import { DispatchWaybillV2, WeddingBeautyTimeline } from '../types/v2';
import { Button } from '../../../components/common/Button';

export const MakeupV2MobileOpsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || '';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const waybills = useMemo(() => makeupV2Storage.getWaybillsV2(businessId, branchId), [businessId, branchId]);
  const [selectedWaybill, setSelectedWaybill] = useState<DispatchWaybillV2 | null>(waybills[0] || null);

  // Reverse timeline calculation for the selected booking
  const timeline: WeddingBeautyTimeline = useMemo(() => {
    return makeupV2Storage.generateReverseBeautyTimeline({
      bookingId: selectedWaybill?.bookingId || 'bk_mu_2026_101',
      businessId,
      readyByTime: '17:00',
      brideName: 'سلمى الشناوي',
      leadArtistName: selectedWaybill?.leadArtistName || 'نور الهدى الشريف',
      includeHair: true,
      companionsCount: 2,
    });
  }, [selectedWaybill, businessId]);

  const [isLocating, setIsLocating] = useState(false);

  const performArrival = (waybillId: string, params: { coordinates?: { latitude: number; longitude: number }; verificationMethod: 'gps' | 'manual' }) => {
    try {
      const updated = makeupV2Storage.confirmVenueArrival(
        waybillId,
        params,
        currentUser?.id
      );
      setSelectedWaybill({ ...updated });
      const methodLabel = params.verificationMethod === 'gps' ? 'بإحداثيات GPS المباشرة' : 'يدوياً';
      alert(`تم تسجيل الوصول إلى موقع الحفل (${methodLabel}) بنجاح!`);
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء تسجيل الوصول');
    } finally {
      setIsLocating(false);
    }
  };

  const handleConfirmArrival = (waybillId: string, forceManual: boolean = false) => {
    if (!hasPermission('makeup.manage_dispatch')) {
      alert('ليس لديك صلاحية تأكيد الوصول الميداني (makeup.manage_dispatch).');
      return;
    }

    if (forceManual || typeof navigator === 'undefined' || !navigator.geolocation) {
      performArrival(waybillId, { verificationMethod: 'manual' });
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        performArrival(waybillId, {
          coordinates: {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          },
          verificationMethod: 'gps',
        });
      },
      (error) => {
        console.warn('Geolocation unavailable or permission denied:', error.message);
        performArrival(waybillId, { verificationMethod: 'manual' });
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const statusLabels: Record<DispatchWaybillV2['status'], { label: string; color: string }> = {
    draft: { label: 'مسودة', color: 'bg-slate-100 text-slate-700' },
    dispatched: { label: 'تم الانطلاق للموقع', color: 'bg-blue-100 text-blue-800' },
    en_route: { label: 'في الطريق', color: 'bg-amber-100 text-amber-800' },
    arrived: { label: 'وصل الموقع بنجاح', color: 'bg-emerald-100 text-emerald-800' },
    in_service: { label: 'جلسة التجميل جارية', color: 'bg-purple-100 text-[#582F8E]' },
    completed: { label: 'اكتملت بنجاح', color: 'bg-emerald-100 text-emerald-800' },
    delayed: { label: 'يوجد تأخير في الطريق', color: 'bg-red-100 text-red-800' },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-[#582F8E] rounded-xl">
            <Navigation className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">التشغيل الميداني والمواقع (Mobile & On-site Operations)</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              إدارة بوالص التحرك الميداني للفنادق والقاعات والجدول الزمني التنازلي لجهوزية العروس
            </p>
          </div>
        </div>

        {selectedWaybill && selectedWaybill.status !== 'arrived' && selectedWaybill.status !== 'completed' && (
          <div className="flex items-center gap-2">
            <Button
              onClick={() => handleConfirmArrival(selectedWaybill.id, false)}
              disabled={isLocating}
              className="bg-[#582F8E] hover:bg-[#4a267a] text-white flex items-center gap-2 text-xs"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isLocating ? 'جارٍ تحديد الموقع...' : 'وصول الموقع عبر GPS'}
            </Button>
            <Button
              onClick={() => handleConfirmArrival(selectedWaybill.id, true)}
              variant="outline"
              className="border-slate-300 text-slate-700 hover:bg-slate-50 text-xs"
            >
              تأكيد يدوي
            </Button>
          </div>
        )}
      </div>

      {/* Main Grid: Waybills List & Active Dispatch Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Waybills List */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-700 px-1">بوالص التحرك الميداني</h2>
          {waybills.length === 0 ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-400 text-sm">
              لا توجد بوالص تحرك ميداني مسجلة.
            </div>
          ) : (
            waybills.map((w) => {
              const isSelected = selectedWaybill?.id === w.id;
              const badge = statusLabels[w.status] || { label: w.status, color: 'bg-slate-100 text-slate-700' };

              return (
                <div
                  key={w.id}
                  onClick={() => setSelectedWaybill(w)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-purple-50/50 border-[#582F8E] ring-1 ring-[#582F8E]'
                      : 'bg-white border-slate-200 hover:border-purple-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#582F8E]">{w.id}</span>
                      <h3 className="font-bold text-slate-900 mt-1">{w.leadArtistName}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{w.venueAddress}</p>
                    </div>

                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      الانطلاق: {w.departureTime}
                    </span>
                    <span className="font-semibold text-slate-700">
                      رسوم الانتقال: {w.travelFee} {currency}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Dispatch Details & Reverse Beauty Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {selectedWaybill && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="font-mono text-xs font-bold text-[#582F8E]">بوليصة الانتقال {selectedWaybill.id}</span>
                  <h2 className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-red-500" />
                    {selectedWaybill.venueAddress}
                  </h2>
                </div>

                <div className="text-left text-xs text-slate-500">
                  <span>تاريخ الحدث: </span>
                  <span className="font-semibold text-slate-700">{selectedWaybill.weddingDate}</span>
                </div>
              </div>

              {/* Waybill Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">الخبيرة المسؤولة</span>
                  <span className="font-bold text-slate-800">{selectedWaybill.leadArtistName}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">زمن الطريق المقدر</span>
                  <span className="font-bold text-slate-800">{selectedWaybill.estimatedTravelMinutes} دقيقة</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">الحقائب المرافقة</span>
                  <span className="font-bold font-mono text-purple-700">{selectedWaybill.kitIds.join(', ')}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">تأكيد الوصول</span>
                  <span className="font-bold text-emerald-700">
                    {selectedWaybill.venueArrivalConfirmedAt
                      ? selectedWaybill.arrivalVerificationMethod === 'gps'
                        ? 'تم التحقق عبر GPS'
                        : 'تم التأكيد يدوياً'
                      : 'في الانتظار'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Reverse Wedding Beauty Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#582F8E]" />
                  الجدول الزمني التنازلي لإطلالة العروس (Reverse Beauty Timeline)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  حساب زمني عكسي يبدأ من موعد جهوزية العروس للزفة ({timeline.targetReadyByTime}) لتفادي أي تأخير
                </p>
              </div>

              <div className="p-2.5 bg-purple-50 text-[#582F8E] rounded-xl text-xs font-bold font-mono">
                بدء التجهيز: {timeline.calculatedStartTime}
              </div>
            </div>

            {/* Timeline Events Stepper */}
            <div className="relative space-y-4 before:absolute before:inset-0 before:right-4 before:h-full before:w-0.5 before:bg-purple-100">
              {timeline.events.map((ev, idx) => (
                <div key={ev.id} className="relative flex items-start gap-4 pr-1">
                  <div className="w-7 h-7 rounded-full bg-[#582F8E] text-white flex items-center justify-center text-xs font-bold shrink-0 z-10 shadow-xs">
                    {idx + 1}
                  </div>

                  <div className="flex-1 bg-slate-50 hover:bg-purple-50/30 transition-colors p-4 rounded-xl border border-slate-200">
                    <div className="flex items-start justify-between">
                      <h4 className="font-bold text-slate-900 text-sm">{ev.title}</h4>
                      <span className="font-mono text-xs font-bold text-[#582F8E] bg-white px-2 py-0.5 rounded border border-purple-100">
                        {ev.startTime} - {ev.endTime} ({ev.durationMinutes} د)
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500 mt-2">
                      <span>العروس: {ev.participantName}</span>
                      <span>الخبيرة: {ev.assignedArtistName}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
