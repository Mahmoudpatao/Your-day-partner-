import React from 'react';
import {
  BarChart3,
  Download,
  Building2,
  DollarSign,
  TrendingUp,
  Percent,
  Calendar,
  Users,
  Package,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { hallStorage } from '../services/hallStorage';
import { Card } from '../../../components/common/Card';
import { Button } from '../../../components/common/Button';
import { MetricCard } from '../../../components/common/MetricCard';

export const HallReportsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();

  const halls = hallStorage.getHalls(currentBusiness?.id, currentBranchId);
  const packages = hallStorage.getPackages(currentBusiness?.id);
  const branches = storage.getBranches(currentBusiness?.id);
  const bookings = storage.getBookings(currentBusiness?.id, currentBranchId);
  const invoices = storage.getInvoices(currentBusiness?.id, currentBranchId);
  const payments = storage.getPayments(currentBusiness?.id, currentBranchId);

  const totalBilled = invoices.reduce((sum, i) => sum + i.totalAmount, 0);
  const totalCollected = payments
    .filter((p) => p.status === 'successful')
    .reduce((sum, p) => sum + p.amount, 0);
  const totalReceivables = Math.max(0, totalBilled - totalCollected);

  const avgBookingValue =
    bookings.length > 0 ? Math.round(totalBilled / bookings.length) : 0;
  const cancellationRate =
    bookings.length > 0
      ? Math.round(
          (bookings.filter((b) => b.status === 'cancelled').length / bookings.length) * 100
        )
      : 0;

  // Breakdown per Hall
  const hallBreakdown = halls.map((hall) => {
    const hallBookings = bookings.filter(
      (b) =>
        b.hallDetails?.hallId === hall.id ||
        (hall.id === 'hall_baron_royal' && b.serviceIds.includes('srv_hall_royal'))
    );
    const hallInvoiced = hallBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const hallPaid = hallBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);

    return {
      id: hall.id,
      name: hall.name,
      bookingsCount: hallBookings.length,
      invoiced: hallInvoiced,
      collected: hallPaid,
      occupancy: Math.min(100, hallBookings.length * 12),
    };
  });

  // Breakdown per Package
  const packageBreakdown = packages.map((pkg) => {
    const pkgBookings = bookings.filter((b) => b.hallDetails?.packageId === pkg.id);
    const pkgRevenue = pkgBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    return {
      id: pkg.id,
      name: pkg.name,
      price: pkg.price,
      count: pkgBookings.length,
      totalRevenue: pkgRevenue,
    };
  });

  const handleExportCSV = () => {
    const headers = ['اسم القاعة', 'عدد الحجوزات', `إجمالي التعاقدات (${currency})`, `المتحصل الفعلي (${currency})`, 'معدل الإشغال'];
    const rows = hallBreakdown.map((h) => [
      `"${h.name}"`,
      h.bookingsCount,
      h.invoiced,
      h.collected,
      `"${h.occupancy}%"`,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `hall_reports_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#582F8E]" />
            تقارير وإحصائيات قاعات الأعراس
          </h2>
          <p className="text-xs text-[#64748B]">
            تحليل الإيرادات حسب القاعة، متوسط قيمة العقود، نسب الإشغال، ومردود باقات الزفاف
          </p>
        </div>

        <Button
          variant="outline"
          icon={<Download className="w-4 h-4" />}
          onClick={handleExportCSV}
        >
          تصدير التقرير (CSV)
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="إجمالي تعاقدات القاعات"
          value={`${totalBilled.toLocaleString()} ${currency}`}
          subtitle={`${bookings.length} حجوزات مسجلة`}
          icon={<DollarSign className="w-5 h-5 text-[#582F8E]" />}
        />
        <MetricCard
          title="المتحصلات النقدية والبنكية"
          value={`${totalCollected.toLocaleString()} ${currency}`}
          subtitle={`${Math.round((totalCollected / (totalBilled || 1)) * 100)}% معدل التحصيل`}
          icon={<TrendingUp className="w-5 h-5 text-emerald-600" />}
        />
        <MetricCard
          title="متوسط قيمة عقد الزفاف"
          value={`${avgBookingValue.toLocaleString()} ${currency}`}
          subtitle="لكل حفل زفاف بالقاعة"
          icon={<Package className="w-5 h-5 text-purple-600" />}
        />
        <MetricCard
          title="نسبة إلغاء الحجوزات"
          value={`${cancellationRate}%`}
          subtitle="معدل إلغاء التعاقدات"
          icon={<Percent className="w-5 h-5 text-slate-500" />}
        />
      </div>

      {/* Table: Revenue by Hall */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
          <div>
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#582F8E]" />
              أداء وإيرادات القاعات
            </h3>
            <p className="text-[11px] text-[#64748B]">
              مقارنة مبيعات ومعدلات إشغال كل قاعة على حدة
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] text-[11px]">
                <th className="pb-3 text-start font-bold">اسم القاعة</th>
                <th className="pb-3 text-center font-bold">عدد الحجوزات</th>
                <th className="pb-3 text-end font-bold">إجمالي الفواتير ({currency})</th>
                <th className="pb-3 text-end font-bold">المتحصل الفعلي ({currency})</th>
                <th className="pb-3 text-end font-bold">معدل الإشغال التقديري</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {hallBreakdown.map((h) => (
                <tr key={h.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 font-bold text-[#1E293B]">{h.name}</td>
                  <td className="py-3 text-center font-semibold">{h.bookingsCount}</td>
                  <td className="py-3 text-end font-mono font-bold text-[#1E293B]">
                    {h.invoiced.toLocaleString()}
                  </td>
                  <td className="py-3 text-end font-mono font-bold text-emerald-600">
                    {h.collected.toLocaleString()}
                  </td>
                  <td className="py-3 text-end">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-[#582F8E]">
                      {h.occupancy}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Table: Revenue by Package */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
          <div>
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#582F8E]" />
              أداء باقات الزفاف والأعراس
            </h3>
            <p className="text-[11px] text-[#64748B]">
              إقبال العرسان على الباقات وحصيلة إيرادات كل باقة
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] text-[11px]">
                <th className="pb-3 text-start font-bold">اسم باقة الزفاف</th>
                <th className="pb-3 text-center font-bold">سعر الباقة ({currency})</th>
                <th className="pb-3 text-center font-bold">مرات الحجز والتعاقد</th>
                <th className="pb-3 text-end font-bold">إجمالي مبيعات الباقة ({currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {packageBreakdown.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 font-bold text-[#1E293B]">{pkg.name}</td>
                  <td className="py-3 text-center font-mono font-semibold">
                    {pkg.price.toLocaleString()}
                  </td>
                  <td className="py-3 text-center font-bold text-[#582F8E]">{pkg.count}</td>
                  <td className="py-3 text-end font-mono font-bold text-[#1E293B]">
                    {pkg.totalRevenue.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
