import React, { useState, useMemo } from 'react';
import {
  Briefcase,
  CalendarDays,
  Clock,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  CheckCircle,
  Plus,
  ArrowRight,
  TrendingUp,
  Receipt,
  CreditCard,
  UserCheck,
  Scissors,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { SuitBookingModal } from '../components/SuitBookingModal';
import { SuitModal } from '../components/SuitModal';
import { FittingModal } from '../components/FittingModal';
import { Booking } from '../../../types';

interface SuitDashboardViewProps {
  onNavigate: (view: string) => void;
}

export const SuitDashboardView: React.FC<SuitDashboardViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();

  const [isSuitModalOpen, setIsSuitModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isFittingModalOpen, setIsFittingModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const suits = useMemo(() => suitStorage.getSuits(currentBusiness?.id), [currentBusiness?.id, refreshKey]);
  const fittings = useMemo(() => suitStorage.getFittings(currentBusiness?.id), [currentBusiness?.id, refreshKey]);
  const alterations = useMemo(() => suitStorage.getAlterations(currentBusiness?.id), [currentBusiness?.id, refreshKey]);
  const bookings = useMemo(() => storage.getBookings(currentBusiness?.id), [currentBusiness?.id, refreshKey]);
  const invoices = useMemo(() => storage.getInvoices(currentBusiness?.id), [currentBusiness?.id, refreshKey]);
  const customers = storage.getCustomers(currentProvider?.id);

  const todayStr = new Date().toISOString().split('T')[0];

  // Stats calculation
  const totalSuits = suits.length;
  const availableSuits = suits.filter((s) => s.status === 'available').length;
  const reservedSuits = suits.filter((s) => s.status === 'reserved').length;
  const rentedSuits = suits.filter((s) => s.status === 'rented').length;
  const inFittingSuits = suits.filter((s) => s.status === 'fitting').length;
  const inAlterationSuits = suits.filter((s) => s.status === 'alteration').length;

  const pendingReturns = bookings.filter(
    (b) => b.suitDetails && b.status !== 'cancelled' && (!b.suitDetails.actualReturnDate || b.suitDetails.returnStatus !== 'returned')
  ).length;

  const overdueReturns = bookings.filter(
    (b) =>
      b.suitDetails &&
      b.status !== 'cancelled' &&
      (!b.suitDetails.actualReturnDate || b.suitDetails.returnStatus !== 'returned') &&
      (b.suitDetails.rentalEndDate || b.eventDate) < todayStr
  ).length;

  const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
  const totalBilled = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalOutstanding = Math.max(0, totalBilled - totalRevenue);
  const activeRentalsCount = bookings.filter((b) => b.suitDetails && (b.status === 'confirmed' || b.status === 'in_progress')).length;

  // Recent Suit Bookings
  const recentBookings = useMemo(() => {
    return bookings
      .filter((b: Booking) => !!b.suitDetails)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [bookings]);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Top Banner & Quick Action Buttons */}
      <div className="p-6 bg-gradient-to-l from-purple-900 via-[#582F8E] to-purple-950 rounded-[20px] text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold bg-white/20 px-2.5 py-0.5 rounded-full backdrop-blur-xs">
              منظومة أزياء العريس والتاكسيدو
            </span>
            <span className="text-purple-200 text-xs">· نشاط متخصص</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight drop-shadow-xs">
            {currentBusiness?.name || 'بوتيك بدلات العريس والزفاف'}
          </h2>
          <p className="text-xs text-purple-100 max-w-xl leading-relaxed">
            متابعة مخزون البدلات، مواعيد قياس وتجربة العريس، أوامر التعديل والخياطة، وعمليات الاسترجاع وتسوية التأمين
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasPermission('suit.manage_bookings') && (
            <Button
              variant="primary"
              size="sm"
              className="bg-white text-[#582F8E] hover:bg-purple-50 font-bold border-none"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsBookingModalOpen(true)}
            >
              حجز بدلة جديد
            </Button>
          )}

          {hasPermission('suit.manage_fittings') && (
            <Button
              variant="outline"
              size="sm"
              className="bg-white/10 text-white border-white/20 hover:bg-white/20"
              icon={<Clock className="w-4 h-4" />}
              onClick={() => setIsFittingModalOpen(true)}
            >
              حجز موعد بروفة
            </Button>
          )}

          {hasPermission('suit.create') && (
            <Button
              variant="outline"
              size="sm"
              className="bg-white/10 text-white border-white/20 hover:bg-white/20"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsSuitModalOpen(true)}
            >
              إضافة بدلة
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] text-[#64748B] font-medium block">إجمالي البدلات</span>
          <span className="text-2xl font-black text-[#1E293B] block">{totalSuits}</span>
          <span className="text-[10px] text-emerald-600 font-bold block">{availableSuits} بدلة متاحة فوراً</span>
        </div>

        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] text-[#64748B] font-medium block">الحجوزات النشطة</span>
          <span className="text-2xl font-black text-[#582F8E] block">{activeRentalsCount}</span>
          <span className="text-[10px] text-purple-700 font-bold block">{reservedSuits} محجوزة لمناسبات</span>
        </div>

        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] text-[#64748B] font-medium block">في البروفات والتعديل</span>
          <span className="text-2xl font-black text-amber-600 block">{inFittingSuits + inAlterationSuits}</span>
          <span className="text-[10px] text-amber-700 font-bold block">{alterations.filter(a => a.status === 'in_progress').length} قيد الخياطة</span>
        </div>

        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] text-[#64748B] font-medium block">بانتظار الاسترجاع</span>
          <span className="text-2xl font-black text-blue-600 block">{pendingReturns}</span>
          <span className="text-[10px] text-rose-600 font-bold block">
            {overdueReturns > 0 ? `${overdueReturns} متأخرة عن الموعد` : 'لا يوجد تأخير'}
          </span>
        </div>

        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] text-[#64748B] font-medium block">الإيرادات المحصلة</span>
          <span className="text-xl font-black text-emerald-700 block truncate font-mono">
            {totalRevenue.toLocaleString()}
          </span>
          <span className="text-[10px] text-[#64748B] block font-bold">{currency}</span>
        </div>

        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] text-[#64748B] font-medium block">المتبقي للتحصيل</span>
          <span className="text-xl font-black text-rose-700 block truncate font-mono">
            {totalOutstanding.toLocaleString()}
          </span>
          <span className="text-[10px] text-[#64748B] block font-bold">{currency}</span>
        </div>
      </div>

      {/* Middle Grid: Operational shortcuts & Recent Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Groom Bookings */}
        <div className="lg:col-span-2 bg-white rounded-[16px] border border-[#E2E8F0] p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-sm text-[#1E293B] flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#582F8E]" />
              أحدث حجوزات وعقود بدلات العريس
            </span>
            <button
              onClick={() => onNavigate('bookings')}
              className="text-xs text-[#582F8E] font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              عرض كافة الحجوزات <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentBookings.length > 0 ? (
            <div className="divide-y divide-[#E2E8F0]">
              {recentBookings.map((b) => {
                const customer = customers.find((c) => c.id === b.customerId);
                return (
                  <div key={b.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#1E293B]">
                          {b.suitDetails?.suitName || 'بدلة عريس'}
                        </span>
                        <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded font-mono">
                          {b.suitDetails?.selectedSize || '50'}
                        </span>
                      </div>
                      <span className="text-[#64748B] block">
                        العريس: <strong>{customer?.name || 'عميل'}</strong> · موعد الاستلام:{' '}
                        {b.suitDetails?.rentalStartDate || b.eventDate}
                      </span>
                    </div>

                    <div className="text-end">
                      <span className="font-bold font-mono text-[#582F8E] block">
                        {b.totalAmount.toLocaleString()} {currency}
                      </span>
                      <span className="text-[10px] text-emerald-700 font-semibold">
                        سدد: {(b.paidAmount || 0).toLocaleString()} {currency}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-[#64748B]">لا توجد حجوزات سابقة مسجلة.</div>
          )}
        </div>

        {/* Operational Shortcuts & Status breakdown */}
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 space-y-4 shadow-xs flex flex-col justify-between">
          <div className="space-y-3">
            <span className="font-extrabold text-sm text-[#1E293B] block">
              الوصول السريع لأقسام البدلات
            </span>

            <div className="space-y-2">
              <button
                onClick={() => onNavigate('suits_list')}
                className="w-full p-3 rounded-[12px] bg-[#F8FAFC] hover:bg-purple-50 hover:border-purple-200 border border-[#E2E8F0] flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#582F8E]" />
                  كتالوج ومخزون البدلات ({totalSuits})
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              <button
                onClick={() => onNavigate('suit_fittings')}
                className="w-full p-3 rounded-[12px] bg-[#F8FAFC] hover:bg-purple-50 hover:border-purple-200 border border-[#E2E8F0] flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#582F8E]" />
                  مواعيد البروفات والقياس ({fittings.length})
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              <button
                onClick={() => onNavigate('suit_alterations')}
                className="w-full p-3 rounded-[12px] bg-[#F8FAFC] hover:bg-purple-50 hover:border-purple-200 border border-[#E2E8F0] flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-[#582F8E]" />
                  أوامر الخياطة والتعديل ({alterations.length})
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              <button
                onClick={() => onNavigate('suit_returns')}
                className="w-full p-3 rounded-[12px] bg-[#F8FAFC] hover:bg-purple-50 hover:border-purple-200 border border-[#E2E8F0] flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-[#582F8E]" />
                  فحص واسترجاع البدلات ({pendingReturns})
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] text-[11px] text-[#64748B] flex items-center justify-between">
            <span>التأمين المسترد الإجمالي:</span>
            <span className="font-bold text-amber-700">
              {bookings.reduce((sum, b) => sum + (b.suitDetails?.depositAmount || 0), 0).toLocaleString()} {currency}
            </span>
          </div>
        </div>
      </div>

      {/* Modals */}
      <SuitModal
        isOpen={isSuitModalOpen}
        onClose={() => setIsSuitModalOpen(false)}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />

      <SuitBookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onBookingCreated={() => setRefreshKey((k) => k + 1)}
      />

      <FittingModal
        isOpen={isFittingModalOpen}
        onClose={() => setIsFittingModalOpen(false)}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
