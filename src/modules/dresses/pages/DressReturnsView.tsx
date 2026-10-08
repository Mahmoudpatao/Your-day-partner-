import React, { useState, useMemo } from 'react';
import {
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  Clock,
  Sparkles,
  Receipt,
  User,
  Filter,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { ReturnInspectionModal } from '../components/ReturnInspectionModal';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking } from '../../../types';

export const DressReturnsView: React.FC = () => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();

  const [selectedBookingForReturn, setSelectedBookingForReturn] = useState<Booking | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const bookings = storage.getBookings(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);
  const returnRecords = dressStorage.getReturns(currentBusiness?.id);

  // Filter bookings that have dressDetails
  const dressBookings = useMemo(() => {
    return bookings.filter((b) => b.dressDetails?.dressId);
  }, [bookings, refreshKey]);

  const filteredBookings = useMemo(() => {
    return dressBookings.filter((b) => {
      const returnStatus = b.dressDetails?.returnStatus || 'pending_return';
      if (statusFilter !== 'all' && returnStatus !== statusFilter) return false;

      const cust = customers.find((c) => c.id === b.customerId);
      const matchesSearch =
        b.bookingNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (cust?.name && cust.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (b.dressDetails?.dressName && b.dressDetails.dressName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (b.dressDetails?.dressCode && b.dressDetails.dressCode.toLowerCase().includes(searchQuery.toLowerCase()));

      return Boolean(matchesSearch);
    });
  }, [dressBookings, statusFilter, searchQuery, customers]);

  // Statistics
  const pendingCount = dressBookings.filter((b) => b.dressDetails?.returnStatus === 'pending_return').length;
  const returnedCount = dressBookings.filter((b) => b.dressDetails?.returnStatus === 'returned' || b.dressDetails?.returnStatus === 'ready_again').length;
  const lateCount = dressBookings.filter((b) => {
    if (b.dressDetails?.returnStatus !== 'pending_return') return false;
    const exp = b.dressDetails?.rentalEndDate || b.eventDate;
    return new Date(exp).getTime() < Date.now();
  }).length;
  const cleaningCount = dressBookings.filter((b) => b.dressDetails?.returnStatus === 'cleaning').length;

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            استرجاع وفحص فساتين الزفاف (Dress Returns & Inspection)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة دورة استلام الفستان بعد الحفل، فحص الحالة، احتساب التأخير أو التلف، وتسوية مبلغ التأمين
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-[16px] bg-white border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between text-[#64748B] text-xs">
            <span>في انتظار الاسترجاع</span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <span className="text-2xl font-extrabold text-[#582F8E] mt-2 block">
            {pendingCount}
          </span>
        </div>

        <div className="p-4 rounded-[16px] bg-white border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between text-[#64748B] text-xs">
            <span>تأخير عن الموعد</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <span className="text-2xl font-extrabold text-rose-600 mt-2 block">
            {lateCount}
          </span>
        </div>

        <div className="p-4 rounded-[16px] bg-white border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between text-[#64748B] text-xs">
            <span>في التنظيف الجاف</span>
            <Sparkles className="w-4 h-4 text-cyan-600" />
          </div>
          <span className="text-2xl font-extrabold text-cyan-700 mt-2 block">
            {cleaningCount}
          </span>
        </div>

        <div className="p-4 rounded-[16px] bg-white border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between text-[#64748B] text-xs">
            <span>تم استرجاعه بنجاح</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-2xl font-extrabold text-emerald-700 mt-2 block">
            {returnedCount}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          placeholder="البحث برقم العقد، اسم العروس، أو كود الفستان..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select
          label=""
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'all', label: 'كافة حالات الاسترجاع' },
            { value: 'pending_return', label: 'في انتظار الاسترجاع (Pending)' },
            { value: 'returned', label: 'تم الاسترجاع بحالة ممتازة' },
            { value: 'late', label: 'تأخير في الاسترجاع' },
            { value: 'damaged', label: 'تلف يستدعي تعويضاً' },
            { value: 'cleaning', label: 'في التنظيف الجاف' },
            { value: 'ready_again', label: 'جاهز للحجز مجدداً' },
          ]}
        />
      </div>

      {/* Bookings Return Cards */}
      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-[#582F8E] flex items-center justify-center mx-auto">
            <RotateCcw className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-[#1E293B]">لا توجد عقود في قائمة الاسترجاع</h3>
          <p className="text-xs text-[#64748B]">جميع الفساتين المستأجرة تم استرجاعها وفحصها</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((b) => {
            const cust = customers.find((c) => c.id === b.customerId);
            const d = b.dressDetails!;
            const isLate =
              d.returnStatus === 'pending_return' &&
              new Date(d.rentalEndDate || b.eventDate).getTime() < Date.now();

            return (
              <div
                key={b.id}
                className="bg-white rounded-[14px] border border-[#E2E8F0] p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:shadow-xs transition-shadow"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded">
                      {b.bookingNumber}
                    </span>
                    <h4 className="font-bold text-sm text-[#1E293B]">
                      {cust?.name || 'العروس'}
                    </h4>
                    {isLate && (
                      <span className="text-[10px] font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        متأخر عن الموعد!
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[#1E293B] block mt-1">
                    {d.dressName} [{d.dressCode}] - مقاس {d.selectedSize}
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    فترة الإيجار: {d.rentalStartDate} إلى {d.rentalEndDate || b.eventDate}
                  </span>
                </div>

                {/* Return Details */}
                <div className="text-xs space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[#64748B]">مبلغ التأمين المسترد:</span>
                    <span className="font-bold text-[#1E293B]">
                      {d.depositAmount.toLocaleString()} {currency}
                    </span>
                  </div>
                  {d.conditionOnReturn && (
                    <div className="flex items-center gap-2">
                      <span className="text-[#64748B]">حالة الفستان المستلم:</span>
                      <span className="font-bold text-[#582F8E]">{d.conditionOnReturn}</span>
                    </div>
                  )}
                  {d.depositRefundedAmount !== undefined && (
                    <div className="flex items-center gap-2">
                      <span className="text-[#64748B]">المبلغ المسترد:</span>
                      <span className="font-bold text-emerald-700">
                        {d.depositRefundedAmount.toLocaleString()} {currency}
                      </span>
                    </div>
                  )}
                </div>

                {/* Action */}
                <div className="shrink-0 flex items-center gap-2">
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-[8px] ${
                      d.returnStatus === 'pending_return'
                        ? 'bg-amber-50 text-amber-700'
                        : d.returnStatus === 'returned' || d.returnStatus === 'ready_again'
                        ? 'bg-emerald-50 text-emerald-700'
                        : d.returnStatus === 'damaged'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-cyan-50 text-cyan-700'
                    }`}
                  >
                    {d.returnStatus}
                  </span>

                  {d.returnStatus === 'pending_return' && hasPermission('dress.manage_returns') && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<RotateCcw className="w-3.5 h-3.5" />}
                      onClick={() => setSelectedBookingForReturn(b)}
                    >
                      فحص واسترجاع
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedBookingForReturn && (
        <ReturnInspectionModal
          isOpen={!!selectedBookingForReturn}
          onClose={() => setSelectedBookingForReturn(null)}
          booking={selectedBookingForReturn}
          onReturnProcessed={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  );
};
