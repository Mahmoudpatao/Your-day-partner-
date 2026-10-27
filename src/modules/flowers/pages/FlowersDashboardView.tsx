import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { flowerStorage } from '../services/flowerStorage';
import { FlowerBookingModal } from '../components/FlowerBookingModal';
import { FlowerBookingDetailsDrawer } from '../components/FlowerBookingDetailsDrawer';
import { Booking } from '../../../types';
import {
  Flower2,
  Calendar,
  Truck,
  TrendingUp,
  AlertTriangle,
  Package,
  Plus,
  ArrowUpRight,
  Sparkles,
  MapPin,
  Clock,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { StatusBadge } from '../../../components/common/StatusBadge';

interface FlowersDashboardViewProps {
  onNavigate: (view: string) => void;
}

export const FlowersDashboardView: React.FC<FlowersDashboardViewProps> = ({ onNavigate }) => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const products = flowerStorage.getProducts(businessId, currentBranchId);
  const arrangements = flowerStorage.getArrangements(businessId, currentBranchId);
  const packages = flowerStorage.getPackages(businessId);
  const bookings = storage
    .getBookings(businessId, currentBranchId)
    .filter((b) => !!b.flowerDetails);

  const todayStr = new Date().toISOString().split('T')[0];
  const upcomingBookings = bookings.filter((b) => b.eventDate >= todayStr && b.status !== 'cancelled');
  const lowStockItems = products.filter((p) => p.stockQuantity <= p.minThreshold);

  const totalRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.paidAmount || 0), 0);

  const totalContracted = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const outstandingBalance = Math.max(0, totalContracted - totalRevenue);

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-l from-[#582F8E] to-[#43236e] rounded-[16px] p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-white/20 text-white">
              بوتيك الزهور وتصميم الأفراح
            </span>
            <span className="text-xs text-white/80">·</span>
            <span className="text-xs text-white/90">
              {currentBusiness?.name || 'بوتيك توليب'}
            </span>
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">
            لوحة مؤشرات الزهور وتنسيق كوش وقاعات الزفاف
          </h2>
          <p className="text-xs text-white/80 max-w-xl">
            إدارة مسكات العرائس الملكية، سنتربيس طاولات القاعة، تزيين سيارات الزفاف، مخزون الزهور المستوردة ومواعيد التركيب الميداني.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {hasPermission('flower.create') && (
            <Button
              size="sm"
              variant="soft"
              className="bg-white text-[#582F8E] hover:bg-white/90 font-bold flex items-center gap-1.5 shadow-sm"
              onClick={() => setBookingModalOpen(true)}
            >
              <Plus className="w-4 h-4" />
              حجز وتعاقد زهور جديد
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="bg-white/10 hover:bg-white/20 text-white border-white/20"
            onClick={() => onNavigate('flower_availability')}
          >
            جدول التجهيز والتركيب
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">إجمالي الإيرادات المحصلة</p>
            <h3 className="text-xl font-black text-slate-800 mt-1">
              {totalRevenue.toLocaleString()} <span className="text-xs font-normal text-slate-500">{currency || 'ج.م'}</span>
            </h3>
            <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              من إجمالي تعاقدات {totalContracted.toLocaleString()} {currency || 'ج.م'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-[#582F8E] flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">التعاقدات والمناسبات القادمة</p>
            <h3 className="text-xl font-black text-slate-800 mt-1">
              {upcomingBookings.length} <span className="text-xs font-normal text-slate-500">مناسبة</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">
              متبقي تحصيله: {outstandingBalance.toLocaleString()} {currency || 'ج.م'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">تنسيقات ومسكات جاهزة</p>
            <h3 className="text-xl font-black text-slate-800 mt-1">
              {arrangements.length} <span className="text-xs font-normal text-slate-500">تصميم</span>
            </h3>
            <p className="text-[11px] text-purple-600 mt-1 font-medium">
              {packages.length} باقات زفاف متكاملة
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Flower2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">تنبيهات نواقص الزهور الخام</p>
            <h3 className="text-xl font-black text-slate-800 mt-1">
              {lowStockItems.length} <span className="text-xs font-normal text-slate-500">أصناف</span>
            </h3>
            <p className="text-[11px] text-rose-600 mt-1 font-medium">
              {lowStockItems.length > 0 ? 'تتطلب إعادة طلب وتوريد' : 'المخزون بوضع ممتاز'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* V2 Operations Quick Navigation Strip */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#582F8E]" />
            <h3 className="text-xs font-bold text-[#1E293B]">منظومة تصميم وتوريد وتشغيل الزهور V2</h3>
          </div>
          <span className="text-[10px] text-[#64748B]">وصول سريع للوحدات التخصصية</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          <button
            onClick={() => onNavigate('flower_designs')}
            className="p-2.5 rounded-[12px] bg-[#F8FAFC] hover:bg-[#F3EAFA] border border-[#E2E8F0] hover:border-[#582F8E]/30 text-right transition-all cursor-pointer"
          >
            <span className="text-[10px] text-[#64748B] block">الكتالوج والاعتمادات</span>
            <span className="text-xs font-extrabold text-[#1E293B]">استوديو التصاميم</span>
          </button>

          <button
            onClick={() => onNavigate('flower_briefs')}
            className="p-2.5 rounded-[12px] bg-[#F8FAFC] hover:bg-[#F3EAFA] border border-[#E2E8F0] hover:border-[#582F8E]/30 text-right transition-all cursor-pointer"
          >
            <span className="text-[10px] text-[#64748B] block">بريف الزفاف المركزي</span>
            <span className="text-xs font-extrabold text-[#1E293B]">مخططات القاعات</span>
          </button>

          <button
            onClick={() => onNavigate('flower_production')}
            className="p-2.5 rounded-[12px] bg-[#F8FAFC] hover:bg-[#F3EAFA] border border-[#E2E8F0] hover:border-[#582F8E]/30 text-right transition-all cursor-pointer"
          >
            <span className="text-[10px] text-[#64748B] block">وصفات BOM والورشة</span>
            <span className="text-xs font-extrabold text-[#1E293B]">فحص الجودة QC</span>
          </button>

          <button
            onClick={() => onNavigate('flower_dispatch')}
            className="p-2.5 rounded-[12px] bg-[#F8FAFC] hover:bg-[#F3EAFA] border border-[#E2E8F0] hover:border-[#582F8E]/30 text-right transition-all cursor-pointer"
          >
            <span className="text-[10px] text-[#64748B] block">الفانات المبردة</span>
            <span className="text-xs font-extrabold text-[#1E293B]">الشحن والتركيب</span>
          </button>

          <button
            onClick={() => onNavigate('flower_timeline')}
            className="p-2.5 rounded-[12px] bg-[#F8FAFC] hover:bg-[#F3EAFA] border border-[#E2E8F0] hover:border-[#582F8E]/30 text-right transition-all cursor-pointer"
          >
            <span className="text-[10px] text-[#64748B] block">Reverse Timeline</span>
            <span className="text-xs font-extrabold text-[#1E293B]">الجدول العكسي</span>
          </button>

          <button
            onClick={() => onNavigate('flower_ai_advisor')}
            className="p-2.5 rounded-[12px] bg-[#F3EAFA] hover:bg-[#e9d8f7] border border-[#582F8E]/20 text-right transition-all cursor-pointer"
          >
            <span className="text-[10px] text-[#582F8E] font-bold block">رادار العمليات AI</span>
            <span className="text-xs font-extrabold text-[#582F8E]">المستشار الذكي</span>
          </button>
        </div>
      </div>

      {/* Grid: Upcoming Flower Bookings & Low Stock Alert Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Bookings Table */}
        <div className="lg:col-span-2 bg-white rounded-[16px] border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flower2 className="w-4 h-4 text-[#582F8E]" />
              <h3 className="font-bold text-slate-800 text-sm">
                عقود الزهور ومواعيد تجهيز الأعراس القادمة
              </h3>
            </div>
            <button
              onClick={() => onNavigate('flower_orders')}
              className="text-xs font-bold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
            >
              عرض كافة الطلبات
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold">
                  <th className="pb-2.5">رقم الحجز</th>
                  <th className="pb-2.5">العميل والمناسبة</th>
                  <th className="pb-2.5">التاريخ والوقت</th>
                  <th className="pb-2.5">نوع الطلب</th>
                  <th className="pb-2.5">الإجمالي</th>
                  <th className="pb-2.5">الحالة</th>
                  <th className="pb-2.5 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {upcomingBookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-slate-400">
                      لا توجد تعاقدات زهور قادمة مسجلة حالياً
                    </td>
                  </tr>
                ) : (
                  upcomingBookings.slice(0, 5).map((b) => {
                    const cust = storage.getCustomerById(b.customerId);
                    const details = b.flowerDetails;
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 font-mono font-medium text-slate-700">
                          #{b.bookingNumber}
                        </td>
                        <td className="py-3">
                          <span className="font-bold text-slate-800 block">{cust?.name || 'عميل نقدي'}</span>
                          <span className="text-[10px] text-slate-400">
                            {cust?.groomName ? `زفاف: ${cust.groomName}` : ''}
                          </span>
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-1 text-slate-700">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{b.eventDate}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 block">{b.startTime} - {b.endTime}</span>
                        </td>
                        <td className="py-3">
                          <span className="text-slate-700">
                            {details?.packageName || 'تنسيقات مخصصة'}
                          </span>
                        </td>
                        <td className="py-3 font-bold text-slate-800">
                          {b.totalAmount.toLocaleString()} {currency || 'ج.م'}
                        </td>
                        <td className="py-3">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="py-3 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-[11px] py-1 px-2.5"
                            onClick={() => setSelectedBooking(b)}
                          >
                            التفاصيل
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 1 Col: Low Stock Alerts & Quick Catalog Shortcuts */}
        <div className="space-y-4">
          <div className="bg-white rounded-[16px] border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>نواقص الزهور وسيقان الورد</span>
              </h3>
              <button
                onClick={() => onNavigate('flower_catalog')}
                className="text-[11px] font-bold text-[#582F8E] hover:underline cursor-pointer"
              >
                المستودع
              </button>
            </div>

            <div className="space-y-2">
              {lowStockItems.length === 0 ? (
                <div className="p-4 bg-emerald-50 text-emerald-800 text-xs rounded-xl text-center">
                  جميع أصناف الزهور والسيقان متوفرة بكميات كافية أعلى من حد الأمان.
                </div>
              ) : (
                lowStockItems.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-800 block">{p.nameAr || p.name}</span>
                      <span className="text-[10px] text-slate-400">
                        اللون: {p.color} | الحد الأدنى: {p.minThreshold} {p.unit}
                      </span>
                    </div>
                    <div className="text-left">
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[11px] block">
                        {p.stockQuantity} {p.unit}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Management Shortcuts */}
          <div className="bg-white rounded-[16px] border border-slate-200/80 p-5 shadow-xs space-y-3 text-xs">
            <h4 className="font-bold text-slate-800 text-sm">إجراءات وروابط سريعة</h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onNavigate('flower_catalog')}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-200 text-slate-700 hover:text-[#582F8E] transition-all text-center cursor-pointer"
              >
                <Package className="w-5 h-5 mx-auto mb-1 text-slate-500" />
                <span className="font-bold block">مخزون الزهور</span>
              </button>
              <button
                onClick={() => onNavigate('flower_arrangements')}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-200 text-slate-700 hover:text-[#582F8E] transition-all text-center cursor-pointer"
              >
                <Flower2 className="w-5 h-5 mx-auto mb-1 text-slate-500" />
                <span className="font-bold block">تصاميم المسكات</span>
              </button>
              <button
                onClick={() => onNavigate('flower_services')}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-200 text-slate-700 hover:text-[#582F8E] transition-all text-center cursor-pointer"
              >
                <Sparkles className="w-5 h-5 mx-auto mb-1 text-slate-500" />
                <span className="font-bold block">باقات الزفاف</span>
              </button>
              <button
                onClick={() => onNavigate('flower_suppliers')}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-200 text-slate-700 hover:text-[#582F8E] transition-all text-center cursor-pointer"
              >
                <Truck className="w-5 h-5 mx-auto mb-1 text-slate-500" />
                <span className="font-bold block">الموردون والشحن</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {bookingModalOpen && (
        <FlowerBookingModal
          isOpen={bookingModalOpen}
          onClose={() => setBookingModalOpen(false)}
          onSuccess={() => setBookingModalOpen(false)}
        />
      )}

      {/* Details Drawer */}
      {selectedBooking && (
        <FlowerBookingDetailsDrawer
          booking={selectedBooking}
          isOpen={!!selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onStatusChange={() => setSelectedBooking(null)}
        />
      )}
    </div>
  );
};
