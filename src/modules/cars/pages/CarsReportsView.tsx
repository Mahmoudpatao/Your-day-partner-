import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { carStorage } from '../services/carStorage';
import {
  TrendingUp,
  Calendar,
  CreditCard,
  Car,
  UserCheck,
  Receipt,
  Download,
  Filter,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

type PeriodType = 'today' | 'this_week' | 'this_month' | 'this_year' | 'all';

export const CarsReportsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_cars_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [period, setPeriod] = useState<PeriodType>('this_month');

  const { bookings, invoices, payments } = useMemo(() => {
    return carStorage.getCarReports(businessId, branchId);
  }, [businessId, branchId]);

  const vehicles = useMemo(() => carStorage.getVehicles(businessId, branchId), [businessId, branchId]);
  const drivers = useMemo(() => carStorage.getDrivers(businessId, branchId), [businessId, branchId]);

  // Filter by period
  const filteredBookings = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    return bookings.filter((b) => {
      const bDate = b.eventDate;
      if (period === 'all') return true;
      if (period === 'today') return bDate === todayStr;

      const dateObj = new Date(bDate);
      if (period === 'this_month') {
        return (
          dateObj.getFullYear() === now.getFullYear() &&
          dateObj.getMonth() === now.getMonth()
        );
      }
      if (period === 'this_year') {
        return dateObj.getFullYear() === now.getFullYear();
      }
      if (period === 'this_week') {
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        return dateObj >= startOfWeek && dateObj <= now;
      }
      return true;
    });
  }, [bookings, period]);

  const totalRevenue = useMemo(() => {
    return filteredBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
  }, [filteredBookings]);

  const totalContractValue = useMemo(() => {
    return filteredBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  }, [filteredBookings]);

  const outstandingBalance = Math.max(0, totalContractValue - totalRevenue);

  // Category breakdown
  const categoryStats = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredBookings.forEach((b) => {
      const cat = b.carDetails?.vehicleCategory || 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [filteredBookings]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#582F8E]" />
            <span>تقارير أسطول سيارات الزفاف والإيرادات</span>
          </h2>
          <p className="text-xs text-[#64748B]">
            تحليل معدلات إشغال السيارات، كفاءة السائقين، والتحصيل المالي بالجنيه المصري
          </p>
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#E2E8F0]">
          {[
            { id: 'today', label: 'اليوم' },
            { id: 'this_week', label: 'الأسبوع' },
            { id: 'this_month', label: 'الشهر الحالي' },
            { id: 'this_year', label: 'هذا العام' },
            { id: 'all', label: 'كافة الفترات' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setPeriod(item.id as PeriodType)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                period === item.id
                  ? 'bg-[#582F8E] text-white font-bold shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block mb-2">إجمالي رحلات الزفاف</span>
          <span className="text-2xl font-black text-[#1E293B]">{filteredBookings.length}</span>
          <span className="text-xs text-[#64748B] block mt-1">مشوار زفاف منفذ ومجدول</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-[#64748B] block mb-2">إجمالي قيمة العقود</span>
          <span className="text-2xl font-black text-[#1E293B]">{totalContractValue.toLocaleString()}</span>
          <span className="text-xs text-[#64748B] block mt-1">{currency}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-emerald-700 block mb-2">الإيرادات المحصلة فعلياً</span>
          <span className="text-2xl font-black text-emerald-700">{totalRevenue.toLocaleString()}</span>
          <span className="text-xs text-[#64748B] block mt-1">{currency} سندات قبض مسددة</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-bold text-amber-700 block mb-2">المتبقي المطلوب تحصيله</span>
          <span className="text-2xl font-black text-amber-700">{outstandingBalance.toLocaleString()}</span>
          <span className="text-xs text-[#64748B] block mt-1">{currency}</span>
        </div>
      </div>

      {/* Category Utilization & Trips Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
          <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
            <Car className="w-4 h-4 text-[#582F8E]" />
            <span>الفئات الأكثر طلباً في الزفاف</span>
          </h3>

          <div className="space-y-3">
            {categoryStats.length > 0 ? (
              categoryStats.map(([cat, count]) => (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1E293B]">{cat}</span>
                    <span className="text-[#64748B] font-bold">{count} مشاوير</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#582F8E] rounded-full"
                      style={{
                        width: `${Math.min(100, (count / (filteredBookings.length || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-xs text-[#64748B]">
                لا توجد بيانات للفترة المحددة
              </div>
            )}
          </div>
        </div>

        {/* Trips Log */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
          <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#582F8E]" />
            <span>سجل رحلات وعقود سيارات الزفاف للفترة المحددة</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="pb-3 font-semibold">رقم العقد</th>
                  <th className="pb-3 font-semibold">السيارة والسائق</th>
                  <th className="pb-3 font-semibold">تاريخ المشوار</th>
                  <th className="pb-3 font-semibold">الإجمالي</th>
                  <th className="pb-3 font-semibold">المسدد</th>
                  <th className="pb-3 font-semibold">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 font-bold text-[#582F8E]">{b.bookingNumber}</td>
                    <td className="py-3">
                      <span className="font-bold text-[#1E293B] block">{b.carDetails?.vehicleName}</span>
                      <span className="text-[10px] text-[#64748B]">{b.carDetails?.driverName || 'بدون سائق'}</span>
                    </td>
                    <td className="py-3">{b.eventDate}</td>
                    <td className="py-3 font-bold">{b.totalAmount.toLocaleString()} {currency}</td>
                    <td className="py-3 font-bold text-emerald-700">{b.paidAmount?.toLocaleString() || 0} {currency}</td>
                    <td className="py-3">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredBookings.length === 0 && (
              <div className="text-center py-8 text-xs text-[#64748B]">
                لا توجد عقود مسجلة في هذه الفترة
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
