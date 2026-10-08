import React, { useState } from 'react';
import { Drawer } from '../../../components/common/Drawer';
import { Button } from '../../../components/common/Button';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { Booking, BookingStatus, Invoice, Payment, PaymentMethod } from '../../../types';
import { djStorage } from '../services/djStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { SongRequestModal } from './SongRequestModal';
import {
  CalendarDays,
  Clock,
  Music,
  Users,
  Mic,
  Speaker,
  MapPin,
  Receipt,
  CreditCard,
  Heart,
  Ban,
  CheckCircle,
  AlertCircle,
  Edit,
  DollarSign,
  PlusCircle,
  Trash2,
} from 'lucide-react';

interface DJBookingDetailsDrawerProps {
  booking: Booking | null;
  onClose: () => void;
  onOpenPayment?: (booking: Booking) => void;
  onUpdated?: () => void;
}

export const DJBookingDetailsDrawer: React.FC<DJBookingDetailsDrawerProps> = ({
  booking,
  onClose,
  onOpenPayment,
  onUpdated,
}) => {
  const { currentBusiness, currentProvider, currency, taxRate, isTaxEnabled, hasPermission } = useAuth();

  const [isSongModalOpen, setIsSongModalOpen] = useState(false);
  const [isQuickPayOpen, setIsQuickPayOpen] = useState(false);
  const [quickPayAmount, setQuickPayAmount] = useState('');
  const [quickPayMethod, setQuickPayMethod] = useState<PaymentMethod>('electronic_wallet');
  const [quickPayRef, setQuickPayRef] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!booking || !booking.djDetails) return null;

  const b = booking;
  const dj = booking.djDetails;
  const customer = storage.getCustomers().find((c) => c.id === b.customerId);
  const remainingAmount = Math.max(0, b.totalAmount - (b.paidAmount || 0));

  const handleUpdateStatus = (newStatus: BookingStatus) => {
    if (!hasPermission('dj.manage_bookings') && !hasPermission('manage_bookings')) {
      alert('غير مصرح لك بتغيير حالة الحجز');
      return;
    }
    b.status = newStatus;
    storage.saveBooking(b);
    setSuccessMsg(`تم تحديث حالة العقد إلى (${newStatus}) بنجاح`);
    setTimeout(() => setSuccessMsg(null), 3000);
    if (onUpdated) onUpdated();
  };

  const handleQuickPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('record_payments')) {
      alert('غير مصرح لك بتسجيل مدفوعات (صلاحية record_payments مطلوبة)');
      return;
    }

    const payAmt = Number(quickPayAmount);
    if (!payAmt || payAmt <= 0) return;

    if (payAmt > remainingAmount) {
      alert(`مبلغ السداد (${payAmt.toLocaleString()} ${currency}) يتجاوز الرصيد المتبقي المستحق (${remainingAmount.toLocaleString()} ${currency}).`);
      return;
    }

    // Find linked invoice if exists
    const linkedInvoice = storage.getInvoices(b.businessId).find((inv) => inv.bookingId === b.id);

    const newPayment: Payment = {
      id: `pay_dj_${Date.now()}`,
      paymentNumber: `REC-EG-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      providerId: b.providerId,
      businessId: b.businessId,
      branchId: b.branchId,
      invoiceId: linkedInvoice?.id,
      bookingId: b.id,
      customerId: b.customerId,
      amount: payAmt,
      currency,
      paymentMethod: quickPayMethod,
      paymentProviderName:
        quickPayMethod === 'electronic_wallet'
          ? 'إنستاباي InstaPay'
          : quickPayMethod === 'cash'
          ? 'خزينة الفرع كاش'
          : 'فيزا بنكية',
      transactionRef: quickPayRef.trim() || `TRX-${Date.now().toString().slice(-6)}`,
      paymentDate: new Date().toISOString().split('T')[0],
      recordedByEmployeeId: storage.getCurrentUserId() || 'usr_owner_1',
      notes: 'سداد دفعة من مستحقات حفل الدي جي',
      status: 'successful',
    };

    // storage.savePayment updates both the payment, invoice, and booking deterministically
    storage.savePayment(newPayment);

    // Refresh current booking instance from storage
    const refreshed = storage.getBookingById(b.id);
    if (refreshed) {
      b.paidAmount = refreshed.paidAmount;
      b.paymentStatus = refreshed.paymentStatus;
    }

    setIsQuickPayOpen(false);
    setQuickPayAmount('');
    setSuccessMsg(`تم تسجيل سند القبض بقيمة ${payAmt.toLocaleString()} ${currency} بنجاح!`);
    setTimeout(() => setSuccessMsg(null), 3500);
    if (onUpdated) onUpdated();
  };

  const handleGenerateInvoice = () => {
    if (!hasPermission('manage_invoices')) {
      alert('غير مصرح لك بإصدار فواتير (صلاحية manage_invoices مطلوبة)');
      return;
    }

    const appliedTaxRate = isTaxEnabled ? taxRate : 0;
    const subtotal = appliedTaxRate > 0
      ? Math.round((b.totalAmount / (1 + appliedTaxRate / 100)) * 100) / 100
      : b.totalAmount;
    const taxAmount = Math.round((b.totalAmount - subtotal) * 100) / 100;

    const newInvoice: Invoice = {
      id: `inv_dj_${Date.now()}`,
      invoiceNumber: `INV-EG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      providerId: b.providerId,
      businessId: b.businessId,
      branchId: b.branchId,
      customerId: b.customerId,
      bookingId: b.id,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: b.eventDate,
      subtotal,
      taxRateApplied: appliedTaxRate,
      taxAmount,
      discountAmount: dj.discountAmount || 0,
      totalAmount: b.totalAmount,
      paidAmount: b.paidAmount,
      currency,
      status: b.paidAmount >= b.totalAmount ? 'paid' : b.paidAmount > 0 ? 'partially_paid' : 'issued',
      notes: `فاتورة ضريبية رسمية لحفل دي جي وهندسة صوت - ${dj.packageName || 'حفل خاص'}`,
      items: [
        {
          id: `item_dj_${Date.now()}`,
          description: `حفل دي جي وهندسة صوت (${dj.djName}) - ${dj.packageName || 'باقة مخصصة'}`,
          type: 'service',
          quantity: 1,
          unitPrice: b.totalAmount,
          total: b.totalAmount,
        },
      ],
      createdAt: new Date().toISOString(),
    };

    storage.saveInvoice(newInvoice);
    setSuccessMsg(`تم إصدار الفاتورة الضريبية رقم (${newInvoice.invoiceNumber}) بنجاح!`);
    setTimeout(() => setSuccessMsg(null), 4000);
    if (onUpdated) onUpdated();
  };

  return (
    <>
      <Drawer
        isOpen={!!booking}
        onClose={onClose}
        title={`حفل الدي جي [${b.bookingNumber}]`}
        subtitle={`${dj.djName} • ${b.eventDate}`}
        width="lg"
      >
        <div className="space-y-5 text-xs text-[#1E293B]">
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[12px] text-emerald-800 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-bold">{successMsg}</span>
            </div>
          )}

          {/* Status & Actions Bar */}
          <div className="p-4 rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[#64748B] font-semibold">حالة العقد:</span>
                <StatusBadge status={b.status} />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#64748B] font-semibold">حالة السداد:</span>
                <StatusBadge status={b.paymentStatus} />
              </div>
            </div>

            {/* Change Status */}
            {(hasPermission('dj.manage_bookings') || hasPermission('manage_bookings')) && (
              <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#1E293B]">تحديث حالة الحفل:</span>
                <div className="flex items-center gap-1">
                  {(['confirmed', 'in_progress', 'completed', 'cancelled'] as BookingStatus[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => handleUpdateStatus(st)}
                      className={`text-[10px] px-2.5 py-1 rounded font-bold border transition-colors cursor-pointer ${
                        b.status === st
                          ? 'bg-[#582F8E] text-white border-transparent'
                          : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-100'
                      }`}
                    >
                      {st === 'confirmed'
                        ? 'مؤكد'
                        : st === 'in_progress'
                        ? 'قيد التنفيذ'
                        : st === 'completed'
                        ? 'مكتمل'
                        : 'إلغاء'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* DJ and Event Timeline */}
          <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-purple-100 text-[#582F8E] flex items-center justify-center font-black">
                  <Music className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-[#1E293B]">{dj.djName}</h4>
                  <p className="text-[11px] text-[#64748B]">
                    {dj.isTeam ? 'طاقم دي جي استعراضي متكامل' : 'فنان دي جي فردي'}
                  </p>
                </div>
              </div>
              <span className="font-bold text-[#582F8E] text-xs bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">
                {dj.packageName || 'باقة مخصصة'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E2E8F0] text-center">
              <div className="p-2 bg-[#F8FAFC] rounded-lg">
                <span className="text-[10px] text-[#64748B] block">تاريخ الحفل</span>
                <span className="font-bold text-[#1E293B]">{dj.eventDate}</span>
              </div>
              <div className="p-2 bg-[#F8FAFC] rounded-lg">
                <span className="text-[10px] text-[#64748B] block">بدء التجهيز</span>
                <span className="font-bold text-[#582F8E]">{dj.setupStartTime || '17:30'}</span>
              </div>
              <div className="p-2 bg-[#F8FAFC] rounded-lg">
                <span className="text-[10px] text-[#64748B] block">العرض الفعلي</span>
                <span className="font-bold text-emerald-700">
                  {dj.startTime} - {dj.endTime}
                </span>
              </div>
              <div className="p-2 bg-[#F8FAFC] rounded-lg">
                <span className="text-[10px] text-[#64748B] block">انتهاء الفك</span>
                <span className="font-bold text-[#64748B]">{dj.teardownEndTime || '02:00'}</span>
              </div>
            </div>
          </div>

          {/* Customer & Venue */}
          <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] space-y-2">
            <h5 className="font-bold text-[#1E293B] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#582F8E]" />
              <span>العميل ومكان المناسبة</span>
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#475569]">
              <div>
                <span className="text-[#64748B]">العميل:</span>{' '}
                <span className="font-bold text-[#1E293B]">{customer?.name || 'العميل'}</span>{' '}
                <span className="text-[11px] text-[#64748B] dir-ltr">({customer?.phone})</span>
              </div>
              <div>
                <span className="text-[#64748B]">المكان / القاعة:</span>{' '}
                <span className="font-bold text-[#1E293B]">{dj.venueName}</span>
                {dj.isOutdoor && (
                  <span className="text-[10px] bg-amber-50 text-amber-800 font-bold px-1.5 py-0.5 rounded mr-1">
                    مفتوح
                  </span>
                )}
              </div>
              {dj.venueAddress && (
                <div className="sm:col-span-2">
                  <span className="text-[#64748B]">العنوان:</span>{' '}
                  <span className="font-medium text-[#1E293B]">{dj.venueAddress}</span>
                </div>
              )}
              {dj.mcIncluded && (
                <div className="sm:col-span-2 flex items-center gap-1.5 font-semibold text-[#582F8E]">
                  <Mic className="w-3.5 h-3.5" />
                  <span>مقدم الحفل (MC): {dj.mcName || 'معتمد ضمن الباقة'}</span>
                </div>
              )}
            </div>
          </div>

          {/* Song Requests Section */}
          <div className="p-4 rounded-[14px] bg-purple-50/50 border border-purple-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-[#582F8E]">
                <Heart className="w-4 h-4" />
                <span>البرنامج الموسيقي وزفات الحفل</span>
              </div>
              {hasPermission('dj.manage_song_requests') && (
                <button
                  type="button"
                  onClick={() => setIsSongModalOpen(true)}
                  className="text-xs font-bold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>تعديل الأغاني والزفات</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5 text-[11px]">
              {dj.songRequests?.firstDanceSong && (
                <p>
                  <span className="text-[#64748B]">رقصة السلو (First Dance):</span>{' '}
                  <span className="font-bold text-[#1E293B]">{dj.songRequests.firstDanceSong}</span>
                </p>
              )}
              {dj.songRequests?.entranceSong && (
                <p>
                  <span className="text-[#64748B]">زفة الدخول:</span>{' '}
                  <span className="font-bold text-[#1E293B]">{dj.songRequests.entranceSong}</span>
                </p>
              )}
              {dj.songRequests?.cakeSong && (
                <p>
                  <span className="text-[#64748B]">أغنية التورتة:</span>{' '}
                  <span className="font-bold text-[#1E293B]">{dj.songRequests.cakeSong}</span>
                </p>
              )}
              {dj.songRequests?.requestedSongs && dj.songRequests.requestedSongs.length > 0 && (
                <div>
                  <span className="text-[#64748B] block">الأغاني المطلوبة:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {dj.songRequests.requestedSongs.map((s, idx) => (
                      <span key={idx} className="bg-white px-2 py-0.5 rounded text-[10px] font-medium border border-purple-200">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {dj.songRequests?.doNotPlaySongs && dj.songRequests.doNotPlaySongs.length > 0 && (
                <div className="pt-1">
                  <span className="text-rose-700 font-bold block flex items-center gap-1">
                    <Ban className="w-3 h-3 text-rose-600" />
                    <span>الممنوعات نهائياً:</span>
                  </span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {dj.songRequests.doNotPlaySongs.map((s, idx) => (
                      <span key={idx} className="bg-rose-50 text-rose-800 px-2 py-0.5 rounded text-[10px] font-semibold border border-rose-200">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] space-y-2">
            <div className="flex items-center justify-between">
              <h5 className="font-bold text-[#1E293B] flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-[#582F8E]" />
                <span>الحساب المالي والتحصيلات</span>
              </h5>
              <span className="text-[11px] font-bold text-[#582F8E]">
                المتبقي: {remainingAmount.toLocaleString()} {currency}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] text-xs">
              <div>
                <span className="text-[10px] text-[#64748B] block">سعر الباقة:</span>
                <span className="font-bold text-[#1E293B]">
                  {dj.basePackagePrice?.toLocaleString() || b.totalAmount.toLocaleString()} {currency}
                </span>
              </div>
              {dj.mcFee > 0 && (
                <div>
                  <span className="text-[10px] text-[#64748B] block">مقدم الحفل (MC):</span>
                  <span className="font-bold text-[#1E293B]">{dj.mcFee.toLocaleString()} {currency}</span>
                </div>
              )}
              {dj.equipmentAddonsPrice > 0 && (
                <div>
                  <span className="text-[10px] text-[#64748B] block">إضافات الصوت والإضاءة:</span>
                  <span className="font-bold text-[#1E293B]">
                    {dj.equipmentAddonsPrice.toLocaleString()} {currency}
                  </span>
                </div>
              )}
              <div>
                <span className="text-[10px] text-[#64748B] block">المبلغ الإجمالي:</span>
                <span className="font-extrabold text-[#582F8E] text-sm">
                  {b.totalAmount.toLocaleString()} {currency}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#64748B] block">المحصل فعلياً:</span>
                <span className="font-extrabold text-emerald-700 text-sm">
                  {(b.paidAmount || 0).toLocaleString()} {currency}
                </span>
              </div>
            </div>

            {/* Quick Payment Form Modal Toggle */}
            {remainingAmount > 0 && hasPermission('record_payments') && (
              <div className="pt-2 border-t border-[#E2E8F0]">
                {!isQuickPayOpen ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuickPayAmount(String(remainingAmount));
                      setIsQuickPayOpen(true);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 text-[#582F8E] border-[#582F8E]"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>تحصيل دفعة مالية جديدة</span>
                  </Button>
                ) : (
                  <form onSubmit={handleQuickPayment} className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] space-y-2.5">
                    <span className="font-bold text-xs text-[#1E293B] block">تسجيل سند قبض ودفع جديد:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-[#64748B] mb-0.5">
                          المبلغ المحصل ({currency}) *
                        </label>
                        <input
                          type="number"
                          max={remainingAmount}
                          value={quickPayAmount}
                          onChange={(e) => setQuickPayAmount(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-[8px] border border-[#E2E8F0] bg-white text-xs font-bold"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[#64748B] mb-0.5">
                          وسيلة الدفع *
                        </label>
                        <select
                          value={quickPayMethod}
                          onChange={(e) => setQuickPayMethod(e.target.value as any)}
                          className="w-full h-9 px-2 rounded-[8px] border border-[#E2E8F0] bg-white text-xs"
                        >
                          <option value="electronic_wallet">إنستاباي / محفظة ذكية</option>
                          <option value="cash">نقداً (كاش)</option>
                          <option value="card">بطاقة بنكية (فيزا)</option>
                          <option value="bank_transfer">تحويل بنكي</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button type="button" variant="outline" onClick={() => setIsQuickPayOpen(false)}>
                        إلغاء
                      </Button>
                      <Button type="submit" variant="primary">
                        تأكيد وإصدار السند
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
            {hasPermission('manage_invoices') && (
              <Button
                variant="outline"
                onClick={handleGenerateInvoice}
                className="flex items-center gap-1.5 text-[#582F8E] border-[#582F8E]"
              >
                <Receipt className="w-4 h-4" />
                <span>إصدار فاتورة ضريبية</span>
              </Button>
            )}

            <Button variant="primary" onClick={onClose} className="mr-auto">
              إغلاق
            </Button>
          </div>
        </div>
      </Drawer>

      {/* Song Request Modal */}
      {isSongModalOpen && (
        <SongRequestModal
          isOpen={isSongModalOpen}
          onClose={() => setIsSongModalOpen(false)}
          booking={b}
          onSaved={() => {
            if (onUpdated) onUpdated();
          }}
        />
      )}
    </>
  );
};
