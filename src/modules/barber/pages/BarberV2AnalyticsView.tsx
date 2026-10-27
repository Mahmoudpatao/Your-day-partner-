import React, { useState } from 'react';
import {
  Activity,
  DollarSign,
  TrendingUp,
  Percent,
  Clock,
  Scissors,
  Layers,
  ArrowUpRight,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { barberV2Storage } from '../services/barberV2Storage';
import { barberStorage } from '../services/barberStorage';
import { storage } from '../../../services/storage';
import { BarberUnitEconomicsV2 } from '../types/v2';

export const BarberV2AnalyticsView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';

  const bookings = storage.getBookings(businessId).filter((b) => b.status !== 'cancelled');

  const [selectedBookingId, setSelectedBookingId] = useState<string>(() =>
    bookings.length > 0 ? bookings[0].id : ''
  );

  let activeEconomics: BarberUnitEconomicsV2 | null = null;
  if (selectedBookingId) {
    try {
      activeEconomics = barberV2Storage.calculateBookingUnitEconomics(selectedBookingId, businessId);
    } catch {
      activeEconomics = null;
    }
  }

  // Aggregate stats across all bookings
  let totalRevenue = 0;
  let totalDirectCosts = 0;
  let totalConsumablesCost = 0;
  let totalCommissionCost = 0;
  let totalLaborMinutes = 0;

  for (const bk of bookings) {
    try {
      const econ = barberV2Storage.calculateBookingUnitEconomics(bk.id, businessId);
      totalRevenue += econ.totalRevenue;
      totalDirectCosts += econ.totalDirectCosts;
      totalConsumablesCost += econ.consumablesCost;
      totalCommissionCost += econ.barberCommissionCost;
      totalLaborMinutes += econ.laborMinutes;
    } catch {
      // Skip incomplete or legacy bookings
    }
  }

  const aggregateGrossMargin = totalRevenue - totalDirectCosts;
  const aggregateMarginPct = totalRevenue > 0 ? Math.round((aggregateGrossMargin / totalRevenue) * 100) : 0;
  const averageHourlyRate = totalLaborMinutes > 0 ? Math.round((totalRevenue / (totalLaborMinutes / 60))) : 0;

  return (
    <div className="space-y-6 font-['Cairo'] text-[#1E293B]">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold">
            <Activity className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">تحليلات واقتصاديات الكرسي (Unit Economics V2)</h1>
            <p className="text-sm text-slate-500">
              تحليل هوامش المساهمة المباشرة، تكاليف مستهلكات BOM، عمولات الحلاقين، وإنتاجية الكرسي في الساعة
            </p>
          </div>
        </div>
      </div>

      {/* Aggregate KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-medium text-slate-500">إجمالي إيرادات الحلاقة</span>
          <p className="text-2xl font-bold text-[#1E293B] mt-1">{totalRevenue.toLocaleString()} ج.م</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-medium text-slate-500">إجمالي هامش الربح المباشر</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{aggregateGrossMargin.toLocaleString()} ج.م</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-medium text-slate-500">نسبة الهامش الإجمالي</span>
          <p className="text-2xl font-bold text-[#582F8E] mt-1">{aggregateMarginPct}%</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <span className="text-xs font-medium text-slate-500">متوسط إنتاجية الكرسي بالساعة</span>
          <p className="text-2xl font-bold text-slate-800 mt-1">{averageHourlyRate.toLocaleString()} ج.م/س</p>
        </div>
      </div>

      {/* Booking Unit Economics Deep-Dive */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-lg font-bold text-[#1E293B]">تشريح اقتصاديات حجز محدد (Booking Unit Economics)</h2>
            <p className="text-xs text-slate-500">اختر أحد الحجوزات لمعاينة تفصيل الإيرادات والتكاليف المباشرة</p>
          </div>

          <div className="w-full sm:w-72">
            <select
              value={selectedBookingId}
              onChange={(e) => setSelectedBookingId(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm font-medium focus:outline-none focus:border-[#582F8E]"
            >
              <option value="">-- اختر الحجز --</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bookingNumber} - {b.eventDate} ({b.totalAmount} ج.م)
                </option>
              ))}
            </select>
          </div>
        </div>

        {activeEconomics ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Revenue Breakdown */}
            <div className="space-y-4 p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <h3 className="font-bold text-sm text-[#1E293B] flex items-center justify-between">
                <span>بند الإيرادات</span>
                <span className="text-[#582F8E] font-bold">{activeEconomics.totalRevenue} ج.م</span>
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0]">
                  <span className="text-slate-600">إيرادات الخدمات الأساسية ورفقاء العريس:</span>
                  <span className="font-bold text-[#1E293B]">{activeEconomics.serviceRevenue} ج.م</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0]">
                  <span className="text-slate-600">إيرادات الماسكات والإضافات:</span>
                  <span className="font-bold text-[#1E293B]">{activeEconomics.addonsRevenue} ج.م</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0]">
                  <span className="text-slate-600">رسوم الانتقال والزيارة الخارجية:</span>
                  <span className="font-bold text-[#1E293B]">{activeEconomics.travelFeeRevenue} ج.م</span>
                </div>
              </div>
            </div>

            {/* Direct Costs Breakdown */}
            <div className="space-y-4 p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <h3 className="font-bold text-sm text-[#1E293B] flex items-center justify-between">
                <span>التكاليف المباشرة وهامش الربح</span>
                <span className="text-emerald-700 font-bold">صافي: {activeEconomics.grossMarginAmount} ج.م ({activeEconomics.grossMarginPercentage}%)</span>
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0]">
                  <span className="text-slate-600">مستهلكات وخامات الحلاقة (BOM):</span>
                  <span className="font-bold text-rose-700">{activeEconomics.consumablesCost} ج.م</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0]">
                  <span className="text-slate-600">عمولة الحلاق المباشرة:</span>
                  <span className="font-bold text-rose-700">{activeEconomics.barberCommissionCost} ج.م</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0]">
                  <span className="text-slate-600">مصاريف الانتقال والوقود:</span>
                  <span className="font-bold text-rose-700">{activeEconomics.travelExpenseCost} ج.م</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-[#582F8E]/5 border border-[#582F8E]/20">
                  <span className="font-bold text-[#582F8E]">إنتاجية الكرسي المحققة:</span>
                  <span className="font-bold text-[#582F8E]">{activeEconomics.revenuePerChairHour} ج.م / ساعة كرسي</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500">
            يرجى اختيار حجز لعرض بيانات الاقتصاديات الفردية.
          </div>
        )}
      </div>
    </div>
  );
};
