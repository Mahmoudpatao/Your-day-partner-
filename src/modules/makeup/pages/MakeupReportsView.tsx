import React, { useMemo } from 'react';
import { BarChart3, TrendingUp, Calendar, CreditCard, Users, Sparkles, MapPin, DollarSign } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { makeupStorage } from '../services/makeupStorage';

export const MakeupReportsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_makeup_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const artists = useMemo(() => makeupStorage.getArtists(businessId, branchId), [businessId, branchId]);
  const services = useMemo(() => makeupStorage.getServices(businessId, branchId), [businessId, branchId]);

  const bookings = useMemo(() => {
    return storage.getBookings(businessId, branchId).filter((b) => !!b.makeupDetails);
  }, [businessId, branchId]);

  const payments = useMemo(() => storage.getPayments(businessId, branchId), [businessId, branchId]);

  // Aggregate Metrics
  const totalBookings = bookings.length;
  const completedBookings = bookings.filter((b) => b.status === 'completed').length;
  const activeBookings = bookings.filter((b) => b.status === 'confirmed').length;

  const totalContractedAmount = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const totalPaidAmount = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const remainingAmount = Math.max(0, totalContractedAmount - totalPaidAmount);

  // Breakdown Studio vs External
  const studioSessions = bookings.filter((b) => b.makeupDetails?.locationType === 'studio');
  const externalSessions = bookings.filter((b) => b.makeupDetails?.locationType !== 'studio');

  // Artist Performance Ranking
  const artistStats = useMemo(() => {
    return artists.map((a) => {
      const aBookings = bookings.filter((b) => b.makeupDetails?.artistId === a.id);
      const totalRev = aBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
      return {
        ...a,
        bookingsCount: aBookings.length,
        totalRevenue: totalRev,
      };
    }).sort((x, y) => y.totalRevenue - x.totalRevenue);
  }, [artists, bookings]);

  // Package Distribution
  const packageStats = useMemo(() => {
    return services.map((s) => {
      const count = bookings.filter((b) => b.makeupDetails?.packageId === s.id).length;
      return {
        ...s,
        count,
        totalAmount: count * s.price,
      };
    }).sort((x, y) => y.count - x.count);
  }, [services, bookings]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#582F8E]" />
          <span>تقارير وإيرادات قطاع التجميل والعرائس (Makeup Analytics & Revenue)</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          تحليل حجوزات العرائس، عوائد الباقات، أداء طاقم خبيرات التجميل، والتحصيل المالي بالجنيه المصري.
        </p>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-medium">إجمالي قيمة العقود والحجوزات</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900">{totalContractedAmount.toLocaleString()}</span>
            <span className="text-xs text-slate-500">{currency}</span>
          </div>
          <span className="text-[11px] text-purple-700 block font-medium">
            عبر {totalBookings} عقود مسجلة
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-medium">المتحصلات النقدية الفعلية (المدفوع)</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-emerald-600">{totalPaidAmount.toLocaleString()}</span>
            <span className="text-xs text-slate-500">{currency}</span>
          </div>
          <span className="text-[11px] text-emerald-700 block font-medium">
            نسبة التحصيل: {totalContractedAmount > 0 ? Math.round((totalPaidAmount / totalContractedAmount) * 100) : 0}%
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-medium">المستحقات المتبقية للتحصيل</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-amber-600">{remainingAmount.toLocaleString()}</span>
            <span className="text-xs text-slate-500">{currency}</span>
          </div>
          <span className="text-[11px] text-amber-700 block font-medium">
            تستحق عند تسليم الخدمة يوم الزفاف
          </span>
        </div>
      </div>

      {/* Sessions Distribution & Artist Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Artist Performance Table */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#582F8E]" />
            <span>ترتيب أداء خبيرات التجميل وإيراداتهن</span>
          </h3>

          <div className="divide-y divide-slate-100 text-xs">
            {artistStats.map((a) => (
              <div key={a.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={a.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                    alt={a.name}
                    className="w-10 h-10 rounded-full object-cover border border-purple-100"
                  />
                  <div>
                    <span className="font-bold text-slate-900 block">{a.name}</span>
                    <span className="text-[11px] text-slate-400">
                      {a.roleTitle} • {a.bookingsCount} جلسات منفذة
                    </span>
                  </div>
                </div>

                <div className="text-left">
                  <span className="font-black text-slate-900 block">
                    {a.totalRevenue.toLocaleString()} {currency}
                  </span>
                  <span className="text-[10px] text-purple-700 font-bold">★ {a.rating}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Location Breakdown & Package Demand */}
        <div className="space-y-6">
          {/* Studio vs Home/Venue */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#582F8E]" />
              <span>توزيع أماكن تقديم الخدمة</span>
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 bg-purple-50/50 rounded-xl border border-purple-100 text-center">
                <span className="text-slate-500 block text-[11px]">داخل الصالون / الاستوديو</span>
                <span className="text-xl font-black text-[#582F8E] mt-1 block">
                  {studioSessions.length} جلسة
                </span>
              </div>

              <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-100 text-center">
                <span className="text-slate-500 block text-[11px]">خدمات خارجية (منزل / فندق / قاعة)</span>
                <span className="text-xl font-black text-amber-700 mt-1 block">
                  {externalSessions.length} جلسة
                </span>
              </div>
            </div>
          </div>

          {/* Top Packages */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#582F8E]" />
              <span>الباقات الأكثر طلباً</span>
            </h3>

            <div className="space-y-2 text-xs">
              {packageStats.map((pkg) => (
                <div key={pkg.id} className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800 block">{pkg.name}</span>
                    <span className="text-[10px] text-slate-400">{pkg.price.toLocaleString()} {currency} للعروس</span>
                  </div>
                  <span className="font-bold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded-md">
                    {pkg.count} حجوزات
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
