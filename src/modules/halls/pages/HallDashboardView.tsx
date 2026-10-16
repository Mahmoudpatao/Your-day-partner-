import React, { useState } from 'react';
import {
  Building2,
  Calendar,
  Users,
  CreditCard,
  TrendingUp,
  Clock,
  Sparkles,
  Plus,
  CheckCircle2,
  AlertCircle,
  Percent,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { hallStorage } from '../services/hallStorage';
import { MetricCard } from '../../../components/common/MetricCard';
import { Button } from '../../../components/common/Button';
import { Booking } from '../../../types';
import { HallBookingModal } from '../components/HallBookingModal';
import { HallBookingDetailsDrawer } from '../components/HallBookingDetailsDrawer';

interface HallDashboardViewProps {
  onNavigate: (view: string) => void;
}

export const HallDashboardView: React.FC<HallDashboardViewProps> = ({
  onNavigate,
}) => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();

  const halls = hallStorage.getHalls(currentBusiness?.id, currentBranchId);
  const bookings = storage.getBookings(currentBusiness?.id, currentBranchId);
  const invoices = storage.getInvoices(currentBusiness?.id, currentBranchId);
  const payments = storage.getPayments(currentBusiness?.id, currentBranchId);

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedBookingForDrawer, setSelectedBookingForDrawer] = useState<Booking | null>(null);

  // Metrics calculation
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const availableHalls = halls.filter((h) => h.status === 'available');

  const totalBilled = invoices.reduce((sum, i) => sum + i.totalAmount, 0);
  const totalCollected = payments
    .filter((p) => p.status === 'successful')
    .reduce((sum, p) => sum + p.amount, 0);
  const outstandingPayments = Math.max(0, totalBilled - totalCollected);

  // Upcoming weddings (sorted by eventDate)
  const upcomingWeddings = [...confirmedBookings]
    .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())
    .slice(0, 5);

  // Occupancy rate calculation (30 days window)
  const occupancyRate = halls.length > 0
    ? Math.min(100, Math.round((confirmedBookings.length / (halls.length * 8)) * 100))
    : 0;

  const canBook = hasPermission('hall.manage_bookings') || hasPermission('manage_bookings');

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-r from-[#582F8E] via-[#6B3BAE] to-[#7C43C7] p-6 text-white shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-bold text-white border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-purple-200" />
              <span>لوحة مؤشرات قاعات الأعراس • Wedding Halls Hub</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight">
              {currentBusiness?.name || 'قصر البارون للأفراح والمؤتمرات'}
            </h2>
            <p className="text-xs text-white/80 max-w-xl leading-relaxed">
              إدارة حجوزات القاعات الملكية، عقود الزفاف، جدول التوفر، الإيرادات والمستحقات المالية الموحدة
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="bg-white/10 hover:bg-white/20 text-white border-white/30 text-xs"
              onClick={() => onNavigate('hall_availability')}
            >
              جدول التوفر والتقويم
            </Button>
            {canBook && (
              <Button
                variant="primary"
                className="bg-white text-[#582F8E] hover:bg-white/90 font-bold text-xs shadow-md border-0"
                icon={<Plus className="w-4 h-4 text-[#582F8E]" />}
                onClick={() => setIsBookingModalOpen(true)}
              >
                حجز قاعة جديد
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* V2 End-to-End Venue ERP Quick Access Hub */}
      <div className="bg-white p-4 rounded-[18px] border border-slate-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#582F8E]" />
            <span>محطات منظومة إدارة القاعات المتكاملة (Venue ERP V2 Hub)</span>
          </span>
          <span className="text-[11px] text-slate-400">وصول سريع لكافة مسارات التشغيل</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          <button
            onClick={() => onNavigate('hall_leads')}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50 hover:border-purple-200 transition-all text-center space-y-1 group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-[#582F8E] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 block">العملاء المحتملون</span>
            <span className="text-[9px] text-slate-400 block">CRM & معاينات</span>
          </button>

          <button
            onClick={() => onNavigate('hall_quotations')}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50 hover:border-purple-200 transition-all text-center space-y-1 group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-[#582F8E] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <Plus className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 block">عروض الأسعار</span>
            <span className="text-[9px] text-slate-400 block">بروبوزال وتسعير</span>
          </button>

          <button
            onClick={() => onNavigate('hall_contracts')}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50 hover:border-purple-200 transition-all text-center space-y-1 group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-[#582F8E] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 block">عقود القاعات</span>
            <span className="text-[9px] text-slate-400 block">توقيع وبنود مرنة</span>
          </button>

          <button
            onClick={() => onNavigate('hall_operations')}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50 hover:border-purple-200 transition-all text-center space-y-1 group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-[#582F8E] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <Calendar className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 block">تشغيل BEO</span>
            <span className="text-[9px] text-slate-400 block">ورديات ومخطط 2D</span>
          </button>

          <button
            onClick={() => onNavigate('hall_vendors')}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50 hover:border-purple-200 transition-all text-center space-y-1 group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-[#582F8E] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <Building2 className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 block">دليل الموردين</span>
            <span className="text-[9px] text-slate-400 block">تصاريح وأحمال</span>
          </button>

          <button
            onClick={() => onNavigate('hall_inventory')}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50 hover:border-purple-200 transition-all text-center space-y-1 group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-[#582F8E] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 block">المأكولات والمخزون</span>
            <span className="text-[9px] text-slate-400 block">وصفات BOM وهالك</span>
          </button>

          <button
            onClick={() => onNavigate('hall_settlements')}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50 hover:border-purple-200 transition-all text-center space-y-1 group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-[#582F8E] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <CreditCard className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 block">تسوية التأمين</span>
            <span className="text-[9px] text-slate-400 block">تلفيات وساعات تأخير</span>
          </button>

          <button
            onClick={() => onNavigate('hall_ai_insights')}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50 hover:border-purple-200 transition-all text-center space-y-1 group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-[#582F8E] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 block">تحليلات الذكاء</span>
            <span className="text-[9px] text-slate-400 block">رؤى وتوصيات AI</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="القاعات المتاحة للحجز"
          value={`${availableHalls.length} / ${halls.length}`}
          subtitle="قاعات جاهزة لاستقبال المناسبات"
          icon={<Building2 className="w-5 h-5 text-[#582F8E]" />}
        />
        <MetricCard
          title="حجوزات الأعراس المؤكدة"
          value={confirmedBookings.length}
          subtitle={`${pendingBookings.length} عقود قيد المراجعة`}
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
        />
        <MetricCard
          title="نسبة إشغال القاعات"
          value={`${occupancyRate}%`}
          subtitle="معدل استغلال التواريخ الشهرية"
          icon={<Percent className="w-5 h-5 text-purple-600" />}
        />
        <MetricCard
          title="المستحقات المتبقية للتحصيل"
          value={`${outstandingPayments.toLocaleString()} ${currency}`}
          subtitle={`المتحصل: ${totalCollected.toLocaleString()} ${currency}`}
          icon={<CreditCard className="w-5 h-5 text-amber-600" />}
        />
      </div>

      {/* Main Content Grid: Upcoming Weddings + Quick Actions / Hall Utilization */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Weddings List (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#582F8E]" />
                أعراس ومناسبات قادمة بالقاعات
              </h3>
              <p className="text-[11px] text-[#64748B]">
                الحفلات المعتمدة والجاهزة للتنفيذ مرتبة زمنياً
              </p>
            </div>
            <button
              onClick={() => onNavigate('bookings')}
              className="text-xs font-bold text-[#582F8E] hover:underline cursor-pointer"
            >
              عرض كافة الحجوزات ({bookings.length})
            </button>
          </div>

          <div className="space-y-3">
            {upcomingWeddings.length > 0 ? (
              upcomingWeddings.map((booking) => {
                const customer = storage.getCustomerById(booking.customerId);
                const wedding = booking.weddingId ? storage.getWeddingById(booking.weddingId) : undefined;
                return (
                  <div
                    key={booking.id}
                    onClick={() => setSelectedBookingForDrawer(booking)}
                    className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#582F8E]/30 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#1E293B]">
                          {wedding?.groomName || customer?.groomName || customer?.name}
                        </span>
                        <span className="text-[11px] text-[#64748B]">و</span>
                        <span className="font-bold text-sm text-[#582F8E]">
                          {wedding?.brideName || customer?.brideName || 'العروس'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#64748B]">
                        <span className="flex items-center gap-1 font-semibold text-[#1E293B]">
                          <Building2 className="w-3.5 h-3.5 text-[#582F8E]" />
                          {booking.hallDetails?.hallName || 'القاعة الملكية'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {booking.hallDetails?.guestCount || 300} ضيف
                        </span>
                      </div>
                    </div>

                    <div className="text-end shrink-0">
                      <span className="font-bold text-xs text-[#1E293B] block">
                        {booking.eventDate}
                      </span>
                      <span className="text-[10px] text-[#64748B]">
                        {booking.startTime || '18:00'} - {booking.endTime || '02:00'}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-xs text-[#64748B]">
                لا توجد حفلات قادمة مسجلة حالياً
              </div>
            )}
          </div>
        </div>

        {/* Hall Utilization and Quick Stats (1 col) */}
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#582F8E]" />
              حالة القاعات بالفرع
            </h3>
            <p className="text-[11px] text-[#64748B]">
              متابعة جاهزية القاعات ونسب الإشغال
            </p>
          </div>

          <div className="space-y-3">
            {halls.map((hall) => {
              const hallBookingsCount = bookings.filter(
                (b) =>
                  b.hallDetails?.hallId === hall.id ||
                  (hall.id === 'hall_baron_royal' && b.serviceIds.includes('srv_hall_royal'))
              ).length;

              return (
                <div
                  key={hall.id}
                  className="p-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#1E293B]">{hall.name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        hall.status === 'available'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {hall.status === 'available' ? 'جاهزة' : 'صيانة'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>السعة: {hall.capacity} فرد</span>
                    <span className="font-bold text-[#582F8E]">
                      {hallBookingsCount} مناسبة مسجلة
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <Button
              variant="outline"
              className="w-full text-xs"
              onClick={() => onNavigate('halls')}
            >
              إدارة كافة القاعات والأسعار
            </Button>
          </div>
        </div>
      </div>

      {/* Hall Booking Modal */}
      <HallBookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
      />

      {/* Details Drawer */}
      <HallBookingDetailsDrawer
        booking={selectedBookingForDrawer}
        onClose={() => setSelectedBookingForDrawer(null)}
      />
    </div>
  );
};
