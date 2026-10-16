import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { accessoryStorage } from '../services/accessoryStorage';
import { Booking } from '../../../types';
import { RotateCcw, Search, CheckCircle2, AlertTriangle, ShieldAlert, Sparkles, Eye } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { AccessoryBookingDetailsDrawer } from '../components/AccessoryBookingDetailsDrawer';

export const AccessoriesReturnsView: React.FC = () => {
  const { currentBusiness, currentBranch, hasPermission } = useAuth();
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [inspectingBooking, setInspectingBooking] = useState<Booking | null>(null);
  const [returnStatus, setReturnStatus] = useState<
    'returned_intact' | 'returned_with_damage' | 'late' | 'lost'
  >('returned_intact');
  const [penaltyFee, setPenaltyFee] = useState<number>(0);
  const [refundDeposit, setRefundDeposit] = useState<number>(0);
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const bookings = storage.getBookings(businessId).filter((b) => {
    if (!b.accessoryDetails) return false;
    if (b.accessoryDetails.orderType === 'sale') return false; // sale items do not require return
    if (branchId && branchId !== 'all' && b.branchId && b.branchId !== branchId) return false;
    return true;
  });

  const customers = storage.getCustomers(businessId);

  const filteredBookings = bookings.filter((b) => {
    const cust = customers.find((c) => c.id === b.customerId);
    const matchesSearch =
      b.bookingNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (cust?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const openInspection = (b: Booking) => {
    setInspectingBooking(b);
    setReturnStatus('returned_intact');
    setPenaltyFee(0);
    setRefundDeposit(b.accessoryDetails?.depositAmount || 0);
    setInspectionNotes('');
    setInspectModalOpen(true);
  };

  const handleInspectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingBooking) return;
    try {
      accessoryStorage.processRentalReturn(
        inspectingBooking.id,
        {
          returnStatus,
          damagePenaltyFee: penaltyFee,
          refundDepositAmount: refundDeposit,
          notes: inspectionNotes,
        },
        'usr_owner_1'
      );
      setInspectModalOpen(false);
      setInspectingBooking(null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-[#582F8E]" />
            فحص الاسترجاع والتأمين وضبط التلفيات
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة استلام التيجان والمجوهرات المستأجرة، فحص الأحجار والخدوش، وتحرير أو مصادرة الوديعة
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث برقم الحجز أو اسم العميل..."
            className="w-full pl-3 pr-10 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs focus:outline-none focus:border-[#582F8E]"
          />
        </div>
      </div>

      {/* Returns Table */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="py-3 px-4 font-semibold">رقم الحجز</th>
                <th className="py-3 px-4 font-semibold">العميل / العروس</th>
                <th className="py-3 px-4 font-semibold">تاريخ الإرجاع المتوقع</th>
                <th className="py-3 px-4 font-semibold">مبلغ التأمين (الوديعة)</th>
                <th className="py-3 px-4 font-semibold">حالة الاسترجاع الحالية</th>
                <th className="py-3 px-4 font-semibold">حالة تسوية التأمين</th>
                <th className="py-3 px-4 font-semibold text-center">الإجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    لا توجد عمليات استرجاع مسجلة
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const cust = customers.find((c) => c.id === b.customerId);
                  const details = b.accessoryDetails!;
                  const isPending = details.returnStatus !== 'returned_intact';
                  return (
                    <tr key={b.id} className="hover:bg-[#F8FAFC]/50 transition-colors">
                      <td className="py-3 px-4 font-bold text-[#582F8E]">{b.bookingNumber}</td>
                      <td className="py-3 px-4 font-bold text-[#1E293B]">{cust?.name || 'عميل نقدي'}</td>
                      <td className="py-3 px-4 text-[#1E293B]">{details.expectedReturnDate || b.eventDate}</td>
                      <td className="py-3 px-4 font-bold text-[#1E293B]">{details.depositAmount} ج.م</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            details.returnStatus === 'returned_intact'
                              ? 'bg-emerald-50 text-emerald-700'
                              : details.returnStatus === 'picked_up'
                              ? 'bg-amber-50 text-amber-700'
                              : details.returnStatus === 'returned_with_damage'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {details.returnStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[11px] font-medium text-[#64748B]">
                          {details.depositRefundStatus} (مسترد: {details.depositRefundedAmount || 0} ج.م)
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedBooking(b)}
                            className="p-1 text-slate-500 hover:text-[#582F8E] rounded-md transition-colors"
                            title="عرض التفاصيل"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isPending && hasPermission('accessory.manage_returns') && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs py-1 px-2.5 border-[#582F8E] text-[#582F8E] hover:bg-purple-50"
                              onClick={() => openInspection(b)}
                            >
                              فحص واستلام
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Return Modal */}
      {inspectModalOpen && inspectingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h2 className="text-base font-bold text-[#1E293B] mb-2 flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-[#582F8E]" />
              محضر فحص واستلام إكسسوارات مستأجرة
            </h2>
            <p className="text-xs text-[#64748B] mb-4">
              حجز رقم <span className="font-bold text-[#582F8E]">{inspectingBooking.bookingNumber}</span> | الوديعة
              المودعة: ({inspectingBooking.accessoryDetails?.depositAmount} ج.م)
            </p>
            <form onSubmit={handleInspectSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-[#1E293B] mb-1">حالة القطع عند الفحص</label>
                <select
                  value={returnStatus}
                  onChange={(e: any) => {
                    const st = e.target.value;
                    setReturnStatus(st);
                    if (st === 'returned_intact') {
                      setPenaltyFee(0);
                      setRefundDeposit(inspectingBooking.accessoryDetails?.depositAmount || 0);
                    } else if (st === 'lost') {
                      setRefundDeposit(0);
                    }
                  }}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:border-[#582F8E] focus:outline-none"
                >
                  <option value="returned_intact">سليم وبحالة ممتازة (رد التأمين كاملاً)</option>
                  <option value="returned_with_damage">يوجد تلفيات أو خدوش أو أحجار ناقصة (خصم غرامة)</option>
                  <option value="late">تأخير في الإرجاع عن الموعد المحدد</option>
                  <option value="lost">فقدان القطعة بالكامل (مصادرة التأمين ومطالبة بالقيمة)</option>
                </select>
              </div>

              {returnStatus === 'returned_with_damage' && (
                <div>
                  <label className="block font-medium text-[#1E293B] mb-1">غرامة التلفيات والترميم (ج.م)</label>
                  <input
                    type="number"
                    min="0"
                    value={penaltyFee}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPenaltyFee(val);
                      const dep = inspectingBooking.accessoryDetails?.depositAmount || 0;
                      setRefundDeposit(Math.max(0, dep - val));
                    }}
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:border-[#582F8E] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block font-medium text-[#1E293B] mb-1">المبلغ المردود للعميل من الوديعة (ج.م)</label>
                <input
                  type="number"
                  min="0"
                  value={refundDeposit}
                  onChange={(e) => setRefundDeposit(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:border-[#582F8E] focus:outline-none font-bold text-[#582F8E]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#1E293B] mb-1">ملاحظات الفحص الفني</label>
                <textarea
                  rows={2}
                  placeholder="سجل حالة الفصوص، الطلاء، الطرحة، أو أي تفاصيل أخرى..."
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:border-[#582F8E] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button variant="outline" type="button" onClick={() => setInspectModalOpen(false)}>
                  إلغاء
                </Button>
                <Button variant="primary" type="submit">
                  اعتماد الفحص وإغلاق الاسترجاع
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AccessoryBookingDetailsDrawer
        isOpen={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        booking={selectedBooking}
      />
    </div>
  );
};
