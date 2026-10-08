import React, { useState, useMemo, useEffect } from 'react';
import { djStorage } from '../services/djStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { DJBookingModal } from '../components/DJBookingModal';
import { Button } from '../../../components/common/Button';
import { Booking } from '../../../types';
import {
  Calendar as CalendarIcon,
  ChevronRight,
  ChevronLeft,
  Clock,
  AlertCircle,
  CheckCircle,
  Users,
  ShieldCheck,
  Plus,
  MapPin,
  Music,
} from 'lucide-react';

export const DJAvailabilityView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDJId, setSelectedDJId] = useState<string>('all');
  const [selectedDayEvents, setSelectedDayEvents] = useState<string | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingModalDate, setBookingModalDate] = useState<string | undefined>();
  const [bookingModalDJId, setBookingModalDJId] = useState<string | undefined>();
  const [refreshKey, setRefreshKey] = useState(0);

  // Conflict Checker Tool state
  const [checkDJId, setCheckDJId] = useState('');
  const [checkDate, setCheckDate] = useState(new Date().toISOString().split('T')[0]);
  const [checkStartTime, setCheckStartTime] = useState('19:00');
  const [checkEndTime, setCheckEndTime] = useState('00:00');
  const [checkResult, setCheckResult] = useState<{ isAvailable?: boolean; conflictReason?: string } | null>(null);

  const reload = () => setRefreshKey((k) => k + 1);

  const djs = useMemo(() => {
    return djStorage.getDJs(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId, refreshKey]);

  useEffect(() => {
    if (djs.length > 0 && !checkDJId) {
      setCheckDJId(djs[0].id);
    }
  }, [djs, checkDJId]);

  const allBookings = useMemo(() => {
    return storage.getBookings(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId, refreshKey]);

  // Active DJ bookings
  const djBookings = useMemo(() => {
    return allBookings.filter((b) => !!b.djDetails && b.status !== 'cancelled');
  }, [allBookings]);

  // Calendar month dates generator
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const monthNamesAr = [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر',
  ];

  // Bookings grouped by YYYY-MM-DD
  const bookingsByDate = useMemo(() => {
    const map: Record<string, Booking[]> = {};
    djBookings.forEach((b) => {
      if (selectedDJId !== 'all' && b.djDetails?.djId !== selectedDJId) return;
      if (!map[b.eventDate]) map[b.eventDate] = [];
      map[b.eventDate].push(b);
    });
    return map;
  }, [djBookings, selectedDJId]);

  // Run conflict check tool
  const handleRunCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkDJId || !checkDate) return;
    const res = djStorage.checkDJAvailability(
      checkDJId,
      checkDate,
      checkStartTime,
      checkEndTime,
      60,
      45
    );
    setCheckResult(res);
  };

  const selectedDateEventsList = useMemo(() => {
    if (!selectedDayEvents) return [];
    return djBookings.filter((b) => b.eventDate === selectedDayEvents);
  }, [selectedDayEvents, djBookings]);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-[#582F8E]" />
            <span>جدول التوفر والتقويم ومنع التعارض (DJ Availability & Schedule)</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            فحص الجداول الزمنية، أوقات التجهيز، وحماية العقود من الحجز المزدوج (Double-Booking Prevention)
          </p>
        </div>

        {(hasPermission('dj.manage_bookings') || hasPermission('manage_bookings')) && (
          <Button
            variant="primary"
            onClick={() => {
              setBookingModalDate(undefined);
              setBookingModalDJId(selectedDJId !== 'all' ? selectedDJId : undefined);
              setIsBookingModalOpen(true);
            }}
            className="flex items-center gap-1.5 shadow-sm text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>حجز موعد جديد</span>
          </Button>
        )}
      </div>

      {/* Conflict Prevention Tool & DJ Filter */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Availability Conflict Checker Widget */}
        <div className="p-5 bg-gradient-to-br from-purple-50/70 via-white to-purple-50/40 rounded-[18px] border border-purple-200/80 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-[#582F8E] font-extrabold text-xs">
            <ShieldCheck className="w-4 h-4 text-[#582F8E]" />
            <span>فاحص التعارض المسبق (Conflict Prevention Engine)</span>
          </div>
          <p className="text-[11px] text-[#64748B]">
            تحقق فوري من إتاحة الفنان مع احتساب فترات التجهيز (60 دقيقة) والفك (45 دقيقة):
          </p>

          <form onSubmit={handleRunCheck} className="space-y-2.5 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-[#1E293B] mb-1">
                اختيار الدي جي / الفريق:
              </label>
              <select
                value={checkDJId}
                onChange={(e) => setCheckDJId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[8px] border border-[#E2E8F0] bg-white text-xs font-bold text-[#1E293B]"
              >
                {djs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.displayName || d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#1E293B] mb-1">
                تاريخ الحفل المطلوب:
              </label>
              <input
                type="date"
                value={checkDate}
                onChange={(e) => setCheckDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[8px] border border-[#E2E8F0] bg-white text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-[#64748B] mb-1">من الساعة:</label>
                <input
                  type="time"
                  value={checkStartTime}
                  onChange={(e) => setCheckStartTime(e.target.value)}
                  className="w-full h-9 px-2 rounded-[8px] border border-[#E2E8F0] bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[#64748B] mb-1">إلى الساعة:</label>
                <input
                  type="time"
                  value={checkEndTime}
                  onChange={(e) => setCheckEndTime(e.target.value)}
                  className="w-full h-9 px-2 rounded-[8px] border border-[#E2E8F0] bg-white text-xs"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" size="sm" className="w-full mt-2 font-bold text-xs">
              فحص التوفر الآمن
            </Button>
          </form>

          {/* Result Alert */}
          {checkResult && (
            <div
              className={`p-3 rounded-[12px] border text-xs leading-relaxed ${
                checkResult.isAvailable
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold mb-1">
                {checkResult.isAvailable ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>الفنان متاح بالكامل في هذا التوقيت!</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>تنبيه: تعارض مزدوج يمنع الحجز!</span>
                  </>
                )}
              </div>
              {!checkResult.isAvailable && (
                <p className="text-[11px] text-rose-800">{checkResult.conflictReason}</p>
              )}
            </div>
          )}
        </div>

        {/* Calendar Month & Details (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-[18px] border border-[#E2E8F0] shadow-xs p-5 space-y-4">
          {/* Calendar top controls */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={prevMonth}
                className="p-1.5 rounded-lg border border-[#E2E8F0] hover:bg-slate-100 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 text-[#475569] rtl:rotate-180" />
              </button>
              <h3 className="font-extrabold text-base text-[#1E293B] min-w-32 text-center">
                {monthNamesAr[month]} {year}
              </h3>
              <button
                onClick={nextMonth}
                className="p-1.5 rounded-lg border border-[#E2E8F0] hover:bg-slate-100 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 text-[#475569] rtl:rotate-180" />
              </button>
            </div>

            {/* Filter by DJ */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold text-[#64748B] shrink-0">عرض تقويم:</span>
              <select
                value={selectedDJId}
                onChange={(e) => setSelectedDJId(e.target.value)}
                className="h-9 px-2.5 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-[#1E293B] flex-1 sm:flex-none"
              >
                <option value="all">كافة طواقم وفناني الدي جي</option>
                {djs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.displayName || d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Calendar Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-[#64748B] p-2 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0]">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
              <span>متاح بالكامل</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#582F8E] inline-block" />
              <span>محجوز لحفل زفاف</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
              <span>هوامش تجهيز وفك (Buffers)</span>
            </span>
          </div>

          {/* Calendar Grid */}
          <div className="border border-[#E2E8F0] rounded-[14px] overflow-hidden">
            {/* Week days */}
            <div className="grid grid-cols-7 bg-[#F8FAFC] border-b border-[#E2E8F0] text-center text-xs font-bold text-[#64748B] py-2">
              <div>الأحد</div>
              <div>الإثنين</div>
              <div>الثلاثاء</div>
              <div>الأربعاء</div>
              <div>الخميس</div>
              <div className="text-[#582F8E]">الجمعة</div>
              <div>السبت</div>
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7">
              {Array.from({ length: firstDayIndex }).map((_, i) => (
                <div key={`empty-${i}`} className="h-20 bg-slate-50/50 border-b border-e border-[#E2E8F0]" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                const events = bookingsByDate[dStr] || [];
                const hasEvents = events.length > 0;
                const isSelected = selectedDayEvents === dStr;

                return (
                  <div
                    key={dStr}
                    onClick={() => setSelectedDayEvents(dStr)}
                    className={`h-20 p-1.5 border-b border-e border-[#E2E8F0] cursor-pointer transition-colors flex flex-col justify-between ${
                      isSelected
                        ? 'bg-purple-100/70 ring-2 ring-[#582F8E] z-10'
                        : hasEvents
                        ? 'bg-purple-50/40 hover:bg-purple-50'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold ${hasEvents ? 'text-[#582F8E]' : 'text-[#64748B]'}`}>
                        {dayNum}
                      </span>
                      {hasEvents && (
                        <span className="w-2 h-2 rounded-full bg-[#582F8E]" />
                      )}
                    </div>

                    {hasEvents && (
                      <div className="space-y-0.5">
                        {events.slice(0, 1).map((ev) => (
                          <div
                            key={ev.id}
                            className="bg-[#582F8E] text-white text-[9px] font-bold px-1 py-0.5 rounded truncate"
                          >
                            {ev.djDetails?.startTime} • {ev.djDetails?.djName}
                          </div>
                        ))}
                        {events.length > 1 && (
                          <span className="text-[9px] font-bold text-[#582F8E] block text-center">
                            +{events.length - 1} حفل آخر
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Day Schedule Details */}
      {selectedDayEvents && (
        <div className="p-5 bg-white rounded-[18px] border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#582F8E]" />
              <h3 className="font-extrabold text-sm text-[#1E293B]">
                جدول ارتباطات اليوم المختار: {selectedDayEvents}
              </h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBookingModalDate(selectedDayEvents);
                setBookingModalDJId(selectedDJId !== 'all' ? selectedDJId : undefined);
                setIsBookingModalOpen(true);
              }}
              className="text-xs font-bold text-[#582F8E] border-[#582F8E]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة حجز في هذا اليوم</span>
            </Button>
          </div>

          {selectedDateEventsList.length === 0 ? (
            <p className="text-xs text-center py-4 bg-[#F8FAFC] rounded-lg text-[#64748B]">
              هذا اليوم متاح بالكامل لكافة فناني الدي جي وطواقم هندسة الصوت.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {selectedDateEventsList.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-[#1E293B]">
                      {ev.djDetails?.djName}
                    </span>
                    <span className="text-[10px] font-bold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                      عقد [{ev.bookingNumber}]
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                    <div className="p-1.5 bg-white rounded border border-[#E2E8F0]">
                      <span className="text-[#64748B] block">بدء التجهيز</span>
                      <span className="font-bold text-[#582F8E]">{ev.djDetails?.setupStartTime || '17:30'}</span>
                    </div>
                    <div className="p-1.5 bg-white rounded border border-[#E2E8F0]">
                      <span className="text-[#64748B] block">العرض الفعلي</span>
                      <span className="font-bold text-emerald-700">
                        {ev.djDetails?.startTime} - {ev.djDetails?.endTime}
                      </span>
                    </div>
                    <div className="p-1.5 bg-white rounded border border-[#E2E8F0]">
                      <span className="text-[#64748B] block">انتهاء الفك</span>
                      <span className="font-bold text-[#64748B]">{ev.djDetails?.teardownEndTime || '02:00'}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#475569] flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>{ev.djDetails?.venueName} • باقة [{ev.djDetails?.packageName || 'مخصصة'}]</span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {isBookingModalOpen && (
        <DJBookingModal
          isOpen={isBookingModalOpen}
          onClose={() => setIsBookingModalOpen(false)}
          initialDate={bookingModalDate}
          initialDjId={bookingModalDJId}
          onSaved={reload}
        />
      )}
    </div>
  );
};
