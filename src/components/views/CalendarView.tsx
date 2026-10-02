import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Heart,
  Plus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { Booking, Wedding } from '../../types';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';

interface CalendarViewProps {
  onOpenQuickBooking: () => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ onOpenQuickBooking }) => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const { lang } = useLanguage();

  const [currentDate, setCurrentDate] = useState(new Date(2026, 9, 1)); // October 2026
  const [selectedDay, setSelectedDay] = useState<number>(15);

  const bookings = storage.getBookings(currentBusiness?.id, currentBranchId);
  const customers = storage.getCustomers();
  const weddings = storage.getWeddings();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed (9 = Oct)

  const monthNamesAr = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];
  const monthNamesEn = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeekAr = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const daysOfWeekEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Days in month calculation
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };
  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Format date string for matching: YYYY-MM-DD
  const formatDayDate = (day: number) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const selectedDateStr = formatDayDate(selectedDay);
  const dayBookings = bookings.filter((b) => b.eventDate === selectedDateStr);
  const dayWeddings = weddings.filter((w) => w.weddingDate === selectedDateStr);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">
            تقويم وجدول مناسبات الزفاف
          </h2>
          <p className="text-xs text-[#64748B]">
            متابعة أيام المناسبات، التضارب في الحجوزات، وجداول تجهيزات الأفراح
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCurrentDate(new Date(2026, 9, 1))}
          >
            الشهر الحالي
          </Button>
          <Button
            size="sm"
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={onOpenQuickBooking}
          >
            حجز مناسبة
          </Button>
        </div>
      </div>

      {/* Calendar & Agenda Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Month View (2 cols) */}
        <div className="lg:col-span-2 space-y-3">
          <Card className="p-5">
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#582F8E]" />
                {lang === 'ar' ? monthNamesAr[month] : monthNamesEn[month]} {year}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={prevMonth}
                  className="p-2 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#64748B] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
                </button>
                <button
                  onClick={nextMonth}
                  className="p-2 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#64748B] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
                </button>
              </div>
            </div>

            {/* Days Header */}
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#64748B] mb-2">
              {(lang === 'ar' ? daysOfWeekAr : daysOfWeekEn).map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {/* Empty padding before day 1 */}
              {Array.from({ length: firstDayIndex }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[85px] bg-[#F8FAFC]/50 rounded-[10px]" />
              ))}

              {/* Month days */}
              {Array.from({ length: totalDays }).map((_, i) => {
                const day = i + 1;
                const dateStr = formatDayDate(day);
                const hasBookings = bookings.filter((b) => b.eventDate === dateStr);
                const isSelected = selectedDay === day;

                return (
                  <div
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`min-h-[85px] p-2 rounded-[12px] border text-start transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#582F8E] bg-[#F3EAFA]/30 shadow-xs ring-1 ring-[#582F8E]'
                        : hasBookings.length > 0
                        ? 'border-[#CBD5E1] bg-white hover:border-[#582F8E]/40'
                        : 'border-[#F1F5F9] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                          isSelected
                            ? 'bg-[#582F8E] text-white'
                            : 'text-[#1E293B]'
                        }`}
                      >
                        {day}
                      </span>
                      {hasBookings.length > 0 && (
                        <span className="w-2 h-2 rounded-full bg-[#582F8E]" />
                      )}
                    </div>

                    {/* Booking indicator tag */}
                    <div className="mt-1 space-y-1 overflow-hidden">
                      {hasBookings.slice(0, 2).map((b) => (
                        <div
                          key={b.id}
                          className="text-[9px] font-semibold text-[#582F8E] bg-[#F3EAFA] px-1.5 py-0.5 rounded truncate"
                        >
                          {b.bookingNumber}
                        </div>
                      ))}
                      {hasBookings.length > 2 && (
                        <div className="text-[9px] text-[#64748B] px-1">
                          +{hasBookings.length - 2} المزيد
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Day Agenda Panel (1 col) */}
        <div className="space-y-4">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h4 className="text-sm font-bold text-[#1E293B]">
                  مناسبات {selectedDay} {lang === 'ar' ? monthNamesAr[month] : monthNamesEn[month]}
                </h4>
                <p className="text-[11px] text-[#64748B]">
                  {dayBookings.length} مناسبة مسجلة في هذا اليوم
                </p>
              </div>
              <span className="text-xs font-bold font-mono text-[#582F8E] bg-[#F3EAFA] px-2 py-1 rounded">
                {selectedDateStr}
              </span>
            </div>

            {/* Weddings & Events */}
            {dayBookings.length > 0 ? (
              <div className="space-y-3">
                {dayBookings.map((b) => {
                  const cust = customers.find((c) => c.id === b.customerId);
                  return (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#582F8E] font-mono">
                          {b.bookingNumber}
                        </span>
                        <StatusBadge status={b.status} />
                      </div>

                      <div>
                        <span className="font-bold text-[#1E293B] block">
                          {cust?.name}
                        </span>
                        {cust?.groomName && (
                          <span className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
                            <Heart className="w-3 h-3 text-[#582F8E]" />
                            {cust.groomName} & {cust.brideName}
                          </span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#64748B]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#582F8E]" />
                          {b.startTime} - {b.endTime}
                        </span>
                        <span className="font-bold text-[#1E293B]">
                          {b.totalAmount.toLocaleString()} {currency}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-[#94A3B8]">
                لا توجد مناسبات أو حجوزات مجدولة في هذا التاريخ
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
