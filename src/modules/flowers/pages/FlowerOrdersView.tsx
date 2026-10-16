import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { flowerStorage } from '../services/flowerStorage';
import { Booking } from '../../../types';
import { FlowerBookingModal } from '../components/FlowerBookingModal';
import { FlowerBookingDetailsDrawer } from '../components/FlowerBookingDetailsDrawer';
import {
  Flower2,
  Plus,
  Search,
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  Eye,
  Truck,
  CreditCard,
  User,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { StatusBadge } from '../../../components/common/StatusBadge';

export const FlowerOrdersView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState<string>('all');
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const bookings = storage
    .getBookings(businessId, currentBranchId)
    .filter((b) => !!b.flowerDetails);

  const filteredBookings = bookings.filter((b) => {
    const cust = storage.getCustomerById(b.customerId);
    const details = b.flowerDetails;

    const matchesSearch =
      b.bookingNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (cust?.name && cust.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (cust?.phone && cust.phone.includes(searchQuery)) ||
      (cust?.groomName && cust.groomName.includes(searchQuery));

    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchesOrderType =
      orderTypeFilter === 'all' || (details && details.orderType === orderTypeFilter);

    return matchesSearch && matchesStatus && matchesOrderType;
  });

  const orderTypeLabels: Record<string, string> = {
    wedding_package: 'باقة زفاف شاملة',
    bridal_bouquet: 'مسكة وباقة عروس',
    venue_decor: 'تنسيق قاعة وكوشة',
    car_decor: 'تزيين سيارة زفاف',
    custom_order: 'تنسيقات مخصصة',
  };

  return (
    <div className="space-y-5 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">
            سجل حجوزات وتعاقدات زهور الأعراس
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            متابعة العقود المؤكدة، مراحل التجهيز في الورشة، تسليم القاعات وسندات القبض.
          </p>
        </div>

        {hasPermission('flower.create') && (
          <Button
            variant="primary"
            className="flex items-center gap-1.5 self-start sm:self-auto"
            onClick={() => setBookingModalOpen(true)}
          >
            <Plus className="w-4 h-4" />
            تعاقد زهور زفاف جديد
          </Button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-[16px] border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث برقم التعاقد، اسم العميل، الهاتف، أو اسم العريس..."
            className="w-full pr-9 pl-4 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[#582F8E] text-slate-700"
          >
            <option value="all">كافة الحالات</option>
            <option value="confirmed">مؤكد</option>
            <option value="in_progress">قيد التجهيز</option>
            <option value="completed">مكتمل ومسلم</option>
            <option value="cancelled">ملغي</option>
          </select>

          <select
            value={orderTypeFilter}
            onChange={(e) => setOrderTypeFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[#582F8E] text-slate-700"
          >
            <option value="all">كافة أنواع الطلبات</option>
            <option value="wedding_package">باقة زفاف شاملة</option>
            <option value="bridal_bouquet">مسكة وباقة عروس</option>
            <option value="venue_decor">تنسيق قاعة وكوشة</option>
            <option value="car_decor">تزيين سيارة زفاف</option>
            <option value="custom_order">تنسيقات مخصصة</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-[16px] border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 font-bold">
                <th className="py-3 px-4">رقم التعاقد</th>
                <th className="py-3 px-4">العميل والمناسبة</th>
                <th className="py-3 px-4">نوع الطلب والتنسيقات</th>
                <th className="py-3 px-4">تاريخ ووقت الزفاف</th>
                <th className="py-3 px-4">اللوجستيات والتوصيل</th>
                <th className="py-3 px-4">الماليات والعربون</th>
                <th className="py-3 px-4 text-center">الحالة</th>
                <th className="py-3 px-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    لا توجد تعاقدات زهور مسجلة مطابقة لمعايير البحث
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const cust = storage.getCustomerById(b.customerId);
                  const details = b.flowerDetails;
                  const remaining = b.totalAmount - b.paidAmount;

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                        #{b.bookingNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-800 block">{cust?.name || 'عميل نقدي'}</span>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <span dir="ltr">{cust?.phone}</span>
                          {cust?.groomName && <span>· زفاف: {cust.groomName}</span>}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-700 block">
                          {details?.packageName || (details?.orderType ? orderTypeLabels[details.orderType] : 'تنسيق زهور')}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {details?.arrangementsSummary?.length || 0} بنود تنسيق
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1 text-slate-700 font-medium">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{b.eventDate}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 block">{b.startTime} - {b.endTime}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-slate-700 block">
                          {details?.deliveryRequired ? 'توصيل مبرد للقاعة' : 'استلام من الفرع'}
                        </span>
                        {details?.setupRequired && (
                          <span className="text-[10px] text-purple-600 block font-medium">
                            فريق تركيب ميداني (Setup)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-800 block">
                          {b.totalAmount.toLocaleString()} {currency || 'ج.م'}
                        </span>
                        <div className="text-[10px] flex items-center gap-1 mt-0.5">
                          <span className="text-emerald-700 font-semibold">
                            مدفوع: {b.paidAmount.toLocaleString()}
                          </span>
                          {remaining > 0 && (
                            <span className="text-amber-700 font-medium">
                              · متبقي: {remaining.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-[11px] py-1 px-2.5 flex items-center gap-1 mx-auto"
                          onClick={() => setSelectedBooking(b)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>التفاصيل</span>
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
