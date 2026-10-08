import React, { useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { makeupStorage } from '../services/makeupStorage';
import { Button } from '../../../components/common/Button';
import { MakeupBookingModal } from '../components/MakeupBookingModal';
import { MakeupBookingDetailsDrawer } from '../components/MakeupBookingDetailsDrawer';
import { Booking } from '../../../types';
import {
  Sparkles,
  Users,
  CalendarDays,
  CreditCard,
  Plus,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  Image,
  PackageCheck,
} from 'lucide-react';

interface MakeupDashboardViewProps {
  onNavigate: (view: string) => void;
}

export const MakeupDashboardView: React.FC<MakeupDashboardViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_makeup_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const artists = useMemo(() => makeupStorage.getArtists(businessId, branchId), [businessId, branchId]);
  const services = useMemo(() => makeupStorage.getServices(businessId, branchId), [businessId, branchId]);
  const supplies = useMemo(() => makeupStorage.getSupplies(businessId, branchId), [businessId, branchId]);

  const bookings = useMemo(() => {
    return storage.getBookings(businessId, branchId).filter((b) => !!b.makeupDetails);
  }, [businessId, branchId]);

  const payments = useMemo(() => storage.getPayments(businessId, branchId), [businessId, branchId]);

  // Metrics
  const totalArtists = artists.length;
  const availableArtists = artists.filter((a) => a.status === 'available').length;
  const onLeaveArtists = artists.filter((a) => a.status === 'leave').length;

  const todayStr = new Date().toISOString().split('T')[0];
  const upcomingBookings = bookings.filter((b) => b.eventDate >= todayStr && b.status !== 'cancelled');
  const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalContracted = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const outstanding = Math.max(0, totalContracted - totalRevenue);

  const lowStockSupplies = supplies.filter((s) => s.status === 'low_stock' || s.status === 'out_of_stock');

  const studioCount = bookings.filter((b) => b.makeupDetails?.locationType === 'studio').length;
  const homeVenueCount = bookings.filter((b) => b.makeupDetails?.locationType !== 'studio').length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#582F8E] via-[#6B3BA7] to-[#7C43C7] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white backdrop-blur-xs">
              صالون واستوديو تجميل العرائس VIP
            </span>
            <span className="text-xs text-purple-200">
              {currentBusiness?.name || 'مركز لمسة حرير لميكب العرائس'}
            </span>
          </div>
          <h2 className="text-xl font-black">لوحة مؤشرات خبيرات التجميل والعرائس</h2>
          <p className="text-xs text-purple-100 mt-1 max-w-xl">
            إدارة متكاملة لجداول حجوزات العرائس والمرافقات، البروفات المسبقة، طاقم خبيرات التجميل، حقيبة المستحضرات، ومحرك التوفر الآمن.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate('makeup_availability')}
            icon={<CalendarDays className="w-4 h-4" />}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20"
          >
            جدول التوفر والتقويم
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setBookingModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            className="bg-white text-[#582F8E] hover:bg-white/90 border-transparent font-bold"
          >
            حجز جلسة زفاف جديدة
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Artists Roster */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">طاقم خبيرات التجميل</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900">{totalArtists}</span>
              <span className="text-xs text-emerald-600 font-bold">{availableArtists} متاحة للجدولة</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {onLeaveArtists > 0 ? `${onLeaveArtists} في إجازة` : 'كامل الطاقم جاهز'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#582F8E] flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>

        {/* Bridal Bookings */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">حجوزات العرائس القادمة</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900">{upcomingBookings.length}</span>
              <span className="text-xs text-purple-600 font-bold">{bookings.length} إجمالي العقود</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {studioCount} بالصالون • {homeVenueCount} خدمة خارجية
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#582F8E] flex items-center justify-center shrink-0">
            <CalendarDays className="w-6 h-6" />
          </div>
        </div>

        {/* Revenue Collected */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">المتحصلات الفعلية (عربونات)</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-black text-slate-900">{totalRevenue.toLocaleString()}</span>
              <span className="text-xs text-slate-500 font-bold">{currency}</span>
            </div>
            <p className="text-[11px] text-amber-600 mt-1 font-medium">
              المتبقي للتحصيل: {outstanding.toLocaleString()} {currency}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

        {/* Kit & Supplies Warning */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">حقيبة التجميل والمستلزمات</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900">{supplies.length}</span>
              <span className="text-xs text-slate-500">مستحضر وأداة</span>
            </div>
            <p className={`text-[11px] mt-1 font-bold ${lowStockSupplies.length > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {lowStockSupplies.length > 0 ? `⚠️ ${lowStockSupplies.length} قارب على النفاد` : 'المخزون مكتمل بالكامل'}
            </p>
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${lowStockSupplies.length > 0 ? 'bg-rose-50 text-rose-600' : 'bg-purple-50 text-[#582F8E]'}`}>
            <PackageCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Grid: Upcoming Appointments & Fast Access Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Upcoming Sessions */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#582F8E] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">حجوزات وجلسات العرائس القادمة</h3>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate('bookings')}
              className="text-[#582F8E] text-xs font-bold"
            >
              عرض سجل الحجوزات الكامل
            </Button>
          </div>

          {upcomingBookings.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
              لا توجد جلسات تجميل قادمة مسجلة حالياً.
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingBookings.slice(0, 4).map((b) => {
                const cust = storage.getCustomerById(b.customerId);
                const d = b.makeupDetails;
                return (
                  <div
                    key={b.id}
                    onClick={() => setSelectedBooking(b)}
                    className="p-3.5 rounded-xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/20 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">
                          {cust?.brideName || cust?.name || 'العروس'}
                        </span>
                        <span className="text-[11px] font-mono bg-purple-50 text-[#582F8E] px-1.5 py-0.5 rounded font-bold">
                          {b.bookingNumber}
                        </span>
                        <span className="text-[11px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                          {d?.packageName || 'باقة تجميل'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="w-3.5 h-3.5 text-purple-600" />
                          {b.eventDate}
                        </span>
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3.5 h-3.5 text-purple-600" />
                          {b.startTime} - {b.endTime}
                        </span>
                        <span className="flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                          الخبيرة: {d?.artistName}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                      <div className="text-left">
                        <span className="font-bold text-xs text-slate-900 block">
                          {b.totalAmount.toLocaleString()} {currency}
                        </span>
                        <span className={`text-[10px] font-medium ${b.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {b.paymentStatus === 'paid' ? 'مسدد بالكامل' : `مدفوع ${b.paidAmount.toLocaleString()}`}
                        </span>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Shortcuts & Team Highlights */}
        <div className="space-y-6">
          {/* Quick Module Shortcuts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">إدارة قطاع التجميل</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => onNavigate('makeup_artists')}
                className="p-3 text-right rounded-xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/30 transition-all font-bold text-slate-700 flex items-center justify-between"
              >
                <span>طاقم الخبيرات</span>
                <Users className="w-4 h-4 text-[#582F8E]" />
              </button>

              <button
                onClick={() => onNavigate('makeup_services')}
                className="p-3 text-right rounded-xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/30 transition-all font-bold text-slate-700 flex items-center justify-between"
              >
                <span>الباقات والأسعار</span>
                <Sparkles className="w-4 h-4 text-[#582F8E]" />
              </button>

              <button
                onClick={() => onNavigate('makeup_availability')}
                className="p-3 text-right rounded-xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/30 transition-all font-bold text-slate-700 flex items-center justify-between"
              >
                <span>محرك التوفر</span>
                <Clock className="w-4 h-4 text-[#582F8E]" />
              </button>

              <button
                onClick={() => onNavigate('makeup_portfolio')}
                className="p-3 text-right rounded-xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/30 transition-all font-bold text-slate-700 flex items-center justify-between"
              >
                <span>معرض اللوكات</span>
                <Image className="w-4 h-4 text-[#582F8E]" />
              </button>

              <button
                onClick={() => onNavigate('makeup_supplies')}
                className="p-3 text-right rounded-xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/30 transition-all font-bold text-slate-700 flex items-center justify-between"
              >
                <span>حقيبة المستحضرات</span>
                <PackageCheck className="w-4 h-4 text-[#582F8E]" />
              </button>

              <button
                onClick={() => onNavigate('makeup_reports')}
                className="p-3 text-right rounded-xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/30 transition-all font-bold text-slate-700 flex items-center justify-between"
              >
                <span>تقارير الإيرادات</span>
                <TrendingUp className="w-4 h-4 text-[#582F8E]" />
              </button>
            </div>
          </div>

          {/* Top Rated Artists */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">خبيرات التجميل المتميزات</h3>
            <div className="space-y-2">
              {artists.slice(0, 3).map((a) => (
                <div key={a.id} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 text-xs">
                  <div className="flex items-center gap-2">
                    <img
                      src={a.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                      alt={a.name}
                      className="w-8 h-8 rounded-full object-cover border border-purple-200"
                    />
                    <div>
                      <span className="font-bold text-slate-800 block">{a.name}</span>
                      <span className="text-[10px] text-slate-400">{a.roleTitle}</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#582F8E]">★ {a.rating}</span>
                </div>
              ))}
            </div>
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
        onCancelBooking={(id) => {
          makeupStorage.cancelMakeupBooking(id);
          setSelectedBooking(null);
        }}
      />
    </div>
  );
};
