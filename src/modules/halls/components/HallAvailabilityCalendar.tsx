import React, { useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  CheckCircle2,
  Clock,
  XCircle,
  Plus,
  Lock,
  Unlock,
  AlertCircle,
} from 'lucide-react';
import { Hall, BlockedDate } from '../types';
import { hallStorage } from '../services/hallStorage';
import { storage } from '../../../services/storage';
import { Booking } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { Input } from '../../../components/common/FormInputs';

interface HallAvailabilityCalendarProps {
  halls: Hall[];
  selectedHallId?: string;
  onSelectHall?: (hallId: string) => void;
  onBookDate?: (hall: Hall, date: string) => void;
}

export const HallAvailabilityCalendar: React.FC<HallAvailabilityCalendarProps> = ({
  halls,
  selectedHallId: externalSelectedHallId,
  onSelectHall,
  onBookDate,
}) => {
  const { currentBusiness, hasPermission, currentUser } = useAuth();

  const [activeHallId, setActiveHallId] = useState<string>(
    externalSelectedHallId || halls[0]?.id || ''
  );

  // Month navigation: default to current / demo month (October / November 2026)
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(9); // 0-indexed: 9 = October

  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [blockDateStr, setBlockDateStr] = useState('2026-10-20');
  const [blockReason, setBlockReason] = useState('أعمال صيانة وتطوير أنظمة الصوت والإضاءة');

  const selectedHall = halls.find((h) => h.id === activeHallId) || halls[0];

  const handleHallChange = (id: string) => {
    setActiveHallId(id);
    if (onSelectHall) onSelectHall(id);
  };

  // Get bookings for this business and active hall
  const allBookings = storage.getBookings(currentBusiness?.id);
  const hallBookings = allBookings.filter(
    (b: Booking) =>
      b.hallDetails?.hallId === activeHallId ||
      (activeHallId === 'hall_baron_royal' && b.serviceIds.includes('srv_hall_royal'))
  );

  const blockedDates = hallStorage.getBlockedDates(activeHallId);

  // Month generation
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

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday, 6 is Saturday

  // Egyptian week starts on Saturday
  // 6 (Sat) -> 0, 0 (Sun) -> 1, 1 (Mon) -> 2, ..., 5 (Fri) -> 6
  const normalizedStartCol = (firstDayOfWeek + 1) % 7;

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const canManageAvailability =
    hasPermission('hall.manage_availability') || hasPermission('manage_bookings');

  const handleBlockDateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageAvailability) return;
    if (!blockDateStr || !activeHallId) return;

    const newBlocked: BlockedDate = {
      id: 'blk_' + Date.now(),
      hallId: activeHallId,
      date: blockDateStr,
      reason: blockReason,
      createdBy: currentUser?.name || 'المدير',
      createdAt: new Date().toISOString(),
    };

    hallStorage.addBlockedDate(newBlocked);
    setIsBlockModalOpen(false);
  };

  const handleUnblock = (id: string) => {
    if (!canManageAvailability) return;
    hallStorage.removeBlockedDate(id);
  };

  return (
    <div className="space-y-4">
      {/* Hall Selector Tabs & Month Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        {/* Hall Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {halls.map((hall) => {
            const isSelected = hall.id === activeHallId;
            return (
              <button
                key={hall.id}
                onClick={() => handleHallChange(hall.id)}
                className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#582F8E] text-white shadow-xs'
                    : 'bg-[#F8FAFC] text-[#64748B] hover:bg-[#F1F5F9] border border-[#E2E8F0]'
                }`}
              >
                {hall.name}
              </button>
            );
          })}
        </div>

        {/* Month Navigation & Block Action */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] p-1 rounded-[10px]">
            <button
              onClick={prevMonth}
              className="p-1 rounded hover:bg-white text-[#64748B] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-[#1E293B] px-2 min-w-[110px] text-center">
              {monthNamesAr[currentMonth]} {currentYear}
            </span>
            <button
              onClick={nextMonth}
              className="p-1 rounded hover:bg-white text-[#64748B] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {canManageAvailability && (
            <Button
              variant="outline"
              size="sm"
              icon={<Lock className="w-3.5 h-3.5 text-amber-600" />}
              onClick={() => setIsBlockModalOpen(true)}
            >
              تجميد / حظر موعد
            </Button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 px-2 text-xs text-[#64748B]">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500" />
          <span>متاح للحجز</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#582F8E]" />
          <span>مؤكد التعاقد (Confirmed)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-500" />
          <span>قيد الانتظار (Pending)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-rose-500" />
          <span>تاريخ مجمد / صيانة (Blocked)</span>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm p-4 overflow-hidden">
        {/* Days Header */}
        <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-bold text-[#64748B]">
          <div>السبت</div>
          <div>الأحد</div>
          <div>الإثنين</div>
          <div>الثلاثاء</div>
          <div>الأربعاء</div>
          <div>الخميس</div>
          <div>الجمعة</div>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-2">
          {/* Empty cells before month start */}
          {Array.from({ length: normalizedStartCol }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[90px] rounded-[10px] bg-slate-50/40 border border-transparent" />
          ))}

          {/* Days of month */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

            // Check bookings for this date
            const booking = hallBookings.find((b: Booking) => b.eventDate === dateStr && b.status !== 'cancelled');
            const blocked = blockedDates.find((b) => b.date === dateStr);

            let dayStatus: 'available' | 'confirmed' | 'pending' | 'blocked' = 'available';
            if (blocked) dayStatus = 'blocked';
            else if (booking) {
              dayStatus = booking.status === 'confirmed' ? 'confirmed' : 'pending';
            }

            return (
              <div
                key={dayNum}
                className={`min-h-[95px] p-2 rounded-[12px] border transition-all flex flex-col justify-between ${
                  dayStatus === 'confirmed'
                    ? 'bg-purple-50/70 border-[#582F8E]/30'
                    : dayStatus === 'pending'
                    ? 'bg-amber-50/70 border-amber-300'
                    : dayStatus === 'blocked'
                    ? 'bg-rose-50/70 border-rose-200'
                    : 'bg-white border-[#E2E8F0] hover:border-[#582F8E]/40 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                      dayStatus === 'confirmed'
                        ? 'bg-[#582F8E] text-white'
                        : dayStatus === 'blocked'
                        ? 'bg-rose-600 text-white'
                        : 'text-[#1E293B]'
                    }`}
                  >
                    {dayNum}
                  </span>

                  {dayStatus === 'available' && (
                    <span className="text-[10px] font-bold text-emerald-600">متاح</span>
                  )}
                </div>

                {/* Booking or Block Info */}
                <div className="my-1">
                  {booking && (
                    <div className="text-[10px] space-y-0.5">
                      <span className="font-bold text-[#582F8E] block truncate">
                        {booking.bookingNumber}
                      </span>
                      <span className="text-[#64748B] block truncate">
                        {storage.getCustomerById(booking.customerId)?.groomName || 'عريس مسجل'}
                      </span>
                      <span className="text-[9px] font-semibold text-slate-500">
                        {booking.startTime || '18:00'} - {booking.endTime || '02:00'}
                      </span>
                    </div>
                  )}

                  {blocked && (
                    <div className="text-[10px] text-rose-700">
                      <span className="font-bold block flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        مجمد
                      </span>
                      <span className="line-clamp-1 text-[9px] text-[#64748B]">
                        {blocked.reason}
                      </span>
                    </div>
                  )}
                </div>

                {/* Day Action */}
                <div className="pt-1 border-t border-slate-100 flex items-center justify-end">
                  {dayStatus === 'available' && selectedHall && onBookDate && (
                    <button
                      onClick={() => onBookDate(selectedHall, dateStr)}
                      className="text-[10px] text-[#582F8E] font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      حجز
                    </button>
                  )}

                  {blocked && canManageAvailability && (
                    <button
                      onClick={() => handleUnblock(blocked.id)}
                      className="text-[10px] text-rose-600 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                      title="إلغاء الحظر وتفعيل الموعد"
                    >
                      <Unlock className="w-3 h-3" />
                      فك الحظر
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Block Date Modal */}
      <Modal
        isOpen={isBlockModalOpen}
        onClose={() => setIsBlockModalOpen(false)}
        title="تجميد موعد في القاعة"
        subtitle={`حظر تاريخ لمنع الحجوزات أثناء الصيانة في (${selectedHall?.name})`}
        maxWidth="md"
      >
        <form onSubmit={handleBlockDateSubmit} className="space-y-4">
          <Input
            label="التاريخ المراد تجميده *"
            type="date"
            required
            value={blockDateStr}
            onChange={(e) => setBlockDateStr(e.target.value)}
          />

          <Input
            label="سبب التجميد / الحظر *"
            required
            value={blockReason}
            onChange={(e) => setBlockReason(e.target.value)}
            placeholder="مثال: أعمال صيانة وتطوير الإضاءة المسرحية"
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="ghost" onClick={() => setIsBlockModalOpen(false)} type="button">
              إلغاء
            </Button>
            <Button variant="primary" type="submit">
              تأكيد حظر الموعد
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
