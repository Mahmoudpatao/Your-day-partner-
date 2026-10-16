import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { barberStorage } from '../services/barberStorage';
import { storage } from '../../../services/storage';
import { Barber, BarberBookingDetails } from '../types';
import { Booking } from '../../../types';
import { BarberBookingModal } from '../components/BarberBookingModal';
import { BarberBookingDetailsDrawer } from '../components/BarberBookingDetailsDrawer';
import { Button } from '../../../components/common/Button';
import { StatusBadge } from '../../../components/common/StatusBadge';
import {
  Calendar as CalendarIcon,
  ChevronRight,
  ChevronLeft,
  Clock,
  Plus,
  Scissors,
  User,
  Coffee,
  CheckCircle2,
} from 'lucide-react';

export const BarberAvailabilityView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedBarberId, setSelectedBarberId] = useState<string>('all');
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const barbers = barberStorage.getBarbers(businessId, currentBranchId);
  const allBookings = storage
    .getBookings(businessId, currentBranchId)
    .filter((b) => !!b.barberDetails && b.status !== 'cancelled');

  const filteredBookings = allBookings.filter((b) => {
    if (b.eventDate !== selectedDate) return false;
    if (selectedBarberId !== 'all' && b.barberDetails?.barberId !== selectedBarberId) return false;
    return true;
  });

  const handlePrevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-[#582F8E]" />
            جدول المواعيد وتوافر كراسي الحلاقة
          </h2>
          <p className="text-xs text-slate-500">
            متابعة توافر مصففي الشعر، الحجوزات النشطة، فترات الاستراحة، وحظر التعارضات.
          </p>
        </div>

        {hasPermission('barber.manage_bookings') && (
          <Button
            variant="primary"
            className="flex items-center gap-2 text-xs font-bold"
            onClick={() => setBookingModalOpen(true)}
          >
            <Plus className="w-4 h-4" />
            حجز موعد جديد لهذا اليوم
          </Button>
        )}
      </div>

      {/* Date Navigation & Barber Filter Toolbar */}
      <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={handleNextDay}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
            title="اليوم التالي"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs font-bold border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          />

          <button
            onClick={handlePrevDay}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
            title="اليوم السابق"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <Button variant="soft" size="sm" onClick={handleToday} className="text-xs">
            اليوم
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-semibold">تصفية بالحلاق:</span>
          <select
            value={selectedBarberId}
            onChange={(e) => setSelectedBarberId(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          >
            <option value="all">كافة الحلاقين ({barbers.length})</option>
            {barbers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} (كرسي #{b.chairNumber || 1})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Timeline & Appointments List */}
      <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h4 className="font-bold text-slate-800 text-sm">
            مواعيد تاريخ {new Date(selectedDate).toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </h4>
          <span className="text-xs text-slate-500">
            {filteredBookings.length} موعد مجدول
          </span>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500/60" />
            <p className="text-sm font-semibold text-slate-600">
              كافة كراسي الحلاقة ومصففي الشعر متاحون بالكامل في هذا اليوم!
            </p>
            <p className="text-xs text-slate-400">
              لا توجد أي تعارضات أو حجوزات مسجلة في هذا التاريخ.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBookings
              .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''))
              .map((booking) => {
                const details = booking.barberDetails;
                const customer = storage.getCustomerById(booking.customerId);

                return (
                  <div
                    key={booking.id}
                    onClick={() => setSelectedBooking(booking)}
                    className="p-4 rounded-xl border border-slate-200 hover:border-[#582F8E] bg-slate-50/50 hover:bg-purple-50/20 transition-all cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-xl bg-purple-100/70 text-[#582F8E] flex flex-col items-center justify-center flex-shrink-0">
                        <span className="text-xs font-extrabold">{booking.startTime}</span>
                        <span className="text-[10px] text-purple-700">{booking.endTime}</span>
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <h5 className="font-bold text-slate-800 text-sm">
                            {details?.packageName || 'جلسة حلاقة'}
                          </h5>
                          {details?.isWalkIn && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-[#582F8E] font-bold">
                              Walk-in فوري
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600">
                          العميل: <span className="font-semibold text-slate-800">{customer?.name || 'عميل'}</span> · الهاتف: {customer?.phone || '-'}
                        </p>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-semibold text-purple-700">
                            الحلاق: {details?.barberName}
                          </span>
                          <span>·</span>
                          <span>كرسي #{details?.chairNumber || 1}</span>
                          <span>·</span>
                          <span>
                            {details?.locationType === 'shop'
                              ? 'في الصالون'
                              : 'زيارة خارجية'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-2 md:pt-0 border-slate-200">
                      <div className="text-left">
                        <span className="text-xs font-extrabold text-[#582F8E] block">
                          {booking.totalAmount} {currency}
                        </span>
                        <StatusBadge status={booking.status} />
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Booking Modal & Details Drawer */}
      <BarberBookingModal
        isOpen={bookingModalOpen}
        initialDate={selectedDate}
        initialBarberId={selectedBarberId !== 'all' ? selectedBarberId : undefined}
        onClose={() => setBookingModalOpen(false)}
        onSuccess={() => {
          setBookingModalOpen(false);
          setRefreshKey((k) => k + 1);
        }}
      />

      <BarberBookingDetailsDrawer
        booking={selectedBooking}
        isOpen={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onStatusChange={() => {
          setSelectedBooking(null);
          setRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
};
