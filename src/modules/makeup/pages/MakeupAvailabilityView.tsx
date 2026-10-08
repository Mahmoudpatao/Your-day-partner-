import React, { useState, useMemo } from 'react';
import { Calendar as CalendarIcon, Clock, Users, Sparkles, AlertCircle, CheckCircle, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { makeupStorage } from '../services/makeupStorage';
import { Booking } from '../../../types';
import { MakeupBookingModal } from '../components/MakeupBookingModal';
import { MakeupBookingDetailsDrawer } from '../components/MakeupBookingDetailsDrawer';
import { Button } from '../../../components/common/Button';

export const MakeupAvailabilityView: React.FC = () => {
  const { currentBusiness, currentBranchId, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_makeup_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [selectedArtistId, setSelectedArtistId] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Live Conflict Test Box
  const [testArtistId, setTestArtistId] = useState('');
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0]);
  const [testStart, setTestStart] = useState('11:00');
  const [testEnd, setTestEnd] = useState('15:00');
  const [testBeforeBuffer, setTestBeforeBuffer] = useState('45');
  const [testAfterBuffer, setTestAfterBuffer] = useState('45');

  const artists = useMemo(() => makeupStorage.getArtists(businessId, branchId), [businessId, branchId]);

  const allBookings = useMemo(() => {
    return storage.getBookings(businessId, branchId).filter(
      (b) => !!b.makeupDetails && b.status !== 'cancelled'
    );
  }, [businessId, branchId]);

  // Bookings on selected date
  const dateBookings = useMemo(() => {
    return allBookings.filter((b) => {
      const matchDate = b.eventDate === selectedDate;
      const matchArtist = selectedArtistId === 'all' || b.makeupDetails?.artistId === selectedArtistId;
      return matchDate && matchArtist;
    });
  }, [allBookings, selectedDate, selectedArtistId]);

  // Conflict Simulator Result
  const testResult = useMemo(() => {
    if (!testArtistId) return null;
    return makeupStorage.checkArtistAvailability(
      testArtistId,
      testDate,
      testStart,
      testEnd,
      parseInt(testBeforeBuffer) || 30,
      parseInt(testAfterBuffer) || 30,
      undefined,
      businessId
    );
  }, [testArtistId, testDate, testStart, testEnd, testBeforeBuffer, testAfterBuffer, businessId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#582F8E]" />
            <span>محرك التوفر والتقويم الزمني (Availability & Buffer Engine)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            جدول مواعيد العرائس، محاكي منع التعارض المزدوج، وفترات التعقيم والتجهيز بين كل جلسة وأخرى.
          </p>
        </div>

        {hasPermission('makeup.manage_bookings') && (
          <Button
            variant="primary"
            onClick={() => setBookingModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            حجز جلسة جديدة
          </Button>
        )}
      </div>

      {/* Main Grid: Schedule vs Conflict Checker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Daily Schedule Inspector */}
        <div className="lg:col-span-2 space-y-4">
          {/* Controls Bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-purple-600" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E] font-bold"
              />
            </div>

            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-400" />
              <select
                value={selectedArtistId}
                onChange={(e) => setSelectedArtistId(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
              >
                <option value="all">كافة خبيرات التجميل</option>
                {artists.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.roleTitle})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bookings on this date */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                مواعيد يوم ({selectedDate})
              </h3>
              <span className="text-xs text-purple-700 font-bold bg-purple-50 px-2.5 py-0.5 rounded-full">
                {dateBookings.length} جلسات مجدولة
              </span>
            </div>

            {dateBookings.length === 0 ? (
              <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
                لا توجد جلسات تجميل مسجلة في هذا اليوم. المواعيد متاحة بالكامل للجدولة!
              </div>
            ) : (
              <div className="space-y-3">
                {dateBookings.map((b) => {
                  const cust = storage.getCustomerById(b.customerId);
                  const d = b.makeupDetails;
                  return (
                    <div
                      key={b.id}
                      onClick={() => setSelectedBooking(b)}
                      className="p-4 rounded-xl border border-slate-200 hover:border-purple-300 hover:bg-purple-50/20 transition-all cursor-pointer space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">
                            العروس: {cust?.brideName || cust?.name}
                          </span>
                          <span className="text-[11px] font-mono text-[#582F8E] bg-purple-50 px-1.5 py-0.5 rounded">
                            {b.bookingNumber}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-emerald-700 font-mono">
                          {b.startTime} - {b.endTime}
                        </span>
                      </div>

                      {/* Buffers Visualization Bar */}
                      <div className="p-2 bg-slate-50 rounded-lg text-[11px] flex items-center justify-between text-slate-600">
                        <span className="text-purple-700 font-medium">
                          تجهيز وتعقيم: {d?.preparationStartTime} (+{d?.bufferMinutesBefore} د)
                        </span>
                        <span className="font-bold text-[#582F8E]">
                          الخبيرة: {d?.artistName}
                        </span>
                        <span className="text-purple-700 font-medium">
                          تطهير: {d?.postSessionEndTime} (+{d?.bufferMinutesAfter} د)
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                        <span>الباقة: {d?.packageName}</span>
                        <span>
                          المكان: {d?.locationType === 'studio' ? 'الصالون' : 'خدمة خارجية'}
                        </span>
                        {d?.readyByTime && (
                          <span className="text-emerald-700 font-bold">
                            الجهوزية: {d.readyByTime}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Slot Conflict Simulator */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#582F8E] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">محاكي فحص التوفر والتعارض</h3>
              <p className="text-[11px] text-slate-400">فحص فوري لأي موعد وخبير قبل إبرام العقد</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-600 block mb-1">اختيار الخبيرة للفحص *</label>
              <select
                value={testArtistId}
                onChange={(e) => setTestArtistId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
              >
                <option value="">-- اختر خبيرة التجميل --</option>
                {artists.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.roleTitle})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-600 block mb-1">تاريخ الجلسة</label>
              <input
                type="date"
                value={testDate}
                onChange={(e) => setTestDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-slate-600 block mb-1">وقت البدء</label>
                <input
                  type="time"
                  value={testStart}
                  onChange={(e) => setTestStart(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600 block mb-1">وقت الانتهاء</label>
                <input
                  type="time"
                  value={testEnd}
                  onChange={(e) => setTestEnd(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-slate-600 block mb-1">فترة عازلة قبل (د)</label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={testBeforeBuffer}
                  onChange={(e) => setTestBeforeBuffer(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600 block mb-1">فترة عازلة بعد (د)</label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={testAfterBuffer}
                  onChange={(e) => setTestAfterBuffer(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            {/* Test Result Indicator */}
            {testResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                  testResult.isAvailable
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  {testResult.isAvailable ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span>الموعد متاح وجاهز للجدولة بالكامل!</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                      <span>تم رصد تعارض زمني مزدوج:</span>
                    </>
                  )}
                </div>
                {!testResult.isAvailable && (
                  <p className="text-[11px] leading-relaxed pt-1">{testResult.conflictReason}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <MakeupBookingModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        onSuccess={() => setBookingModalOpen(false)}
      />

      {/* Booking Details Drawer */}
      <MakeupBookingDetailsDrawer
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
      />
    </div>
  );
};
