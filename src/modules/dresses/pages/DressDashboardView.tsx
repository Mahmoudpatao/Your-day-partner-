import React, { useMemo } from 'react';
import {
  Shirt,
  Sparkles,
  CalendarDays,
  Clock,
  Scissors,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Receipt,
  CreditCard,
  Plus,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { MetricCard } from '../../../components/common/MetricCard';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking } from '../../../types';

interface DressDashboardViewProps {
  onNavigate: (viewId: string) => void;
}

export const DressDashboardView: React.FC<DressDashboardViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();

  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const bookings = storage.getBookings(currentBusiness?.id);
  const fittings = dressStorage.getFittings(currentBusiness?.id);
  const alterations = dressStorage.getAlterations(currentBusiness?.id);
  const invoices = storage.getInvoices(currentBusiness?.id);
  const payments = storage.getPayments(currentBusiness?.id);

  // Statistics
  const totalDresses = dresses.length;
  const availableDresses = dresses.filter((d) => d.status === 'available').length;
  const rentedDresses = dresses.filter((d) => d.status === 'rented').length;
  const reservedDresses = dresses.filter((d) => d.status === 'reserved').length;
  const inAlterationDresses = dresses.filter((d) => d.status === 'alteration').length;
  const inCleaningDresses = dresses.filter((d) => d.status === 'cleaning').length;

  const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
  const outstandingAmount = invoices.reduce(
    (sum, inv) => sum + Math.max(0, inv.totalAmount - (inv.paidAmount || 0)),
    0
  );

  // Upcoming Fittings (next 7 days)
  const todayStr = new Date().toISOString().split('T')[0];
  const next7DaysStr = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const upcomingFittings = fittings.filter(
    (f) => f.fittingDate >= todayStr && f.fittingDate <= next7DaysStr && f.status === 'scheduled'
  );

  // Upcoming Returns (next 7 days)
  const upcomingReturns = bookings.filter((b: Booking) => {
    if (!b.dressDetails?.dressId || b.dressDetails.returnStatus !== 'pending_return') return false;
    const retDate = b.dressDetails.rentalEndDate || b.eventDate;
    return retDate >= todayStr && retDate <= next7DaysStr;
  });

  // Late returns
  const lateReturns = bookings.filter((b: Booking) => {
    if (!b.dressDetails?.dressId || b.dressDetails.returnStatus !== 'pending_return') return false;
    const retDate = b.dressDetails.rentalEndDate || b.eventDate;
    return retDate < todayStr;
  });

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header Banner */}
      <div className="relative rounded-[20px] bg-gradient-to-l from-[#582F8E] via-[#6B3AA9] to-[#7C43C7] text-white p-6 sm:p-8 shadow-sm overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/20 backdrop-blur-xs px-3 py-1 rounded-full text-purple-100">
            <Sparkles className="w-3.5 h-3.5" />
            لوحة مؤشرات دار فساتين الزفاف
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            مرحباً بك في منظومة إدارة الأتيليه وفساتين العرائس
          </h2>
          <p className="text-xs sm:text-sm text-purple-100 leading-relaxed">
            متابعة فورية للمخزون المتاح، حجوزات الإيجار النشطة، مواعيد البروفات اليومية، وأوامر الخياطة والتسليم
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {hasPermission('dress.create') && (
              <button
                onClick={() => onNavigate('dresses_list')}
                className="bg-white text-[#582F8E] px-4 py-2 rounded-[10px] text-xs font-bold hover:bg-purple-50 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                كتالوج الفساتين
              </button>
            )}
            <button
              onClick={() => onNavigate('dress_smart_fittings')}
              className="bg-white/20 text-white border border-white/30 px-4 py-2 rounded-[10px] text-xs font-bold hover:bg-white/30 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Clock className="w-3.5 h-3.5" />
              جدول البروفات الذكي
            </button>
            <button
              onClick={() => onNavigate('dress_measurements')}
              className="bg-purple-900/40 text-white border border-purple-300/30 px-4 py-2 rounded-[10px] text-xs font-bold hover:bg-purple-900/60 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              ملفات القياسات الرقمية
            </button>
            <button
              onClick={() => onNavigate('dress_lookbook')}
              className="bg-purple-900/40 text-white border border-purple-300/30 px-4 py-2 rounded-[10px] text-xs font-bold hover:bg-purple-900/60 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              لوكبروك الأزياء
            </button>
          </div>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
        <MetricCard
          title="إجمالي الفساتين"
          value={totalDresses}
          icon={<Shirt className="w-5 h-5" />}
          subtitle="في كافة الفروع"
        />
        <MetricCard
          title="متاح للحجز اليوم"
          value={availableDresses}
          icon={<CheckCircle className="w-5 h-5" />}
          subtitle="جاهز للتأجير الفوري"
        />
        <MetricCard
          title="مؤجر حالياً"
          value={rentedDresses}
          icon={<CalendarDays className="w-5 h-5" />}
          subtitle="قيد الاستخدام لدى العرائس"
        />
        <MetricCard
          title="قيد التعديل والخياطة"
          value={inAlterationDresses}
          icon={<Scissors className="w-5 h-5" />}
          subtitle="في ورشة الأتيليه"
        />
        <MetricCard
          title="تنظيف جاف وتعقيم"
          value={inCleaningDresses}
          icon={<Sparkles className="w-5 h-5" />}
          subtitle="دراي كلين بعد الإرجاع"
        />
      </div>

      {/* Financials Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-[16px] bg-white border border-[#E2E8F0] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-[#64748B] block">إجمالي الإيرادات المحصلة</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-extrabold text-[#582F8E]">
                {totalRevenue.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-[#64748B]">{currency}</span>
            </div>
            <span className="text-[11px] text-emerald-600 font-bold block mt-1">
              من سندات القبض المعتمدة
            </span>
          </div>
          <div className="w-12 h-12 rounded-[12px] bg-purple-50 text-[#582F8E] flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-[16px] bg-white border border-[#E2E8F0] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-[#64748B] block">مستحقات متبقية قيد التحصيل</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-extrabold text-amber-700">
                {outstandingAmount.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-[#64748B]">{currency}</span>
            </div>
            <span className="text-[11px] text-[#64748B] block mt-1">
              دفعات نهائية قبل التسليم
            </span>
          </div>
          <div className="w-12 h-12 rounded-[12px] bg-amber-50 text-amber-600 flex items-center justify-center">
            <Receipt className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-[16px] bg-white border border-[#E2E8F0] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-[#64748B] block">حالات تأخير الاسترجاع</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-extrabold text-rose-600">
                {lateReturns.length}
              </span>
              <span className="text-xs font-semibold text-[#64748B]">فساتين متأخرة</span>
            </div>
            <span className="text-[11px] text-rose-600 font-bold block mt-1">
              تستوجب تطبيق غرامات التأخير
            </span>
          </div>
          <div className="w-12 h-12 rounded-[12px] bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Fittings (next 7 days) */}
        <div className="p-5 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#582F8E]" />
              مواعيد البروفات القادمة (خلال 7 أيام)
            </h3>
            <button
              onClick={() => onNavigate('dress_fittings')}
              className="text-xs font-bold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
            >
              عرض الكل
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingFittings.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4 text-center">لا توجد مواعيد بروفات قادمة هذا الأسبوع.</p>
          ) : (
            <div className="space-y-2">
              {upcomingFittings.slice(0, 4).map((f) => {
                const dress = dresses.find((d) => d.id === f.dressId);
                return (
                  <div key={f.id} className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] flex items-center justify-between">
                    <div>
                      <span className="font-bold text-xs text-[#1E293B] block">
                        {dress?.name || 'فستان'} [{dress?.code}]
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        التاريخ: {f.fittingDate} الساعة {f.fittingTime || '16:00'}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold bg-purple-50 text-[#582F8E] px-2 py-0.5 rounded">
                      {f.fittingStage}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Returns */}
        <div className="p-5 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-[#582F8E]" />
              الاسترجاع المرتقب للفساتين
            </h3>
            <button
              onClick={() => onNavigate('dress_returns')}
              className="text-xs font-bold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
            >
              شاشة الاسترجاع
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingReturns.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4 text-center">لا توجد فساتين مستحقة للإرجاع خلال 7 أيام.</p>
          ) : (
            <div className="space-y-2">
              {upcomingReturns.slice(0, 4).map((b) => (
                <div key={b.id} className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] flex items-center justify-between">
                  <div>
                    <span className="font-bold text-xs text-[#1E293B] block">
                      {b.dressDetails?.dressName} ({b.dressDetails?.dressCode})
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      موعد الاسترجاع: {b.dressDetails?.rentalEndDate || b.eventDate}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded">
                    مستحق الإرجاع
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
