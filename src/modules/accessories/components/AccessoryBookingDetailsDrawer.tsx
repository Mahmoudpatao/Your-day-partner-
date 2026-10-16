import React, { useState } from 'react';
import { Booking } from '../../../types';
import { storage } from '../../../services/storage';
import { accessoryStorage } from '../services/accessoryStorage';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { Button } from '../../../components/common/Button';
import {
  X,
  Calendar,
  Clock,
  User,
  Phone,
  FileText,
  DollarSign,
  Gem,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

interface AccessoryBookingDetailsDrawerProps {
  booking: Booking | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChanged?: () => void;
}

export const AccessoryBookingDetailsDrawer: React.FC<AccessoryBookingDetailsDrawerProps> = ({
  booking,
  isOpen,
  onClose,
  onStatusChanged,
}) => {
  const [isProcessingReturn, setIsProcessingReturn] = useState(false);
  const [returnCondition, setReturnCondition] = useState<
    'returned_intact' | 'returned_with_damage' | 'late' | 'lost'
  >('returned_intact');
  const [refundDepositAmount, setRefundDepositAmount] = useState<number>(0);
  const [damagePenalty, setDamagePenalty] = useState<number>(0);
  const [inspectionNotes, setInspectionNotes] = useState('');

  if (!isOpen || !booking || !booking.accessoryDetails) return null;

  const details = booking.accessoryDetails;
  const customer = storage.getCustomerById(booking.customerId);
  const wedding = booking.weddingId ? storage.getWeddingById(booking.weddingId) : undefined;
  const invoices = storage.getInvoices(booking.businessId).filter((i) => i.bookingId === booking.id);
  const payments = storage.getPayments(booking.businessId).filter((p) => p.bookingId === booking.id);

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    accessoryStorage.processRentalReturn(
      booking.id,
      {
        returnStatus: returnCondition,
        damagePenaltyFee: damagePenalty,
        refundDepositAmount: refundDepositAmount,
        notes: inspectionNotes,
      },
      'usr_owner_1'
    );
    setIsProcessingReturn(false);
    if (onStatusChanged) onStatusChanged();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto border-r border-[#E2E8F0]">
        {/* Drawer Header */}
        <div className="p-6 border-b border-[#E2E8F0] flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#582F8E] bg-[#F3EAFA] px-2.5 py-0.5 rounded-full">
                {booking.bookingNumber}
              </span>
              <StatusBadge status={booking.status} />
            </div>
            <h2 className="text-lg font-bold text-[#1E293B] mt-1">تفاصيل عقد حجز الإكسسوارات والمجوهرات</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* Customer & Wedding Info */}
          <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-[#E2E8F0] space-y-2">
            <span className="text-xs font-bold text-[#64748B] block">العميل والمناسبة</span>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#582F8E]" />
                <span className="text-sm font-bold text-[#1E293B]">{customer?.name || 'عميل نقدي'}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <Phone className="w-3.5 h-3.5" />
                <span>{customer?.phone || 'غير مسجل'}</span>
              </div>
            </div>
            {wedding && (
              <div className="pt-2 border-t border-[#E2E8F0] text-xs text-[#64748B] flex items-center justify-between">
                <span>ملف حفل الزفاف:</span>
                <span className="font-bold text-[#1E293B]">
                  {wedding.brideName} & {wedding.groomName} ({wedding.weddingDate})
                </span>
              </div>
            )}
          </div>

          {/* Schedule & Operational Dates */}
          <div className="grid grid-cols-2 gap-3 bg-white p-4 rounded-2xl border border-[#E2E8F0]">
            <div>
              <span className="text-xs text-[#64748B] block">تاريخ المناسبة:</span>
              <span className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5 mt-0.5">
                <Calendar className="w-4 h-4 text-[#582F8E]" /> {booking.eventDate}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#64748B] block">وقت الاستلام والتسليم:</span>
              <span className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5 mt-0.5">
                <Clock className="w-4 h-4 text-[#582F8E]" /> {booking.startTime} - {booking.endTime}
              </span>
            </div>
            {details.rentalStartDate && (
              <div className="pt-2 border-t border-[#E2E8F0] col-span-2 flex items-center justify-between text-xs">
                <span className="text-[#64748B]">فترة الإيجار المعتمدة:</span>
                <span className="font-bold text-[#1E293B]">
                  من {details.rentalStartDate} إلى {details.rentalEndDate || details.expectedReturnDate}
                </span>
              </div>
            )}
          </div>

          {/* Rented / Purchased Items */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
              <Gem className="w-4 h-4 text-[#582F8E]" /> القطع والإكسسوارات المتعاقد عليها:
            </h3>
            <div className="space-y-2">
              {details.items.map((it, idx) => (
                <div key={idx} className="p-3 bg-white border border-[#E2E8F0] rounded-xl flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#1E293B]">{it.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        it.mode === 'rental' ? 'bg-purple-100 text-[#582F8E]' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {it.mode === 'rental' ? 'إيجار' : 'بيع'}
                      </span>
                    </div>
                    <span className="text-xs text-[#64748B] mt-0.5 block">
                      الكمية: {it.quantity} | سعر الوحدة: {it.unitPrice.toLocaleString()} ج.م
                    </span>
                  </div>
                  <div className="text-left">
                    <span className="text-sm font-bold text-[#582F8E]">{it.totalPrice.toLocaleString()} ج.م</span>
                    {it.totalDeposit > 0 && (
                      <span className="text-[10px] text-amber-700 block">وديعة: {it.totalDeposit} ج.م</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Return Status & Inspection */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#64748B]">حالة استرجاع الإيجار:</span>
              <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                details.returnStatus === 'returned_intact'
                  ? 'bg-emerald-100 text-emerald-800'
                  : details.returnStatus === 'returned_with_damage'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {details.returnStatus === 'returned_intact'
                  ? 'تم الاسترجاع بحالة سليمة'
                  : details.returnStatus === 'returned_with_damage'
                  ? 'استرجاع مع تلفيات'
                  : details.returnStatus === 'picked_up'
                  ? 'تم الاستلام لدى العميل'
                  : 'بانتظار الاسترجاع والفحص'}
              </span>
            </div>

            {details.returnStatus !== 'returned_intact' && !isProcessingReturn && (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => {
                  setRefundDepositAmount(details.depositAmount);
                  setIsProcessingReturn(true);
                }}
              >
                <RotateCcw className="w-3.5 h-3.5 ml-1" /> فحص واسترجاع الإكسسوارات وتسوية الوديعة
              </Button>
            )}

            {isProcessingReturn && (
              <form onSubmit={handleReturnSubmit} className="space-y-3 pt-3 border-t border-slate-200">
                <span className="text-xs font-bold text-[#1E293B] block">تقرير فحص الاسترجاع الفني:</span>
                <select
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value as any)}
                  className="w-full text-xs p-2 rounded-lg border border-[#E2E8F0] bg-white font-medium"
                >
                  <option value="returned_intact">سليم 100% ولا توجد أي خدوش أو فصوص مفقودة</option>
                  <option value="returned_with_damage">يوجد تلف أو خدش أو سقوط أحجار (تطبيق غرامة)</option>
                  <option value="lost">القطعة مفقودة بالكامل (مصادرة الوديعة)</option>
                  <option value="late">تأخير في موعد الاسترجاع</option>
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-[#64748B] block mb-1">المبلغ المسترد للعميل من الوديعة (ج.م):</label>
                    <input
                      type="number"
                      min="0"
                      max={details.depositAmount}
                      value={refundDepositAmount}
                      onChange={(e) => setRefundDepositAmount(Number(e.target.value))}
                      className="w-full text-xs p-2 rounded-lg border border-[#E2E8F0] bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#64748B] block mb-1">غرامة التلفيات المخصومة (ج.م):</label>
                    <input
                      type="number"
                      min="0"
                      value={damagePenalty}
                      onChange={(e) => setDamagePenalty(Number(e.target.value))}
                      className="w-full text-xs p-2 rounded-lg border border-[#E2E8F0] bg-white"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setIsProcessingReturn(false)}>
                    إلغاء
                  </Button>
                  <Button type="submit" variant="primary" size="sm">
                    اعتماد الاسترجاع
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Financial Breakdown Snapshot */}
          <div className="bg-[#582F8E]/5 border border-[#582F8E]/20 p-4 rounded-2xl space-y-2">
            <span className="text-xs font-bold text-[#582F8E] block">الملخص المالي واللقطة المحفوظة (Snapshot):</span>
            <div className="flex justify-between text-xs text-[#64748B]">
              <span>إجمالي قيمة المبيعات:</span>
              <span className="font-bold text-[#1E293B]">{details.snapshotSaleTotal.toLocaleString()} ج.م</span>
            </div>
            <div className="flex justify-between text-xs text-[#64748B]">
              <span>إجمالي قيمة الإيجار:</span>
              <span className="font-bold text-[#1E293B]">{details.snapshotRentalTotal.toLocaleString()} ج.م</span>
            </div>
            {details.snapshotServicesTotal > 0 && (
              <div className="flex justify-between text-xs text-[#64748B]">
                <span>رسوم الخدمات والمقاسات:</span>
                <span className="font-bold text-[#1E293B]">{details.snapshotServicesTotal.toLocaleString()} ج.م</span>
              </div>
            )}
            {details.snapshotDeliveryFee > 0 && (
              <div className="flex justify-between text-xs text-[#64748B]">
                <span>رسوم التوصيل والاسترجاع:</span>
                <span className="font-bold text-[#1E293B]">{details.snapshotDeliveryFee.toLocaleString()} ج.م</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-[#582F8E] pt-2 border-t border-[#582F8E]/20">
              <span>الإجمالي الكلي النهائي:</span>
              <span>{booking.totalAmount.toLocaleString()} ج.م</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-amber-800 bg-amber-50 p-2 rounded-lg mt-1">
              <span>مبلغ التأمين / الوديعة المحفوظ:</span>
              <span>{details.depositAmount.toLocaleString()} ج.م</span>
            </div>
            <div className="flex justify-between text-xs text-[#64748B] pt-1">
              <span>المدفوع حتى الآن:</span>
              <span className="font-bold text-emerald-700">{booking.paidAmount.toLocaleString()} ج.م</span>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-[#E2E8F0] bg-white flex items-center justify-between">
          <span className="text-xs text-[#64748B]">حالة السداد: {booking.paymentStatus === 'paid' ? 'مسدد بالكامل' : 'عربون / جزئي'}</span>
          <Button variant="outline" onClick={onClose}>
            إغلاق
          </Button>
        </div>
      </div>
    </div>
  );
};
