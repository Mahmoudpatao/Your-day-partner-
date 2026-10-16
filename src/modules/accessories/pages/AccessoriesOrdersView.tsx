import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { accessoryStorage } from '../services/accessoryStorage';
import { AccessoryBookingModal } from '../components/AccessoryBookingModal';
import { AccessoryBookingDetailsDrawer } from '../components/AccessoryBookingDetailsDrawer';
import { Booking } from '../../../types';
import { CalendarDays, Plus, Search, Filter, Eye, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const AccessoriesOrdersView: React.FC = () => {
  const { currentBusiness, currentBranch, hasPermission } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedOrderType, setSelectedOrderType] = useState<string>('all');
  const [refreshKey, setRefreshKey] = useState(0);

  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const allBookings = storage.getBookings(businessId).filter((b) => {
    if (!b.accessoryDetails) return false;
    if (branchId && branchId !== 'all' && b.branchId && b.branchId !== branchId) return false;
    return true;
  });

  const customers = storage.getCustomers(businessId);

  const filteredBookings = allBookings.filter((b) => {
    const cust = customers.find((c) => c.id === b.customerId);
    const custName = cust?.name || '';
    const custPhone = cust?.phone || '';
    const matchesSearch =
      b.bookingNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      custName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      custPhone.includes(searchQuery);

    const matchesStatus = selectedStatus === 'all' || b.status === selectedStatus;
    const matchesType =
      selectedOrderType === 'all' || b.accessoryDetails?.orderType === selectedOrderType;

    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#582F8E]" />
            حجوزات وعقود تأجير وبيع الإكسسوارات
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            سجل الحجوزات المركزية المرتبطة بمنظومة Core، عقود التأمين، وتواريخ الاستلام والاسترجاع
          </p>
        </div>
        {hasPermission('accessory.manage_bookings') && (
          <Button variant="primary" onClick={() => setIsModalOpen(true)}>
            <Plus className="w-4 h-4 ml-1.5" />
            حجز إكسسوارات جديد
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث برقم الحجز، اسم العروس/العميل، أو رقم الهاتف..."
            className="w-full pl-3 pr-10 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs focus:outline-none focus:border-[#582F8E]"
          />
        </div>
        <select
          value={selectedOrderType}
          onChange={(e) => setSelectedOrderType(e.target.value)}
          className="px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs font-medium text-[#1E293B] focus:outline-none focus:border-[#582F8E]"
        >
          <option value="all">جميع أنواع الطلبات</option>
          <option value="rental">إيجار فقط</option>
          <option value="sale">بيع فقط</option>
          <option value="hybrid">طلب هجين (بيع + إيجار)</option>
          <option value="custom_order">تصميم خاص (Bespoke)</option>
        </select>
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs font-medium text-[#1E293B] focus:outline-none focus:border-[#582F8E]"
        >
          <option value="all">جميع الحالات</option>
          <option value="confirmed">مؤكد</option>
          <option value="completed">مكتمل ومسترجع</option>
          <option value="cancelled">ملغي</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="py-3 px-4 font-semibold">رقم الحجز</th>
                <th className="py-3 px-4 font-semibold">العميل / العروس</th>
                <th className="py-3 px-4 font-semibold">نوع الطلب</th>
                <th className="py-3 px-4 font-semibold">تاريخ المناسبة / التسليم</th>
                <th className="py-3 px-4 font-semibold">الإجمالي</th>
                <th className="py-3 px-4 font-semibold">المدفوع</th>
                <th className="py-3 px-4 font-semibold">حالة الاسترجاع / التأمين</th>
                <th className="py-3 px-4 font-semibold text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    لا توجد حجوزات إكسسوارات مسجلة مطابقة للبحث
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const cust = customers.find((c) => c.id === b.customerId);
                  const details = b.accessoryDetails!;
                  return (
                    <tr key={b.id} className="hover:bg-[#F8FAFC]/50 transition-colors">
                      <td className="py-3 px-4 font-bold text-[#582F8E]">{b.bookingNumber}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#1E293B]">{cust?.name || 'عميل نقدي'}</div>
                        <div className="text-[11px] text-[#64748B]">{cust?.phone}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F3EAFA] text-[#582F8E]">
                          {details.orderType === 'rental'
                            ? 'إيجار'
                            : details.orderType === 'sale'
                            ? 'بيع'
                            : details.orderType === 'hybrid'
                            ? 'هجين'
                            : 'تفصيل خاص'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#1E293B]">
                        <div className="font-medium">{b.eventDate}</div>
                        <div className="text-[10px] text-slate-400">
                          {b.startTime} - {b.endTime}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-extrabold text-[#1E293B]">{b.totalAmount} ج.م</td>
                      <td className="py-3 px-4 font-semibold text-emerald-600">{b.paidAmount} ج.م</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            details.returnStatus === 'returned_intact'
                              ? 'bg-emerald-50 text-emerald-700'
                              : details.returnStatus === 'picked_up'
                              ? 'bg-amber-50 text-amber-700'
                              : details.returnStatus === 'late'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {details.returnStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setSelectedBooking(b)}
                          className="px-2.5 py-1 text-xs text-[#582F8E] hover:bg-purple-50 font-bold rounded-lg transition-colors inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>التفاصيل</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AccessoryBookingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={(bkId) => {
          setIsModalOpen(false);
          setRefreshKey((k) => k + 1);
          const newBk = storage.getBookingById(bkId);
          if (newBk) setSelectedBooking(newBk);
        }}
        businessId={businessId}
        branchId={branchId}
      />

      <AccessoryBookingDetailsDrawer
        isOpen={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        booking={selectedBooking}
      />
    </div>
  );
};
