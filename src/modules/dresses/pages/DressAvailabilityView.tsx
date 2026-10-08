import React, { useState, useMemo } from 'react';
import {
  CalendarDays,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Scissors,
  CheckCircle,
  Plus,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Select } from '../../../components/common/FormInputs';
import { DressBookingModal } from '../components/DressBookingModal';
import { Dress } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking } from '../../../types';

export const DressAvailabilityView: React.FC = () => {
  const { currentBusiness, currentProvider, hasPermission } = useAuth();

  const [selectedDressId, setSelectedDressId] = useState<string>('all');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 9, 1)); // October 2026
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  const dresses = dressStorage.getDresses(currentBusiness?.id, selectedBranch);
  const branches = storage.getBranches(currentBusiness?.id);
  const bookings = storage.getBookings(currentBusiness?.id, selectedBranch);
  const fittings = dressStorage.getFittings(currentBusiness?.id, selectedBranch);
  const alterations = dressStorage.getAlterations(currentBusiness?.id, selectedBranch);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  // Month navigation
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  // Calendar dates math
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sunday, 6=Saturday

  const monthNames = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  // Map each day in current month to active dress activities
  const calendarDays = useMemo(() => {
    const days = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      // Find bookings overlapping with this date
      const activeBookings = bookings.filter((b: Booking) => {
        if (b.status === 'cancelled') return false;
        if (selectedDressId !== 'all' && b.dressDetails?.dressId !== selectedDressId) return false;
        if (!b.dressDetails?.dressId) return false;

        const bStart = b.dressDetails.rentalStartDate || b.eventDate;
        const bEnd = b.dressDetails.rentalEndDate || b.eventDate;

        return dateStr >= bStart && dateStr <= bEnd;
      });

      // Find fittings on this date
      const activeFittings = fittings.filter((f) => {
        if (f.status === 'cancelled') return false;
        if (selectedDressId !== 'all' && f.dressId !== selectedDressId) return false;
        return f.fittingDate === dateStr;
      });

      // Find alterations due on this date
      const activeAlterations = alterations.filter((a) => {
        if (a.status === 'cancelled') return false;
        if (selectedDressId !== 'all' && a.dressId !== selectedDressId) return false;
        return a.dueDate === dateStr && a.status !== 'completed';
      });

      days.push({
        day,
        dateStr,
        bookings: activeBookings,
        fittings: activeFittings,
        alterations: activeAlterations,
        isBusy: activeBookings.length > 0 || activeFittings.length > 0 || activeAlterations.length > 0,
      });
    }
    return days;
  }, [year, month, daysInMonth, bookings, fittings, alterations, selectedDressId]);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            جدول إتاحة وتوافر الفساتين (Dress Availability Calendar)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            عرض فترات الإيجار، البروفات، التعديلات، ومنع تضارب المواعيد للفساتين
          </p>
        </div>

        {hasPermission('dress.manage_bookings') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsBookingModalOpen(true)}
          >
            حجز فستان جديد
          </Button>
        )}
      </div>

      {/* Filter Row */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Select
            label="الفستان"
            value={selectedDressId}
            onChange={(e) => setSelectedDressId(e.target.value)}
            options={[
              { value: 'all', label: 'كافة الفساتين' },
              ...dresses.map((d) => ({ value: d.id, label: `${d.name} [${d.code}]` })),
            ]}
          />

          <Select
            label="الفرع"
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            options={[
              { value: 'all', label: 'كافة الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>

        {/* Month Navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={prevMonth}
            className="p-2 rounded-[8px] border border-[#E2E8F0] hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 text-[#582F8E]" />
          </button>
          <span className="font-extrabold text-sm text-[#1E293B] px-3 py-1 bg-[#F8FAFC] rounded-[8px] border border-[#E2E8F0]">
            {monthNames[month]} {year}
          </span>
          <button
            onClick={nextMonth}
            className="p-2 rounded-[8px] border border-[#E2E8F0] hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 text-[#582F8E]" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold px-2 text-[#64748B]">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-purple-600" />
          <span>مؤجر / محجوز للزفاف</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-blue-500" />
          <span>موعد بروفة</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-500" />
          <span>تسليم تعديل خياطة</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500" />
          <span>متاح بالكامل</span>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 overflow-hidden shadow-xs">
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-[#64748B] pb-3 border-b border-[#E2E8F0]">
          <span>الأحد</span>
          <span>الإثنين</span>
          <span>الثلاثاء</span>
          <span>الأربعاء</span>
          <span>الخميس</span>
          <span>الجمعة</span>
          <span>السبت</span>
        </div>

        <div className="grid grid-cols-7 gap-2 pt-2">
          {/* Empty cells before month start */}
          {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-28 rounded-[10px] bg-slate-50/50" />
          ))}

          {/* Month Days */}
          {calendarDays.map((item) => (
            <div
              key={item.day}
              className={`h-28 rounded-[10px] border p-2 flex flex-col justify-between transition-all ${
                item.bookings.length > 0
                  ? 'border-purple-300 bg-purple-50/40'
                  : item.isBusy
                  ? 'border-blue-200 bg-blue-50/20'
                  : 'border-[#E2E8F0] hover:border-purple-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-[#1E293B]">{item.day}</span>
                {item.bookings.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-purple-600" />
                )}
              </div>

              {/* Badges */}
              <div className="space-y-1 overflow-y-auto max-h-16 text-[10px]">
                {item.bookings.map((b: Booking) => (
                  <div
                    key={b.id}
                    className="p-1 rounded bg-[#582F8E] text-white font-bold truncate text-[9px]"
                    title={`${b.bookingNumber} - ${b.dressDetails?.dressName}`}
                  >
                    {b.dressDetails?.dressName ? b.dressDetails.dressName.split(' ')[0] : 'إيجار'}
                  </div>
                ))}

                {item.fittings.map((f) => (
                  <div
                    key={f.id}
                    className="p-0.5 rounded bg-blue-100 text-blue-800 font-semibold truncate text-[9px]"
                  >
                    بروفة: {f.fittingTime || '16:00'}
                  </div>
                ))}

                {item.alterations.map((a) => (
                  <div
                    key={a.id}
                    className="p-0.5 rounded bg-amber-100 text-amber-800 font-semibold truncate text-[9px]"
                  >
                    تسليم تعديل
                  </div>
                ))}
              </div>

              <div className="text-[9px] text-[#94A3B8] text-start font-mono">
                {item.dateStr.split('-').slice(1).join('/')}
              </div>
            </div>
          ))}
        </div>
      </div>

      {isBookingModalOpen && (
        <DressBookingModal
          isOpen={isBookingModalOpen}
          onClose={() => setIsBookingModalOpen(false)}
        />
      )}
    </div>
  );
};
