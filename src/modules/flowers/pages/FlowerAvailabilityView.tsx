import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { flowerStorage } from '../services/flowerStorage';
import { FlowerBookingModal } from '../components/FlowerBookingModal';
import { FlowerBookingDetailsDrawer } from '../components/FlowerBookingDetailsDrawer';
import { Booking } from '../../../types';
import {
  Calendar as CalendarIcon,
  Clock,
  Truck,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Filter,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { StatusBadge } from '../../../components/common/StatusBadge';

export const FlowerAvailabilityView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Availability Checker form
  const [checkStartTime, setCheckStartTime] = useState('14:00');
  const [checkEndTime, setCheckEndTime] = useState('18:00');
  const [checkResult, setCheckResult] = useState<{ isAvailable: boolean; conflictReason?: string } | null>(null);

  const bookings = storage
    .getBookings(businessId, currentBranchId)
    .filter((b) => !!b.flowerDetails && b.status !== 'cancelled');

  const selectedDayBookings = bookings.filter((b) => b.eventDate === selectedDate);
  const employees = storage.getEmployees(businessId);

  const handleRunAvailabilityCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const res = flowerStorage.checkFlowerAvailability(
      selectedDate,
      checkStartTime,
      checkEndTime,
      30,
      30,
      undefined,
      businessId
    );
    setCheckResult(res);
  };

  const changeDateByDays = (delta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + delta);
    setSelectedDate(d.toISOString().split('T')[0]);
    setCheckResult(null);
  };

  return (
    <div className="space-y-5 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">
            جدول التجهيز والتوفر ومواعيد التركيب الميداني
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تنسيق فترات تجهيز الورشة، شاحنات التوصيل المبرد، وفترات عمل فرق التركيب بالقاعات دون تعارض.
          </p>
        </div>

        {hasPermission('flower.manage_availability') && (
          <Button
            variant="primary"
            className="flex items-center gap-1.5 self-start sm:self-auto"
            onClick={() => setBookingModalOpen(true)}
          >
            <Plus className="w-4 h-4" />
            حجز في هذا اليوم
          </Button>
        )}
      </div>

      {/* Date Navigation & Availability Test Box */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Date Selector */}
        <div className="lg:col-span-2 bg-white p-4 rounded-[16px] border border-slate-200/80 shadow-xs flex items-center justify-between">
          <button
            onClick={() => changeDateByDays(1)}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors text-slate-600 flex items-center gap-1 text-xs font-semibold cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            اليوم التالي
          </button>

          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-[#582F8E]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setCheckResult(null);
              }}
              className="text-xs font-bold text-slate-800 border border-slate-200 rounded-xl px-3 py-1.5 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
            />
          </div>

          <button
            onClick={() => changeDateByDays(-1)}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors text-slate-600 flex items-center gap-1 text-xs font-semibold cursor-pointer"
          >
            اليوم السابق
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Live Conflict Checker */}
        <div className="bg-white p-4 rounded-[16px] border border-slate-200/80 shadow-xs space-y-2.5">
          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#582F8E]" />
            <span>فحص توفر موعد جديد</span>
          </h4>

          <form onSubmit={handleRunAvailabilityCheck} className="flex items-center gap-2">
            <input
              type="time"
              value={checkStartTime}
              onChange={(e) => setCheckStartTime(e.target.value)}
              className="text-xs p-1.5 border border-slate-200 rounded-lg bg-slate-50 w-24"
            />
            <span className="text-xs text-slate-400">إلى</span>
            <input
              type="time"
              value={checkEndTime}
              onChange={(e) => setCheckEndTime(e.target.value)}
              className="text-xs p-1.5 border border-slate-200 rounded-lg bg-slate-50 w-24"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-[#582F8E] text-white rounded-lg text-xs font-bold hover:bg-[#43236e] transition-colors cursor-pointer"
            >
              فحص
            </button>
          </form>

          {checkResult && (
            <div
              className={`p-2 rounded-lg text-[11px] font-bold flex items-center gap-1.5 ${
                checkResult.isAvailable
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {checkResult.isAvailable ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>الوقت متاح تماماً دون أي تعارض زمني</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{checkResult.conflictReason}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Selected Day Timeline */}
      <div className="bg-white rounded-[16px] border border-slate-200/80 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#582F8E]" />
            <h3 className="font-bold text-slate-800 text-sm">
              المناسبات والتعاقدات المجدولة ليوم: {selectedDate} ({selectedDayBookings.length} مناسبة)
            </h3>
          </div>
          {selectedDate === todayStr && (
            <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-[#582F8E] text-xs font-bold">
              اليوم الحالي
            </span>
          )}
        </div>

        {selectedDayBookings.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <CalendarIcon className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs">لا توجد مواعيد تجهيز زهور أو تسليم مسجلة لهذا التاريخ</p>
            {hasPermission('flower.manage_availability') && (
              <Button
                size="sm"
                variant="outline"
                className="mt-2 text-xs"
                onClick={() => setBookingModalOpen(true)}
              >
                + إضافة تعاقد لهذا اليوم
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {selectedDayBookings.map((b) => {
              const cust = storage.getCustomerById(b.customerId);
              const details = b.flowerDetails;

              return (
                <div
                  key={b.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 hover:border-purple-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                        #{b.bookingNumber}
                      </span>
                      <span className="font-extrabold text-slate-800 text-sm">
                        {cust?.name || 'عميل نقدي'}
                      </span>
                      {cust?.groomName && (
                        <span className="text-slate-400">· زفاف: {cust.groomName}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-slate-500 text-[11px] flex-wrap">
                      <span className="flex items-center gap-1 font-semibold text-slate-700">
                        <Clock className="w-3.5 h-3.5 text-[#582F8E]" />
                        {b.startTime} - {b.endTime}
                      </span>
                      <span>·</span>
                      <span>
                        الطلب: <strong className="text-slate-700">{details?.packageName || 'تنسيقات مخصصة'}</strong>
                      </span>
                      {details?.deliveryAddress && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5 text-slate-400" />
                            {details.deliveryAddress}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <StatusBadge status={b.status} />
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-[11px] py-1 px-3"
                      onClick={() => setSelectedBooking(b)}
                    >
                      التفاصيل
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {bookingModalOpen && (
        <FlowerBookingModal
          isOpen={bookingModalOpen}
          onClose={() => setBookingModalOpen(false)}
          onSuccess={() => setBookingModalOpen(false)}
          initialDate={selectedDate}
        />
      )}

      {/* Details Drawer */}
      {selectedBooking && (
        <FlowerBookingDetailsDrawer
          booking={selectedBooking}
          isOpen={!!selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onStatusChange={() => setSelectedBooking(null)}
        />
      )}
    </div>
  );
};
