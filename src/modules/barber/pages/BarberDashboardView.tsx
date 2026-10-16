import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { storage } from '../../../services/storage';
import { barberStorage } from '../services/barberStorage';
import { BarberBookingModal } from '../components/BarberBookingModal';
import { BarberBookingDetailsDrawer } from '../components/BarberBookingDetailsDrawer';
import { Booking } from '../../../types';
import {
  Scissors,
  Calendar,
  Users,
  DollarSign,
  TrendingUp,
  Clock,
  Sparkles,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { StatusBadge } from '../../../components/common/StatusBadge';

interface BarberDashboardViewProps {
  onNavigate: (view: string) => void;
}

export const BarberDashboardView: React.FC<BarberDashboardViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const { t, lang } = useLanguage();
  const businessId = currentBusiness?.id || 'biz_barber_1';

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const barbers = barberStorage.getBarbers(businessId, currentBranchId);
  const services = barberStorage.getServices(businessId);
  const bookings = storage
    .getBookings(businessId, currentBranchId)
    .filter((b) => !!b.barberDetails);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayBookings = bookings.filter((b) => b.eventDate === todayStr);
  const upcomingBookings = bookings.filter((b) => b.eventDate >= todayStr && b.status !== 'cancelled');
  const walkInsCount = bookings.filter((b) => b.barberDetails?.isWalkIn).length;
  const groomPackagesCount = bookings.filter((b) => b.barberDetails?.serviceCategory === 'groom_package').length;

  const totalRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.paidAmount || 0), 0);

  const totalInvoiced = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const outstandingBalance = Math.max(0, totalInvoiced - totalRevenue);

  const activeBarbers = barbers.filter((b) => b.active && b.status === 'available');

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Welcome & Quick Action Hero */}
      <div className="relative overflow-hidden bg-gradient-to-l from-[#582F8E] to-[#43236e] rounded-[16px] p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-white/20 text-white">
              صالون العريس الملكي للحلاقة والعناية
            </span>
            <span className="text-xs text-white/80">·</span>
            <span className="text-xs text-white/90">
              {currentBusiness?.name || 'مركز الحلاقة'}
            </span>
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">
            لوحة مؤشرات صالون الحلاقة والعناية بالعريس
          </h2>
          <p className="text-xs text-white/80 max-w-xl">
            متابعة المواعيد المجدولة، الزبائن الفوريين (Walk-in)، جهوزية كراسي الحلاقة، وإيرادات باقات الزفاف الملكية.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {hasPermission('barber.manage_bookings') && (
            <Button
              size="sm"
              variant="soft"
              className="bg-white text-[#582F8E] hover:bg-white/90 font-bold flex items-center gap-1.5"
              onClick={() => setBookingModalOpen(true)}
            >
              <Plus className="w-4 h-4" />
              حجز موعد / Walk-in فوري
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="bg-white/10 hover:bg-white/20 text-white border-white/20"
            onClick={() => onNavigate('barber_availability')}
          >
            جدول المواعيد
          </Button>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">مواعيد اليوم</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-[#582F8E] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-800">{todayBookings.length}</div>
          <p className="text-[11px] text-slate-500">
            {todayBookings.filter((b) => b.status === 'confirmed').length} مؤكدة · {walkInsCount} Walk-in
          </p>
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">طاقم الحلاقين المتاح</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Scissors className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-800">
            {activeBarbers.length} <span className="text-sm font-semibold text-slate-400">/ {barbers.length}</span>
          </div>
          <p className="text-[11px] text-emerald-600 font-semibold">
            كراسي الحلاقة جاهزة للاستقبال
          </p>
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">إجمالي الإيرادات المحصلة</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-[#582F8E] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-800">
            {totalRevenue.toLocaleString()} <span className="text-xs font-bold text-slate-500">{currency}</span>
          </div>
          <p className="text-[11px] text-slate-500">
            متبقي للتحصيل: {outstandingBalance.toLocaleString()} {currency}
          </p>
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">باقات العريس VIP</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-800">{groomPackagesCount}</div>
          <p className="text-[11px] text-amber-700 font-semibold">
            باقات الزفاف المتكاملة
          </p>
        </div>
      </div>

      {/* Grid: Today's Appointments & Barbers Station Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Appointments List */}
        <div className="lg:col-span-2 bg-white rounded-[16px] border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#582F8E]" />
              <h3 className="font-bold text-slate-800 text-sm">مواعيد وجلسات اليوم</h3>
            </div>
            <button
              onClick={() => onNavigate('barber_availability')}
              className="text-xs font-bold text-[#582F8E] hover:underline"
            >
              عرض جدول المواعيد الكامل ←
            </button>
          </div>

          {todayBookings.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Calendar className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs">لا توجد مواعيد مسجلة لتاريخ اليوم.</p>
              {hasPermission('barber.manage_bookings') && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBookingModalOpen(true)}
                  className="mt-2 text-xs"
                >
                  تسجيل حجز جديد
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {todayBookings.map((b) => (
                <div
                  key={b.id}
                  onClick={() => setSelectedBooking(b)}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#582F8E] transition-all bg-slate-50/50 hover:bg-purple-50/20 cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-100/60 text-[#582F8E] flex items-center justify-center font-bold text-xs">
                      {b.startTime}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 text-xs">
                          {b.barberDetails?.packageName || 'جلسة حلاقة'}
                        </span>
                        {b.barberDetails?.isWalkIn && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-[#582F8E] font-bold">
                            Walk-in
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        الحلاق: {b.barberDetails?.barberName} · كرسي #{b.barberDetails?.chairNumber || 1}
                      </p>
                    </div>
                  </div>

                  <div className="text-left flex items-center gap-3">
                    <div>
                      <span className="text-xs font-extrabold text-[#582F8E] block">
                        {b.totalAmount} {currency}
                      </span>
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Barbers Stations Status */}
        <div className="bg-white rounded-[16px] border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#582F8E]" />
              <h3 className="font-bold text-slate-800 text-sm">حالة طاقم الحلاقين والكراسي</h3>
            </div>
            <button
              onClick={() => onNavigate('barber_list')}
              className="text-xs font-bold text-[#582F8E] hover:underline"
            >
              إدارة الطاقم ←
            </button>
          </div>

          <div className="space-y-3">
            {barbers.map((barber) => (
              <div
                key={barber.id}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-200 flex-shrink-0">
                    <img
                      src={barber.avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'}
                      alt={barber.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">{barber.name}</p>
                    <p className="text-[11px] text-slate-500">
                      كرسي #{barber.chairNumber || 1} · {barber.roleTitle === 'master_barber' ? 'Master Barber' : 'حلاق'}
                    </p>
                  </div>
                </div>

                <div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      barber.status === 'available'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : barber.status === 'busy'
                        ? 'bg-purple-50 text-[#582F8E] border border-purple-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {barber.status === 'available'
                      ? 'متاح'
                      : barber.status === 'busy'
                      ? 'مشغول'
                      : barber.status === 'break'
                      ? 'استراحة'
                      : 'إجازة'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Booking Modal & Details Drawer */}
      <BarberBookingModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        onSuccess={() => setBookingModalOpen(false)}
      />

      <BarberBookingDetailsDrawer
        booking={selectedBooking}
        isOpen={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onStatusChange={() => setSelectedBooking(null)}
      />
    </div>
  );
};
