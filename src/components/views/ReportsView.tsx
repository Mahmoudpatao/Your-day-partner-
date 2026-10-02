import React from 'react';
import {
  BarChart3,
  Download,
  Calendar,
  Building2,
  DollarSign,
  TrendingUp,
  PieChart,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { MetricCard } from '../common/MetricCard';

export const ReportsView: React.FC = () => {
  const { currentProvider, currency } = useAuth();
  const { t } = useLanguage();

  const businesses = storage.getBusinesses(currentProvider?.id);
  const allBookings = storage.getBookings();
  const allInvoices = storage.getInvoices();
  const allPayments = storage.getPayments();

  const totalBilled = allInvoices.reduce((sum, i) => sum + i.totalAmount, 0);
  const totalCollected = allPayments
    .filter((p) => p.status === 'successful')
    .reduce((sum, p) => sum + p.amount, 0);
  const totalReceivables = Math.max(0, totalBilled - totalCollected);
  const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  // Breakdown per business
  const businessBreakdown = businesses.map((biz) => {
    const bizBookings = allBookings.filter((b) => b.businessId === biz.id);
    const bizInvoices = allInvoices.filter((i) => i.businessId === biz.id);
    const bizRevenue = allPayments
      .filter((p) => p.businessId === biz.id && p.status === 'successful')
      .reduce((sum, p) => sum + p.amount, 0);
    return {
      id: biz.id,
      name: biz.name,
      bookingsCount: bizBookings.length,
      revenue: bizRevenue,
      invoiced: bizInvoices.reduce((sum, i) => sum + i.totalAmount, 0),
    };
  });

  const handleExportCSV = () => {
    const headers = ['النشاط التجاري', 'عدد الحجوزات', `إجمالي الفواتير (${currency})`, `المتحصلات الفعلية (${currency})`];
    const rows = businessBreakdown.map((b) => [
      `"${b.name}"`,
      b.bookingsCount,
      b.invoiced,
      b.revenue,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `تقرير_أداء_الأعراس_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.reports')}</h2>
          <p className="text-xs text-[#64748B]">
            التحليلات المالية والتشغيلية الموحدة لكافة أنشطة وفروع المزود
          </p>
        </div>
        <Button
          variant="outline"
          icon={<Download className="w-4 h-4 text-[#582F8E]" />}
          onClick={handleExportCSV}
        >
          {t('btn.export')} (CSV)
        </Button>
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="إجمالي الفواتير المفوترة"
          value={`${totalBilled.toLocaleString()} ${currency}`}
          subtitle="كافة الأنشطة والفروع"
          icon={<DollarSign className="w-5 h-5" />}
        />
        <MetricCard
          title="المتحصلات النقدية والبنكية"
          value={`${totalCollected.toLocaleString()} ${currency}`}
          subtitle={`نسبة التحصيل: ${collectionRate}%`}
          trend={{ value: 'سيولة متوفرة', isPositive: true }}
          icon={<TrendingUp className="w-5 h-5 text-emerald-700" />}
        />
        <MetricCard
          title="المستحقات المعلقة"
          value={`${totalReceivables.toLocaleString()} ${currency}`}
          subtitle="أرصدة بانتظار السداد"
          icon={<BarChart3 className="w-5 h-5 text-amber-600" />}
        />
        <MetricCard
          title="إجمالي حجوزات الزفاف"
          value={allBookings.length}
          subtitle="عبر كافة الفروع"
          icon={<Calendar className="w-5 h-5" />}
        />
      </div>

      {/* Business Performance Breakdown Table */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] bg-white flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#1E293B]">
              توزيع الإيرادات والأداء بحسب الأنشطة التجارية
            </h3>
            <p className="text-xs text-[#64748B]">
              مقارنة بين قطاعات القاعات، الأزياء، السيارات، والإكسسوارات
            </p>
          </div>
          <span className="text-xs font-semibold text-[#582F8E] bg-[#F3EAFA] px-2.5 py-1 rounded">
            {businesses.length} أنشطة مسجلة
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
              <tr>
                <th className="py-3 px-4 font-semibold text-[#64748B] text-start">النشاط التجاري</th>
                <th className="py-3 px-4 font-semibold text-[#64748B] text-center">عدد الحجوزات</th>
                <th className="py-3 px-4 font-semibold text-[#64748B] text-start">إجمالي المفوتر</th>
                <th className="py-3 px-4 font-semibold text-[#64748B] text-start">المتحصل الفعلي</th>
                <th className="py-3 px-4 font-semibold text-[#64748B] text-start">نسبة التحصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {businessBreakdown.map((item) => {
                const percent =
                  item.invoiced > 0 ? Math.round((item.revenue / item.invoiced) * 100) : 0;
                return (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 px-4 font-bold text-[#1E293B] flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#F3EAFA] text-[#582F8E] flex items-center justify-center">
                        <Building2 className="w-3.5 h-3.5" />
                      </div>
                      <span>{item.name}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-semibold text-[#582F8E]">
                      {item.bookingsCount}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-medium text-[#475569]">
                      {item.invoiced.toLocaleString()} ر.س
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                      {item.revenue.toLocaleString()} ر.س
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-[#E2E8F0] h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#582F8E] h-full rounded-full"
                            style={{ width: `${Math.min(percent, 100)}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-bold text-[#1E293B]">
                          {percent}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
