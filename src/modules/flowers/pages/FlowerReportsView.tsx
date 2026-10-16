import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { flowerStorage } from '../services/flowerStorage';
import {
  BarChart3,
  TrendingUp,
  Flower2,
  Calendar,
  Layers,
  Truck,
  Sparkles,
  PieChart,
  Printer,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const FlowerReportsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';
  const branches = storage.getBranches(businessId);

  const [selectedBranch, setSelectedBranch] = useState(currentBranchId);

  const products = flowerStorage.getProducts(businessId, selectedBranch === 'all' ? undefined : selectedBranch);
  const arrangements = flowerStorage.getArrangements(businessId, selectedBranch === 'all' ? undefined : selectedBranch);
  const packages = flowerStorage.getPackages(businessId);
  const bookings = storage
    .getBookings(businessId, selectedBranch === 'all' ? undefined : selectedBranch)
    .filter((b) => !!b.flowerDetails);

  const activeBookings = bookings.filter((b) => b.status !== 'cancelled');
  const totalInvoiced = activeBookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalCollected = activeBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
  const outstandingBalance = Math.max(0, totalInvoiced - totalCollected);

  // Revenue categories breakdown
  let packagesRevenue = 0;
  let arrangementsRevenue = 0;
  let servicesRevenue = 0;
  let deliveryRevenue = 0;
  let setupRevenue = 0;

  activeBookings.forEach((b) => {
    const d = b.flowerDetails;
    if (d) {
      packagesRevenue += d.snapshotBasePrice || 0;
      arrangementsRevenue += d.snapshotArrangementsTotal || 0;
      servicesRevenue += d.snapshotServicesTotal || 0;
      deliveryRevenue += d.snapshotDeliveryFee || 0;
      setupRevenue += d.snapshotSetupFee || 0;
    }
  });

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#582F8E]" />
            تقارير ومؤشرات أداء إيرادات الزهور والديكور
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تحليل المبيعات، توزيع الإيرادات حسب الباقات والمسكات والتركيب الميداني، ونسب التحصيل.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          >
            <option value="all">كافة الفروع</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            className="flex items-center gap-1.5 text-xs"
            onClick={() => window.print()}
          >
            <Printer className="w-3.5 h-3.5" />
            طباعة التقرير
          </Button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">إجمالي قيمة التعاقدات</p>
          <h3 className="text-xl font-black text-slate-800 mt-1">
            {totalInvoiced.toLocaleString()} <span className="text-xs font-normal text-slate-500">{currency || 'ج.م'}</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-1">من {activeBookings.length} تعاقد زهور مؤكد</p>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">المحصل الفعلي (العربون والمدفوعات)</p>
          <h3 className="text-xl font-black text-emerald-600 mt-1">
            {totalCollected.toLocaleString()} <span className="text-xs font-normal text-slate-500">{currency || 'ج.م'}</span>
          </h3>
          <p className="text-[11px] text-emerald-700 mt-1 font-semibold">
            نسبة التحصيل: {totalInvoiced > 0 ? Math.round((totalCollected / totalInvoiced) * 100) : 0}%
          </p>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">متبقي التحصيل عند التسليم</p>
          <h3 className="text-xl font-black text-amber-600 mt-1">
            {outstandingBalance.toLocaleString()} <span className="text-xs font-normal text-slate-500">{currency || 'ج.م'}</span>
          </h3>
          <p className="text-[11px] text-amber-700 mt-1">يستحق عند اكتمال الحفل في القاعة</p>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">متوسط قيمة العقد للزفاف</p>
          <h3 className="text-xl font-black text-[#582F8E] mt-1">
            {activeBookings.length > 0 ? Math.round(totalInvoiced / activeBookings.length).toLocaleString() : 0}{' '}
            <span className="text-xs font-normal text-slate-500">{currency || 'ج.م'}</span>
          </h3>
          <p className="text-[11px] text-purple-600 mt-1 font-semibold">معدل مبيعات مميز</p>
        </div>
      </div>

      {/* Revenue Sources Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Category Breakdown */}
        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <PieChart className="w-4 h-4 text-[#582F8E]" />
              توزيع مصادر الإيرادات التشغيلية
            </h3>
            <span className="text-xs text-slate-500">حسب بنود التعاقدات</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>باقات الزفاف الملكية الأساسية:</span>
                <span>{packagesRevenue.toLocaleString()} {currency || 'ج.م'}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#582F8E]"
                  style={{ width: `${totalInvoiced > 0 ? (packagesRevenue / totalInvoiced) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>المسكات والتنسيقات الفردية:</span>
                <span>{arrangementsRevenue.toLocaleString()} {currency || 'ج.م'}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-purple-400"
                  style={{ width: `${totalInvoiced > 0 ? (arrangementsRevenue / totalInvoiced) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>خدمات التركيب الميداني في القاعات:</span>
                <span>{setupRevenue.toLocaleString()} {currency || 'ج.م'}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-amber-500"
                  style={{ width: `${totalInvoiced > 0 ? (setupRevenue / totalInvoiced) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>خدمات واستشارات الديكور الإضافية:</span>
                <span>{servicesRevenue.toLocaleString()} {currency || 'ج.م'}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-blue-500"
                  style={{ width: `${totalInvoiced > 0 ? (servicesRevenue / totalInvoiced) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>رسوم التوصيل المبرد للقاعات:</span>
                <span>{deliveryRevenue.toLocaleString()} {currency || 'ج.م'}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${totalInvoiced > 0 ? (deliveryRevenue / totalInvoiced) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Arrangements & Inventory Catalog Health */}
        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Flower2 className="w-4 h-4 text-[#582F8E]" />
              ملخص جاهزية كتالوج التنسيقات والخامات
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 block">إجمالي أصناف الخامات:</span>
              <strong className="text-base text-slate-800">{products.length} صنف</strong>
              <span className="text-[10px] text-slate-400 block mt-1">سيقان، فروع، فازات وشرائط</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 block">تصاميم التنسيقات والمسكات:</span>
              <strong className="text-base text-[#582F8E]">{arrangements.length} تصميم</strong>
              <span className="text-[10px] text-slate-400 block mt-1">مع وصفات تركيب دقيقة (BOM)</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 block">باقات الزفاف المعروضة:</span>
              <strong className="text-base text-purple-700">{packages.length} باقات</strong>
              <span className="text-[10px] text-slate-400 block mt-1">فضية، ذهبية وملكية VIP</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 block">عقود الزفاف المكتملة بنجاح:</span>
              <strong className="text-base text-emerald-600">
                {bookings.filter((b) => b.status === 'completed').length} حفل
              </strong>
              <span className="text-[10px] text-emerald-700 block mt-1">تسليم ممتاز ومسدد</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
