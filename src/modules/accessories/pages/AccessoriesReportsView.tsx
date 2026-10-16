import React from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { accessoryStorage } from '../services/accessoryStorage';
import { BarChart3, TrendingUp, Gem, DollarSign, Calendar, RotateCcw, AlertTriangle, ShieldCheck } from 'lucide-react';

export const AccessoriesReportsView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const products = accessoryStorage.getProducts(businessId, branchId);
  const bookings = storage.getBookings(businessId).filter((b) => {
    if (!b.accessoryDetails) return false;
    if (b.status === 'cancelled') return false;
    if (branchId && branchId !== 'all' && b.branchId && b.branchId !== branchId) return false;
    return true;
  });

  const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const collectedPaid = bookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
  const outstandingBalance = totalRevenue - collectedPaid;

  const totalSaleRevenue = bookings.reduce(
    (sum, b) => sum + (b.accessoryDetails?.snapshotSaleTotal || 0),
    0
  );
  const totalRentalRevenue = bookings.reduce(
    (sum, b) => sum + (b.accessoryDetails?.snapshotRentalTotal || 0),
    0
  );
  const totalHeldDeposits = bookings.reduce(
    (sum, b) => sum + (b.accessoryDetails?.depositAmount || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#582F8E]" />
            تقارير وإيرادات إكسسوارات ومجوهرات الزفاف
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            التحليلات المالية والتشغيلية المعتمدة على السجلات المركزية دون بيانات وهمية
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#64748B] font-medium">إجمالي الإيرادات التعاقدية</span>
            <DollarSign className="w-4 h-4 text-[#582F8E]" />
          </div>
          <div className="text-2xl font-black text-[#582F8E] mt-2">{totalRevenue} ج.م</div>
          <div className="text-[11px] text-[#64748B] mt-1">شامل المبيعات والإيجارات والخدمات</div>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#64748B] font-medium">الإيرادات المحصلة فعلياً</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2">{collectedPaid} ج.م</div>
          <div className="text-[11px] text-emerald-700 mt-1">سندات قبض معتمدة في Core</div>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#64748B] font-medium">إيرادات التأجير الملكي</span>
            <Gem className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-600 mt-2">{totalRentalRevenue} ج.م</div>
          <div className="text-[11px] text-indigo-700 mt-1">تيجان، أطقم مجوهرات، طرحات</div>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#64748B] font-medium">إجمالي ودائع التأمين الحالية</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600 mt-2">{totalHeldDeposits} ج.م</div>
          <div className="text-[11px] text-amber-700 mt-1">مبالغ تأمين محتجزة لحين الاسترجاع</div>
        </div>
      </div>

      {/* Category breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-[#1E293B]">توزيع الإيرادات بين البيع والإيجار</h2>
          <div className="space-y-2 pt-2">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-[#1E293B]">إيرادات التأجير</span>
                <span className="font-bold text-[#582F8E]">{totalRentalRevenue} ج.م</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#582F8E] h-full"
                  style={{
                    width: `${totalRevenue > 0 ? (totalRentalRevenue / totalRevenue) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-[#1E293B]">إيرادات البيع النهائي</span>
                <span className="font-bold text-emerald-600">{totalSaleRevenue} ج.م</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-full"
                  style={{
                    width: `${totalRevenue > 0 ? (totalSaleRevenue / totalRevenue) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-[#1E293B]">حالة المخزون والاستهلاك</h2>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC]">
              <span className="text-[#64748B]">إجمالي أصناف الإكسسوارات المسجلة:</span>
              <span className="font-bold text-[#1E293B]">{products.length} صنف</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC]">
              <span className="text-[#64748B]">القطع المتاحة حالياً للحجز الفوري:</span>
              <span className="font-bold text-emerald-600">
                {products.reduce((sum, p) => sum + (p.availableQuantity || 0), 0)} قطعة
              </span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC]">
              <span className="text-[#64748B]">القطع المحجوزة حالياً قيد الإيجار:</span>
              <span className="font-bold text-[#582F8E]">
                {products.reduce((sum, p) => sum + (p.reservedQuantity || 0), 0)} قطعة
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
