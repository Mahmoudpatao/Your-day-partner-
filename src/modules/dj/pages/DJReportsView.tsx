import React, { useMemo } from 'react';
import { storage } from '../../../services/storage';
import { djStorage } from '../services/djStorage';
import { useAuth } from '../../../context/AuthContext';
import { DJ_GENRE_LABELS, DJGenre } from '../types';
import {
  BarChart3,
  TrendingUp,
  Receipt,
  CreditCard,
  Music,
  Users,
  Sparkles,
  Speaker,
  Download,
  DollarSign,
  PieChart,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const DJReportsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, isTaxEnabled, taxRate } = useAuth();
  const [period, setPeriod] = React.useState<'all' | 'today' | 'this_week' | 'this_month' | 'this_year'>('all');

  const allBookings = useMemo(() => {
    return storage.getBookings(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId]);

  const activeBookings = useMemo(() => {
    let list = allBookings.filter((b) => !!b.djDetails && b.status !== 'cancelled');
    if (period === 'all') return list;

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    if (period === 'today') {
      return list.filter((b) => b.eventDate === todayStr);
    }
    if (period === 'this_week') {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(now.getDate() - 7);
      const weekStr = oneWeekAgo.toISOString().split('T')[0];
      return list.filter((b) => b.eventDate >= weekStr);
    }
    if (period === 'this_month') {
      const monthPrefix = todayStr.slice(0, 7); // YYYY-MM
      return list.filter((b) => b.eventDate.startsWith(monthPrefix));
    }
    if (period === 'this_year') {
      const yearPrefix = todayStr.slice(0, 4); // YYYY
      return list.filter((b) => b.eventDate.startsWith(yearPrefix));
    }
    return list;
  }, [allBookings, period]);

  const invoices = useMemo(() => {
    return storage.getInvoices(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId]);

  const djs = useMemo(() => {
    return djStorage.getDJs(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId]);

  const packages = useMemo(() => {
    return djStorage.getPackages(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId]);

  const equipment = useMemo(() => {
    return djStorage.getEquipment(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId]);

  // Financial Metrics
  const grossBookingsTotal = activeBookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalPaid = activeBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
  const totalOutstanding = Math.max(0, grossBookingsTotal - totalPaid);

  const appliedTaxRate = isTaxEnabled ? taxRate : 0;
  const netTaxableRevenue = appliedTaxRate > 0
    ? Math.round((grossBookingsTotal / (1 + appliedTaxRate / 100)) * 100) / 100
    : grossBookingsTotal;
  const taxCollected = Math.round((grossBookingsTotal - netTaxableRevenue) * 100) / 100;

  // Revenue by Package
  const packageStats = useMemo(() => {
    const stats: Record<string, { name: string; count: number; revenue: number }> = {};
    activeBookings.forEach((b) => {
      const pkgName = b.djDetails?.packageName || 'باقة مخصصة';
      if (!stats[pkgName]) stats[pkgName] = { name: pkgName, count: 0, revenue: 0 };
      stats[pkgName].count += 1;
      stats[pkgName].revenue += b.totalAmount;
    });
    return Object.values(stats).sort((a, b) => b.revenue - a.revenue);
  }, [activeBookings]);

  // DJ Performance: Events count & revenue generated
  const djPerformance = useMemo(() => {
    const perf: Record<string, { djName: string; eventsCount: number; totalRevenue: number; rating: number }> = {};
    djs.forEach((d) => {
      perf[d.id] = {
        djName: d.displayName || d.name,
        eventsCount: 0,
        totalRevenue: 0,
        rating: d.rating,
      };
    });

    activeBookings.forEach((b) => {
      const djId = b.djDetails?.djId;
      if (djId && perf[djId]) {
        perf[djId].eventsCount += 1;
        perf[djId].totalRevenue += b.totalAmount;
      }
    });

    return Object.values(perf).sort((a, b) => b.eventsCount - a.eventsCount);
  }, [activeBookings, djs]);

  // Genre distribution
  const genreStats = useMemo(() => {
    const counts: Record<string, number> = {};
    activeBookings.forEach((b) => {
      b.djDetails?.songRequests?.preferredGenres?.forEach((g) => {
        counts[g] = (counts[g] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([genre, count]) => ({
        genre: genre as DJGenre,
        label: DJ_GENRE_LABELS[genre as DJGenre] || genre,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [activeBookings]);

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#582F8E]" />
            <span>تقارير الأداء والإيرادات الموسيقية (DJ Analytics & Reports)</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إيرادات الباقات، مؤشرات أداء الفنانين، استغلال معدات الصوت، والألوان الموسيقية الأكثر طلباً
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 text-xs font-bold"
        >
          <Download className="w-4 h-4" />
          <span>تصدير / طباعة التقرير</span>
        </Button>
      </div>

      {/* Date Period Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all' as const, label: 'كافة الفترات (All Time)' },
          { id: 'today' as const, label: 'اليوم (Today)' },
          { id: 'this_week' as const, label: 'هذا الأسبوع (This Week)' },
          { id: 'this_month' as const, label: 'هذا الشهر (This Month)' },
          { id: 'this_year' as const, label: 'هذا العام (This Year)' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setPeriod(tab.id)}
            className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              period === tab.id
                ? 'bg-[#582F8E] text-white shadow-xs'
                : 'bg-white text-[#64748B] hover:text-[#1E293B] border border-[#E2E8F0]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Financial Overview KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-semibold text-[#64748B] block">إجمالي العقود (Gross)</span>
          <span className="text-xl font-black text-[#582F8E]">
            {grossBookingsTotal.toLocaleString()} <span className="text-xs">{currency}</span>
          </span>
          <span className="text-[10px] text-[#64748B] block">{activeBookings.length} عقود زفاف</span>
        </div>

        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-semibold text-[#64748B] block">صافي الخاضع للضريبة</span>
          <span className="text-xl font-black text-[#1E293B]">
            {netTaxableRevenue.toLocaleString()} <span className="text-xs">{currency}</span>
          </span>
          <span className="text-[10px] text-[#64748B] block">قبل احتساب القيمة المضافة</span>
        </div>

        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-semibold text-[#64748B] block">الضريبة المجمعة ({appliedTaxRate}%)</span>
          <span className="text-xl font-black text-amber-700">
            {taxCollected.toLocaleString()} <span className="text-xs">{currency}</span>
          </span>
          <span className="text-[10px] text-[#64748B] block">ضريبة القيمة المضافة المصرية</span>
        </div>

        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-semibold text-[#64748B] block">المحصل فعلياً</span>
          <span className="text-xl font-black text-emerald-700">
            {totalPaid.toLocaleString()} <span className="text-xs">{currency}</span>
          </span>
          <span className="text-[10px] text-emerald-600 block">سندات قبض مسددة</span>
        </div>

        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-semibold text-[#64748B] block">المتبقي للتحصيل</span>
          <span className="text-xl font-black text-rose-700">
            {totalOutstanding.toLocaleString()} <span className="text-xs">{currency}</span>
          </span>
          <span className="text-[10px] text-rose-600 block">مستحقات قبل الحفل</span>
        </div>
      </div>

      {/* Two Column Section: Packages Revenue & DJ Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Package */}
        <div className="p-5 bg-white rounded-[18px] border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-[#1E293B] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#582F8E]" />
              <span>إيرادات ومبيعات باقات الحفلات (Package Breakdown)</span>
            </h3>
            <span className="text-xs font-bold text-[#582F8E]">
              {packageStats.length} باقات مستخدمة
            </span>
          </div>

          <div className="space-y-3">
            {packageStats.map((pkg, idx) => {
              const pct = grossBookingsTotal > 0 ? Math.round((pkg.revenue / grossBookingsTotal) * 100) : 0;
              return (
                <div key={idx} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-[#1E293B]">{pkg.name}</span>
                    <span className="text-[#582F8E]">
                      {pkg.revenue.toLocaleString()} {currency} ({pkg.count} حفلات)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#582F8E] to-purple-600 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* DJ & Team Performance */}
        <div className="p-5 bg-white rounded-[18px] border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-[#1E293B] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#582F8E]" />
              <span>أداء فناني وطواقم الدي جي (Artist Performance)</span>
            </h3>
            <span className="text-xs font-bold text-[#64748B]">إجمالي الحفلات المنجزة</span>
          </div>

          <div className="space-y-2.5">
            {djPerformance.map((item, idx) => (
              <div
                key={idx}
                className="p-3 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between text-xs"
              >
                <div>
                  <h4 className="font-extrabold text-[#1E293B]">{item.djName}</h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    التقييم: <strong className="text-amber-600">{item.rating.toFixed(1)} ★</strong> • عدد الحفلات:{' '}
                    <strong className="text-[#1E293B]">{item.eventsCount}</strong>
                  </p>
                </div>
                <div className="text-end">
                  <span className="font-black text-[#582F8E] block">
                    {item.totalRevenue.toLocaleString()} {currency}
                  </span>
                  <span className="text-[10px] text-emerald-700 font-bold">إيرادات العقد</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Two Column Section: Genres Preference & Equipment Rig Utilization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Requested Genres */}
        <div className="p-5 bg-white rounded-[18px] border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-[#1E293B] flex items-center gap-2">
              <Music className="w-4 h-4 text-[#582F8E]" />
              <span>الألوان الموسيقية الأكثر طلباً من العرسان</span>
            </h3>
            <span className="text-xs font-bold text-[#582F8E]">تحليل رغبات الحفلات</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {genreStats.map((item, idx) => (
              <div
                key={idx}
                className="p-3 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between"
              >
                <span className="font-bold text-[#1E293B]">{item.label}</span>
                <span className="bg-purple-100 text-[#582F8E] font-black px-2 py-0.5 rounded-full text-xs">
                  {item.count} حفلات
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Equipment Rig Inventory Status */}
        <div className="p-5 bg-white rounded-[18px] border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-[#1E293B] flex items-center gap-2">
              <Speaker className="w-4 h-4 text-[#582F8E]" />
              <span>استغلال عتاد الصوت والإضاءة في المخزون</span>
            </h3>
            <span className="text-xs font-bold text-[#64748B]">حالة التوفر الحالية</span>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {equipment.map((eq) => {
              const utilPct = eq.quantity > 0 ? Math.round(((eq.quantity - eq.availableQuantity) / eq.quantity) * 100) : 0;
              return (
                <div key={eq.id} className="p-2.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-[#1E293B] truncate">{eq.name}</span>
                    <span className="text-[#582F8E] shrink-0">
                      {eq.quantity - eq.availableQuantity} / {eq.quantity} مستخدم ({utilPct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        utilPct > 70 ? 'bg-rose-500' : utilPct > 30 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${utilPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
