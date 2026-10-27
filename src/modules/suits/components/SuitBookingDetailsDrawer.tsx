import React, { useState } from 'react';
import {
  CalendarDays,
  Sparkles,
  User,
  Ruler,
  Scissors,
  Clock,
  CheckCircle,
  AlertTriangle,
  Receipt,
  CreditCard,
  RotateCcw,
  Briefcase,
} from 'lucide-react';
import { Drawer } from '../../../components/common/Drawer';
import { Button } from '../../../components/common/Button';
import { Booking, Customer, Invoice, Payment } from '../../../types';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { ReturnInspectionModal } from './ReturnInspectionModal';

interface SuitBookingDetailsDrawerProps {
  booking: Booking | null;
  onClose: () => void;
  isOpen?: boolean;
  onPaymentRecorded?: () => void;
  onReturnUpdated?: () => void;
  onOpenPayment?: (booking: Booking) => void;
  onUpdated?: () => void;
}

export const SuitBookingDetailsDrawer: React.FC<SuitBookingDetailsDrawerProps> = ({
  isOpen = true,
  onClose,
  booking,
  onPaymentRecorded,
  onReturnUpdated,
  onOpenPayment,
  onUpdated,
}) => {
  const { currentProvider, currency, hasPermission } = useAuth();
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [quickPayAmount, setQuickPayAmount] = useState('');
  const [isPaying, setIsPaying] = useState(false);

  if (!booking) return null;

  const suitDetails = booking.suitDetails;
  const customer = storage.getCustomerById(booking.customerId);
  const wedding = booking.weddingId ? storage.getWeddings().find((w) => w.id === booking.weddingId) : undefined;
  const remainingAmount = Math.max(0, booking.totalAmount - (booking.paidAmount || 0));

  const handleQuickPayment = () => {
    if (!hasPermission('record_payments')) {
      console.warn('Unauthorized: record_payments permission required');
      return;
    }
    const amt = Number(quickPayAmount);
    if (!amt || amt <= 0) return;

    const newPayment: Payment = {
      id: 'pay_' + Date.now(),
      paymentNumber: 'REC-ST-' + Math.floor(1000 + Math.random() * 9000),
      providerId: booking.providerId || currentProvider?.id || '',
      businessId: booking.businessId,
      branchId: booking.branchId,
      customerId: booking.customerId,
      bookingId: booking.id,
      amount: amt,
      currency: currency,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'electronic_wallet',
      paymentProviderName: 'سداد سريع / كاش المحل',
      recordedByEmployeeId: 'usr_employee_1',
      status: 'successful',
      notes: 'سداد دفعة حجز بدلة زفاف',
    };

    storage.savePayment(newPayment);
    setIsPaying(false);
    setQuickPayAmount('');
    if (onPaymentRecorded) onPaymentRecorded();
    if (onUpdated) onUpdated();
  };

  return (
    <>
      <Drawer
        isOpen={isOpen}
        onClose={onClose}
        title={`تفاصيل عقد بدلة العريس [${booking.bookingNumber}]`}
        subtitle={`حالة الحجز: ${booking.status} · حالة السداد: ${booking.paymentStatus}`}
        width="lg"
      >
        <div className="space-y-6 text-xs text-[#1E293B]">
          {/* Suit Info Header Card */}
          <div className="p-4 bg-purple-50/50 rounded-[14px] border border-purple-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-purple-700 font-bold block">
                كود البدلة: {suitDetails?.suitCode || 'ST-SUIT'}
              </span>
              <h3 className="text-base font-bold text-[#1E293B] mt-0.5">
                {suitDetails?.suitName || 'بدلة عريس فاخرة'}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs bg-white border border-[#E2E8F0] px-2 py-0.5 rounded font-mono font-bold">
                  مقاس: {suitDetails?.selectedSize || '50'}
                </span>
                <span className="text-xs text-[#64748B]">
                  الفرع: {booking.branchId}
                </span>
              </div>
            </div>

            {hasPermission('suit.manage_returns') && (
              <Button
                variant="outline"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5 text-[#582F8E]" />}
                onClick={() => setIsReturnModalOpen(true)}
              >
                فحص واسترجاع البدلة
              </Button>
            )}
          </div>

          {/* Customer & Dates Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-[#F8FAFC] rounded-[14px] border border-[#E2E8F0]">
            <div>
              <span className="text-[10px] text-[#64748B] block font-medium">العريس / صاحب العقد:</span>
              <span className="text-sm font-bold text-[#1E293B]">{customer?.name || 'غير محدد'}</span>
              <span className="text-xs text-[#64748B] block font-mono mt-0.5">{customer?.phone}</span>
              {wedding && (
                <span className="text-[11px] text-[#582F8E] font-medium block mt-1">
                  المناسبة: {wedding.venueName || `${wedding.groomName} و ${wedding.brideName}`} ({wedding.weddingDate})
                </span>
              )}
            </div>

            <div>
              <span className="text-[10px] text-[#64748B] block font-medium">فترة الإيجار المعتمدة:</span>
              <div className="space-y-1 mt-1 text-xs">
                <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>تاريخ الاستلام: {suitDetails?.rentalStartDate || booking.eventDate}</span>
                </div>
                <div className="flex items-center gap-1.5 text-amber-700 font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>تاريخ الإعادة: {suitDetails?.rentalEndDate || booking.eventDate}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Groom Personal Measurements */}
          {suitDetails?.measurements && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E293B]">
                <Ruler className="w-3.5 h-3.5 text-[#582F8E]" />
                <span>قياسات العريس المعتمدة في هذا العقد:</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {suitDetails.measurements.height && (
                  <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                    <span className="text-[#64748B] block text-[10px]">الطول</span>
                    <span className="font-bold">{suitDetails.measurements.height} سم</span>
                  </div>
                )}
                {suitDetails.measurements.weight && (
                  <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                    <span className="text-[#64748B] block text-[10px]">الوزن</span>
                    <span className="font-bold">{suitDetails.measurements.weight} كجم</span>
                  </div>
                )}
                {suitDetails.measurements.chest && (
                  <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                    <span className="text-[#64748B] block text-[10px]">الصدر</span>
                    <span className="font-bold">{suitDetails.measurements.chest} سم</span>
                  </div>
                )}
                {suitDetails.measurements.waist && (
                  <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                    <span className="text-[#64748B] block text-[10px]">الخصر</span>
                    <span className="font-bold">{suitDetails.measurements.waist} سم</span>
                  </div>
                )}
                {suitDetails.measurements.shoulder && (
                  <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                    <span className="text-[#64748B] block text-[10px]">الأكتاف</span>
                    <span className="font-bold">{suitDetails.measurements.shoulder} سم</span>
                  </div>
                )}
                {suitDetails.measurements.sleeveLength && (
                  <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                    <span className="text-[#64748B] block text-[10px]">طول الكم</span>
                    <span className="font-bold">{suitDetails.measurements.sleeveLength} سم</span>
                  </div>
                )}
                {suitDetails.measurements.trouserWaist && (
                  <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                    <span className="text-[#64748B] block text-[10px]">خصر البنطلون</span>
                    <span className="font-bold">{suitDetails.measurements.trouserWaist} سم</span>
                  </div>
                )}
                {suitDetails.measurements.trouserLength && (
                  <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                    <span className="text-[#64748B] block text-[10px]">طول البنطلون</span>
                    <span className="font-bold">{suitDetails.measurements.trouserLength} سم</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Alterations & Fittings summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {suitDetails?.alterationsDetails && (
              <div className="p-3 bg-white rounded-[12px] border border-[#E2E8F0] space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E293B]">
                  <Scissors className="w-3.5 h-3.5 text-[#582F8E]" />
                  <span>أعمال التعديل والخياطة:</span>
                </div>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  {suitDetails.alterationsDetails.description}
                </p>
                <div className="flex justify-between items-center text-[10px] text-[#64748B] pt-1 border-t border-slate-100">
                  <span>التكلفة: {suitDetails.alterationCost.toLocaleString()} {currency}</span>
                  <span>موعد التسليم: {suitDetails.alterationsDetails.dueDate}</span>
                </div>
              </div>
            )}

            {suitDetails?.selectedAccessories && suitDetails.selectedAccessories.length > 0 && (
              <div className="p-3 bg-white rounded-[12px] border border-[#E2E8F0] space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E293B]">
                  <Sparkles className="w-3.5 h-3.5 text-[#582F8E]" />
                  <span>الملحقات والإكسسوارات المحجوزة:</span>
                </div>
                <div className="space-y-1">
                  {suitDetails.selectedAccessories.map((acc) => (
                    <div key={acc.id} className="flex justify-between text-[11px]">
                      <span>{acc.name}</span>
                      <span className="font-bold">{acc.price ? `${acc.price} ${currency}` : 'مشمول'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Financial Breakdown Card */}
          <div className="p-4 bg-white rounded-[14px] border border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-[#1E293B] flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-[#582F8E]" />
                الملخص المالي وسندات الدفع
              </span>
              <span className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded font-bold text-[#1E293B]">
                {currency}
              </span>
            </div>

            <div className="space-y-1.5 text-xs pt-1 border-t border-[#E2E8F0]">
              <div className="flex justify-between text-[#64748B]">
                <span>إجمالي قيمة الحجز:</span>
                <span className="font-bold text-[#1E293B]">{booking.totalAmount.toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>المبلغ المسدد حتى الآن:</span>
                <span className="font-bold">{(booking.paidAmount || 0).toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between text-rose-700 font-bold">
                <span>المبلغ المتبقي:</span>
                <span>{remainingAmount.toLocaleString()} {currency}</span>
              </div>
              <div className="flex justify-between text-amber-700 pt-1 border-t border-slate-100 font-medium">
                <span>التأمين المسترد (Security Deposit):</span>
                <span>{(suitDetails?.depositAmount || 0).toLocaleString()} {currency}</span>
              </div>
            </div>

            {/* Quick Record Payment */}
            {remainingAmount > 0 && hasPermission('record_payments') && (
              <div className="pt-2 border-t border-[#E2E8F0]">
                {!isPaying ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    icon={<CreditCard className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setQuickPayAmount(remainingAmount.toString());
                      setIsPaying(true);
                    }}
                  >
                    تسجيل سند قبض / دفعة نقدية سريعة
                  </Button>
                ) : (
                  <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] space-y-2">
                    <span className="text-[11px] font-bold text-[#1E293B] block">
                      سداد جزء من المتبقي ({remainingAmount.toLocaleString()} {currency}):
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={quickPayAmount}
                        onChange={(e) => setQuickPayAmount(e.target.value)}
                        placeholder="المبلغ"
                        className="px-3 py-1.5 bg-white border border-[#E2E8F0] rounded-[8px] text-xs font-mono w-full"
                      />
                      <Button size="sm" variant="primary" onClick={handleQuickPayment}>
                        تأكيد القبض
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setIsPaying(false)}>
                        إلغاء
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Return Status Alert */}
          {suitDetails?.returnStatus && (
            <div className="p-3 rounded-[12px] border text-xs flex items-center justify-between bg-slate-50 border-slate-200">
              <span className="text-[#64748B]">حالة عهدة البدلة بعد المناسبة:</span>
              <span className="font-bold text-[#582F8E]">
                {suitDetails.returnStatus === 'returned'
                  ? 'تم الاسترجاع بحالة ممتازة'
                  : suitDetails.returnStatus === 'cleaning'
                  ? 'في التنظيف الجاف'
                  : suitDetails.returnStatus === 'damaged'
                  ? 'يوجد تلف مسجل'
                  : suitDetails.returnStatus}
              </span>
            </div>
          )}
        </div>
      </Drawer>

      {/* Return Inspection Modal */}
      {isReturnModalOpen && (
        <ReturnInspectionModal
          isOpen={isReturnModalOpen}
          onClose={() => setIsReturnModalOpen(false)}
          booking={booking}
          onReturnProcessed={() => {
            setIsReturnModalOpen(false);
            if (onReturnUpdated) onReturnUpdated();
            if (onUpdated) onUpdated();
          }}
        />
      )}
    </>
  );
};
