import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { accessoryStorage } from '../services/accessoryStorage';
import { AccessoryBookingModal } from '../components/AccessoryBookingModal';
import { AccessoryBookingDetailsDrawer } from '../components/AccessoryBookingDetailsDrawer';
import { Booking } from '../../../types';
import {
  Gem,
  Calendar,
  Clock,
  Plus,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  ShoppingBag,
  TrendingUp,
  ShieldCheck,
  Package,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

interface AccessoriesDashboardViewProps {
  onNavigate?: (view: string) => void;
}

export const AccessoriesDashboardView: React.FC<AccessoriesDashboardViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentBranch } = useAuth();
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const products = accessoryStorage.getProducts(businessId, branchId);
  const sets = accessoryStorage.getSets(businessId, branchId);
  const bookings = storage.getBookings(businessId).filter((b) => !!b.accessoryDetails);

  // Dynamic KPIs calculated from real storage
  const totalProductsCount = products.length;
  const availableItemsCount = products.reduce((sum, p) => sum + (p.availableQuantity || 0), 0);
  const reservedRentalCount = products.reduce((sum, p) => sum + (p.reservedQuantity || 0), 0);
  const lowStockProducts = products.filter((p) => p.availableQuantity <= p.minStockThreshold);

  const activeRentals = bookings.filter(
    (b) => b.status === 'confirmed' && b.accessoryDetails?.returnStatus !== 'returned_intact'
  );
  const pendingReturns = bookings.filter(
    (b) => b.accessoryDetails?.returnStatus === 'picked_up' || b.accessoryDetails?.returnStatus === 'late'
  );

  const totalCollectedRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.paidAmount || 0), 0);

  const customOrders = accessoryStorage.getCustomOrders(businessId, branchId);
  const activeCustomOrders = customOrders.filter((o) => o.status === 'in_production' || o.status === 'approved');

  return (
    <div className="space-y-6">
      {/* Hero Banner with Modern Clean UI */}
      <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-r from-[#582F8E] to-[#7C43C7] text-white p-7 shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold">
              <Gem className="w-3.5 h-3.5 text-amber-300" />
              <span>إدارة وتأجير إكسسوارات ومجوهرات الأعراس الملكية</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              {currentBusiness?.name || 'دار بريق لإكسسوارات ومجوهرات الزفاف'}
            </h1>
            <p className="text-white/80 text-sm max-w-xl">
              إدارة التيجان، الأطقم الماسية، الطرحات الإسبانية، أزرار البدل، ونظام التأجير والبيع وفحص الاسترجاع الميداني.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              className="bg-white text-[#582F8E] hover:bg-slate-50 border-0 font-bold shadow-sm"
              onClick={() => setIsBookingModalOpen(true)}
            >
              <Plus className="w-4 h-4 ml-1.5" />
              حجز إكسسوارات جديد
            </Button>
            {onNavigate && (
              <>
                <Button
                  variant="outline"
                  className="bg-white/10 hover:bg-white/20 text-white border-white/30"
                  onClick={() => onNavigate('accessory_ai_insights')}
                >
                  <Sparkles className="w-4 h-4 ml-1.5" />
                  التحليل الذكي V2
                </Button>
                <Button
                  variant="outline"
                  className="bg-white/10 hover:bg-white/20 text-white border-white/30"
                  onClick={() => onNavigate('accessory_purchasing')}
                >
                  <Package className="w-4 h-4 ml-1.5" />
                  المشتريات والموردين
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Dynamic KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-[16px] p-4 border border-[#E2E8F0] shadow-sm flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#F3EAFA] text-[#582F8E] flex items-center justify-center shrink-0">
            <Gem className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-[#64748B] block">إجمالي أصناف الإكسسوارات</span>
            <span className="text-xl font-extrabold text-[#1E293B]">{totalProductsCount} صنف</span>
            <span className="text-[10px] text-emerald-600 block mt-0.5">{availableItemsCount} قطعة متاحة</span>
          </div>
        </div>

        <div className="bg-white rounded-[16px] p-4 border border-[#E2E8F0] shadow-sm flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-[#64748B] block">قطع محجوزة للإيجار</span>
            <span className="text-xl font-extrabold text-[#1E293B]">{reservedRentalCount} قطعة</span>
            <span className="text-[10px] text-[#582F8E] block mt-0.5">{activeRentals.length} حجز نشط</span>
          </div>
        </div>

        <div className="bg-white rounded-[16px] p-4 border border-[#E2E8F0] shadow-sm flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-[#64748B] block">الإيرادات المحصلة</span>
            <span className="text-xl font-extrabold text-[#1E293B]">{totalCollectedRevenue.toLocaleString()} ج.م</span>
            <span className="text-[10px] text-emerald-600 block mt-0.5">شامل العربون والودائع</span>
          </div>
        </div>

        <div className="bg-white rounded-[16px] p-4 border border-[#E2E8F0] shadow-sm flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <RotateCcw className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-[#64748B] block">استرجاع وفحص معلق</span>
            <span className="text-xl font-extrabold text-[#1E293B]">{pendingReturns.length} حجز</span>
            <span className="text-[10px] text-amber-700 block mt-0.5">{lowStockProducts.length} تنبيه نقص مخزون</span>
          </div>
        </div>
      </div>

      {/* Low Stock Alert Banner (if any) */}
      {lowStockProducts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-[16px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-amber-900">
                تنبيه: {lowStockProducts.length} أصناف أوشكت على النفاد في المخزون
              </h4>
              <p className="text-xs text-amber-700">
                {lowStockProducts.map((p) => `${p.nameAr || p.name} (المتبقي: ${p.availableQuantity})`).join('، ')}
              </p>
            </div>
          </div>
          {onNavigate && (
            <Button
              variant="outline"
              size="sm"
              className="bg-white text-amber-800 border-amber-300 text-xs shrink-0"
              onClick={() => onNavigate('accessory_inventory')}
            >
              إدارة المخزون
            </Button>
          )}
        </div>
      )}

      {/* Main Grid: Upcoming Bookings & Fast Access */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bookings Table */}
        <div className="lg:col-span-2 bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#582F8E]" />
              أحدث حجوزات وعقود الإكسسوارات
            </h2>
            {onNavigate && (
              <button
                onClick={() => onNavigate('accessory_bookings')}
                className="text-xs text-[#582F8E] font-bold hover:underline"
              >
                عرض كل الحجوزات ({bookings.length})
              </button>
            )}
          </div>

          {bookings.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Gem className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-medium">لا توجد حجوزات إكسسوارات مسجلة حتى الآن.</p>
              <Button size="sm" variant="primary" onClick={() => setIsBookingModalOpen(true)}>
                + إنشاء أول حجز
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                    <th className="pb-3 font-semibold">رقم العقد</th>
                    <th className="pb-3 font-semibold">العميل</th>
                    <th className="pb-3 font-semibold">تاريخ المناسبة</th>
                    <th className="pb-3 font-semibold">القطع</th>
                    <th className="pb-3 font-semibold">الإجمالي</th>
                    <th className="pb-3 font-semibold">حالة الاسترجاع</th>
                    <th className="pb-3 font-semibold text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {bookings.slice(0, 5).map((b) => {
                    const cust = storage.getCustomerById(b.customerId);
                    const det = b.accessoryDetails;
                    return (
                      <tr key={b.id} className="hover:bg-slate-50 transition">
                        <td className="py-3 font-bold text-[#582F8E]">{b.bookingNumber}</td>
                        <td className="py-3 font-medium text-[#1E293B]">{cust?.name || 'عميل'}</td>
                        <td className="py-3 text-[#64748B]">{b.eventDate}</td>
                        <td className="py-3 text-[#1E293B] max-w-[140px] truncate">
                          {det?.items.map((it) => it.name).join(', ') || 'طقم إكسسوارات'}
                        </td>
                        <td className="py-3 font-bold text-[#1E293B]">{b.totalAmount.toLocaleString()} ج.م</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              det?.returnStatus === 'returned_intact'
                                ? 'bg-emerald-100 text-emerald-800'
                                : det?.returnStatus === 'returned_with_damage'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {det?.returnStatus === 'returned_intact'
                              ? 'مسترجع سليم'
                              : det?.returnStatus === 'picked_up'
                              ? 'قيد الإيجار'
                              : 'بانتظار الاسترجاع'}
                          </span>
                        </td>
                        <td className="py-3 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs px-2.5 py-1"
                            onClick={() => setSelectedBooking(b)}
                          >
                            التفاصيل
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Highlights & Custom Orders Widget */}
        <div className="space-y-6">
          {/* Active Custom Orders */}
          <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#582F8E]" />
                الطلبات والتفصيل الخاص ({activeCustomOrders.length})
              </h3>
              {onNavigate && (
                <button
                  onClick={() => onNavigate('accessory_custom_orders')}
                  className="text-xs text-[#582F8E] font-bold hover:underline"
                >
                  الكل
                </button>
              )}
            </div>

            {activeCustomOrders.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">لا توجد طلبات تفصيل يدوي قيد التنفيذ حالياً.</p>
            ) : (
              <div className="space-y-2">
                {activeCustomOrders.slice(0, 3).map((ord) => (
                  <div key={ord.id} className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1E293B]">{ord.title}</span>
                      <span className="text-[10px] text-[#582F8E] bg-[#F3EAFA] px-2 py-0.5 rounded-full font-bold">
                        {ord.status === 'in_production' ? 'قيد التنفيذ' : 'معتمد'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-[#64748B] mt-1">
                      <span>التسليم: {ord.targetDate}</span>
                      <span className="font-bold text-[#1E293B]">{ord.price.toLocaleString()} ج.م</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Featured Bundles Quick Access */}
          <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4 text-[#582F8E]" />
              أطقم العرائس الملكية الأكثر طلباً
            </h3>
            <div className="space-y-2">
              {sets.slice(0, 2).map((s) => (
                <div key={s.id} className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1E293B]">{s.nameAr || s.name}</span>
                    <span className="text-xs font-bold text-[#582F8E]">{s.rentalPrice} ج.م</span>
                  </div>
                  <p className="text-[10px] text-[#64748B] line-clamp-1">{s.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modals & Drawers */}
      <AccessoryBookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onSuccess={(bkId) => {
          setIsBookingModalOpen(false);
          const newBk = storage.getBookingById(bkId);
          if (newBk) setSelectedBooking(newBk);
        }}
        businessId={businessId}
        branchId={branchId}
      />

      <AccessoryBookingDetailsDrawer
        booking={selectedBooking}
        isOpen={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onStatusChanged={() => setSelectedBooking(null)}
      />
    </div>
  );
};
