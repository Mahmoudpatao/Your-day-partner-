import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { barberStorage } from '../services/barberStorage';
import {
  BarChart3,
  DollarSign,
  TrendingUp,
  Scissors,
  Users,
  Calendar,
  Sparkles,
  MapPin,
} from 'lucide-react';

export const BarberReportsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';
  const branches = storage.getBranches(businessId);

  const [selectedBranch, setSelectedBranch] = useState(currentBranchId);

  const barbers = barberStorage.getBarbers(businessId, selectedBranch === 'all' ? undefined : selectedBranch);
  const services = barberStorage.getServices(businessId);
  const bookings = storage
    .getBookings(businessId, selectedBranch === 'all' ? undefined : selectedBranch)
    .filter((b) => !!b.barberDetails);

  const totalBookings = bookings.length;
  const completedBookings = bookings.filter((b) => b.status === 'completed').length;
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed').length;
  const cancelledBookings = bookings.filter((b) => b.status === 'cancelled').length;
  const walkInBookings = bookings.filter((b) => b.barberDetails?.isWalkIn).length;

  const totalInvoiced = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const totalPaid = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.paidAmount || 0), 0);

  const outstanding = Math.max(0, totalInvoiced - totalPaid);

  const companionRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.barberDetails?.companionTotal || 0), 0);

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#582F8E]" />
            تقارير وإيرادات صالون الحلاقة والعناية
          </h2>
          <p className="text-xs text-slate-500">
            تحليل الإيرادات، أداء الحلاقين، إيرادات باقات العريس ورفقاء الزفاف، ونسب التحصيل.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-semibold">تصفية الفرع:</span>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          >
            <option value="all">كافة الفروع</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Financial Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs text-slate-500 font-bold block">إجمالي العقود والحجوزات</span>
          <div className="text-xl font-extrabold text-slate-800">
            {totalInvoiced.toLocaleString()} {currency}
          </div>
          <span className="text-[11px] text-slate-400">قيمة كافة المواعيد المعتمدة</span>
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs text-slate-500 font-bold block">المبالغ المحصلة فعلياً</span>
          <div className="text-xl font-extrabold text-emerald-700">
            {totalPaid.toLocaleString()} {currency}
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold">عبر العربون والدفعات</span>
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs text-slate-500 font-bold block">المتبقي للتحصيل</span>
          <div className="text-xl font-extrabold text-rose-700">
            {outstanding.toLocaleString()} {currency}
          </div>
          <span className="text-[11px] text-slate-400">مستحقات يوم الموعد</span>
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs text-slate-500 font-bold block">إيرادات رفقاء العريس</span>
          <div className="text-xl font-extrabold text-purple-700">
            {companionRevenue.toLocaleString()} {currency}
          </div>
          <span className="text-[11px] text-purple-600 font-semibold">حلاقة جماعية ومرافقين</span>
        </div>
      </div>

      {/* Performance by Barber */}
      <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Scissors className="w-4 h-4 text-[#582F8E]" />
          <h3 className="font-bold text-slate-800 text-sm">أداء طاقم الحلاقين والمصففين</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3">الحلاق</th>
                <th className="p-3">المستوى الوظيفي</th>
                <th className="p-3">رقم الكرسي</th>
                <th className="p-3">عدد المواعيد</th>
                <th className="p-3">إجمالي الإيراد المحقق</th>
                <th className="p-3">نسبة العمولة المقدرة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {barbers.map((barber) => {
                const bBookings = bookings.filter(
                  (b) => b.barberDetails?.barberId === barber.id && b.status !== 'cancelled'
                );
                const barberRev = bBookings.reduce((sum, b) => sum + b.totalAmount, 0);
                const estimatedComm = (barberRev * (barber.commissionRate || 25)) / 100;

                return (
                  <tr key={barber.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-bold text-slate-800">{barber.name}</td>
                    <td className="p-3 text-slate-500">
                      {barber.roleTitle === 'master_barber' ? 'Master Barber' : 'حلاق'}
                    </td>
                    <td className="p-3 text-slate-600">كرسي #{barber.chairNumber || 1}</td>
                    <td className="p-3 font-bold text-slate-800">{bBookings.length} موعد</td>
                    <td className="p-3 font-extrabold text-[#582F8E]">
                      {barberRev.toLocaleString()} {currency}
                    </td>
                    <td className="p-3 font-semibold text-emerald-700">
                      {estimatedComm.toLocaleString()} {currency} ({barber.commissionRate || 25}%)
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Services & Package Popularity */}
      <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sparkles className="w-4 h-4 text-[#582F8E]" />
          <h3 className="font-bold text-slate-800 text-sm">الباقات والخدمات الأكثر طلباً</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {services.map((service) => {
            const count = bookings.filter(
              (b) => b.barberDetails?.serviceId === service.id && b.status !== 'cancelled'
            ).length;
            const rev = count * service.price;

            return (
              <div
                key={service.id}
                className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
              >
                <div>
                  <h5 className="font-bold text-slate-800">{service.name}</h5>
                  <span className="text-slate-500 text-[11px] block mt-0.5">
                    السعر: {service.price} {currency}
                  </span>
                </div>
                <div className="text-left">
                  <span className="font-extrabold text-[#582F8E] text-sm block">{count} حجز</span>
                  <span className="text-slate-400 text-[10px]">{rev.toLocaleString()} {currency}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
