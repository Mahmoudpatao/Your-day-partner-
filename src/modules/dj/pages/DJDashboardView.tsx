import React, { useState, useMemo } from 'react';
import {
  Music,
  CalendarDays,
  Clock,
  Sparkles,
  AlertCircle,
  Plus,
  ArrowRight,
  TrendingUp,
  Receipt,
  CreditCard,
  Users,
  Mic,
  Disc,
  Speaker,
  Flame,
  Star,
  CheckCircle,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { djStorage } from '../services/djStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { DJBookingModal } from '../components/DJBookingModal';
import { DJModal } from '../components/DJModal';
import { PackageModal } from '../components/PackageModal';
import { EquipmentModal } from '../components/EquipmentModal';
import { Booking, Invoice } from '../../../types';
import { DJ_GENRE_LABELS, DJGenre } from '../types';

interface DJDashboardViewProps {
  onNavigate: (view: string) => void;
}

export const DJDashboardView: React.FC<DJDashboardViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();

  const [isDJModalOpen, setIsDJModalOpen] = useState(false);
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isEquipmentModalOpen, setIsEquipmentModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = () => setRefreshKey((k) => k + 1);

  const djs = useMemo(() => djStorage.getDJs(currentBusiness?.id), [currentBusiness?.id, refreshKey]);
  const packages = useMemo(() => djStorage.getPackages(currentBusiness?.id), [currentBusiness?.id, refreshKey]);
  const equipment = useMemo(() => djStorage.getEquipment(currentBusiness?.id), [currentBusiness?.id, refreshKey]);
  const bookings = useMemo(() => storage.getBookings(currentBusiness?.id), [currentBusiness?.id, refreshKey]);
  const invoices = useMemo(() => storage.getInvoices(currentBusiness?.id), [currentBusiness?.id, refreshKey]);

  const todayStr = new Date().toISOString().split('T')[0];

  // Specific DJ Bookings
  const djBookings = useMemo(() => {
    return bookings.filter((b) => !!b.djDetails && b.status !== 'cancelled');
  }, [bookings]);

  // Statistics calculation
  const totalDJs = djs.length;
  const activePackages = packages.filter((p) => p.active).length;

  const todayEvents = djBookings.filter((b) => b.eventDate === todayStr).length;
  const upcomingEvents = djBookings.filter((b) => b.eventDate >= todayStr).length;

  const pendingBookings = djBookings.filter((b) => b.status === 'pending').length;
  const confirmedBookings = djBookings.filter((b) => b.status === 'confirmed').length;

  const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
  const totalBilled = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const outstandingPayments = Math.max(0, totalBilled - totalRevenue);

  // Most Booked Package
  const mostBookedPackage = useMemo(() => {
    const counts: Record<string, number> = {};
    djBookings.forEach((b) => {
      if (b.djDetails?.packageName) {
        counts[b.djDetails.packageName] = (counts[b.djDetails.packageName] || 0) + 1;
      }
    });
    let maxName = '';
    let maxCount = 0;
    Object.entries(counts).forEach(([name, count]) => {
      if (count > maxCount) {
        maxCount = count;
        maxName = name;
      }
    });
    return maxCount > 0 ? maxName : 'لا توجد حجوزات بعد';
  }, [djBookings]);

  // Most Requested Music Genre
  const mostRequestedGenre = useMemo(() => {
    const genreCounts: Record<string, number> = {};
    djBookings.forEach((b) => {
      b.djDetails?.songRequests?.preferredGenres?.forEach((g) => {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      });
    });
    let topG: DJGenre | null = null;
    let topC = 0;
    Object.entries(genreCounts).forEach(([g, c]) => {
      if (c > topC) {
        topC = c;
        topG = g as DJGenre;
      }
    });
    return topG && topC > 0 ? (DJ_GENRE_LABELS[topG] || topG) : 'لا توجد طلبات بعد';
  }, [djBookings]);

  // Next upcoming events
  const nextEvents = useMemo(() => {
    return djBookings
      .filter((b) => b.eventDate >= todayStr)
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
      .slice(0, 5);
  }, [djBookings, todayStr]);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Top Banner & Quick Action Buttons */}
      <div className="p-6 bg-gradient-to-l from-purple-900 via-[#582F8E] to-purple-950 rounded-[20px] text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold bg-white/20 px-2.5 py-0.5 rounded-full backdrop-blur-xs">
              منظومة الدي جي وهندسة الصوت والحفلات
            </span>
            <span className="text-purple-200 text-xs">· نشاط متخصص</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight drop-shadow-xs">
            {currentBusiness?.name || 'شركة نغم لهندسة الصوت والدي جي'}
          </h2>
          <p className="text-xs text-purple-100 max-w-xl leading-relaxed">
            إدارة عروض الحفلات، طواقم الفنانين، عتاد الصوت والإضاءة، قوائم الأغاني والزفات، ومنع التضارب المزدوج
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(hasPermission('dj.manage_bookings') || hasPermission('manage_bookings')) && (
            <Button
              variant="primary"
              onClick={() => setIsBookingModalOpen(true)}
              className="bg-white text-[#582F8E] hover:bg-purple-50 shadow-md font-bold text-xs"
            >
              <Plus className="w-4 h-4" />
              <span>حجز حفل جديد</span>
            </Button>
          )}

          {hasPermission('dj.create') && (
            <Button
              variant="outline"
              onClick={() => setIsDJModalOpen(true)}
              className="border-white/40 text-white hover:bg-white/10 text-xs"
            >
              <Users className="w-4 h-4" />
              <span>إضافة فنان دي جي</span>
            </Button>
          )}

          {hasPermission('dj.manage_packages') && (
            <Button
              variant="outline"
              onClick={() => setIsPackageModalOpen(true)}
              className="border-white/40 text-white hover:bg-white/10 text-xs"
            >
              <Sparkles className="w-4 h-4" />
              <span>إضافة باقة</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total DJs */}
        <div
          onClick={() => onNavigate('dj_list')}
          className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs hover:border-[#582F8E]/40 transition-all cursor-pointer space-y-2"
        >
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-xs font-semibold">طواقم وفناني الدي جي</span>
            <div className="w-8 h-8 rounded-full bg-purple-50 text-[#582F8E] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1E293B]">{totalDJs}</span>
            <span className="text-[11px] font-bold text-[#582F8E] flex items-center gap-0.5">
              عرض الطاقم <ArrowRight className="w-3 h-3 rtl:rotate-180" />
            </span>
          </div>
        </div>

        {/* Active Packages */}
        <div
          onClick={() => onNavigate('dj_packages')}
          className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs hover:border-[#582F8E]/40 transition-all cursor-pointer space-y-2"
        >
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-xs font-semibold">باقات العروض النشطة</span>
            <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1E293B]">{activePackages}</span>
            <span className="text-[11px] font-bold text-blue-600 flex items-center gap-0.5">
              إدارة الباقات <ArrowRight className="w-3 h-3 rtl:rotate-180" />
            </span>
          </div>
        </div>

        {/* Upcoming Events */}
        <div
          onClick={() => onNavigate('dj_availability')}
          className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs hover:border-[#582F8E]/40 transition-all cursor-pointer space-y-2"
        >
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-xs font-semibold">الحفلات القادمة</span>
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1E293B]">{upcomingEvents}</span>
            <span className="text-[11px] font-bold text-emerald-600">
              {todayEvents > 0 ? `${todayEvents} حفلات اليوم!` : 'مجدولة بالتقويم'}
            </span>
          </div>
        </div>

        {/* Confirmed Bookings */}
        <div
          onClick={() => onNavigate('bookings')}
          className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs hover:border-[#582F8E]/40 transition-all cursor-pointer space-y-2"
        >
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-xs font-semibold">الحجوزات المؤكدة</span>
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1E293B]">{confirmedBookings}</span>
            <span className="text-[11px] font-bold text-amber-700">
              {pendingBookings > 0 ? `+${pendingBookings} معلقة` : 'مؤكدة بالعقد'}
            </span>
          </div>
        </div>
      </div>

      {/* Financial Overview & Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Collected Revenue */}
        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-xs font-semibold">إجمالي الإيرادات المحصلة</span>
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700">
            {totalRevenue.toLocaleString()} <span className="text-xs font-bold">{currency}</span>
          </div>
          <p className="text-[10px] text-[#64748B]">مدفوعات وسندات قبض معتمدة</p>
        </div>

        {/* Outstanding Receivables */}
        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-xs font-semibold">مستحقات ومتبقيات لم تُسدد</span>
            <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-700">
            {outstandingPayments.toLocaleString()} <span className="text-xs font-bold">{currency}</span>
          </div>
          <p className="text-[10px] text-[#64748B]">مستحقة التحصيل قبل موعد الحفلات</p>
        </div>

        {/* Top Insights */}
        <div className="p-4 bg-gradient-to-br from-purple-50 via-white to-purple-50/60 rounded-[16px] border border-purple-200 shadow-xs space-y-2">
          <span className="text-xs font-bold text-[#582F8E] flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-purple-600" />
            <span>مؤشرات الطلب والاهتمام</span>
          </span>
          <div className="space-y-1.5 text-xs">
            <div>
              <span className="text-[11px] text-[#64748B] block">الباقة الأكثر طلباً:</span>
              <span className="font-extrabold text-[#1E293B] truncate block">{mostBookedPackage}</span>
            </div>
            <div>
              <span className="text-[11px] text-[#64748B] block">النمط الموسيقي الأكثر طلباً:</span>
              <span className="font-bold text-[#582F8E]">{mostRequestedGenre}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Upcoming Schedule & Quick Features */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Next Upcoming Events (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-purple-100 text-[#582F8E] flex items-center justify-center">
                <CalendarDays className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#1E293B]">جدول الحفلات القادمة</h3>
                <p className="text-[11px] text-[#64748B]">مواعيد التجهيز والعرض الفعلي لطواقم الصوت</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate('dj_availability')}
              className="text-xs"
            >
              عرض التقويم الكامل
            </Button>
          </div>

          {nextEvents.length === 0 ? (
            <div className="p-8 text-center bg-[#F8FAFC] rounded-[12px] text-[#64748B]">
              <Clock className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
              <p className="font-semibold text-xs">لا توجد حفلات مجدولة حالياً</p>
              <p className="text-[11px] mt-1 text-[#94A3B8]">ابدأ بتسجيل حفل جديد عبر زر الإضافة أعلاه</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {nextEvents.map((event) => (
                <div
                  key={event.id}
                  className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] hover:border-purple-300 transition-colors flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-[#1E293B]">{event.eventDate}</span>
                      <span className="text-[11px] text-[#582F8E] font-semibold bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                        {event.djDetails?.startTime} - {event.djDetails?.endTime}
                      </span>
                      <span className="text-[10px] text-[#64748B]">
                        (تجهيز: {event.djDetails?.setupStartTime || '17:30'})
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#475569]">
                      <span className="text-[#1E293B] font-bold">{event.djDetails?.djName}</span> •{' '}
                      {event.djDetails?.venueName} • باقة [{event.djDetails?.packageName || 'مخصصة'}]
                    </p>
                  </div>
                  <div className="text-end">
                    <span className="font-black text-[#582F8E] text-xs block">
                      {event.totalAmount.toLocaleString()} {currency}
                    </span>
                    <span className="text-[10px] text-emerald-700 font-bold">
                      {event.paymentStatus === 'paid' ? 'مسدد بالكامل' : 'عربون مسدد'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Shortcut Modules (1 col) */}
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#582F8E]" />
            <span>الأقسام المتخصصة للدي جي</span>
          </h3>

          <div className="space-y-2">
            <button
              onClick={() => onNavigate('dj_list')}
              className="w-full p-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-purple-50/50 hover:border-purple-300 transition-colors text-start flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-[#582F8E]" />
                <div>
                  <span className="font-bold text-xs text-[#1E293B] block">طاقم وفناني الدي جي</span>
                  <span className="text-[10px] text-[#64748B]">{totalDJs} فنان وطاقم مسجل</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#94A3B8] rtl:rotate-180" />
            </button>

            <button
              onClick={() => onNavigate('dj_packages')}
              className="w-full p-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-purple-50/50 hover:border-purple-300 transition-colors text-start flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#582F8E]" />
                <div>
                  <span className="font-bold text-xs text-[#1E293B] block">باقات وعروض الحفلات</span>
                  <span className="text-[10px] text-[#64748B]">{packages.length} باقة مصممة</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#94A3B8] rtl:rotate-180" />
            </button>

            <button
              onClick={() => onNavigate('dj_equipment')}
              className="w-full p-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-purple-50/50 hover:border-purple-300 transition-colors text-start flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Speaker className="w-4 h-4 text-[#582F8E]" />
                <div>
                  <span className="font-bold text-xs text-[#1E293B] block">معدات الصوت والإضاءة</span>
                  <span className="text-[10px] text-[#64748B]">{equipment.length} جهاز وعتاد مؤجر</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#94A3B8] rtl:rotate-180" />
            </button>

            <button
              onClick={() => onNavigate('dj_songs')}
              className="w-full p-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-purple-50/50 hover:border-purple-300 transition-colors text-start flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Music className="w-4 h-4 text-[#582F8E]" />
                <div>
                  <span className="font-bold text-xs text-[#1E293B] block">قوائم وطلبات الأغاني</span>
                  <span className="text-[10px] text-[#64748B]">زفات وسلو وممنوعات الحفل</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#94A3B8] rtl:rotate-180" />
            </button>

            <button
              onClick={() => onNavigate('dj_reports')}
              className="w-full p-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-purple-50/50 hover:border-purple-300 transition-colors text-start flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-4 h-4 text-[#582F8E]" />
                <div>
                  <span className="font-bold text-xs text-[#1E293B] block">تقارير وإيرادات الحفلات</span>
                  <span className="text-[10px] text-[#64748B]">إحصائيات الأداء والمبيعات</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#94A3B8] rtl:rotate-180" />
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isBookingModalOpen && (
        <DJBookingModal
          isOpen={isBookingModalOpen}
          onClose={() => setIsBookingModalOpen(false)}
          onSaved={reload}
        />
      )}

      {isDJModalOpen && (
        <DJModal
          isOpen={isDJModalOpen}
          onClose={() => setIsDJModalOpen(false)}
          onSaved={reload}
        />
      )}

      {isPackageModalOpen && (
        <PackageModal
          isOpen={isPackageModalOpen}
          onClose={() => setIsPackageModalOpen(false)}
          onSaved={reload}
        />
      )}

      {isEquipmentModalOpen && (
        <EquipmentModal
          isOpen={isEquipmentModalOpen}
          onClose={() => setIsEquipmentModalOpen(false)}
          onSaved={reload}
        />
      )}
    </div>
  );
};
