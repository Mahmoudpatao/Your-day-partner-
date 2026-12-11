import React from 'react';
import {
  CalendarDays,
  DollarSign,
  Users,
  Clock,
  ArrowUpRight,
  Sparkles,
  MapPin,
  CheckCircle2,
  Calendar,
  ChevronLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { MetricCard } from '../common/MetricCard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';
import { BUSINESS_MODULES } from '../../data/modulesMeta';
import { visibleDashboardCards } from './dashboardCards';

interface DashboardViewProps {
  onNavigate: (view: string) => void;
  onOpenQuickBooking: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenQuickBooking,
}) => {
  const { currentUser, currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const { t, lang } = useLanguage();

  const businessId = currentBusiness?.id;
  const bookings = storage.getBookings(businessId, currentBranchId);
  const customers = storage.getCustomers();
  const weddings = storage.getWeddings();
  const invoices = storage.getInvoices(businessId, currentBranchId);
  const payments = storage.getPayments(businessId, currentBranchId);

  // Financial metrics
  const totalRevenue = payments
    .filter((p) => p.status === 'successful')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalInvoiced = invoices.reduce((sum, i) => sum + i.totalAmount, 0);
  const pendingReceivables = Math.max(0, totalInvoiced - totalRevenue);

  const activeBookingsCount = bookings.filter(
    (b) => b.status === 'confirmed' || b.status === 'in_progress'
  ).length;

  const currentModuleDef = currentBusiness
    ? BUSINESS_MODULES[currentBusiness.type]
    : null;

  // Recent bookings
  const recentBookings = [...bookings].slice(0, 5);
  const canViewFinancials = hasPermission('view_reports') || hasPermission('view_invoices');
  const showCard = visibleDashboardCards(hasPermission);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-l from-[#582F8E] to-[#43236e] rounded-[16px] p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Subtle decorative wedding pattern overlay */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white/20 text-white">
              {lang === 'ar' ? currentModuleDef?.nameAr : currentModuleDef?.nameEn}
            </span>
            <span className="text-xs text-white/80">·</span>
            <span className="text-xs text-white/90">
              {t(`role.${currentUser?.role || 'owner'}`)}
            </span>
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">
            {t('dash.welcome')} {currentUser?.name}
          </h2>
          <p className="text-xs text-white/80 max-w-xl leading-relaxed">
            {t('dash.subtitle')}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <Button
            size="sm"
            variant="soft"
            className="bg-white text-[#582F8E] hover:bg-white/90 font-bold"
            onClick={onOpenQuickBooking}
          >
            {t('app.newBooking')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-medium"
            onClick={() => onNavigate('calendar')}
          >
            {t('nav.calendar')}
          </Button>
        </div>
      </div>

      {/* KPI Metric Cards — each one behind the capability that feeds it */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {showCard('kpi.revenue') && (
        <MetricCard
          title={t('dash.totalRevenue')}
          value={canViewFinancials ? `${totalRevenue.toLocaleString()} ${currency}` : '—'}
          subtitle={canViewFinancials ? 'المتحصلات الفعلية المسجلة' : 'صلاحيات مالية مقيدة'}
          trend={{ value: 'مؤشرات الأداء المالي', isPositive: true }}
          icon={<DollarSign className="w-5 h-5" />}
        />
        )}
        {showCard('kpi.activeBookings') && (
        <MetricCard
          title={t('dash.activeBookings')}
          value={activeBookingsCount}
          subtitle={`من إجمالي ${bookings.length} حجز`}
          trend={{ value: 'مؤكد وقيد التنفيذ', isPositive: true }}
          icon={<CalendarDays className="w-5 h-5" />}
        />
        )}
        {showCard('kpi.upcomingWeddings') && (
        <MetricCard
          title={t('dash.upcomingWeddings')}
          value={weddings.length}
          subtitle="مناسبات زفاف مجدولة"
          icon={<Sparkles className="w-5 h-5" />}
        />
        )}
        {showCard('kpi.pendingPayments') && (
        <MetricCard
          title={t('dash.pendingPayments')}
          value={canViewFinancials ? `${pendingReceivables.toLocaleString()} ${currency}` : '—'}
          subtitle={canViewFinancials ? 'أرصدة فواتير مستحقة الدفع' : 'صلاحيات مالية مقيدة'}
          icon={<Clock className="w-5 h-5" />}
        />
        )}
      </div>

      {/* Main Grid: Upcoming Weddings Highlight & Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Weddings List (2 cols) */}
        {showCard('section.upcomingWeddings') && (
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#582F8E]" />
              أعراس ومناسبات قادمة هذا الشهر
            </h3>
            <button
              onClick={() => onNavigate('bookings')}
              className="text-xs font-semibold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('dash.viewAll')}</span>
              <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
            </button>
          </div>

          <div className="space-y-3">
            {weddings.map((wed) => {
              const cust = customers.find((c) => c.id === wed.customerId);
              const wedBookings = bookings.filter((b) => b.weddingId === wed.id);
              return (
                <Card key={wed.id} className="p-4 hover:border-[#582F8E]/30 transition-all">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#1E293B]">
                          زفاف {wed.groomName} & {wed.brideName}
                        </span>
                        <StatusBadge status={wed.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#582F8E]" />
                          {wed.weddingDate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#582F8E]" />
                          {wed.venueName || wed.city}
                        </span>
                        {wed.guestCount && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{wed.guestCount} ضيف</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="soft"
                        onClick={() => onNavigate('bookings')}
                      >
                        تفاصيل الحجز
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onNavigate('messages')}
                      >
                        مراسلة العريس
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Recent Bookings Table */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#1E293B]">
                {t('dash.recentBookings')}
              </h3>
              <button
                onClick={() => onNavigate('bookings')}
                className="text-xs font-semibold text-[#582F8E] hover:underline"
              >
                عرض كافة الحجوزات
              </button>
            </div>

            <Card className="overflow-hidden">
              <table className="w-full text-xs text-start">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="py-3 px-4 font-semibold text-[#64748B] text-start">رقم الحجز</th>
                    <th className="py-3 px-4 font-semibold text-[#64748B] text-start">العميل / العريس</th>
                    <th className="py-3 px-4 font-semibold text-[#64748B] text-start">تاريخ الفعالية</th>
                    <th className="py-3 px-4 font-semibold text-[#64748B] text-start">المبلغ الإجمالي</th>
                    <th className="py-3 px-4 font-semibold text-[#64748B] text-start">حالة الحجز</th>
                    <th className="py-3 px-4 font-semibold text-[#64748B] text-start">الدفع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {recentBookings.map((b) => {
                    const cust = customers.find((c) => c.id === b.customerId);
                    return (
                      <tr key={b.id} className="hover:bg-[#F8FAFC]/70">
                        <td className="py-3 px-4 font-mono font-bold text-[#582F8E]">
                          {b.bookingNumber}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#1E293B]">
                          {cust?.name || 'عميل'}
                        </td>
                        <td className="py-3 px-4 text-[#64748B]">{b.eventDate}</td>
                        <td className="py-3 px-4 font-bold text-[#1E293B]">
                          {b.totalAmount.toLocaleString()} {currency}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={b.paymentStatus} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          </div>
        </div>
        )}

        {/* Right Column: Quick Operations & Performance Summary */}
        <div className="space-y-4">
          {/* Quick Operations Card */}
          {showCard('card.quickActions') && (
          <Card className="p-4 space-y-3">
            <h4 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
              إجراءات سريعة لمزود الخدمة
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {showCard('action.newBooking') && (
              <button
                onClick={onOpenQuickBooking}
                className="w-full flex items-center justify-between p-3 rounded-[12px] bg-[#F8FAFC] hover:bg-[#F3EAFA] border border-[#E2E8F0] hover:border-[#582F8E]/30 text-start transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#582F8E] text-white flex items-center justify-center">
                    <CalendarDays className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#1E293B] group-hover:text-[#582F8E]">
                      تسجيل حجز زفاف جديد
                    </p>
                    <p className="text-[10px] text-[#64748B]">تحديد التاريخ، الباقة، والعميل</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#582F8E]" />
              </button>
              )}

              {showCard('action.newInvoice') && (
              <button
                onClick={() => onNavigate('invoices')}
                className="w-full flex items-center justify-between p-3 rounded-[12px] bg-[#F8FAFC] hover:bg-[#F3EAFA] border border-[#E2E8F0] hover:border-[#582F8E]/30 text-start transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#582F8E] text-white flex items-center justify-center">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#1E293B] group-hover:text-[#582F8E]">
                      إصدار فاتورة ضريبية
                    </p>
                    <p className="text-[10px] text-[#64748B]">إصدار فواتير وسندات استحقاق معتمدة</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#582F8E]" />
              </button>
              )}

              {showCard('action.messages') && (
              <button
                onClick={() => onNavigate('messages')}
                className="w-full flex items-center justify-between p-3 rounded-[12px] bg-[#F8FAFC] hover:bg-[#F3EAFA] border border-[#E2E8F0] hover:border-[#582F8E]/30 text-start transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#582F8E] text-white flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#1E293B] group-hover:text-[#582F8E]">
                      محادثات العرسان والعملاء
                    </p>
                    <p className="text-[10px] text-[#64748B]">تنسيق البروفات وتأكيدات المواعيد</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#582F8E]" />
              </button>
              )}
            </div>
          </Card>
          )}

          {/* Module Readiness Card */}
          {showCard('card.moduleReadiness') && (
          <Card className="p-4 space-y-3 bg-gradient-to-br from-white to-[#F8FAFC]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1E293B]">حالة تكامل المنظومة</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              تعمل جميع الأنشطة والفروع المرتبطة بحساب المزود على قاعدة بيانات مركزية مشتركة للعملاء والفواتير والتقارير.
            </p>
            <div className="pt-2 border-t border-[#E2E8F0] text-xs space-y-1.5">
              <div className="flex justify-between text-[#64748B]">
                <span>الفروع المربوطة:</span>
                <span className="font-semibold text-[#1E293B]">
                  {storage.getBranches(businessId).length} فروع
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>فريق العمل الميداني:</span>
                <span className="font-semibold text-[#1E293B]">
                  {storage.getEmployees(businessId).length} موظفين
                </span>
              </div>
            </div>
          </Card>
          )}
        </div>
      </div>
    </div>
  );
};
