import React, { useState, useMemo } from 'react';
import { RotateCcw, AlertTriangle, CheckCircle, Calendar, User, ShieldAlert, Sparkles, Briefcase } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Select } from '../../../components/common/FormInputs';
import { ReturnInspectionModal } from '../components/ReturnInspectionModal';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Booking } from '../../../types';

export const SuitReturnsView: React.FC = () => {
  const { currentBusiness, currentProvider, hasPermission, currency } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedBookingForReturn, setSelectedBookingForReturn] = useState<Booking | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const branches = storage.getBranches(currentBusiness?.id);
  const bookings = useMemo(() => {
    return storage.getBookings(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  const returnRecords = useMemo(() => {
    return suitStorage.getReturns(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  const suits = suitStorage.getSuits(currentBusiness?.id);
  const customers = storage.getCustomers(currentProvider?.id);

  // Active rentals awaiting return
  const activeRentalsAwaitingReturn = useMemo(() => {
    return bookings.filter(
      (b) =>
        b.suitDetails &&
        b.status !== 'cancelled' &&
        (b.status !== 'completed' || b.suitDetails.returnStatus === 'pending_return') &&
        b.suitDetails.returnStatus !== 'returned' &&
        b.suitDetails.returnStatus !== 'ready_again'
    );
  }, [bookings]);

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            فحص واسترجاع بدلات العريس (Returns & Inspection Operations)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            تسليم البدلات بعد المناسبة، فحص التلفيات والبقع، احتساب غرامات التأخير، وتسوية مبالغ التأمين المستردة
          </p>
        </div>

        <div className="w-48">
          <Select
            label=""
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            options={[
              { value: 'all', label: 'كافة الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>
      </div>

      {/* Section 1: Active Rentals Awaiting Return */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-extrabold text-sm text-[#1E293B] flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-[#582F8E]" />
            البدلات المؤجرة بانتظار الاسترجاع والتسليم ({activeRentalsAwaitingReturn.length})
          </span>
        </div>

        {activeRentalsAwaitingReturn.length > 0 ? (
          <div className="space-y-2.5">
            {activeRentalsAwaitingReturn.map((booking) => {
              const customer = customers.find((c) => c.id === booking.customerId);
              const suit = suits.find((s) => s.id === booking.suitDetails?.suitId);
              const expectedDate = booking.suitDetails?.rentalEndDate || booking.eventDate;
              const isOverdue = expectedDate < todayStr;

              return (
                <div
                  key={booking.id}
                  className={`p-4 rounded-[14px] border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                    isOverdue
                      ? 'bg-rose-50/60 border-rose-200'
                      : 'bg-white border-[#E2E8F0] hover:shadow-xs'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1E293B]">
                        {suit ? `${suit.name} [${suit.code}]` : 'بدلة عريس'}
                      </span>
                      {isOverdue && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> متأخر عن موعد الإعادة
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-[#64748B]">
                      <span className="font-medium text-[#1E293B]">العريس: {customer?.name || 'عميل'}</span>
                      <span>·</span>
                      <span>تاريخ الإعادة المحدد: <strong className={isOverdue ? 'text-rose-700' : 'text-[#1E293B]'}>{expectedDate}</strong></span>
                      <span>·</span>
                      <span>التأمين: {(booking.suitDetails?.depositAmount || 0).toLocaleString()} {currency}</span>
                    </div>
                  </div>

                  {hasPermission('suit.manage_returns') && (
                    <Button
                      size="sm"
                      variant={isOverdue ? 'danger' : 'outline'}
                      icon={<RotateCcw className="w-3.5 h-3.5" />}
                      onClick={() => setSelectedBookingForReturn(booking)}
                    >
                      فحص وتسليم البدلة
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center bg-white rounded-[14px] border border-[#E2E8F0] text-xs text-[#64748B]">
            لا توجد بدلات عريس مؤجرة بانتظار الإعادة حالياً.
          </div>
        )}
      </div>

      {/* Section 2: Returns History & Inspection Log */}
      <div className="space-y-3 pt-3">
        <span className="font-extrabold text-sm text-[#1E293B] block">
          سجل المرتجعات المعتمدة وتسوية التأمين ({returnRecords.length})
        </span>

        {returnRecords.length > 0 ? (
          <div className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-bold">
                  <tr>
                    <th className="p-3 text-start">تاريخ الإعادة</th>
                    <th className="p-3 text-start">البدلة / العقد</th>
                    <th className="p-3 text-start">حالة الفحص</th>
                    <th className="p-3 text-start">التنظيف والصيانة</th>
                    <th className="p-3 text-start">التأمين الأصلي</th>
                    <th className="p-3 text-start">الاستقطاعات</th>
                    <th className="p-3 text-start">المسترد للعريس</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {returnRecords.map((r) => {
                    const suit = suits.find((s) => s.id === r.suitId);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/60">
                        <td className="p-3 font-mono">{r.actualReturnDate || r.expectedReturnDate}</td>
                        <td className="p-3 font-bold text-[#1E293B]">
                          {suit?.name || 'بدلة'}
                          <span className="text-[10px] text-[#64748B] block font-mono">[{r.bookingId}]</span>
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-emerald-700">
                            {r.condition || 'ممتازة'}
                          </span>
                          {r.damageNotes && (
                            <span className="text-[10px] text-[#64748B] block truncate max-w-xs">
                              {r.damageNotes}
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className="text-[11px] text-[#582F8E] font-medium bg-purple-50 px-2 py-0.5 rounded">
                            {r.cleaningStatus === 'in_cleaning' ? 'في المغسلة' : 'معقمة ومكتملة'}
                          </span>
                        </td>
                        <td className="p-3 font-mono">{r.depositAmount.toLocaleString()} {currency}</td>
                        <td className="p-3 font-mono text-rose-600">
                          {r.additionalChargesTotal > 0 ? `-${r.additionalChargesTotal.toLocaleString()} ${currency}` : '0'}
                        </td>
                        <td className="p-3 font-mono font-bold text-emerald-700">
                          {r.depositRefundedAmount.toLocaleString()} {currency}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center bg-white rounded-[14px] border border-[#E2E8F0] text-xs text-[#64748B]">
            لا يوجد سجل استرجاعات سابق.
          </div>
        )}
      </div>

      {selectedBookingForReturn && (
        <ReturnInspectionModal
          isOpen={!!selectedBookingForReturn}
          booking={selectedBookingForReturn}
          onClose={() => setSelectedBookingForReturn(null)}
          onReturnProcessed={() => {
            setSelectedBookingForReturn(null);
            setRefreshKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
};
